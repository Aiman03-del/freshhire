/**
 * FreshHire job data layer.
 *
 * Jobs come ONLY from free, no-key public job APIs, fetched live from this
 * server at request time (revalidated every hour). Nothing is invented:
 * every listing keeps its original title, company and apply link.
 *
 * Sources (all verified live):
 *  - Arbeitnow  — https://www.arbeitnow.com/api/job-board-api
 *  - RemoteOK   — https://remoteok.com/api
 *  - Jobicy     — https://jobicy.com/api/v2/remote-jobs (cursor pagination)
 *  - Remotive   — https://remotive.com/api/remote-jobs
 *
 * A job is "fresher-friendly" only if it signals junior / intern /
 * entry-level / graduate / trainee in its title, level, or description —
 * and it is dropped if it asks for senior level or 3+ years of experience.
 */

export type JobType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Internship"
  | "Freelance";

export interface Job {
  id: string;
  source: "Arbeitnow" | "RemoteOK" | "Jobicy" | "Remotive" | "FreshHire";
  title: string;
  company: string;
  location: string;
  remote: boolean;
  type: JobType;
  category: string;
  salary: string | null;
  postedAt: string; // ISO date
  url: string; // original apply link
  descriptionHtml: string;
  excerpt: string;
  tags: string[];
  /** Employer-posted jobs only: the company's public links. */
  companyLinks?: { website?: string | null; github?: string | null; linkedin?: string | null };
}

export const SOURCES = [
  { name: "Arbeitnow", url: "https://www.arbeitnow.com" },
  { name: "RemoteOK", url: "https://remoteok.com" },
  { name: "Jobicy", url: "https://jobicy.com" },
  { name: "Remotive", url: "https://remotive.com" },
] as const;

export const CATEGORIES = [
  "Software Development",
  "Design",
  "Marketing",
  "Data & Analytics",
  "Customer Support",
  "Sales",
  "Writing",
  "Finance",
  "People & HR",
  "Product",
  "Other",
] as const;

const FRESH_TITLE =
  /\b(junior|intern|internship|entry[- ]?level|graduate|trainee|associate|apprentice|fresher|beginner|jr\.?)\b/i;
const STRONG_FRESH = /^(junior|intern|entry|graduate|trainee|apprentice)\b/i;
const SENIOR_TITLE =
  /\b(senior|staff|lead|principal|head of|manager|director|architect|vp|chief|sr\.?)\b/i;
const FRESH_DESCRIPTION =
  /(no experience|without experience|entry[- ]level|0[- ]?1 year|fresh graduate|career starter|first job|no prior experience)/i;
const SENIOR_REQUIREMENT =
  /(minimum|at least|require[sd]?|must have|need)[^.]{0,80}?([3-9]|10)\+?\s*years?/i;

function isFresherFriendly(title: string, level: string, description: string): boolean {
  const t = title || "";
  const strong = STRONG_FRESH.test(t.trim());
  const fresh =
    FRESH_TITLE.test(t) ||
    /^(entry|junior|intern)/i.test(level || "") ||
    FRESH_DESCRIPTION.test(description || "");
  if (!fresh) return false;
  if (SENIOR_TITLE.test(t) && !strong) return false;
  if (SENIOR_REQUIREMENT.test(description || "")) return false;
  return true;
}

function mapCategory(text: string): string {
  const s = (text || "").toLowerCase();
  if (/design|ux|ui|graphic|figma/.test(s)) return "Design";
  if (/data|analyst|analytics|machine learning|ai\b/.test(s)) return "Data & Analytics";
  if (/marketing|seo|social media|content|growth/.test(s)) return "Marketing";
  if (/support|customer|help ?desk|success/.test(s)) return "Customer Support";
  if (/sales|business development|account executive/.test(s)) return "Sales";
  if (/writer|writing|copywriter|editor/.test(s)) return "Writing";
  if (/financ|account|bookkeep/.test(s)) return "Finance";
  if (/recruit|people|human resources|\bhr\b/.test(s)) return "People & HR";
  if (/product/.test(s)) return "Product";
  if (/dev|engineer|software|programmer|frontend|backend|full[- ]?stack|mobile|web/.test(s))
    return "Software Development";
  return "Other";
}

