import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

// Admin-only: list pending employer-posted jobs (GET) and approve/reject (POST).
// The caller must be logged in as the ADMIN_EMAIL user: their Supabase access
// token comes in the Authorization header, and the status change itself runs
// with the service role key (owners have no update policy, so they cannot
// approve their own jobs).
export const dynamic = "force-dynamic";

async function requireAdmin(req: Request) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!adminEmail || !url || !anonKey || !serviceKey) return null;

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user || data.user.email !== adminEmail) return null;

  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: pending, error: errPending } = await admin
    .from("posted_jobs")
    .select("id, title, company, location, type, category, salary, description, apply_url, apply_email, status, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  const { data: live, error: errLive } = await admin
    .from("posted_jobs")
    .select("id, title, company, location, type, category, salary, description, apply_url, apply_email, status, created_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (errPending || errLive) return NextResponse.json({ error: "Could not load jobs" }, { status: 500 });
  return NextResponse.json({ jobs: pending ?? [], live: live ?? [] });
}

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: string; action?: string } | null;
  if (!body?.id || (body.action !== "approve" && body.action !== "reject")) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const status = body.action === "approve" ? "approved" : "rejected";
  const { error } = await admin.from("posted_jobs").update({ status }).eq("id", body.id);
  if (error) return NextResponse.json({ error: "Could not update job" }, { status: 500 });
  // Approved jobs must appear on the home page immediately, not after the
  // 1-hour page cache expires.
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath(`/job/posted-${body.id}`);
  return NextResponse.json({ ok: true, status });
}

// Admin-only: fix a live job's apply link / description (e.g. point Apply at
// the role's own page instead of a generic list). Service role, like approve.
export async function PATCH(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: string; apply_url?: string; description?: string } | null;
  if (!body?.id) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const updates: Record<string, string> = {};
  if (typeof body.apply_url === "string") {
    const u = body.apply_url.trim();
    if (!/^https?:\/\//i.test(u)) {
      return NextResponse.json({ error: "Apply link must start with http:// or https://" }, { status: 400 });
    }
    updates.apply_url = u;
  }
  if (typeof body.description === "string") {
    const d = body.description.trim();
    if (!d || d.length > 5000) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    updates.description = d;
  }
  if (Object.keys(updates).length === 0) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { error } = await admin.from("posted_jobs").update(updates).eq("id", body.id);
  if (error) return NextResponse.json({ error: "Could not update job" }, { status: 500 });
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath(`/job/posted-${body.id}`);
  return NextResponse.json({ ok: true });
}

// Admin-only: delete a posted job entirely.
export async function DELETE(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { error } = await admin.from("posted_jobs").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: "Could not delete job" }, { status: 500 });
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath(`/job/posted-${body.id}`);
  return NextResponse.json({ ok: true });
}
