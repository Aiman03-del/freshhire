import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isSafeHttpUrl } from "@/lib/jobs";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { verifyTurnstile } from "@/lib/turnstile";

// Employer job posts go through here instead of a direct Supabase insert,
// so the server can enforce: login, rate limits, Turnstile, http(s)-only
// links (M1 — client-side type="url" is not enforcement), length limits
// (L4), and status='pending' (no self-approval, M4).
export const dynamic = "force-dynamic";

async function getUser(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Service role is not configured.");
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

const TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Log in to post a job." }, { status: 401 });
  const ip = clientIp(req);
  if (
    !rateLimit(`postjob:user:${user.id}`, 5, 3600_000) ||
    !rateLimit(`postjob:ip:${ip}`, 15, 3600_000)
  ) {
    return NextResponse.json({ error: "Too many job posts. Try again later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const companyName = str(body.company_name);
  const title = str(body.title);
  const location = str(body.location) || "Remote";
  const remote = body.remote === true;
  const type = str(body.type);
  const category = str(body.category) || "Other";
  const salary = str(body.salary) || null;
  const description = str(body.description);
  const applyUrl = str(body.apply_url) || null;
  const applyEmail = str(body.apply_email) || null;
  const companyWebsite = str(body.company_website) || null;
  const companyGithub = str(body.company_github) || null;
  const companyLinkedin = str(body.company_linkedin) || null;

  if (!companyName || !title || !description) {
    return NextResponse.json({ error: "Company, title and description are required." }, { status: 400 });
  }
  if (
    companyName.length > 200 || title.length > 200 || location.length > 200 ||
    category.length > 100 || (salary && salary.length > 100) || description.length > 5000
  ) {
    return NextResponse.json({ error: "One of the fields is too long." }, { status: 400 });
  }
  if (!TYPES.includes(type)) {
    return NextResponse.json({ error: "Job type is not valid." }, { status: 400 });
  }
  if (!applyUrl && !applyEmail) {
    return NextResponse.json({ error: "Give an apply link or an apply email." }, { status: 400 });
  }
  // Links must be real http(s) URLs — javascript: / data: links are a
  // stored-XSS vector when rendered as anchors (M1).
  for (const [label, u] of [
    ["Apply link", applyUrl],
    ["Company website", companyWebsite],
    ["Company GitHub", companyGithub],
    ["Company LinkedIn", companyLinkedin],
  ] as const) {
    if (u && (!isSafeHttpUrl(u) || u.length > 2048)) {
      return NextResponse.json({ error: `${label} must start with http:// or https://` }, { status: 400 });
    }
  }
  if (applyEmail && (!EMAIL_RE.test(applyEmail) || applyEmail.length > 254)) {
    return NextResponse.json({ error: "Apply email is not valid." }, { status: 400 });
  }

  const captcha = await verifyTurnstile(
    typeof body.captchaToken === "string" ? body.captchaToken : null,
    ip
  );
  if (!captcha.ok) {
    return NextResponse.json({ error: "Captcha check failed. Try again." }, { status: 400 });
  }

  const admin = serviceClient();
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      user_id: user.id,
      role: "employer",
      company_name: companyName,
      company_website: companyWebsite,
      company_github: companyGithub,
      company_linkedin: companyLinkedin,
    },
    { onConflict: "user_id" }
  );
  if (profileError) {
    return NextResponse.json({ error: "Could not save your company details." }, { status: 500 });
  }
  const { error: jobError } = await admin.from("posted_jobs").insert({
    user_id: user.id,
    title,
    company: companyName,
    location,
    remote,
    type,
    category,
    salary,
    description,
    apply_url: applyUrl,
    apply_email: applyEmail,
    status: "pending",
  });
  if (jobError) {
    return NextResponse.json({ error: "Could not submit your job. Try again." }, { status: 500 });
  }
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
