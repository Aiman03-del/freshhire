"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";
import Turnstile, { TURNSTILE_ENABLED } from "@/components/Turnstile";

interface Props {
  postedJobId: string;
  jobTitle: string;
  company: string;
}

async function uploadCv(file: File, token: string): Promise<string> {
  // Client-side type/size checks (M2). Cloudinary enforces the signed
  // allowed_formats server-side.
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("CV must be a PDF file.");
  }
  if (file.size > 5 * 1024 * 1024) throw new Error("CV must be under 5 MB.");
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ kind: "cv" }),
  });
  if (!signRes.ok) throw new Error("Could not prepare upload. Try again.");
  const { cloudName, apiKey, timestamp, signature, folder, resource_type, allowed_formats } =
    await signRes.json();
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  form.append("allowed_formats", allowed_formats);
  const upRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resource_type}/upload`, {
    method: "POST",
    body: form,
  });
  if (!upRes.ok) {
    // 401/403 means Cloudinary rejected the signature, not the file size.
    if (upRes.status === 401 || upRes.status === 403) {
      throw new Error("Upload was rejected. Try again.");
    }
    throw new Error("Upload failed. Try again.");
  }
  const up = await upRes.json();
  return up.secure_url as string;
}

export default function ApplyForm({ postedJobId, jobTitle, company }: Props) {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"checking" | "ready" | "applied">("checking");
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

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

  // Close on Escape and lock page scroll while the modal is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open ]);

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
    if (TURNSTILE_ENABLED && !captchaToken) {
      toast("Please complete the captcha check.", "error");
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
          captchaToken,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Could not send your application.");
      toast("Application sent — the employer has your CV.");
      setStatus("applied");
      setSent(true);
      setCaptchaToken(null);
      setCaptchaReset((n) => n + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not send your application.", "error");
    } finally {
      setBusy(false);
      setUploading(false);
    }
  }

  const trigger =
    status === "applied" ? (
      <button type="button" className="btn btn-primary" disabled>
        Applied ✓
      </button>
    ) : (
      <button
        type="button"
        className="btn btn-primary"
        disabled={loading || status === "checking"}
        onClick={() => setOpen(true)}
      >
        Easy Apply
      </button>
    );

  return (
    <>
      {trigger}
      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={`Apply for ${jobTitle}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="apply-badge">Easy Apply</span>
                <h2>Apply for {jobTitle}</h2>
              </div>
              <button type="button" className="modal-close" aria-label="Close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <p className="modal-sub">
              at {company} — your application goes straight to the employer. No external site.
            </p>

            {sent ? (
              <div className="modal-body modal-success">
                <div className="modal-check">✓</div>
                <h3>Application sent</h3>
                <p>
                  {company} has your application and CV. They will reach out to{" "}
                  <b>{email}</b> if they want to talk.
                </p>
                <button type="button" className="btn btn-primary modal-submit" onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            ) : !user ? (
              <div className="modal-body">
                <p className="modal-login-text">
                  Log in to apply on FreshHire — it takes a few seconds, and your CV is saved on
                  your profile for the next job too.
                </p>
                <Link href={`/login?next=/job/posted-${postedJobId}`} className="btn btn-primary modal-submit">
                  Log in to apply
                </Link>
              </div>
            ) : (
              <form className="modal-body" onSubmit={submit}>
                <div className="modal-row">
                  <label>
                    <span>Your name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} placeholder="Aiman Uddin Siam" spellCheck={false} />
                  </label>
                  <label>
                    <span>Email</span>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} placeholder="you@example.com" spellCheck={false} />
                  </label>
                </div>
                <div className="modal-cv">
                  <span className="modal-cv-title">CV (PDF)</span>
                  {cvUrl && !cvFile ? (
                    <span className="modal-cv-file">
                      Using the CV on your profile.{" "}
                      <a href={cvUrl} target="_blank" rel="noopener noreferrer">
                        View CV
                      </a>
                    </span>
                  ) : (
                    <span className="modal-cv-file">
                      Upload your CV as a PDF — the employer gets it with your application.
                    </span>
                  )}
                  <div className="modal-file-row">
                    <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
                      {cvUrl && !cvFile ? "Replace CV" : "Choose PDF"}
                    </button>
                    <span className="modal-file-name">
                      {cvFile ? cvFile.name : cvUrl && !cvFile ? "CV on file" : "No file chosen"}
                    </span>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/pdf"
                    hidden
                    onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  />
                </div>
                <label>
                  <span>Message to the employer (optional)</span>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Why are you a good fit?"
                  />
                </label>
                <Turnstile onToken={setCaptchaToken} resetKey={captchaReset} />
                <button type="submit" className="btn btn-primary modal-submit" disabled={busy}>
                  {uploading ? "Uploading CV…" : busy ? "Sending…" : "Submit application"}
                </button>
                <p className="modal-note">One application per job · Your CV goes directly to the employer</p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
