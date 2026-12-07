"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

async function uploadToCloudinary(
  file: File,
  folder: "freshhire/avatars" | "freshhire/cv",
  token: string
): Promise<string> {
  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ folder }),
  });
  if (!signRes.ok) throw new Error("Could not prepare upload. Try again.");
  const { cloudName, apiKey, timestamp, signature } = await signRes.json();
  const isImage = file.type.startsWith("image/");
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${isImage ? "image" : "raw"}/upload`;
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  const upRes = await fetch(endpoint, { method: "POST", body: form });
  if (!upRes.ok) throw new Error("Upload failed. Try a smaller file.");
  const json = await upRes.json();
  return json.secure_url as string;
}

export default function ProfileForm() {
  const { user, loading } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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
    setBusy(true);
    setError("");
    setMessage("");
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
    if (error) setError("Could not save. Try again.");
    else setMessage("Profile saved!");
  }

  async function handleFile(file: File | undefined, kind: "avatar" | "cv") {
    if (!file || !user) return;
    setUploading(kind);
    setError("");
    try {
      const { data } = await getSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Log in again and try.");
      const url = await uploadToCloudinary(
        file,
        kind === "avatar" ? "freshhire/avatars" : "freshhire/cv",
        token
      );
      if (kind === "avatar") setAvatarUrl(url);
      else setCvUrl(url);
      setMessage(kind === "avatar" ? "Photo uploaded — press Save profile." : "CV uploaded — press Save profile.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading("");
    }
  }

  return (
    <div className="auth-box">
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
          <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Aiman Uddin Siam" />
        </label>
        <label>
          Headline
          <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Junior Frontend Developer (React • Next.js)" />
        </label>
        <label>
          Bio
          <textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A short intro about you — what you do, what you are looking for." />
        </label>
        <label>
          Skills (comma separated)
          <input type="text" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Next.js, TypeScript" />
        </label>
        <label>
          Location
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Chattogram, Bangladesh" />
        </label>
        <div>
          <label>CV file (PDF)</label>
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
          <input type="url" value={cvLink} onChange={(e) => setCvLink(e.target.value)} placeholder="https://drive.google.com/..." />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </form>
      {error && <p className="auth-error">{error}</p>}
      {message && <p className="auth-message">{message}</p>}
      <p className="auth-note">
        Signed in as <b>{user.email}</b>. Your photo and CV are stored on
        Cloudinary (free tier); only the links are kept in FreshHire.
      </p>
    </div>
  );
}
