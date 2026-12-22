import "server-only";
import { createClient } from "@supabase/supabase-js";
import { assertSupabaseConfigured, env } from "@/lib/env";
import type { Database } from "@/types/database";

/** Anonymous client for public pages. Never carries a session, so its results are safe to cache. */
export function createPublicClient() {
  assertSupabaseConfigured();
  return createClient<Database>(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
