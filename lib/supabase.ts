import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Browser client for FreshHire auth + saved jobs.
// Keys come from Vercel environment variables (never from a .env file in git).
// The anon key is public by design — row-level security in Supabase is what
// protects each user's rows.
//
// The session lives in COOKIES (via @supabase/ssr), not localStorage.
// That is what lets a plain link click carry the session to a server
// route: "View uploaded CV" opens /api/cv in a new tab, and a plain
// navigation sends cookies but never an Authorization header — with the
// old localStorage session the route saw no user at all and answered
// 401 even while the user was visibly signed in.
//
// One-time migration: sessions created before this change sit in
// localStorage under the old "sb-*-auth-token" key. On first load we move
// such a session into the cookie client so existing users are not signed
// out by the switch. Failure here is harmless — the user just signs in
// again.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

function migrateLegacySession(c: SupabaseClient) {
  if (typeof window === "undefined") return;
  void (async () => {
    try {
      const { data } = await c.auth.getSession();
      if (data.session) return; // Already signed in via cookies.
      const legacyKey = Object.keys(window.localStorage).find(
        (k) => k.startsWith("sb-") && k.endsWith("-auth-token")
      );
      if (!legacyKey) return;
      const raw = window.localStorage.getItem(legacyKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
      };
      if (!parsed.access_token || !parsed.refresh_token) return;
      const { error } = await c.auth.setSession({
        access_token: parsed.access_token,
        refresh_token: parsed.refresh_token,
      });
      if (!error) window.localStorage.removeItem(legacyKey);
    } catch {
      // Ignore — the user just signs in again.
    }
  })();
}

export function getSupabase(): SupabaseClient {
  if (!client) {
    if (!url || !anonKey) {
      throw new Error("Supabase is not configured (missing env vars).");
    }
    client = createBrowserClient(url, anonKey);
    migrateLegacySession(client);
  }
  return client;
}

export interface SavedJobRow {
  id: string;
  user_id: string;
  job_id: string;
  job_title: string | null;
  company: string | null;
  job_url: string | null;
  created_at: string;
}
