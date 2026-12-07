import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rateLimit";

// Signs a direct browser upload to Cloudinary (signed upload, no preset).
// Only logged-in users get a signature. The API secret never leaves the
// server. The signature covers folder + resource_type + allowed_formats +
// timestamp, so the browser cannot change the file type: avatars must be
// jpg/png/webp images (≤2 MB, checked client-side) and CVs must be PDFs
// (≤5 MB). Cloudinary enforces the signed parameters; file size has no
// signed parameter, so it is validated in the client before uploading.
export const dynamic = "force-dynamic";

const KINDS = {
  avatar: {
    folder: "freshhire/avatars",
    resource_type: "image",
    allowed_formats: "jpg,jpeg,png,webp",
    maxBytes: 2 * 1024 * 1024,
  },
  cv: {
    folder: "freshhire/cv",
    resource_type: "raw",
    allowed_formats: "pdf",
    maxBytes: 5 * 1024 * 1024,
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
  const kind =
    body?.kind === "cv" ? "cv" : body?.kind === "avatar" ? "avatar" : body?.folder === "freshhire/cv" ? "cv" : "avatar";
  const cfg = KINDS[kind];
  const timestamp = Math.floor(Date.now() / 1000);
  // Cloudinary signs sorted key=value pairs, then the secret, SHA-1.
  const toSign = `allowed_formats=${cfg.allowed_formats}&folder=${cfg.folder}&resource_type=${cfg.resource_type}&timestamp=${timestamp}${apiSecret}`;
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
