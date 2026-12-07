// CV storage helpers — shared by client components and server routes.
// No secrets in this file: it only classifies stored CV values and builds
// the app view link. All secret use lives in server route handlers.
//
// Since Dec 7 2026 CVs are stored in Supabase Storage (private bucket
// "cvs", path "cvs/<userId>/<uuid>.pdf") and viewed through /api/cv, which
// auth-gates every request. Older CVs still hold a Cloudinary URL —
// Cloudinary's free plan blocks original-PDF delivery ("deny or ACL
// failure"), so those can never be viewed again and the owner must
// re-upload once. Avatars stay on Cloudinary (JPGs deliver fine).

export const CV_BUCKET = "cvs";

/** A Supabase Storage CV path: cvs/<userId>/<file>.pdf — nothing else. */
export function isStorageCvPath(u: string | null | undefined): u is string {
  if (!u) return false;
  // Two segments only, no "..", no backslashes, .pdf extension.
  return /^cvs\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\.pdf$/.test(u) && !u.includes("..");
}

/** The user id embedded in a storage CV path (the folder name). */
export function storageCvOwner(path: string): string {
  return path.split("/")[1] ?? "";
}

/** A pre-Dec-7 CV stored on Cloudinary — viewable nowhere (PDF delivery
 *  blocked on the free plan). The route answers 410 for these. */
export function isLegacyCloudinaryCv(u: string | null | undefined): boolean {
  if (!u) return false;
  return u.startsWith("https://res.cloudinary.com/") && u.includes("/freshhire/cv/");
}

/** The in-app link that opens a stored CV (either kind). */
export function cvViewHref(storedValue: string): string {
  return `/api/cv?u=${encodeURIComponent(storedValue)}`;
}
