import type { Metadata } from "next";
import { SITE_URL, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy — FreshHire",
  description:
    "FreshHire's privacy policy: what data the site collects, how accounts, profiles, saved jobs, alerts and applications work, and how to contact us.",
  alternates: { canonical: SITE_URL + "/privacy" },
  openGraph: {
    title: "Privacy Policy — FreshHire",
    description:
      "What data FreshHire collects, how accounts, profiles, saved jobs, alerts and applications work, and how to contact us.",
    url: SITE_URL + "/privacy",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "FreshHire — Your first job starts here.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy — FreshHire",
    description:
      "What data FreshHire collects, how accounts, profiles, saved jobs, alerts and applications work, and how to contact us.",
    images: ["/og.png"],
  },
};

export default function PrivacyPage() {
  return (
    <div className="container page">
      <h1>Privacy Policy</h1>
      <p>Last updated: 7 December 2026</p>
      <p>
        FreshHire is a job board that lists fresher-friendly jobs — junior
        roles and internships, worldwide. This policy explains what data the
        site collects, how it is used, and what choices you have.
      </p>

      <h2>Accounts</h2>
      <p>
        You can browse jobs without an account, but saving jobs, setting up
        job alerts, posting a job, or applying through Easy Apply requires
        one. You can sign up with an email address and password, or with
        your Google account. Sign-in is handled by Supabase, which stores
        your email address and a securely hashed password (never a plain-text
        password). If you sign in with Google, Google shares your name and
        email address with us; your Google password is never shared with
        FreshHire.
      </p>

      <h2>Your profile</h2>
      <p>
        On your profile you can add a display name, headline, bio, skills,
        location, profile photo, and a CV. Your profile photo and CV are
        stored with Cloudinary, a third-party file-storage service. Your
        profile is visible only to you and to FreshHire&apos;s administrators
        — it is not shown publicly to other visitors. You can edit or delete
        any of it at any time from your profile page.
      </p>

      <h2>Saved jobs and job alerts</h2>
      <p>
        Jobs you save are stored in your account so you can find them again
        later. If you set up a job alert, we store the criteria you chose
        and send matching new jobs to your email address. You can turn off
        any alert or delete your saved jobs at any time.
      </p>

      <h2>Job applications</h2>
      <p>
        Some jobs posted directly on FreshHire offer &ldquo;Easy Apply&rdquo;.
        When you apply this way, the details you submit are stored in your
        account and shared with the employer who posted the job, so they can
        review your application. The employer can view applications for their
        own jobs only, and FreshHire&apos;s administrators can view
        applications to check them. For jobs aggregated from other job
        boards, you apply on the original site instead — see &ldquo;Job
        listings and third-party sites&rdquo; below.
      </p>

      <h2>Emails we send</h2>
      <p>
        We send emails only for things you asked for or that relate to your
        account: job-alert emails, emails to employers when someone applies
        to their job, and account emails such as sign-up confirmation. We
        send them through Gmail&apos;s email service. We do not sell your
        email address, and we do not add it to any marketing list.
      </p>

      <h2>Analytics</h2>
      <p>
        FreshHire uses Google Analytics to understand how the site is used.
        Google Analytics sets cookies in your browser and records
        information such as the pages you visit, how long you stay, your
        approximate location (country and city), and the device and browser
        you use. This data is aggregated — it is not used to identify you
        personally.
      </p>

      <h2>Cookies</h2>
      <p>
        FreshHire sets cookies for two purposes: to keep you signed in, and
        for Google Analytics. You can block or delete cookies in your browser
        settings; the site will still work, but you will be signed out and
        your visit will not be counted in the analytics.
      </p>

      <h2>Job listings and third-party sites</h2>
      <p>
        Most job listings are aggregated from public job boards — Arbeitnow,
        RemoteOK, Jobicy and Remotive — and every listing links to the
        original posting. FreshHire does not own those listings. When you
        click &ldquo;Apply&rdquo; on one of them, you leave FreshHire and go
        to the source site, which has its own privacy policy. FreshHire is
        not responsible for how those sites handle your data. Jobs posted
        directly on FreshHire by employers are labelled as such and are
        published only after an administrator approves them.
      </p>

      <h2>What we do not do</h2>
      <ul>
        <li>FreshHire does not sell or share your personal data with advertisers.</li>
        <li>
          FreshHire does not share your profile, saved jobs, or alerts with
          other users.
        </li>
        <li>
          FreshHire does not use your data for anything other than running
          the site and the features described above.
        </li>
      </ul>

      <h2>Deleting your data</h2>
      <p>
        You can delete your saved jobs, alerts, and profile information
        from your account at any time. If you want your account deleted
        entirely, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and we will
        delete it.
      </p>

      <h2>Contacting us</h2>
      <p>
        If you email us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, we use your
        email address only to reply to you. We do not add it to any list or
        share it with anyone.
      </p>

      <h2>Children</h2>
      <p>
        FreshHire is a job board for people looking for work. It is not
        directed at children under 13, and we do not knowingly collect data
        from children.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If this policy changes, the new version will be posted here with a
        new &ldquo;Last updated&rdquo; date. Questions? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </div>
  );
}
