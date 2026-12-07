import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import {
  CV_BUCKET,
  isStorageCvPath,
  isLegacyCloudinaryCv,
  storageCvOwner,
} from "@/lib/cvStore";
import { verifyCvViewToken } from "@/lib/cvToken";

// Serves a stored CV PDF through the app itself.
// Why this route exists: CVs used to be viewed through their raw
// Cloudinary URL, but Cloudinary's free plan blocks original-PDF
// delivery ("deny or ACL failure" — see cloudinary.com/documentation
// "How to Upload, Manage, and Deliver PDF Files": a default security
// setting on Free accounts blocks PDF/archive delivery, fixable only
// from the Console Security settings). So CVs now live in Supabase
// Storage (private bucket) and this route streams them.
//
// Security:
// - Only exact storage paths in our own bucket are ever served — the
//   route never fetches an arbitrary URL, so there is no SSRF.
// - Who may view a CV: the owner (path folder == their user id), the
//   admin (ADMIN_EMAIL), the owner of a job the applicant applied to,
//   or anyone holding a short-lived signed email token (see lib/cvToken).
// - Legacy Cloudinary CVs answer 410: they can never be viewed again;
//   the owner re-uploads once from their profile.
export const dynamic = "force-dynamic";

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

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const stored = params.get("u")?.trim() ?? "";
  if (!stored) return NextResponse.json({ error: "No CV specified." }, { status: 400 });

  // Pre-Dec-7 CVs stored on Cloudinary: PDF delivery is blocked there
  // for this account, so there is nothing to serve. The owner must
  // re-upload from their profile (one time).
  if (isLegacyCloudinaryCv(stored)) {
    return new NextResponse(
      "This CV was uploaded before the storage fix and can no longer be opened. Please upload your CV again from your FreshHire profile.",
      { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
  if (!isStorageCvPath(stored)) {
    return NextResponse.json({ error: "Not a valid CV link." }, { status: 400 });
  }

  // Authorization: signed email token first (no login needed), then the
  // logged-in session (owner / admin / job owner).
  const expRaw = params.get("exp");
  const token = params.get("token") ?? "";
  const exp = expRaw ? Number(expRaw) : NaN;
  let authorized = false;
  if (expRaw && token && verifyCvViewToken(stored, exp, token)) {
    authorized = true;
  } else {
    const user = await getUser(req);
    if (!user) return NextResponse.json({ error: "Log in to view this CV." }, { status: 401 });
    const ip = clientIp(req);
    if (
      !rateLimit(`cv-view:user:${user.id}`, 120, 3600_000) ||
      !rateLimit(`cv-view:ip:${ip}`, 120, 3600_000)
    ) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }
    if (user.email === process.env.ADMIN_EMAIL) authorized = true;
    else if (storageCvOwner(stored) === user.id) authorized = true;
    else {
      // The owner of a job this applicant applied to.
      const admin = serviceClient();
      const { data: apps } = await admin
        .from("applications")
        .select("posted_job_id")
        .eq("cv_url", stored);
      const jobIds = (apps ?? []).map((a) => a.posted_job_id as string);
      if (jobIds.length > 0) {
        const { data: jobs } = await admin
          .from("posted_jobs")
          .select("user_id")
          .in("id", jobIds);
        authorized = (jobs ?? []).some((j) => j.user_id === user.id);
      }
    }
  }
  if (!authorized) return NextResponse.json({ error: "You cannot view this CV." }, { status: 403 });

  const admin = serviceClient();
  const objectPath = stored.slice(`${CV_BUCKET}/`.length);
  const { data, error } = await admin.storage.from(CV_BUCKET).download(objectPath);
  if (error || !data) return NextResponse.json({ error: "CV not found." }, { status: 404 });
  return new NextResponse(data, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="cv.pdf"',
      "Content-Length": String(data.size),
      "Cache-Control": "private, max-age=0, no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
