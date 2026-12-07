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
  const html = `<p>Hi,</p><p><b>${escapeHtml(app.applicantName)}</b> (<a href="mailto:${escapeHtml(app.applicantEmail)}">${escapeHtml(app.applicantEmail)}</a>) applied for "<b>${escapeHtml(app.jobTitle)}</b>" at ${escapeHtml(app.company)} on FreshHire (Easy Apply).</p>${app.message ? `<p>Message from the applicant:</p><blockquote>${escapeHtml(app.message)}</blockquote>` : ""}<p>${app.cvUrl ? `CV: <a href="${escapeHtml(app.cvUrl)}">View CV</a>` : "No CV attached."}</p><p><a href="${escapeHtml(app.jobUrl)}">View the job on FreshHire</a></p><p>— FreshHire</p>`;
  await transporter.sendMail({
    from: `"FreshHire" <${process.env.GMAIL_USER}>`,
    to,
    replyTo: app.applicantEmail,
    subject: `FreshHire Easy Apply: ${app.applicantName} applied for ${app.jobTitle} at ${app.company}`,
    text,
    html,
  });
}
