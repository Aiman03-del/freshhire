"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";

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
  const { toast } = useToast();
  const [jobs, setJobs] = useState<PendingJob[]>([]);
  const [live, setLive] = useState<PendingJob[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [editUrl, setEditUrl] = useState<Record<string, string>>({});
  const [editDesc, setEditDesc] = useState<Record<string, string>>({});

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
      const liveJobs: PendingJob[] = json.live ?? [];
      setLive(liveJobs);
      setEditUrl(Object.fromEntries(liveJobs.map((j) => [j.id, j.apply_url ?? ""])));
      setEditDesc(Object.fromEntries(liveJobs.map((j) => [j.id, j.description ?? ""])));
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
      toast(action === "approve" ? "Approved — the job is now live." : "Rejected.");
    } else {
      toast("Could not update. Try again.", "error");
    }
  }

  async function saveEdit(id: string) {
    setBusyId(id);
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const res = await fetch("/api/admin/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, apply_url: editUrl[id] ?? "", description: editDesc[id] ?? "" }),
    });
    setBusyId("");
    if (res.ok) {
      setLive((rows) =>
        rows.map((r) => (r.id === id ? { ...r, apply_url: editUrl[id] ?? r.apply_url, description: editDesc[id] ?? r.description } : r))
      );
      toast("Saved — the live job page is updated.");
    } else {
      const json = await res.json().catch(() => null);
      toast(json?.error ?? "Could not save. Try again.", "error");
    }
  }

  async function removeJob(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This removes it from the site.`)) return;
    setBusyId(id);
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const res = await fetch("/api/admin/jobs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    });
    setBusyId("");
    if (res.ok) {
      setLive((rows) => rows.filter((r) => r.id !== id));
      toast("Deleted.");
    } else {
      toast("Could not delete. Try again.", "error");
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

  if (jobs.length === 0 && live.length === 0) {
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
      {jobs.length > 0 && (
        <>
          <h2 style={{ margin: "0 0 14px" }}>Waiting for review</h2>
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
        </>
      )}

      {live.length > 0 && (
        <>
          <h2 style={{ margin: "28px 0 14px" }}>Live jobs</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, margin: "0 0 14px" }}>
            Fix a live job&apos;s apply link or description here — the job page updates right away.
          </p>
          <div className="job-list">
            {live.map((job) => (
              <div key={job.id} className="job-card">
                <div className="job-card-top">
                  <div>
                    <h2>
                      <Link href={`/job/posted-${job.id}`}>{job.title}</Link>
                    </h2>
                    <div className="job-company">
                      {job.company} · {job.location} · {job.type}
                    </div>
                  </div>
                </div>
                {job.salary && <div className="job-salary">{job.salary}</div>}
                <label className="field" style={{ marginTop: 12 }}>
                  <span>Apply link</span>
                  <input
                    type="url"
                    value={editUrl[job.id] ?? ""}
                    onChange={(e) => setEditUrl((m) => ({ ...m, [job.id]: e.target.value }))}
                  />
                </label>
                <label className="field">
                  <span>Description</span>
                  <textarea
                    rows={4}
                    value={editDesc[job.id] ?? ""}
                    onChange={(e) => setEditDesc((m) => ({ ...m, [job.id]: e.target.value }))}
                  />
                </label>
                <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === job.id}
                    onClick={() => saveEdit(job.id)}
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={busyId === job.id}
                    onClick={() => removeJob(job.id, job.title)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
