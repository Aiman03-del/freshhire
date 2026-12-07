// Tiny in-memory per-user / per-IP rate limiter for API routes.
// Best-effort on serverless (state lives per instance, not shared across
// Vercel's edge instances) — it stops casual flooding and email-bombing,
// it is not a substitute for the Turnstile CAPTCHA on the same routes.
const buckets = new Map<string, { count: number; resetAt: number }>();

/** Returns true if the call is allowed, false if the limit is hit. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hit = buckets.get(key);
  if (!hit || hit.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (hit.count >= limit) return false;
  hit.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// Drop expired buckets so the map does not grow forever.
export function pruneRateLimits() {
  if (buckets.size < 500) return;
  const now = Date.now();
  for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
}
