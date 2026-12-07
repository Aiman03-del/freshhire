/** Shared profile-completion logic: 7 slots, CV (file or link) counts as one. */
export interface ProfileRow {
  avatar_url?: string | null;
  display_name?: string | null;
  headline?: string | null;
  bio?: string | null;
  skills?: string | null;
  location?: string | null;
  cv_url?: string | null;
  cv_link?: string | null;
}

export const PROFILE_SLOTS: { key: keyof ProfileRow; label: string }[] = [
  { key: "avatar_url", label: "Add a profile photo" },
  { key: "display_name", label: "Add your name" },
  { key: "headline", label: "Add a headline" },
  { key: "bio", label: "Write a short bio" },
  { key: "skills", label: "Add your skills" },
  { key: "location", label: "Add your location" },
];

function filled(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function completionPercent(row: ProfileRow | null | undefined): number {
  if (!row) return 0;
  let done = PROFILE_SLOTS.filter((s) => filled(row[s.key])).length;
  if (filled(row.cv_url) || filled(row.cv_link)) done += 1;
  return Math.round((done / 7) * 100);
}

export function missingSlots(row: ProfileRow | null | undefined): string[] {
  const missing = PROFILE_SLOTS.filter((s) => !filled(row?.[s.key])).map(
    (s) => s.label
  );
  if (!filled(row?.cv_url) && !filled(row?.cv_link)) missing.push("Upload your CV");
  return missing;
}
