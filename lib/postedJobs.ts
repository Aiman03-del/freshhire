import { createClient } from "@supabase/supabase-js";
import type { Job, JobType } from "@/lib/jobs";
import { escapeHtmlText, parseSalaryString, stripHtml } from "@/lib/jobs";

export interface PostedJobRow {
  id: string;
  user_id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  type: string;
  category: string;
  salary: string | null;
  description: string;
  apply_url: string | null;
  apply_email: string | null;
  status: string;
  created_at: string;
}

const VALID_TYPES: JobType[] = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];

// Employer-posted jobs must never come from a stale cache: an approved job
// has to show up on the home page on the very next request, not after some
// hourly cache expires. Next.js otherwise caches the Supabase REST calls.
function freshClient(url: string, anonKey: string) {
  const noStoreFetch = (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, { ...init, cache: "no-store" });
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { fetch: noStoreFetch },
  });
}

function toJob(
  row: PostedJobRow,
  profile?: { company_website?: string | null; company_github?: string | null; company_linkedin?: string | null } | null
): Job {
  const type = (VALID_TYPES as string[]).includes(row.type) ? (row.type as JobType) : "Full-time";
  // Employer-posted salaries are free text ("$50k", "৳40,000/month", ...);
  // parseSalaryString derives an annual USD figure only for USD/EUR/GBP
  // and returns nulls otherwise — the display string is untouched.
  const parsedSalary = parseSalaryString(row.salary);
  // Tags: employers don't supply any, so the category chip on the card is
  // the clickable filter for posted jobs.
  return {
    id: `posted-${row.id}`,
    source: "FreshHire",
    title: row.title,
    company: row.company,
    location: row.location || "Remote",
    remote: row.remote,
    type,
    category: row.category || "Other",
    salary: row.salary,
    salaryMinUsd: parsedSalary.min,
    salaryMaxUsd: parsedSalary.max,
    postedAt: row.created_at,
    postedAtUnknown: !row.created_at,
    url: row.apply_url || (row.apply_email ? `mailto:${row.apply_email}` : ""),
    // Posted descriptions are plain text: escape them before wrapping in
    // <p> tags. They never pass through an HTML sanitizer, so an encoded
    // "&lt;img ...&gt;" can never become live markup (see H1).
    descriptionHtml: stripHtml(row.description)
      .split(/\n+/)
      .map((p) => `<p>${escapeHtmlText(p)}</p>`)
      .join(""),
    excerpt: stripHtml(row.description).slice(0, 180),
    tags: [],
    companyLinks: profile
      ? {
          website: profile.company_website ?? null,
          github: profile.company_github ?? null,
          linkedin: profile.company_linkedin ?? null,
        }
      : undefined,
  };
}

// Company links live on the poster's profile row. Profiles must NOT be
// readable by anonymous users (H2: CV links + personal details), so this
// lookup runs with the service role key — server-side only, this module is
// only ever imported by server components. Only the four public company-link
// columns are ever selected. If the service key is missing (local dev),
// fall back to the anon client (company links will then be empty).
function profilesClient(url: string, anonKey: string) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key = serviceKey || anonKey;
  const noStoreFetch = (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, { ...init, cache: "no-store" });
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: noStoreFetch },
  });
}

/** Approved employer-posted jobs, newest first. Public read via RLS (status='approved'). */
export async function fetchPostedJobs(): Promise<Job[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return [];
  try {
    const client = freshClient(url, anonKey);
    const { data, error } = await client
      .from("posted_jobs")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error || !data) return [];
    const rows = data as PostedJobRow[];
    const userIds = [...new Set(rows.map((r) => r.user_id))];
    const { data: profiles } = await profilesClient(url, anonKey)
      .from("profiles")
      .select("user_id, company_website, company_github, company_linkedin")
      .in("user_id", userIds);
    const byUser = new Map(
      ((profiles ?? []) as { user_id: string }[]).map((p) => [p.user_id, p])
    );
    return rows.map((r) => toJob(r, byUser.get(r.user_id) as never));
  } catch {
    return [];
  }
}

export async function getPostedJobById(uuid: string): Promise<Job | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  try {
    const client = freshClient(url, anonKey);
    const { data, error } = await client
      .from("posted_jobs")
      .select("*")
      .eq("id", uuid)
      .eq("status", "approved")
      .maybeSingle();
    if (error || !data) return null;
    const row = data as PostedJobRow;
    const { data: profile } = await profilesClient(url, anonKey)
      .from("profiles")
      .select("company_website, company_github, company_linkedin")
      .eq("user_id", row.user_id)
      .maybeSingle();
    return toJob(row, profile as never);
  } catch {
    return null;
  }
}
