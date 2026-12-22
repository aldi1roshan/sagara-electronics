import "server-only";
import { parsePage, searchTerms, type RawParams } from "@/features/catalog/params";
import { createSessionClient } from "@/lib/supabase/server";
import { first } from "@/lib/utils";
import type { CustomerRow, InquiryRow } from "@/types";

export const CUSTOMER_PAGE_SIZE = 15;

export async function listCustomers(raw: RawParams) {
  const page = parsePage(raw.page), q = (first(raw.q) ?? "").trim().slice(0, 100);
  const db = await createSessionClient();
  let query = db.from("customer_overview").select("*", { count: "exact" });
  for (const term of searchTerms(q)) query = query.like("search_text", `%${term}%`);
  const from = (page - 1) * CUSTOMER_PAGE_SIZE;
  const { data, error, count } = await query.order("last_inquiry_at", { ascending: false, nullsFirst: false }).range(from, from + CUSTOMER_PAGE_SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return { page, q, rows: (data ?? []) as CustomerRow[], total: count ?? 0 };
}

export async function getCustomer(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createSessionClient();
  const [customer, inquiries] = await Promise.all([
    db.from("customer_overview").select("*").eq("id", id).maybeSingle(),
    db.from("inquiry_overview").select("*").eq("customer_id", id).order("submitted_at", { ascending: false }).limit(100),
  ]);
  if (customer.error || inquiries.error) throw new Error((customer.error ?? inquiries.error)!.message);
  return customer.data ? { customer: customer.data as CustomerRow, inquiries: inquiries.data as InquiryRow[] } : null;
}
