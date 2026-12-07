"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { completionPercent } from "@/lib/profileCompletion";

/**
 * Reminds logged-in users with an incomplete profile to finish it —
 * like the big job sites do. Shows on every visit until the profile is
 * 100% complete; the X only hides it for the current browser session.
 */
export default function ProfileNudge() {
  const { user, loading } = useAuth();
  const [percent, setPercent] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("fh-nudge-dismissed") === "1") setDismissed(true);
    } catch {
      // storage unavailable — show the nudge
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setPercent(null);
      return;
    }
    getSupabase()
      .from("profiles")
      .select("avatar_url, display_name, headline, bio, skills, location, cv_url, cv_link")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setPercent(completionPercent(data));
      });
  }, [user]);

  if (loading || !user || dismissed || percent === null || percent >= 100) {
    return null;
  }

  function dismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem("fh-nudge-dismissed", "1");
    } catch {
      // ignore
    }
  }

  return (
    <div className="profile-nudge" role="status">
      <div className="container profile-nudge-inner">
        <span className="profile-nudge-text">
          Your profile is <b>{percent}% complete</b> — finish it so employers
          notice you.
        </span>
        <Link href="/profile" className="btn btn-primary btn-sm">
          Complete profile
        </Link>
        <button
          type="button"
          className="profile-nudge-close"
          onClick={dismiss}
          aria-label="Dismiss for now"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
