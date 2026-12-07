import { NextResponse } from "next/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { rateLimit, clientIp } from "@/lib/rateLimit";

// Verifies a Turnstile token for the signup form (Supabase sign-up itself
// is client-side, so there is no other server step). Returns ok:true when
// the token is valid — or when the secret key is not configured yet, in
// which case verification is skipped (skipped:true) rather than blocking.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`turnstile:ip:${ip}`, 60, 3600_000)) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { token?: string | null } | null;
  const { ok, skipped } = await verifyTurnstile(body?.token, ip);
  return NextResponse.json({ ok, skipped });
}
