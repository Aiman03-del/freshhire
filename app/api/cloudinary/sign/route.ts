import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rateLimit";

// Signs a direct browser upload to Cloudinary (signed upload, no preset).
// Only logged-in users get a signature. The API secret never leaves the
// server. The signature covers allowed_formats + folder + timestamp.
// Cloudinary's rule (see cloudinary.com/documentation/signatures): the
// signed string includes every parameter sent EXCEPT file, cloud_name,
// resource_type and api_key. Including resource_type (as the previous
// version did) makes Cloudinary reject the upload with 401 "Invalid
// Signature" — that broke ALL avatar/CV uploads live (Dec 7 2026).
// The browser still sends resource_type only via the endpoint URL
// (.../v1_1/<cloud>/<resource_type>/upload), never in the signed string
// or the form body.
// AVATARS ONLY now: CVs moved to Supabase Storage (/api/cv/upload) on
// Dec 7 2026 because Cloudinary's free plan blocks original-PDF
// delivery — a Cloudinary-stored CV could be uploaded but never viewed.
// File size has no signed parameter, so it is validated in the client
// before uploading.
export const dynamic = "force-dynamic";

const KINDS = {
  avatar: {
    folder: "freshhire/avatars",
    resource_type: "image",
    allowed_formats: "jpg,jpeg,png,webp",
    maxBytes: 2 * 1024 * 1024,
  },
} as const;

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!url || !anonKey || !cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Upload is not configured" }, { status: 500 });
  }

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!rateLimit(`sign:user:${data.user.id}`, 30, 3600_000)) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as { kind?: string; folder?: string } | null;
  // CVs no longer upload through Cloudinary (see header comment).
  if (body?.kind === "cv" || body?.folder === "freshhire/cv") {
    return NextResponse.json({ error: "CVs upload through /api/cv/upload now." }, { status: 400 });
  }
  const cfg = KINDS.avatar;
  const timestamp = Math.floor(Date.now() / 1000);
  // Cloudinary signs sorted key=value pairs, then the secret, SHA-1.
  // resource_type is EXCLUDED by Cloudinary's rule (it travels in the
  // endpoint URL, not the signature) — including it breaks the signature.
  const toSign = `allowed_formats=${cfg.allowed_formats}&folder=${cfg.folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: cfg.folder,
    resource_type: cfg.resource_type,
    allowed_formats: cfg.allowed_formats,
    maxBytes: cfg.maxBytes,
  });
}
