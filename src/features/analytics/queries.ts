import "server-only";
import { z } from "zod";
import { STATUSES } from "@/features/inquiries/status";
import { createSessionClient } from "@/lib/supabase/server";
import type { InquiryStatus } from "@/types";
import type { Range } from "./range";

const count = z.number().int();
const analyticsSchema = z.object({
  volume: z.array(z.object({ day: z.string(), count })),
  statuses: z.array(z.object({ status: z.enum(STATUSES), count })),
  activity: z.array(z.object({ day: z.string(), STATUS: count, NOTE: count, FOLLOW_UP: count })),
  products: z.array(z.object({ product_id: z.string().nullable(), sku: z.string(), name_id: z.string(), name_en: z.string(), quantity: count, inquiries: count })),
});
export type Analytics = z.infer<typeof analyticsSchema>;

export async function getAnalytics({ from, to }: Range): Promise<Analytics> {
  const { data, error } = await (await createSessionClient()).rpc("inquiry_analytics", { p_from: from, p_to: to });
  if (error) throw new Error(error.message);
  return analyticsSchema.parse(data);
}

/** Inquiries per status. Row level security limits this to what the caller may see. */
export async function getStatusCounts() {
  const db = await createSessionClient();
  const results = await Promise.all(STATUSES.map((s) => db.from("inquiries").select("id", { count: "exact", head: true }).eq("status", s)));
  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error!.message);
  return Object.fromEntries(STATUSES.map((s, i) => [s, results[i].count ?? 0])) as Record<InquiryStatus, number>;
}

export async function getCatalogCounts() {
  const db = await createSessionClient();
  const head = { count: "exact", head: true } as const;
  const [products, published, categories, brands, customers] = await Promise.all([
    db.from("products").select("id", head).neq("status", "ARCHIVED"), db.from("products").select("id", head).eq("status", "PUBLISHED"),
    db.from("categories").select("id", head).is("archived_at", null), db.from("brands").select("id", head).eq("is_active", true), db.from("customers").select("id", head),
  ]);
  for (const r of [products, published, categories, brands, customers]) if (r.error) throw new Error(r.error.message);
  return { products: products.count ?? 0, published: published.count ?? 0, categories: categories.count ?? 0, brands: brands.count ?? 0, customers: customers.count ?? 0 };
}
