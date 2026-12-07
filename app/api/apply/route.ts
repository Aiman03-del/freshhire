import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { sendApplicationEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/site";

// Easy Apply: job seekers apply on FreshHire itself for jobs that have no
// external apply link (apply_email only). The application is stored in the
// `applications` table and emailed to the employer.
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

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Log in to apply." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as {
    posted_job_id?: string;
    name?: string;
    email?: string;
    cv_url?: string | null;
    message?: string | null;
  } | null;
  if (!body) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const jobId = body.posted_job_id?.trim();
  const name = body?.name?.trim();
  const email = body?.email?.trim();
  if (!jobId || !name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Name and a valid email are required." }, { status: 400 });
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
    cv_url: body.cv_url?.trim() || null,
    message: body.message?.trim() || null,
  });
  if (insErr) return NextResponse.json({ error: "Could not send your application. Try again." }, { status: 500 });
  let emailSent = true;
  try {
    await sendApplicationEmail(job.apply_email, {
      jobTitle: job.title,
      company: job.company,
      applicantName: name,
      applicantEmail: email,
      cvUrl: body.cv_url?.trim() || null,
      message: body.message?.trim() || null,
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
