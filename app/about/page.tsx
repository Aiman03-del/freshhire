import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About — FreshHire",
  description:
    "FreshHire is a job board only for freshers: junior remote jobs and internships, worldwide. Learn why it exists and where the jobs come from.",
  alternates: { canonical: SITE_URL + "/about" },
  openGraph: {
    title: "About — FreshHire",
    description:
      "FreshHire is a job board only for freshers: junior remote jobs and internships, worldwide.",
    url: SITE_URL + "/about",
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
    title: "About — FreshHire",
    description:
      "FreshHire is a job board only for freshers: junior remote jobs and internships, worldwide.",
    images: ["/og.png"],
  },
};

export default function AboutPage() {
  return (
    <div className="container page">
      <h1>About FreshHire</h1>
      <p>
        FreshHire is a job board with one rule: <strong>only fresher-friendly
        jobs</strong>. Every listing is a junior role, an internship, or an
        entry-level position. You will not find &ldquo;5+ years of experience
        required&rdquo; here.
      </p>

      <h2>Why it exists</h2>
      <p>
        The big job sites are built for experienced candidates. A fresher
        searching LinkedIn or Indeed has to wade through senior roles, and most
        filters cannot say &ldquo;no experience needed&rdquo;. FreshHire flips that:
        the whole board is filtered for people who are just starting out.
      </p>

      <h2>What counts as fresher-friendly?</h2>
      <ul>
        <li>Junior, intern, internship, entry-level, graduate or trainee roles</li>
        <li>Remote and on-site jobs, worldwide — including Bangladesh</li>
        <li>Anything asking for senior level, or 3+ years of experience, is left out</li>
      </ul>

      <h2>Where the jobs come from</h2>
      <p>
        Listings are aggregated from free public job boards — Arbeitnow,
        RemoteOK, Jobicy, Remotive, The Muse and Himalayas — and refreshed
        every 5 minutes. Every job links
        to its original posting, and you always apply on the source site.
        FreshHire never charges job seekers, and it never reposts a job as its own.
      </p>

      <h2>Who runs it</h2>
      <p>
        FreshHire is a small independent project by Aiman Uddin Siam, a web
        developer from Bangladesh. Questions or a job to report? See the{" "}
        <a href="/contact">contact page</a>.
      </p>
    </div>
  );
}
