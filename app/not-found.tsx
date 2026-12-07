import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Page not found — FreshHire",
  description:
    "This page does not exist on FreshHire. Search fresher-friendly junior jobs and internships, or read the blog for first-job advice.",
  alternates: { canonical: SITE_URL + "/" },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="container page not-found">
      <p className="not-found-code">404</p>
      <h1>This page doesn&rsquo;t exist</h1>
      <p>
        The link may be broken, or the page may have been moved. Try searching
        for a job instead — every listing on FreshHire is fresher-friendly.
      </p>
      <form className="search-bar not-found-search" action="/" method="get">
        <input
          type="search"
          name="q"
          placeholder="Search junior jobs, e.g. frontend developer"
          aria-label="Search jobs"
        />
        <button type="submit" className="btn btn-primary">
          <Search size={16} />
          <span className="search-btn-label">Search</span>
        </button>
      </form>
      <div className="not-found-links">
        <Link href="/" className="btn btn-primary">
          Browse all jobs
        </Link>
        <Link href="/blog" className="btn btn-outline">
          Read the blog
        </Link>
      </div>
    </div>
  );
}
