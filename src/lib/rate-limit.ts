import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "./supabase/admin";

/**
 * Fixed-window limiter stored in Postgres, so it holds across serverless
 * instances. IP addresses are only ever stored as a keyed hash.
 */
export async function allowRequest(action: string, max: number, windowSeconds: number, subject?: string) {
  const h = await headers();
  // Vercel sets x-forwarded-for itself and discards client-supplied values.
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SECRET_KEY || "";
  const hash = createHmac("sha256", salt).update(subject ?? ip).digest("hex").slice(0, 32);
  const { data, error } = await createServiceClient().rpc("consume_rate_limit", {
    p_bucket: `${action}:${hash}`, p_max: max, p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limit check failed: ${error.message}`);
  return data;
}
