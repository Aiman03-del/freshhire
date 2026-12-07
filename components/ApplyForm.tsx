"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";

interface Props {
  postedJobId: string;
  jobTitle: string;
  company: string;
}

async function uploadCv(file: File, token: string): Promise<string> {
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ folder: "freshhire/cv" }),
  });
  if (!signRes.ok) throw new Error("Could not prepare upload. Try again.");
  const { cloudName, apiKey, timestamp, signature, folder } = await signRes.json();
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  const upRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
    method: "POST",
    body: form,
  });
  if (!upRes.ok) throw new Error("Upload failed. Try a smaller file.");
  const up = await upRes.json();
  return up.secure_url as string;
}

export default function ApplyForm({ postedJobId, jobTitle, company }: Props) {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<"checking" | "ready" | "applied">("checking");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    (async () => {
      const supabase = getSupabase();
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      if (!token) {
        setStatus("ready");
        return;
      }
      const res = await fetch(`/api/apply?job=${postedJobId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.applied) {
          setStatus("applied");
          return;
        }
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, cv_url")
        .eq("user_id", user.id)
        .maybeSingle();
      setName((profile?.display_name as string) ?? "");
      setEmail(user.email ?? "");
      setCvUrl((profile?.cv_url as string) ?? "");
      setStatus("ready");
    })();
  }, [loading, user, postedJobId]);

  if (loading || status === "checking") {
    return (
      <div className="loading-wrap" role="status" aria-label="Loading">
        <span className="spinner" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="apply-box">
        <div className="apply-head">
          <span className="apply-badge">Easy Apply</span>
          <h2>Apply for {jobTitle}</h2>
        </div>
        <p>
          Apply right here on FreshHire — your application goes straight to {company}, no external
          site, no email app.
        </p>
        <Link href={`/login?next=/job/posted-${postedJobId}`} className="btn btn-primary">
          Log in to apply
        </Link>
      </div>
    );
  }

  if (status === "applied") {
    return (
      <div className="apply-box">
        <div className="apply-head">
          <span className="apply-badge applied">Applied ✓</span>
          <h2>Application sent</h2>
        </div>
        <p>
          You already applied for {jobTitle} at {company}. The employer has your application.
        </p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast("Add your name and email.", "error");
      return;
    }
    if (!cvUrl && !cvFile) {
      toast("Add your CV (PDF).", "error");
      return;
    }
    setBusy(true);
    try {
      const supabase = getSupabase();
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      if (!token) throw new Error("Log in again and try.");
      let finalCv = cvUrl;
      if (cvFile) {
        setUploading(true);
        finalCv = await uploadCv(cvFile, token);
        setUploading(false);
      }
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          posted_job_id: postedJobId,
          name: name.trim(),
          email: email.trim(),
          cv_url: finalCv || null,
          message: message.trim() || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Could not send your application.");
      toast("Application sent — the employer has your CV.");
      setStatus("applied");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not send your application.", "error");
    } finally {
      setBusy(false);
      setUploading(false);
    }
  }

  return (
    <form className="apply-box" onSubmit={submit}>
      <div className="apply-head">
        <span className="apply-badge">Easy Apply</span>
        <h2>Apply for {jobTitle}</h2>
      </div>
      <p>
        Apply right here — your application goes straight to {company}. No external site, no email
        app needed.
      </p>
      <div className="apply-row">
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
      </div>
      <div className="apply-cv">
        <span className="apply-cv-title">CV (PDF)</span>
        {cvUrl && !cvFile ? (
          <span className="apply-cv-file">
            Using the CV on your profile.{" "}
            <a href={cvUrl} target="_blank" rel="noopener noreferrer">
              View CV
            </a>{" "}
            — or pick a different file below.
          </span>
        ) : (
          <span className="apply-cv-file">Upload your CV as a PDF — the employer gets it with your application.</span>
        )}
        <input type="file" accept="application/pdf" onChange={(e) => setCvFile(e.target.files?.[0] ?? null)} />
        {cvFile && <span className="apply-cv-picked">Selected: {cvFile.name}</span>}
      </div>
      <label>
        <span>Message to the employer (optional)</span>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Why are you a good fit?"
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {uploading ? "Uploading CV…" : busy ? "Sending…" : "Submit application"}
      </button>
      <p className="apply-note">One application per job · Your CV goes directly to the employer</p>
    </form>
  );
}
