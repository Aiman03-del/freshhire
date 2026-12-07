import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { sendApplicationEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/site";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { verifyTurnstile } from "@/lib/turnstile";
import { isLegacyCloudinaryCv, isStorageCvPath, storageCvOwner } from "@/lib/cvStore";
import { cvEmailViewUrl } from "@/lib/cvToken";

// Easy Apply: job seekers apply on FreshHire itself for jobs that have no
// external apply link (apply_email only). The application is stored in the
// `applications` table and emailed to the employer.
export const dynamic = "force-dynamic";

// A CV may only be the PDF the applicant uploaded on FreshHire itself.
// Two forms exist: new Supabase Storage paths ("cvs/<userId>/<uuid>.pdf",
// viewed through /api/cv) and legacy Cloudinary URLs (pre-Dec-7; those
// PDFs can no longer be viewed, but already-stored applications keep
// their value). Anything else — javascript:, data:, another host — is a
// stored-XSS / phishing vector when the employer clicks "View CV".
// A storage path must belong to the applicant (folder == their user id).
function validCvUrl(raw: string | null | undefined, userId: string): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (isStorageCvPath(value)) {
    return storageCvOwner(value) === userId ? value : "__invalid__";
  }
  if (isLegacyCloudinaryCv(value)) return value;
  return "__invalid__";
}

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

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Log in to apply." }, { status: 401 });
  const ip = clientIp(req);
  if (
    !rateLimit(`apply:user:${user.id}`, 10, 3600_000) ||
    !rateLimit(`apply:ip:${ip}`, 30, 3600_000)
  ) {
    return NextResponse.json({ error: "Too many applications. Try again later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as {
    posted_job_id?: string;
    name?: string;
    email?: string;
    cv_url?: string | null;
    message?: string | null;
    captchaToken?: string | null;
  } | null;
  if (!body) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const jobId = body.posted_job_id?.trim();
  const name = body?.name?.trim();
  const email = body?.email?.trim();
  if (!jobId || !name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Name and a valid email are required." }, { status: 400 });
  }
  if (name.length > 100 || email.length > 254) {
    return NextResponse.json({ error: "Name or email is too long." }, { status: 400 });
  }
  const message = body.message?.trim() || null;
  if (message && message.length > 2000) {
    return NextResponse.json({ error: "Message is too long (max 2000 characters)." }, { status: 400 });
  }
  const cvUrl = validCvUrl(body.cv_url, user.id);
  if (cvUrl === "__invalid__") {
    return NextResponse.json({ error: "CV link is not valid." }, { status: 400 });
  }
  if (cvUrl && cvUrl.length > 2048) {
    return NextResponse.json({ error: "CV link is too long." }, { status: 400 });
  }
  const captcha = await verifyTurnstile(body.captchaToken, ip);
  if (!captcha.ok) {
    return NextResponse.json({ error: "Captcha check failed. Try again." }, { status: 400 });
  }
  const admin = serviceClient();
  const { data: job, error: jobErr } = await admin
    .from("posted_jobs")
    .select("id, title, company, status, apply_url, apply_email")
    .eq("id", jobId)
    .maybeSingle();
  if (jobErr || !job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  if (job.status !== "approved") return NextResponse.json({ error: "This job is not open." }, { status: 400 });
  if (job.apply_url) {
    return NextResponse.json({ error: "This job takes applications on an external site." }, { status: 400 });
  }
  if (!job.apply_email) return NextResponse.json({ error: "This job has no way to apply." }, { status: 400 });
  const { data: existing } = await admin
    .from("applications")
    .select("id")
    .eq("posted_job_id", jobId)
    .eq("applicant_id", user.id)
    .maybeSingle();
  if (existing) return NextResponse.json({ error: "You already applied for this job." }, { status: 409 });
  const { error: insErr } = await admin.from("applications").insert({
    posted_job_id: jobId,
    applicant_id: user.id,
    applicant_name: name,
    applicant_email: email,
    cv_url: cvUrl,
    message,
  });
  if (insErr) return NextResponse.json({ error: "Could not send your application. Try again." }, { status: 500 });
  let emailSent = true;
  try {
    // The employer gets a short-lived signed in-app link for Storage CVs
    // (the stored value is a storage path, not a URL). Legacy Cloudinary
    // links go through unchanged — they 401, the applicant must re-upload.
    const emailCvUrl = cvUrl && isStorageCvPath(cvUrl) ? cvEmailViewUrl(cvUrl) : cvUrl;
    await sendApplicationEmail(job.apply_email, {
      jobTitle: job.title,
      company: job.company,
      applicantName: name,
      applicantEmail: email,
      cvUrl: emailCvUrl,
      message,
      jobUrl: `${SITE_URL}/job/posted-${jobId}`,
    });
  } catch {
    emailSent = false;
  }
  return NextResponse.json({ ok: true, emailSent });
}

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`apply-get:user:${user.id}`, 120, 3600_000)) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }
  const jobId = new URL(req.url).searchParams.get("job")?.trim();
  if (!jobId) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const admin = serviceClient();
  const { data: job } = await admin.from("posted_jobs").select("id, user_id").eq("id", jobId).maybeSingle();
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  const isOwner = job.user_id === user.id;
  const isAdmin = user.email === process.env.ADMIN_EMAIL;
  const { data: mine } = await admin
    .from("applications")
    .select("id")
    .eq("posted_job_id", jobId)
    .eq("applicant_id", user.id)
    .maybeSingle();
  const applied = Boolean(mine);
  if (isOwner || isAdmin) {
    const { data } = await admin
      .from("applications")
      .select("id, applicant_name, applicant_email, cv_url, message, created_at")
      .eq("posted_job_id", jobId)
      .order("created_at", { ascending: false });
    return NextResponse.json({ applied, applications: data ?? [] });
  }
  return NextResponse.json({ applied });
}
