// Cloudflare Turnstile server-side verification.
// If TURNSTILE_SECRET_KEY is not set, verification is SKIPPED (not an
// error) so the site keeps working until the keys land in Vercel —
// enforcement switches on automatically on the next deploy after the
// keys are set. The secret is never logged or sent anywhere else.

export async function verifyTurnstile(
  token: string | null | undefined,
  remoteIp?: string | null
): Promise<{ ok: boolean; skipped: boolean }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false, skipped: false };
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return { ok: json?.success === true, skipped: false };
  } catch {
    return { ok: false, skipped: false };
  }
}
