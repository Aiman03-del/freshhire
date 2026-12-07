"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";

interface Props {
  job: { id: string; title: string; company: string; url: string };
}

/** Save / unsave a job for the logged-in user. Logged-out users go to /login. */
export default function SaveJobButton({ job }: Props) {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setSaved(false);
      return;
    }
    let cancelled = false;
    getSupabase()
      .from("saved_jobs")
      .select("id")
      .eq("user_id", user.id)
      .eq("job_id", job.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setSaved(!!data);
      });
    return () => {
      cancelled = true;
    };
  }, [user, job.id]);

  if (loading) return null;

  if (!user) {
    return (
      <Link href="/login" className="btn btn-outline">
        <Bookmark size={16} /> Save job
      </Link>
    );
  }

  async function toggle() {
    setBusy(true);
    try {
      const supabase = getSupabase();
      if (saved) {
        await supabase
          .from("saved_jobs")
          .delete()
          .eq("user_id", user!.id)
          .eq("job_id", job.id);
        setSaved(false);
        toast("Removed from saved jobs.");
      } else {
        const { error } = await supabase.from("saved_jobs").insert({
          user_id: user!.id,
          job_id: job.id,
          job_title: job.title,
          company: job.company,
          job_url: job.url,
        });
        if (!error) {
          setSaved(true);
          toast("Job saved.");
        } else {
          toast("Could not save. Try again.", "error");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`btn ${saved ? "btn-primary" : "btn-outline"}`}
    >
      {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
      {saved ? "Saved" : "Save job"}
    </button>
  );
}
