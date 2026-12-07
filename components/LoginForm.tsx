"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";
import Turnstile, { TURNSTILE_ENABLED } from "@/components/Turnstile";
import { SITE_URL } from "@/lib/site";

// Only allow in-site redirects after log in.
function safeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export default function LoginForm() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  // Already logged in and came from a protected page → go straight there.
  useEffect(() => {
    if (user && next) router.replace(next);
  }, [user, next, router]);

  if (user) {
    const initial = (user.email ?? "F")[0].toUpperCase();
    return (
      <div className="auth-inner auth-loggedin">
        <span className="auth-avatar" aria-hidden="true">
          {initial}
        </span>
        <h2>You are logged in</h2>
        <p className="auth-sub">{user.email}</p>
        <div className="auth-actions">
          <Link href="/saved" className="btn btn-primary">
            See my saved jobs
          </Link>
          <Link href="/profile" className="btn btn-outline">
            My profile
          </Link>
        </div>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const supabase = getSupabase();
      if (mode === "signup") {
        // Mass account creation is the spam vector (M3): verify the
        // Turnstile token server-side before creating the account. If the
        // keys are not configured yet, verification is skipped.
        if (TURNSTILE_ENABLED && !captchaToken) {
          throw new Error("Please complete the captcha check.");
        }
        if (captchaToken) {
          const vRes = await fetch("/api/turnstile/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: captchaToken }),
          });
          const vJson = await vRes.json().catch(() => null);
          if (!vJson?.ok) throw new Error("Captcha check failed. Try again.");
        }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${SITE_URL}/login` },
        });
        if (error) throw error;
        setCaptchaToken(null);
        setCaptchaReset((n) => n + 1);
        toast(
          "Account created! Check your email and click the confirmation link, then log in here."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast("Welcome back!");
        router.push(next ?? "/saved");
        router.refresh();
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${SITE_URL}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`,
        },
      });
      if (error) throw error;
    } catch (err) {
      toast(err instanceof Error ? err.message : "Google sign-in failed. Try email login.", "error");
      setBusy(false);
    }
  }

  return (
    <div className="auth-inner">
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="auth-sub">
        {mode === "login"
          ? "Log in to save jobs and get alerts."
          : "Free — takes less than a minute."}
      </p>
      <button type="button" className="btn btn-outline google-btn" onClick={signInWithGoogle} disabled={busy}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
        </svg>
        Continue with Google
      </button>
      <div className="auth-divider">or continue with email</div>
      <div className="auth-tabs">
        <button
          type="button"
          className={mode === "login" ? "active" : ""}
          onClick={() => setMode("login")}
        >
          Log in
        </button>
        <button
          type="button"
          className={mode === "signup" ? "active" : ""}
          onClick={() => setMode("signup")}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="auth-form">
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <span className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        {mode === "signup" && <Turnstile onToken={setCaptchaToken} resetKey={captchaReset} />}
        <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      <p className="auth-note">
        New here? Use <b>Create account</b> — we will email you a confirmation
        link before you can log in.
      </p>
    </div>
  );
}
