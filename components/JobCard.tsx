import Link from "next/link";
import { Building2, Clock, MapPin, Wallet } from "lucide-react";
import { timeAgo, type Job } from "@/lib/jobs";

export default function JobCard({ job }: { job: Job }) {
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
          <Clock size={14} /> {timeAgo(job.postedAt)}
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
        <span className="tag">{job.category}</span>
        {job.remote && <span className="badge-remote">Remote</span>}
        {job.tags.slice(0, 3).map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </div>
    </Link>
  );
}
