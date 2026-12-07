import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser client for FreshHire auth + saved jobs.
// Keys come from Vercel environment variables (never from a .env file in git).
// The anon key is public by design — row-level security in Supabase is what
// protects each user's rows.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    if (!url || !anonKey) {
      throw new Error("Supabase is not configured (missing env vars).");
    }
    client = createClient(url, anonKey);
  }
  return client;
}

export interface SavedJobRow {
  id: string;
  user_id: string;
  job_id: string;
  job_title: string | null;
  company: string | null;
  job_url: string | null;
  created_at: string;
}
