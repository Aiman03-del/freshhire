import Link from "next/link";
import { Building2, Clock, MapPin, Wallet } from "lucide-react";
import { timeAgo, type Job } from "@/lib/jobs";

export default function JobCard({
  job,
  onTagClick,
}: {
  job: Job;
  /** Called when a tag/category chip is clicked — filters the list. */
  onTagClick?: (tag: string) => void;
}) {
  // Tags live inside the card link, so a tag click must stop the card
  // navigation: stopPropagation keeps Next's Link handler from firing and
  // preventDefault stops the anchor's default navigation.
  function tagClick(tag: string) {
    return (e: React.MouseEvent | React.KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onTagClick?.(tag);
    };
  }

  return (
    <Link href={`/job/${job.id}`} className="job-card">
      <div className="job-card-top">
        <div>
          <h2>{job.title}</h2>
          <div className="job-company">{job.company}</div>
        </div>
        <span className="badge-fresher">Fresher Friendly</span>
      </div>

      <div className="job-meta">
        <span>
          <MapPin size={14} /> {job.location}
        </span>
        <span>
          <Building2 size={14} /> {job.type}
        </span>
        <span>
          <Clock size={14} />{" "}
          {job.postedAtUnknown ? "Date not listed" : timeAgo(job.postedAt)}
        </span>
        <span>via {job.source}</span>
      </div>

      {job.salary && (
        <div className="job-salary">
          <Wallet size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          {job.salary}
        </div>
      )}

      <div className="job-tags">
        {onTagClick ? (
          <button
            type="button"
            className="tag"
            title="Show jobs in this category"
            onClick={tagClick(job.category)}
          >
            {job.category}
          </button>
        ) : (
          <span className="tag">{job.category}</span>
        )}
        {job.remote && <span className="badge-remote">Remote</span>}
        {job.tags.slice(0, 3).map((t) =>
          onTagClick ? (
            <button
              key={t}
              type="button"
              className="tag"
              title={`Show jobs tagged "${t}"`}
              onClick={tagClick(t)}
            >
              {t}
            </button>
          ) : (
            <span key={t} className="tag">
              {t}
            </span>
          )
        )}
      </div>
    </Link>
  );
}
