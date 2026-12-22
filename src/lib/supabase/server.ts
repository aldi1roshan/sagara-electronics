import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { assertSupabaseConfigured, env, sessionCookieOptions } from "@/lib/env";
import type { Database } from "@/types/database";

/** Client acting as the signed-in user. Row level security applies to every query. */
export async function createSessionClient() {
  assertSupabaseConfigured();
  const store = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          for (const { name, value, options } of items) store.set(name, value, { ...options, ...sessionCookieOptions });
        } catch {
          // Server Components cannot write cookies; src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