function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String).slice(0, 8);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw.replace(/'/g, '"'));
      if (Array.isArray(parsed)) return parsed.map(String).slice(0, 8);
    } catch {
      // fall through
    }
    return raw
      .replace(/[\[\]']/g, "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

function decodeHtmlEntities(s: string): string {
  let out = s || "";
  for (let i = 0; i < 3; i++) {
    const prev = out;
    out = out
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
        const c = parseInt(h, 16);
        return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : "";
      })
      .replace(/&#(\d+);/g, (_, d) => {
        const c = parseInt(d, 10);
        return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : "";
      })
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");
    if (out === prev) break;
  }
  return out;
}

export function stripHtml(html: string): string {
  // Decode FIRST, then strip tags: an encoded "&lt;img ...&gt;" must be
  // treated as a tag and removed, never decoded into live markup later.
  return decodeHtmlEntities(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Escape plain text for safe insertion into HTML. */
export function escapeHtmlText(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** True only for http(s) URLs — rejects javascript:, data:, mailto:, etc. */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "em", "b", "i", "u", "ul", "ol", "li",
  "a", "h2", "h3", "h4", "blockquote", "code", "pre", "span",
]);

/**
 * Allowlist sanitizer for description HTML from job boards.
 * Decodes entities first (so "&lt;img ...&gt;" becomes a tag and is then
 * removed), keeps only safe tags, drops every attribute except a validated
 * http(s)/mailto/# href on <a> — so all on* handlers, quoted, single-quoted
 * or unquoted, are gone along with the attributes. Text is re-escaped, so
 * running it twice changes nothing.
 */
export function sanitizeHtml(html: string): string {
  // Drop script/style blocks with their content — the code inside must
  // never survive as page text.
  const decoded = decodeHtmlEntities(html || "").replace(
    /<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ""
  );
  let out = "";
  const re = /(<[^>]*>)|([^<]+)|(<)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(decoded)) !== null) {
    if (m[2] !== undefined) {
      out += escapeHtmlText(m[2]);
      continue;
    }
    if (m[3] !== undefined) {
      // A lone "<" with no tag after it — keep it as escaped text.
      out += "&lt;";
      continue;
    }
    const tag = m[1];
    const nameMatch = /^<\/?([a-zA-Z][a-zA-Z0-9]*)/.exec(tag);
    if (!nameMatch) {
      // Not a real tag ("< 3", "< b and c >") — keep it as escaped text.
      out += escapeHtmlText(tag);
      continue;
    }
    const name = nameMatch[1].toLowerCase();
    if (!ALLOWED_TAGS.has(name)) continue; // drops img/svg/video/script/...
    if (/^<\s*\//.test(tag)) {
      out += `</${name}>`;
      continue;
    }
    if (name === "a") {
      const hrefMatch = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
      const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "") : "";
      const safe =
        /^https?:\/\//i.test(href) || href.startsWith("mailto:") || href.startsWith("#");
      out += safe && href ? `<a href="${escapeHtmlText(href)}">` : "<a>";
      continue;
    }
    out += name === "br" ? "<br>" : `<${name}>`;
  }
  return out;
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (!then) return "";
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return days === 1 ? "Yesterday" : `${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

function normalizeType(raw: string | string[] | undefined, title: string): JobType {
  const s = (Array.isArray(raw) ? raw.join(" ") : raw || "").toLowerCase();
  const t = title.toLowerCase();
  if (/intern/.test(s) || /intern/.test(t)) return "Internship";
  if (/part[- ]?time/.test(s)) return "Part-time";
  if (/contract/.test(s)) return "Contract";
  if (/freelance/.test(s)) return "Freelance";
  return "Full-time";
}

function money(n: number | undefined, currency = "USD"): string {
  if (!n) return "";
  const sym = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency + " ";
  return `${sym}${Math.round(n).toLocaleString("en-US")}`;
}

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "FreshHire/1.0 (job board)", ...headers },
      signal: ctrl.signal,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function fromArbeitnow(data: unknown): Job[] {
  const rows = ((data as { data?: unknown[] })?.data ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const remote = String(r.remote ?? "").toLowerCase() === "true";
    const url = String(r.url ?? "");
    if (!url) continue;
    out.push({
      id: `arbeitnow-${String(r.slug ?? title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80)}`,
      source: "Arbeitnow",
      title,
      company: String(r.company_name ?? "Unknown company"),
      location: remote ? "Remote" : String(r.location ?? "Not specified"),
      remote,
      type: normalizeType(parseTags(r.job_types).join(" "), title),
      category: mapCategory(`${title} ${parseTags(r.tags).join(" ")}`),
      salary: null,
      postedAt: r.created_at
        ? new Date(Number(r.created_at) * 1000).toISOString()
        : new Date().toISOString(),
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.tags),
    });
  }
  return out;
}

function fromRemoteOK(data: unknown): Job[] {
  const rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    if (!r.id || !r.position) continue; // skips the legal-notice first item
    const title = String(r.position ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const url = String(r.apply_url ?? r.url ?? "");
    if (!url) continue;
    const min = typeof r.salary_min === "number" ? r.salary_min : 0;
    const max = typeof r.salary_max === "number" ? r.salary_max : 0;
    const salary = min && max ? `${money(min)} – ${money(max)} / year` : min ? `From ${money(min)} / year` : null;
    out.push({
      id: `remoteok-${String(r.id)}`,
      source: "RemoteOK",
      title,
      company: String(r.company ?? "Unknown company"),
      location: String(r.location ?? "Remote"),
      remote: true,
      type: normalizeType(undefined, title),
      category: mapCategory(`${title} ${(Array.isArray(r.tags) ? r.tags.join(" ") : "")}`),
      salary,
      postedAt: r.date ? new Date(String(r.date)).toISOString() : new Date().toISOString(),
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: Array.isArray(r.tags) ? (r.tags as string[]).slice(0, 8) : [],
    });
  }
  return out;
}

function fromJobicy(data: unknown): Job[] {
  const rows = ((data as { jobs?: unknown[] })?.jobs ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.jobTitle ?? "");
    const description = stripHtml(String(r.jobDescription ?? r.jobExcerpt ?? ""));
    if (!isFresherFriendly(title, String(r.jobLevel ?? ""), description)) continue;
    const url = String(r.url ?? "");
    if (!url) continue;
    const sMin = typeof r.salaryMin === "number" ? r.salaryMin : undefined;
    const sMax = typeof r.salaryMax === "number" ? r.salaryMax : undefined;
    const cur = String(r.salaryCurrency ?? "USD");
    const period = String(r.salaryPeriod ?? "yearly");
    const salary =
      sMin && sMax
        ? `${money(sMin, cur)} – ${money(sMax, cur)} / ${period === "yearly" ? "year" : period}`
        : sMin
          ? `From ${money(sMin, cur)} / ${period === "yearly" ? "year" : period}`
          : null;
    out.push({
      id: `jobicy-${String(r.id)}`,
      source: "Jobicy",
      title,
      company: String(r.companyName ?? "Unknown company"),
      location: String(r.jobGeo ?? "Remote"),
      remote: true,
      type: normalizeType(parseTags(r.jobType).join(" "), title),
      category: mapCategory(`${title} ${parseTags(r.jobIndustry).join(" ")}`),
      salary,
      postedAt: r.pubDate ? new Date(String(r.pubDate)).toISOString() : new Date().toISOString(),
      url,
      descriptionHtml: sanitizeHtml(String(r.jobDescription ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.jobIndustry),
    });
  }
  return out;
}

function fromRemotive(data: unknown): Job[] {
  const rows = ((data as { jobs?: unknown[] })?.jobs ?? []) as Record<string, unknown>[];
  const out: Job[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const description = stripHtml(String(r.description ?? ""));
    if (!isFresherFriendly(title, "", description)) continue;
    const url = String(r.url ?? "");
    if (!url) continue;
    out.push({
      id: `remotive-${String(r.id)}`,
      source: "Remotive",
      title,
      company: String(r.company_name ?? "Unknown company"),
      location: String(r.candidate_required_location ?? "Remote"),
      remote: true,
      type: normalizeType(String(r.job_type ?? ""), title),
      category: mapCategory(`${title} ${String(r.category ?? "")}`),
      salary: typeof r.salary === "string" && r.salary ? r.salary : null,
      postedAt: r.publication_date
        ? new Date(String(r.publication_date)).toISOString()
        : new Date().toISOString(),
      url,
      descriptionHtml: sanitizeHtml(String(r.description ?? "")),
      excerpt: description.slice(0, 180),
      tags: parseTags(r.tags),
    });
  }
  return out;
}

function cleanUrl(u: string): string {
  try {
    const parsed = new URL(u);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "").toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
}

/** Fetch + normalize + filter + dedupe all sources. Cached 1h by Next.js fetch. */
export async function fetchAllJobs(): Promise<Job[]> {
  const [arbeitnow, remoteok, remotive, jobicyP1, jobicyP2, jobicyP3, jobicyP4] =
    await Promise.allSettled([
      fetchJson("https://www.arbeitnow.com/api/job-board-api"),
      fetchJson("https://remoteok.com/api"),
      fetchJson("https://remotive.com/api/remote-jobs"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&geo=worldwide"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&industry=software-development"),
      fetchJson("https://jobicy.com/api/v2/remote-jobs?count=50&industry=design"),
    ]);

  // Jobicy pagination via cursor (first page already fetched above as P1;
  // extra pages add coverage — fetched lazily only if the first page worked)
  const jobicyPages: unknown[] = [];
  if (jobicyP1.status === "fulfilled" && jobicyP1.value) {
    jobicyPages.push(jobicyP1.value);
    let cursor = (jobicyP1.value as { nextCursor?: string }).nextCursor;
    for (let i = 0; i < 3 && cursor; i++) {
      const page = await fetchJson(
        `https://jobicy.com/api/v2/remote-jobs?count=50&cursor=${encodeURIComponent(cursor)}`
      );
      if (!page) break;
      jobicyPages.push(page);
      cursor = (page as { nextCursor?: string }).nextCursor;
    }
  }

  const jobs: Job[] = [];
  if (arbeitnow.status === "fulfilled" && arbeitnow.value) jobs.push(...fromArbeitnow(arbeitnow.value));
  if (remoteok.status === "fulfilled" && remoteok.value) jobs.push(...fromRemoteOK(remoteok.value));
  if (remotive.status === "fulfilled" && remotive.value) jobs.push(...fromRemotive(remotive.value));
  for (const p of jobicyPages) jobs.push(...fromJobicy(p));
  // The geo/industry variants are extra coverage; their rows are deduped below.
  for (const extra of [jobicyP2, jobicyP3, jobicyP4]) {
    if (extra.status === "fulfilled" && extra.value) jobs.push(...fromJobicy(extra.value));
  }

  // Dedupe by apply URL, then by title+company.
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const unique = jobs.filter((j) => {
    const u = cleanUrl(j.url);
    const t = `${j.title.toLowerCase()}|${j.company.toLowerCase()}`;
    if (seenUrl.has(u) || seenTitle.has(t)) return false;
    seenUrl.add(u);
    seenTitle.add(t);
    return true;
  });

  unique.sort((a, b) => +new Date(b.postedAt) - +new Date(a.postedAt));

  // Employer-posted jobs (approved by the admin) live in Supabase.
  try {
    const { fetchPostedJobs } = await import("./postedJobs");
    const posted = await fetchPostedJobs();
    for (const j of posted) {
      if (!seenUrl.has(cleanUrl(j.url)) && !seenTitle.has(`${j.title.toLowerCase()}|${j.company.toLowerCase()}`)) {
        unique.push(j);
      }
    }
    unique.sort((a, b) => +new Date(b.postedAt) - +new Date(a.postedAt));
  } catch {
    // posted jobs are a bonus — the API feed still works without them
  }

  return unique;
}

export async function getJobById(id: string): Promise<Job | null> {
  if (id.startsWith("posted-")) {
    try {
      const { getPostedJobById } = await import("./postedJobs");
      return await getPostedJobById(id.slice("posted-".length));
    } catch {
      return null;
    }
  }
  const jobs = await fetchAllJobs();
  return jobs.find((j) => j.id === id) ?? null;
}

/** Distinct locations present in the live feed (for the country filter). */
export function locationsOf(jobs: Job[]): string[] {
  const set = new Set<string>();
  for (const j of jobs) {
    const loc = (j.location || "").split(",")[0].trim();
    if (loc) set.add(loc);
  }
  return [...set].sort();
}
