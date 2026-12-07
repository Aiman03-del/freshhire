import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient, type User } from "@supabase/supabase-js";

// Reads the signed-in user on the server.
// The browser session now lives in cookies (@supabase/ssr, see
// lib/supabase.ts), so a plain link click in the browser carries the
// session to a route handler. The old code only read an
// Authorization: Bearer header, which a plain navigation never sends —
// that is why "View uploaded CV" (/api/cv) answered 401 "Log in to view
// this CV." even while the user was visibly signed in on the profile
// page, while the upload route worked (its fetch sends the token).
// Bearer tokens are still accepted as a fallback for API clients that
// attach one (e.g. the CV upload form).
export async function getServerUser(req?: Request): Promise<User | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  // 1) Cookie session (browser navigation / link clicks).
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Cookie writes can fail where the store is read-only; the
            // request itself still carries the session.
          }
        },
      },
    });
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) return data.user;
  } catch {
    // Fall through to the Bearer-token check.
  }

  // 2) Bearer token (fetch clients that attach one).
  if (req) {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (token) {
      const client = createClient(url, anonKey, { auth: { persistSession: false } });
      const { data, error } = await client.auth.getUser(token);
      if (!error && data.user) return data.user;
    }
  }
  return null;
}
