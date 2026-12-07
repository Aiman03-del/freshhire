"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";
import { parseCv } from "@/lib/parseCv";
import {
  completionPercent,
  missingSlots,
  type ProfileRow,
} from "@/lib/profileCompletion";

async function uploadToCloudinary(
  file: File,
  folder: "freshhire/avatars" | "freshhire/cv",
  token: string
): Promise<string> {
  const kind = folder === "freshhire/cv" ? "cv" : "avatar";
  // Client-side type/size checks (M2). Cloudinary enforces the signed
  // allowed_formats server-side; size has no signed parameter, so this
  // check is the only size gate. NOTE: do NOT send resource_type in the
  // form body — it travels in the endpoint URL and Cloudinary excludes
  // it from the signature; sending it breaks nothing but is not part of
  // the signed request.
  if (kind === "avatar") {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Photo must be a JPG, PNG or WebP image.");
    }
    if (file.size > 2 * 1024 * 1024) throw new Error("Photo must be under 2 MB.");
  } else {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      throw new Error("CV must be a PDF file.");
    }
    if (file.size > 5 * 1024 * 1024) throw new Error("CV must be under 5 MB.");
  }
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ kind }),
  });
  if (!signRes.ok) throw new Error("Could not prepare upload. Try again.");
  const { cloudName, apiKey, timestamp, signature, resource_type, allowed_formats } =
    await signRes.json();
  // The endpoint must match the signed resource_type.
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resource_type}/upload`;
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  form.append("allowed_formats", allowed_formats);
  const upRes = await fetch(endpoint, { method: "POST", body: form });
  if (!upRes.ok) {
    // 401/403 means Cloudinary rejected the signature, not the file size.
    if (upRes.status === 401 || upRes.status === 403) {
      throw new Error("Upload was rejected. Try again.");
    }
    throw new Error("Upload failed. Try again.");
  }
  const json = await upRes.json();
  return json.secure_url as string;
}

export default function ProfileForm() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");

  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvLink, setCvLink] = useState("");
  const avatarInput = useRef<HTMLInputElement>(null);
  const cvInput = useRef<HTMLInputElement>(null);

  const row: ProfileRow = {
    avatar_url: avatarUrl,
    display_name: displayName,
    headline,
    bio,
    skills,
    location,
    cv_url: cvUrl,
    cv_link: cvLink,
  };
  const percent = completionPercent(row);
  const missing = missingSlots(row);

  useEffect(() => {
    if (!user) {
      setLoaded(true);
      return;
    }
    getSupabase()
      .from("profiles")
      .select("display_name, headline, bio, skills, location, avatar_url, cv_url, cv_link")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const row = data as Record<string, string | null>;
          setDisplayName(row.display_name ?? "");
          setHeadline(row.headline ?? "");
          setBio(row.bio ?? "");
          setSkills(row.skills ?? "");
          setLocation(row.location ?? "");
          setAvatarUrl(row.avatar_url ?? "");
          setCvUrl(row.cv_url ?? "");
          setCvLink(row.cv_link ?? "");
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
        <p>Log in to set up your profile.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (cvLink.trim() && !/^https?:\/\//i.test(cvLink.trim())) {
      toast("CV link must start with http:// or https://", "error");
      return;
    }
    setBusy(true);
    const { error } = await getSupabase()
      .from("profiles")
      .upsert(
        {
          user_id: user!.id,
          display_name: displayName.trim() || null,
          headline: headline.trim() || null,
          bio: bio.trim() || null,
          skills: skills.trim() || null,
          location: location.trim() || null,
          avatar_url: avatarUrl || null,
          cv_url: cvUrl || null,
          cv_link: cvLink.trim() || null,
        },
        { onConflict: "user_id" }
      );
    setBusy(false);
    if (error) toast("Could not save. Try again.", "error");
    else toast("Profile saved!");
  }

  async function handleFile(file: File | undefined, kind: "avatar" | "cv") {
    if (!file || !user) return;
    setUploading(kind);
    try {
      // CV: read the PDF first and auto-fill empty profile fields from it.
      if (kind === "cv") {
        try {
          const parsed = await parseCv(file);
          const filled: string[] = [];
          if (parsed.name && !displayName.trim()) {
            setDisplayName(parsed.name);
            filled.push("name");
          }
          if (parsed.headline && !headline.trim()) {
            setHeadline(parsed.headline);
            filled.push("headline");
          }
          if (parsed.bio && !bio.trim()) {
            setBio(parsed.bio);
            filled.push("bio");
          }
          if (parsed.skills && !skills.trim()) {
            setSkills(parsed.skills);
            filled.push("skills");
          }
          if (parsed.location && !location.trim()) {
            setLocation(parsed.location);
            filled.push("location");
          }
          if (filled.length > 0) {
            toast(`Filled from your CV: ${filled.join(", ")} — check and press Save profile.`);
          } else {
            toast("Could not read details from this CV — fill in the fields below.", "error");
          }
        } catch {
          toast("Could not read this CV file — fill in the fields below.", "error");
        }
      }
      const { data } = await getSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Log in again and try.");
      const url = await uploadToCloudinary(
        file,
        kind === "avatar" ? "freshhire/avatars" : "freshhire/cv",
        token
      );
      if (kind === "avatar") {
        setAvatarUrl(url);
        toast("Photo uploaded — press Save profile.");
      } else {
        setCvUrl(url);
        toast("CV uploaded — press Save profile.");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading("");
    }
  }

  return (
    <div className="auth-box">
      <div className="completion">
        <div className="completion-head">
          <b>Your profile is {percent}% complete</b>
          {percent < 100 && <span> — {missing.join(" · ")}</span>}
        </div>
        <span className="completion-bar">
          <span style={{ width: `${percent}%` }} />
        </span>
      </div>
      <form onSubmit={save} className="auth-form">
        <div>
          <label>Profile photo</label>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6 }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile photo" className="avatar-preview" />
            ) : (
              <span className="avatar-preview avatar-empty">No photo</span>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={uploading === "avatar"}
              onClick={() => avatarInput.current?.click()}
            >
              {uploading === "avatar" ? "Uploading…" : "Upload photo"}
            </button>
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0], "avatar")}
            />
          </div>
        </div>
        <label>
          Display name
          <input type="text" maxLength={100} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Aiman Uddin Siam" />
        </label>
        <label>
          Headline
          <input type="text" maxLength={200} value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Junior Frontend Developer (React • Next.js)" />
        </label>
        <label>
          Bio
          <textarea rows={4} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A short intro about you — what you do, what you are looking for." />
        </label>
        <label>
          Skills (comma separated)
          <input type="text" maxLength={500} value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Next.js, TypeScript" />
        </label>
        <label>
          Location
          <input type="text" maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Chattogram, Bangladesh" />
        </label>
        <div>
          <label>CV file (PDF) — we fill your profile from it automatically</label>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={uploading === "cv"}
              onClick={() => cvInput.current?.click()}
            >
              {uploading === "cv" ? "Uploading…" : cvUrl ? "Replace CV" : "Upload CV"}
            </button>
            {cvUrl && (
              <a href={cvUrl} target="_blank" rel="noopener noreferrer">
                View uploaded CV
              </a>
            )}
            <input
              ref={cvInput}
              type="file"
              accept=".pdf"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0], "cv")}
            />
          </div>
        </div>
        <label>
          CV link (optional — e.g. Google Drive)
          <input type="url" maxLength={2048} value={cvLink} onChange={(e) => setCvLink(e.target.value)} placeholder="https://drive.google.com/..." />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </form>
      <p className="auth-note">
        Signed in as <b>{user.email}</b>. Your photo and CV are stored on
        Cloudinary (free tier); only the links are kept in FreshHire.
      </p>
    </div>
  );
}
