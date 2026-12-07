import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Clock, ExternalLink, MapPin, Wallet } from "lucide-react";
import JobCard from "@/components/JobCard";
import SaveJobButton from "@/components/SaveJobButton";
import ApplyForm from "@/components/ApplyForm";
import ShareButtons from "@/components/ShareButtons";
import { fetchAllJobs, getJobById, isSafeHttpUrl, sanitizeHtml, timeAgo } from "@/lib/jobs";
import { buildJobPostingJsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const job = await getJobById(params.id);
  if (!job) return { title: "Job not found — FreshHire" };
  const title = `${job.title} at ${job.company} — FreshHire`;
  const description = `${job.title} at ${job.company} (${job.location}, ${job.type}). Fresher-friendly junior job, worldwide. Apply on the original posting.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/job/${job.id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/job/${job.id}`,
      type: "article",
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
      title,
      description,
      images: ["/og.png"],
    },
  };
}

// Show the destination's own name instead of a generic word:
// "micro1.ai" instead of "Website", "user/repo" instead of "GitHub".
function siteLabel(raw: string, fallback: string): string {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    const path = u.pathname.replace(/^\/+|\/+$/g, "");
    if (u.hostname.includes("github.com") || u.hostname.includes("linkedin.com")) {
      return path || fallback;
    }
    return host || fallback;
  } catch {
    return fallback;
  }
}

export default async function JobDetailPage({ params }: { params: { id: string } }) {
  const job = await getJobById(params.id);
  if (!job) notFound();

  const all = await fetchAllJobs();
  const more = all
    .filter((j) => j.id !== job.id && (j.category === job.category || j.type === job.type))
    .slice(0, 4);

  // schema.org JobPosting JSON-LD (Google for Jobs). The "<" escape keeps a
  // "</script>" inside a job description from breaking out of the tag.
  const jsonLd = JSON.stringify(buildJobPostingJsonLd(job)).replace(/</g, "\\u003c");

  return (
    <div className="container job-detail">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Link href="/" className="back-link">
        <ArrowLeft size={15} /> Back to all jobs
      </Link>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <span className="badge-fresher">Fresher Friendly</span>
        {job.remote && <span className="badge-remote">Remote</span>}
        <span className="tag">{job.category}</span>
      </div>

      <h1>{job.title}</h1>
      <div className="detail-company">{job.company}</div>

      <div className="job-meta" style={{ marginTop: 14 }}>
        <span>
          <MapPin size={14} /> {job.location}
        </span>
        <span>
          <Building2 size={14} /> {job.type}
        </span>
        <span>
          <Clock size={14} /> Posted {timeAgo(job.postedAt)}
        </span>
        <span>via {job.source}</span>
      </div>

      {job.salary && (
        <div className="job-salary">
          <Wallet size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          {job.salary}
        </div>
      )}

      <div className="detail-actions">
        {/* External apply: the button names where the application happens.
            Email-only jobs use Easy Apply (a modal) instead of a mail link.
            The apply URL is only rendered when it is a real http(s) link —
            a javascript: URL must never become a clickable anchor (M1). */}
        {job.url.startsWith("mailto:") && job.id.startsWith("posted-") ? (
          <ApplyForm
            postedJobId={job.id.replace(/^posted-/, "")}
            jobTitle={job.title}
            company={job.company}
          />
        ) : isSafeHttpUrl(job.url) ? (
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            {job.source === "FreshHire" ? `Apply on ${job.company}` : `Apply on ${job.source}`}{" "}
            <ExternalLink size={16} />
          </a>
        ) : null}
        <Link href="/" className="btn btn-outline">
          Browse more jobs
        </Link>
        <SaveJobButton job={{ id: job.id, title: job.title, company: job.company, url: job.url }} />
      </div>

      {job.companyLinks &&
        (job.companyLinks.website || job.companyLinks.github || job.companyLinks.linkedin) && (
          <div className="company-links">
            <span>About {job.company}:</span>
            {job.companyLinks.website && isSafeHttpUrl(job.companyLinks.website) && (
              <a href={job.companyLinks.website} target="_blank" rel="noopener noreferrer">
                {siteLabel(job.companyLinks.website, "Website")}
              </a>
            )}
            {job.companyLinks.github && isSafeHttpUrl(job.companyLinks.github) && (
              <a href={job.companyLinks.github} target="_blank" rel="noopener noreferrer">
                {siteLabel(job.companyLinks.github, "GitHub")}
              </a>
            )}
            {job.companyLinks.linkedin && isSafeHttpUrl(job.companyLinks.linkedin) && (
              <a href={job.companyLinks.linkedin} target="_blank" rel="noopener noreferrer">
                {siteLabel(job.companyLinks.linkedin, "LinkedIn")}
              </a>
            )}
          </div>
        )}

      <ShareButtons title={`${job.title} at ${job.company}`} url={`${SITE_URL}/job/${job.id}`} />

      <div className="detail-box">
        <h2>About this job</h2>
        {job.descriptionHtml ? (
          <div
            className="job-description"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(job.descriptionHtml) }}
          />
        ) : (
          <p className="job-description">{job.excerpt}</p>
        )}
        <p className="source-note">
          This description comes from the original posting on {job.source}. Job
          details may change on the source site — always check the original
          posting before applying.
        </p>
      </div>

      {job.tags.length > 0 && (
        <div className="job-tags" style={{ marginTop: 16 }}>
          {job.tags.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      )}

      {more.length > 0 && (
        <>
          <h2 style={{ margin: "36px 0 4px", fontSize: 20 }}>More fresher-friendly jobs</h2>
          <div className="job-list">
            {more.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
