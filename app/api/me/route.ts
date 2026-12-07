import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Who is logged in — used by the header to show the admin menu item.
// The admin email is NOT shipped in client JavaScript (L3); the check
// happens here against the server env var. The API routes are the real
// gate — this only decides whether the "Review jobs" link is shown.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!url || !anonKey) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    email: data.user.email ?? null,
    isAdmin: Boolean(adminEmail) && data.user.email === adminEmail,
  });
}
