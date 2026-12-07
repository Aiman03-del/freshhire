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
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

// Easy Apply: a job seeker applied on FreshHire itself. The employer gets
// the application by email (reply-to is the applicant) and can also see it
// in /admin.
export async function sendApplicationEmail(
  to: string,
  app: {
    jobTitle: string;
    company: string;
    applicantName: string;
    applicantEmail: string;
    cvUrl: string | null;
    message: string | null;
    jobUrl: string;
  }
): Promise<void> {
  const transporter = getTransporter();
  const text = `Hi,\n\n${app.applicantName} (${app.applicantEmail}) applied for "${app.jobTitle}" at ${app.company} on FreshHire (Easy Apply).\n\n${app.message ? `Message from the applicant:\n${app.message}\n\n` : ""}${app.cvUrl ? `CV: ${app.cvUrl}\n` : "No CV attached.\n"}\nView the job: ${app.jobUrl}\n\n— FreshHire`;
  const html = `<div style="background:#f6f8f7;padding:24px 0;font-family:Arial,Helvetica,sans-serif;">
  <table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
    <tr><td style="background:#047857;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
      <div style="font-size:20px;font-weight:700;">FreshHire</div>
      <div style="font-size:14px;opacity:.9;">New Easy Apply application</div>
    </td></tr>
    <tr><td style="padding:24px;">
      <p style="margin:0 0 4px;font-size:16px;color:#0f172a;"><b>${escapeHtml(app.applicantName)}</b> applied for</p>
      <p style="margin:0 0 16px;font-size:19px;font-weight:700;color:#0f172a;">${escapeHtml(app.jobTitle)} at ${escapeHtml(app.company)}</p>
      <table cellpadding="0" cellspacing="0" style="width:100%;margin-bottom:16px;">
        <tr><td style="padding:6px 0;font-size:14px;color:#475569;width:90px;">Email</td><td style="padding:6px 0;font-size:14px;color:#0f172a;"><a href="mailto:${escapeHtml(app.applicantEmail)}" style="color:#047857;">${escapeHtml(app.applicantEmail)}</a></td></tr>
        <tr><td style="padding:6px 0;font-size:14px;color:#475569;">Job</td><td style="padding:6px 0;font-size:14px;color:#0f172a;"><a href="${escapeHtml(app.jobUrl)}" style="color:#047857;">View on FreshHire</a></td></tr>
      </table>
      ${app.message ? `<div style="background:#f6f8f7;border-left:3px solid #047857;padding:12px 14px;border-radius:0 8px 8px 0;margin:0 0 20px;font-size:14px;color:#0f172a;">${escapeHtml(app.message)}</div>` : ""}
      ${app.cvUrl ? `<a href="${escapeHtml(app.cvUrl)}" style="display:inline-block;background:#047857;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 20px;border-radius:8px;">View CV</a>` : `<p style="font-size:14px;color:#475569;">No CV attached.</p>`}
    </td></tr>
    <tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">Replying to this email replies to the applicant. Sent by FreshHire — <a href="${SITE_URL}" style="color:#047857;">freshhirehub.vercel.app</a></td></tr>
  </table>
</div>`;
  await transporter.sendMail({
    from: `"FreshHire" <${process.env.GMAIL_USER}>`,
    to,
    replyTo: app.applicantEmail,
    subject: `FreshHire Easy Apply: ${app.applicantName} applied for ${app.jobTitle} at ${app.company}`,
    text,
    html,
  });
}
