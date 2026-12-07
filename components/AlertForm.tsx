"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

export default function AlertForm() {
  const { user, loading } = useAuth();
  const [keywords, setKeywords] = useState("");
  const [hasAlert, setHasAlert] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) {
      setLoaded(true);
      return;
    }
    getSupabase()
      .from("job_alerts")
      .select("keywords")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setKeywords((data as { keywords: string }).keywords ?? "");
          setHasAlert(true);
        }
        setLoaded(true);
      });
  }, [user]);

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setMessage("");
    const { error } = await getSupabase()
      .from("job_alerts")
      .upsert({ user_id: user.id, email: user.email!, keywords }, { onConflict: "user_id" });
    setBusy(false);
    if (error) setMessage("Could not save. Try again.");
    else {
      setHasAlert(true);
      setMessage("Done! You will get an email when matching new jobs appear.");
    }
  }

  async function unsubscribe() {
    if (!user) return;
    setBusy(true);
    await getSupabase().from("job_alerts").delete().eq("user_id", user.id);
    setBusy(false);
    setHasAlert(false);
    setKeywords("");
    setMessage("Unsubscribed. You will not get job alert emails.");
  }

  if (loading || !loaded)
    return (
      <div className="loading-wrap" role="status" aria-label="Loading">
        <span className="spinner" />
      </div>
    );

  if (!user) {
    return (
      <div className="empty-state">
        <p>Log in to turn on job alerts.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-box">
      <form onSubmit={subscribe} className="auth-form">
        <label>
          Keywords (optional)
          <input
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g. frontend, design, intern"
          />
        </label>
        <p className="auth-note" style={{ marginTop: 0 }}>
          Leave it empty to get all new fresher-friendly jobs. Separate
          keywords with commas or spaces. One email a day, only when matching
          new jobs appear — sent to <b>{user.email}</b>.
        </p>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Please wait…" : hasAlert ? "Update alerts" : "Turn on job alerts"}
        </button>
      </form>
      {hasAlert && (
        <button
          type="button"
          className="btn btn-outline"
          style={{ marginTop: 12 }}
          onClick={unsubscribe}
          disabled={busy}
        >
          Turn off alerts
        </button>
      )}
      {message && <p className="auth-message">{message}</p>}
    </div>
  );
}
