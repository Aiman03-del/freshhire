/**
 * schema.org JobPosting JSON-LD for job detail pages (Google for Jobs).
 *
 * Only facts the listing actually has are emitted — nothing is invented:
 * - title, description, datePosted, hiringOrganization, employmentType
 *   and the canonical URL come straight from the normalized job.
 * - Remote jobs get jobLocationType "TELECOMMUTE" and no jobLocation.
 * - A real location is included only when the listing gives one; placeholder
 *   values ("Remote", "Not specified", "Worldwide") are not locations.
 * - validThrough is omitted: no source provides a real expiry date.
 * - baseSalary is omitted: the sources only give display strings
 *   ("$50,000 – $70,000 / year", raw Remotive text) with no structured
 *   currency + value to build a valid MonetaryAmount from.
 * - The salary is still shown on the page itself as plain text.
 */

import type { Job } from "./jobs";
import { SITE_URL } from "./site";

/**
 * Plain-text version of a job description for JSON-LD.
 * Some source descriptions contain HTML-escaped tags (e.g. "&lt;p&gt;"),
 * so entities are decoded BEFORE tags are stripped, and the whole pass
 * runs twice to catch double-encoded content. lib/jobs.ts's stripHtml
 * decodes entities after stripping, which leaves such tags behind.
 */
function plainText(html: string): string {
  let out = html || "";
  for (let i = 0; i < 2; i++) {
    out = out
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .replace(/<[^>]*>/g, " ");
  }
  return out.replace(/\s+/g, " ").trim();
}

const EMPLOYMENT_TYPE: Record<Job["type"], string> = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Contract: "CONTRACTOR",
  Internship: "INTERN",
  // Google's enum has no FREELANCE value; OTHER is the honest catch-all.
  Freelance: "OTHER",
};

/** Placeholder strings that are not a real place. */
function isRealLocation(loc: string): boolean {
  const l = (loc || "").trim().toLowerCase();
  return !!l && l !== "remote" && l !== "not specified" && l !== "worldwide";
}

/**
 * A real location is kept as one addressLocality string. Splitting
 * "City, Country" on the comma would mislabel places whose location has
 * no country at all (e.g. "Paris, 9th arrondissement, 75009 Paris" would
 * wrongly become country "Paris"), so the raw string is used as-is.
 */

export function buildJobPostingJsonLd(job: Job): Record<string, unknown> {
  const description =
    plainText(job.descriptionHtml) ||
    job.excerpt ||
    `${job.title} at ${job.company}`;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description,
    datePosted: job.postedAt,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
    },
    employmentType: EMPLOYMENT_TYPE[job.type],
    url: `${SITE_URL}/job/${job.id}`,
    identifier: {
      "@type": "PropertyValue",
      name: job.source,
      value: job.id,
    },
    // FreshHire links out to the original posting; applying happens there.
    directApply: false,
  };

  if (job.remote) {
    data.jobLocationType = "TELECOMMUTE";
  } else if (isRealLocation(job.location)) {
    data.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location.trim(),
      },
    };
  }

  return data;
}
