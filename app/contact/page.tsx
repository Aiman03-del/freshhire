import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact — FreshHire",
  description:
    "Contact FreshHire — report a job, suggest a source, or ask a question.",
  alternates: { canonical: SITE_URL + "/contact" },
  openGraph: {
    title: "Contact — FreshHire",
    description:
      "Contact FreshHire — report a job, suggest a source, or ask a question.",
    url: SITE_URL + "/contact",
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
    title: "Contact — FreshHire",
    description:
      "Contact FreshHire — report a job, suggest a source, or ask a question.",
    images: ["/og.png"],
  },
};

export default function ContactPage() {
  return (
    <div className="container page">
      <h1>Contact</h1>
      <p>
        Found a job that should not be on a freshers board? Want to suggest a
        job source, or just ask a question? Write to us — every message is read.
      </p>
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`} className="btn btn-primary">
          <Mail size={16} /> {CONTACT_EMAIL}
        </a>
      </p>
      <h2>What to include</h2>
      <ul>
        <li>To report a job: the job title and its FreshHire link</li>
        <li>To suggest a source: the job board name and its website</li>
        <li>For anything else: a short description of the question</li>
      </ul>
      <p>
        FreshHire does not take job postings by email and does not charge job
        seekers. Listings come from public job boards and always link to the
        original posting.
      </p>
    </div>
  );
}
