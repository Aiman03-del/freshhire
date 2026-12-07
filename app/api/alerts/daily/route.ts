import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { fetchAllJobs, type Job } from "@/lib/jobs";
import { sendJobAlertEmail } from "@/lib/email";

// Daily job-alert sender. Called by Vercel Cron once a day.
// Vercel sends Authorization: Bearer <CRON_SECRET> automatically when the
// CRON_SECRET env var is set — anything else is rejected.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AlertRow {
  user_id: string;
  email: string;
  keywords: string | null;
}

function matchesKeywords(job: Job, keywords: string): boolean {
  const words = keywords
    .toLowerCase()
    .split(/[\s,]+/)
    .map((w) => w.trim())
    .filter(Boolean);
  if (words.length === 0) return true;
  const hay = `${job.title} ${job.company} ${job.category} ${job.tags.join(" ")}`.toLowerCase();
  return words.some((w) => hay.includes(w));
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Supabase service key not configured" }, { status: 500 });
  }
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: alerts, error } = await admin
    .from("job_alerts")
    .select("user_id, email, keywords");
  if (error || !alerts) {
    return NextResponse.json({ error: "Could not load alerts" }, { status: 500 });
  }

  const jobs = await fetchAllJobs();
  const fresh = jobs.filter((j) => {
    const age = Date.now() - new Date(j.postedAt).getTime();
    return age >= 0 && age < 48 * 3600 * 1000; // posted in the last 48h
  });

  let sent = 0;
  const failures: string[] = [];

  for (const row of alerts as AlertRow[]) {
    const matched = fresh.filter((j) => matchesKeywords(j, row.keywords ?? ""));
    if (matched.length === 0) continue;

    // Skip jobs this user was already emailed about.
    const { data: already } = await admin
      .from("alert_sent")
      .select("job_id")
      .eq("user_id", row.user_id)
      .in(
        "job_id",
        matched.map((j) => j.id)
      );
    const sentIds = new Set((already ?? []).map((r: { job_id: string }) => r.job_id));
    const toSend = matched.filter((j) => !sentIds.has(j.id)).slice(0, 5);
    if (toSend.length === 0) continue;

    try {
      await sendJobAlertEmail(row.email, toSend);
      await admin.from("alert_sent").upsert(
        toSend.map((j) => ({ user_id: row.user_id, job_id: j.id })),
        { onConflict: "user_id,job_id" }
      );
      sent += 1;
    } catch (e) {
      failures.push(`${row.email}: ${e instanceof Error ? e.message : "send failed"}`);
    }
  }

  return NextResponse.json({ ok: true, subscribers: alerts.length, emailsSent: sent, failures });
}
