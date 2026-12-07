import type { Metadata } from "next";
import Link from "next/link";
import { ARTICLES } from "@/data/articles";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog — FreshHire",
  description:
    "Practical advice for freshers: how to write a CV with no experience, prepare for your first interview, find remote jobs, and apply when every listing asks for experience.",
  alternates: { canonical: SITE_URL + "/blog" },
  openGraph: {
    title: "Blog — FreshHire",
    description:
      "Practical advice for freshers: CVs, interviews, remote jobs and applying without experience.",
    url: SITE_URL + "/blog",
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
    title: "Blog — FreshHire",
    description:
      "Practical advice for freshers: CVs, interviews, remote jobs and applying without experience.",
    images: ["/og.png"],
  },
};

export default function BlogPage() {
  return (
    <div className="container page">
      <h1>FreshHire Blog</h1>
      <p>
        Short, practical guides for people looking for their first job — no
        fluff, no promises, just what actually helps.
      </p>

      <div className="blog-list">
        {ARTICLES.map((a) => (
          <Link key={a.slug} href={`/blog/${a.slug}`} className="article-card">
            <div className="article-meta">
              {a.dateLabel} · {a.readMinutes} min read
            </div>
            <h2>{a.title}</h2>
            <p>{a.description}</p>
            <span className="article-read-more">Read the guide →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
