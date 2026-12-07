import type { Metadata } from "next";
import { SITE_URL, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service — FreshHire",
  description:
    "FreshHire's terms of service: what the site does, the rules for accounts, job posting and applications, and what it does not guarantee.",
  alternates: { canonical: SITE_URL + "/terms" },
  openGraph: {
    title: "Terms of Service — FreshHire",
    description:
      "What FreshHire does, the rules for accounts, job posting and applications, and what it does not guarantee.",
    url: SITE_URL + "/terms",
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
    title: "Terms of Service — FreshHire",
    description:
      "What FreshHire does, the rules for accounts, job posting and applications, and what it does not guarantee.",
    images: ["/og.png"],
  },
};

export default function TermsPage() {
  return (
    <div className="container page">
      <h1>Terms of Service</h1>
      <p>Last updated: 7 December 2026</p>
      <p>
        By using FreshHire, you agree to these terms. If you do not agree,
        please do not use the site.
      </p>

      <h2>What FreshHire is</h2>
      <p>
        FreshHire is a free job board that lists fresher-friendly jobs —
        junior roles and internships, worldwide. Most listings are
        aggregated from public job boards (Arbeitnow, RemoteOK, Jobicy and
        Remotive) and refreshed regularly. Every aggregated listing links to
        the original posting, and you always apply on the source site.
        Employers can also post jobs directly on FreshHire, and those jobs
        are published only after an administrator approves them.
      </p>

      <h2>Accounts</h2>
      <p>
        Anyone can browse jobs without an account. You need an account to
        save jobs, set up job alerts, post a job, or apply through Easy
        Apply. You can sign up with an email address and password, or with
        your Google account. You are responsible for keeping your account
        details safe and for anything done with your account. Do not share
        your password, and do not create an account for someone else or
        pretend to be someone else.
      </p>

      <h2>Posting a job</h2>
      <p>
        If you post a job, it is not published immediately. Every job is
        reviewed by an administrator first, and we may edit, reject, or
        remove a posting that is misleading, incomplete, spam, or not a real
        job. Post only real jobs, with honest descriptions, and only if you
        are allowed to hire for them. You are responsible for what you post.
      </p>

      <h2>Applying for a job</h2>
      <p>
        Some jobs posted directly on FreshHire offer &ldquo;Easy Apply&rdquo;.
        When you apply this way, the details you submit are stored on
        FreshHire and shared with the employer who posted the job, so they
        can review your application. Apply only to jobs you are genuinely
        interested in, and give honest, accurate information. Do not submit
        false details or someone else&apos;s information.
      </p>

      <h2>What FreshHire is not</h2>
      <ul>
        <li>
          FreshHire is not an employer, a recruiter, or a hiring agency.
        </li>
        <li>
          FreshHire does not hire anyone and does not take part in any
          hiring decision.
        </li>
        <li>
          FreshHire does not guarantee that any listed job is still open,
          that you will get an interview, or that you will get a job.
        </li>
      </ul>

      <h2>Accuracy of listings</h2>
      <p>
        Aggregated listings come from third parties, and a job may be
        filled, closed, or changed on the source site before FreshHire
        refreshes. Always check the details on the original posting before
        applying. FreshHire is not responsible for the accuracy of a
        listing, or for anything that happens between you and the employer.
        The same applies to jobs posted directly on FreshHire — the employer
        is responsible for the accuracy of their own posting.
      </p>

      <h2>Third-party sites</h2>
      <p>
        FreshHire links to other websites — the job boards it aggregates
        from, and the employers&apos; own sites. FreshHire does not control
        those sites and is not responsible for their content, their terms,
        or their privacy practices.
      </p>

      <h2>Using the site</h2>
      <p>
        Use FreshHire lawfully and fairly. Do not try to disrupt the site,
        scrape it in a way that harms it, post misleading or false
        information, or use it to mislead other people. We may suspend or
        delete an account, or remove content, that breaks these terms.
      </p>

      <h2>The service is provided &ldquo;as is&rdquo;</h2>
      <p>
        FreshHire is provided as it is, without warranties of any kind. We
        work to keep it accurate and available, but we do not promise that
        it will always be error-free or uninterrupted.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        These terms may change from time to time. The new version will be
        posted here with a new &ldquo;Last updated&rdquo; date. Questions?
        Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </div>
  );
}
