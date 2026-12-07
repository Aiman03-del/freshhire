"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

interface PendingJob {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  category: string;
  salary: string | null;
  description: string;
  apply_url: string | null;
  apply_email: string | null;
  created_at: string;
}

export default function AdminJobs() {
  const { user, loading } = useAuth();
  const [jobs, setJobs] = useState<PendingJob[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) {
      setLoaded(true);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function load() {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      setLoaded(true);
      return;
    }
    const res = await fetch("/api/admin/jobs", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const json = await res.json();
      setJobs(json.jobs ?? []);
    }
    setLoaded(true);
  }

  async function decide(id: string, action: "approve" | "reject") {
    setBusyId(id);
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const res = await fetch("/api/admin/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, action }),
    });
    setBusyId("");
    if (res.ok) {
      setJobs((rows) => rows.filter((r) => r.id !== id));
      setMessage(action === "approve" ? "Approved — the job is now live." : "Rejected.");
    } else {
      setMessage("Could not update. Try again.");
    }
  }

  if (loading || !loaded) {
    return (
      <div className="loading-wrap" role="status" aria-label="Loading">
        <span className="spinner" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="empty-state">
        <p>Log in as the admin to review jobs.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="empty-state">
        <p>No jobs waiting for review.</p>
        <Link href="/post-a-job" className="btn btn-primary">
          Post a job
        </Link>
      </div>
    );
  }

  return (
    <div>
      {message && <p className="auth-message">{message}</p>}
      <div className="job-list">
        {jobs.map((job) => (
          <div key={job.id} className="job-card">
            <div className="job-card-top">
              <div>
                <h2>{job.title}</h2>
                <div className="job-company">
                  {job.company} · {job.location} · {job.type}
                </div>
              </div>
            </div>
            {job.salary && <div className="job-salary">{job.salary}</div>}
            <p style={{ color: "var(--muted)", fontSize: 14 }}>{job.description.slice(0, 300)}</p>
            <div className="job-meta">
              <span>{job.category}</span>
              <span>{job.apply_url ? job.apply_url : job.apply_email}</span>
              <span>{new Date(job.created_at).toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busyId === job.id}
                onClick={() => decide(job.id, "approve")}
              >
                Approve
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={busyId === job.id}
                onClick={() => decide(job.id, "reject")}
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
