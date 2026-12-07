"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Trash2 } from "lucide-react";
import { getSupabase, type SavedJobRow } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export default function SavedJobsList() {
  const { user, loading } = useAuth();
  const [jobs, setJobs] = useState<SavedJobRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) {
      setJobs([]);
      setLoaded(true);
      return;
    }
    getSupabase()
      .from("saved_jobs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setJobs((data ?? []) as SavedJobRow[]);
        setLoaded(true);
      });
  }, [user]);

  async function remove(id: string) {
    if (!user) return;
    setJobs((rows) => rows.filter((r) => r.id !== id));
    // Defense in depth (M4): scope the delete to this user's own rows, so
    // a wrong id can never delete someone else's saved job even if RLS
    // ever loosens.
    await getSupabase().from("saved_jobs").delete().eq("id", id).eq("user_id", user.id);
  }

  if (loading || !loaded)
    return (
      <div className="loading-wrap" role="status" aria-label="Loading saved jobs">
        <span className="spinner" />
      </div>
    );

  if (!user) {
    return (
      <div className="empty-state">
        <p>Log in to see the jobs you saved.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="empty-state">
        <p>You have no saved jobs yet.</p>
        <Link href="/" className="btn btn-primary">
          Browse jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="job-list">
      {jobs.map((row) => (
        <div key={row.id} className="job-card saved-row">
          <div className="job-card-top">
            <div>
              <h2>
                <Link href={`/job/${row.job_id}`}>{row.job_title ?? "Saved job"}</Link>
              </h2>
              <div className="job-company">{row.company ?? ""}</div>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Remove saved job"
              onClick={() => remove(row.id)}
            >
              <Trash2 size={16} />
            </button>
          </div>
          <div className="job-meta">
            <span>Saved {new Date(row.created_at).toLocaleDateString()}</span>
          </div>
          {row.job_url && (
            <a
              href={row.job_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
              style={{ marginTop: 12 }}
            >
              Apply <ExternalLink size={14} />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
