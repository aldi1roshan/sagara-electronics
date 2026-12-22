import "server-only";
import { createClient } from "@supabase/supabase-js";
import { assertSupabaseConfigured, env } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Bypasses row level security. Use only for: public inquiry submission, rate
 * limiting, and Auth administration after an explicit ADMIN check.
 */
export function createServiceClient() {
  assertSupabaseConfigured();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not configured.");
  return createClient<Database>(env.supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
