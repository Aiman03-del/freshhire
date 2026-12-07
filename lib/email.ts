import nodemailer from "nodemailer";
import type { Job } from "@/lib/jobs";
import { SITE_URL } from "@/lib/site";

// Sends FreshHire job alerts through the user's Gmail account (app password).
// Credentials live ONLY in Vercel env vars: GMAIL_USER + GMAIL_APP_PASSWORD.
export function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Email is not configured (missing GMAIL_USER / GMAIL_APP_PASSWORD).");
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function sendJobAlertEmail(to: string, jobs: Job[]): Promise<void> {
  const transporter = getTransporter();
  const lines = jobs
    .map(
      (j) =>
        `<li style="margin-bottom:12px"><b>${escapeHtml(j.title)}</b> — ${escapeHtml(j.company)} (${escapeHtml(j.location)}, ${escapeHtml(j.type)})<br><a href="${escapeHtml(j.url)}">Apply on ${escapeHtml(j.source)}</a> · <a href="${SITE_URL}/job/${escapeHtml(j.id)}">View on FreshHire</a></li>`
    )
    .join("");
  const text = jobs
    .map((j) => `- ${j.title} — ${j.company} (${j.location}, ${j.type})\n  Apply: ${j.url}`)
    .join("\n");
  await transporter.sendMail({
    from: `"FreshHire" <${process.env.GMAIL_USER}>`,
    to,
    subject: `FreshHire: ${jobs.length} new fresher-friendly job${jobs.length > 1 ? "s" : ""} for you`,
    text: `Hi,\n\nHere are new fresher-friendly jobs on FreshHire:\n\n${text}\n\nSee all jobs: ${SITE_URL}\nManage your alerts: ${SITE_URL}/alerts\n\n— FreshHire`,
    html: `<p>Hi,</p><p>Here are new fresher-friendly jobs on FreshHire:</p><ul>${lines}</ul><p><a href="${SITE_URL}">See all jobs</a> · <a href="${SITE_URL}/alerts">Manage your alerts</a></p><p>— FreshHire</p>`,
  });
}
