import { createHmac, timingSafeEqual } from "crypto";
import { SITE_URL } from "@/lib/site";

// Short-lived signed links that let someone WITHOUT a FreshHire account
// open one CV — used only for the employer "View CV" link in the Easy
// Apply email. Server-only: the signing key is the Supabase service-role
// key, which never leaves the server (it is already required by the
// /api/apply route). A token is bound to one exact CV path and expires
// after 7 days; guessing one is infeasible (256-bit HMAC).
// Logged-in viewing (own CV, admin, job owner) does not use tokens —
// /api/cv checks the Supabase session instead.

const TOKEN_TTL_SECONDS = 7 * 24 * 3600;

function signingKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("CV links are not configured.");
  return key;
}

export function mintCvViewToken(path: string): { exp: number; token: string } {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const token = createHmac("sha256", signingKey()).update(`${path}.${exp}`).digest("hex");
  return { exp, token };
}

export function verifyCvViewToken(path: string, exp: number, token: string): boolean {
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  // Never accept a token minted for the far future.
  if (exp - Math.floor(Date.now() / 1000) > TOKEN_TTL_SECONDS + 60) return false;
  let expected: string;
  try {
    expected = createHmac("sha256", signingKey()).update(`${path}.${exp}`).digest("hex");
  } catch {
    return false;
  }
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Absolute, tokenized CV link for the employer email. */
export function cvEmailViewUrl(path: string): string {
  const { exp, token } = mintCvViewToken(path);
  return `${SITE_URL}/api/cv?u=${encodeURIComponent(path)}&exp=${exp}&token=${token}`;
}
