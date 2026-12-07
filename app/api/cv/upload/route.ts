import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { CV_BUCKET } from "@/lib/cvStore";

// Uploads a CV PDF to Supabase Storage (private bucket "cvs").
// CVs moved here from Cloudinary on Dec 7 2026: Cloudinary's free plan
// blocks original-PDF delivery, so a Cloudinary-stored CV could be
// uploaded but never viewed. Storage serves the file through /api/cv.
// Avatars still upload to Cloudinary (JPGs deliver fine there).
// The bucket is created on first use if it does not exist yet — the
// service-role key below is server-only, never sent to the client.
// PDF check: .pdf name, <= 5 MB, and the %PDF- magic bytes.
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

async function getUser(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Service role is not configured.");
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Log in to upload a CV." }, { status: 401 });
  if (!rateLimit(`cv-upload:user:${user.id}`, 10, 3600_000)) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No PDF file." }, { status: 400 });
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "CV must be under 5 MB." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "CV must be a PDF file." }, { status: 400 });
  }
  const head = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
  if (head !== "%PDF-") {
    return NextResponse.json({ error: "That file is not a real PDF." }, { status: 400 });
  }

  const admin = serviceClient();
  // Create the private bucket on first use (no-op once it exists).
  const { data: bucket } = await admin.storage.getBucket(CV_BUCKET);
  if (!bucket) {
    const { error: mkErr } = await admin.storage.createBucket(CV_BUCKET, { public: false });
    if (mkErr && !/already exists/i.test(mkErr.message)) {
      return NextResponse.json({ error: "Could not prepare CV storage. Try again." }, { status: 500 });
    }
  }

  const objectPath = `${user.id}/${randomUUID()}.pdf`;
  const { error: upErr } = await admin.storage.from(CV_BUCKET).upload(objectPath, file, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (upErr) return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 });
  return NextResponse.json({ path: `${CV_BUCKET}/${objectPath}` });
}
