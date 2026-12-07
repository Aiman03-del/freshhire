import type { Metadata } from "next";
import { SITE_URL, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service — FreshHire",
  description:
    "FreshHire's terms of service: what the site does, what it does not guarantee, and the rules for using it.",
  alternates: { canonical: SITE_URL + "/terms" },
  openGraph: {
    title: "Terms of Service — FreshHire",
    description:
      "What FreshHire does, what it does not guarantee, and the rules for using it.",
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
      "What FreshHire does, what it does not guarantee, and the rules for using it.",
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
        FreshHire is a job board that lists fresher-friendly jobs — junior
        roles and internships, worldwide. Listings are aggregated from public
        job boards (Arbeitnow, RemoteOK, Jobicy and Remotive) and refreshed
        regularly. Every listing links to the original posting, and you always
        apply on the source site. FreshHire is free for job seekers and has
        no user accounts.
      </p>

      <h2>What FreshHire is not</h2>
      <ul>
        <li>
          FreshHire is not an employer, a recruiter, or a hiring agency.
        </li>
        <li>
          FreshHire does not post jobs of its own, does not hire anyone, and
          does not take part in any hiring decision.
        </li>
        <li>
          FreshHire does not guarantee that any listed job is still open,
          that you will get an interview, or that you will get a job.
        </li>
      </ul>

      <h2>Accuracy of listings</h2>
      <p>
        Listings come from third parties, and a job may be filled, closed,
        or changed on the source site before FreshHire refreshes. Always
        check the details on the original posting before applying.
        FreshHire is not responsible for the accuracy of a listing, or for
        anything that happens between you and the employer.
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
        scrape it in a way that harms it, or use it to mislead other people.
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
