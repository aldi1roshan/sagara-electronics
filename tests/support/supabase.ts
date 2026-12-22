import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import type { Database } from "@/types/database";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Tests need the local Supabase stack; see README.md.`);
  return value;
};

const url = need("NEXT_PUBLIC_SUPABASE_URL");
// These tests create and delete records, so they must never reach a hosted project.
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("Refusing to run tests against a non-local Supabase project.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const PASSWORD = need("SEED_USER_PASSWORD");
export const email = (user: string) => `${user}@sagara-electronics.example`;
export const service = createClient<Database>(url, need("SUPABASE_SECRET_KEY"), options);
export const anonymous = () => createClient<Database>(url, need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), options);

export async function signedIn(user: string, password = PASSWORD) {
  const client = anonymous();
  const { data, error } = await client.auth.signInWithPassword({ email: user.includes("@") ? user : email(user), password });
  if (error) throw error;
  return Object.assign(client, { userId: data.user.id });
}

/** Test customers use this domain, so cleanup can find them. */
export const TEST_DOMAIN = "sagara-test.example";
export async function removeTestCustomers(prefix = "") {
  const { data } = await service.from("customers").select("id").like("email_normalized", `${prefix}%@${TEST_DOMAIN}`);
  const ids = (data ?? []).map((c) => c.id);
  if (!ids.length) return;
  await service.from("inquiries").delete().in("customer_id", ids).throwOnError();
  await service.from("customers").delete().in("id", ids).throwOnError();
}
