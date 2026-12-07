"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";
import Turnstile, { TURNSTILE_ENABLED } from "@/components/Turnstile";
import { CATEGORIES } from "@/lib/jobs";

const TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];

function isHttpUrl(u: string): boolean {
  return /^https?:\/\//i.test(u.trim());
}

export default function PostJobForm() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [companyGithub, setCompanyGithub] = useState("");
  const [companyLinkedin, setCompanyLinkedin] = useState("");
  const [profileReady, setProfileReady] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Remote");
  const [remote, setRemote] = useState(true);
  const [type, setType] = useState("Full-time");
  const [category, setCategory] = useState("Software Development");
  const [salary, setSalary] = useState("");
  const [description, setDescription] = useState("");
  const [applyUrl, setApplyUrl] = useState("");
  const [applyEmail, setApplyEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  useEffect(() => {
    if (!user) {
      setLoaded(true);
      return;
    }
    getSupabase()
      .from("profiles")
      .select("company_name, company_website, company_github, company_linkedin")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const row = data as {
            company_name: string | null;
            company_website: string | null;
            company_github: string | null;
            company_linkedin: string | null;
          };
          if (row.company_name) {
            setCompanyName(row.company_name);
            setCompanyWebsite(row.company_website ?? "");
            setCompanyGithub(row.company_github ?? "");
            setCompanyLinkedin(row.company_linkedin ?? "");
            setProfileReady(true);
          }
        }
        setLoaded(true);
      });
  }, [user]);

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
        <p>Log in with your company account to post a job.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    // Links must be real http(s) URLs — javascript: links are a stored-XSS
    // vector (M1). The server checks again; this is only the fast feedback.
    for (const u of [applyUrl, companyWebsite, companyGithub, companyLinkedin]) {
      if (u.trim() && !isHttpUrl(u)) {
        toast("Links must start with http:// or https://", "error");
        return;
      }
    }
    if (!applyUrl.trim() && !applyEmail.trim()) {
      toast("Give an apply link or an apply email.", "error");
      return;
    }
    if (TURNSTILE_ENABLED && !captchaToken) {
      toast("Please complete the captcha check.", "error");
      return;
    }
    setBusy(true);
    try {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Log in again and try.");
      // Posts go through the server route so links, lengths, rate limits
      // and the captcha are enforced server-side (M1/M3/L4).
      const res = await fetch("/api/post-job", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          company_name: companyName.trim(),
          company_website: companyWebsite.trim() || null,
          company_github: companyGithub.trim() || null,
          company_linkedin: companyLinkedin.trim() || null,
          title: title.trim(),
          location: location.trim() || "Remote",
          remote,
          type,
          category,
          salary: salary.trim() || null,
          description: description.trim(),
          apply_url: applyUrl.trim() || null,
          apply_email: applyEmail.trim() || null,
          captchaToken,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Could not submit your job. Try again.");

      toast(
        "Submitted! Your job is waiting for review — it will appear on FreshHire once the admin approves it."
      );
      setTitle("");
      setSalary("");
      setDescription("");
      setApplyUrl("");
      setApplyEmail("");
      setCaptchaToken(null);
      setCaptchaReset((n) => n + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-box">
      <form onSubmit={submit} className="auth-form">
        <label>
          Company name
          <input
            type="text"
            required
            maxLength={200}
            value={companyName}
            onChange={(e) => {
              setCompanyName(e.target.value);
              setProfileReady(false);
            }}
            placeholder="Acme Ltd."
            disabled={profileReady}
          />
        </label>
        <label>
          Company website (optional)
          <input
            type="url"
            maxLength={2048}
            value={companyWebsite}
            onChange={(e) => setCompanyWebsite(e.target.value)}
            placeholder="https://example.com"
            disabled={profileReady}
          />
        </label>
        <label>
          Company GitHub (optional)
          <input
            type="url"
            maxLength={2048}
            value={companyGithub}
            onChange={(e) => setCompanyGithub(e.target.value)}
            placeholder="https://github.com/yourcompany"
            disabled={profileReady}
          />
        </label>
        <label>
          Company LinkedIn (optional)
          <input
            type="url"
            maxLength={2048}
            value={companyLinkedin}
            onChange={(e) => setCompanyLinkedin(e.target.value)}
            placeholder="https://linkedin.com/company/yourcompany"
            disabled={profileReady}
          />
        </label>
        <label>
          Job title
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Junior Frontend Developer"
          />
        </label>
        <label>
          Location
          <input
            type="text"
            required
            maxLength={200}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Remote / Dhaka, Bangladesh"
          />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
          Remote job
        </label>
        <div className="form-row">
          <label>
            Job type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Salary (optional)
          <input
            type="text"
            maxLength={100}
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
            placeholder="$500 – $800 / month"
          />
        </label>
        <label>
          Job description
          <textarea
            required
            rows={8}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will the person do? What skills are needed? Fresher-friendly roles only — no '5 years of experience required'."
          />
        </label>
        <label>
          Apply link — external apply (leave empty for Easy Apply)
          <input
            type="url"
            maxLength={2048}
            value={applyUrl}
            onChange={(e) => setApplyUrl(e.target.value)}
            placeholder="https://example.com/careers/apply"
          />
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            Applicants leave FreshHire and apply on this site.
          </span>
        </label>
        <label>
          Apply email — Easy Apply on FreshHire (leave empty if you gave a link)
          <input
            type="email"
            value={applyEmail}
            onChange={(e) => setApplyEmail(e.target.value)}
            placeholder="careers@example.com"
          />
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            Applicants apply here with their CV and you get their application by email.
          </span>
        </label>
        <p className="auth-note" style={{ marginTop: 0 }}>
          Give at least one way to apply — a link or an email. FreshHire only
          lists fresher-friendly roles; your post is reviewed before it goes
          live, usually within a day.
        </p>
        <Turnstile onToken={setCaptchaToken} resetKey={captchaReset} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Submitting…" : "Submit job for review"}
        </button>
      </form>
    </div>
  );
}
