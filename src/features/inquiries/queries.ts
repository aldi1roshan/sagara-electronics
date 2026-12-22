import "server-only";
import { parsePage, searchTerms, type RawParams } from "@/features/catalog/params";
import { createSessionClient } from "@/lib/supabase/server";
import { first } from "@/lib/utils";
import type { ActivityRow, InquiryRow, InquiryStatus } from "@/types";
import { STATUSES } from "./status";

export const INQUIRY_PAGE_SIZE = 15;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export function parseInquiryFilters(raw: RawParams) {
  const pick = (key: string, valid: (v: string) => boolean) => { const v = first(raw[key]) ?? ""; return valid(v) ? v : ""; };
  const day = (v: string) => DAY.test(v) && !Number.isNaN(Date.parse(v));
  return {
    page: parsePage(raw.page),
    values: {
      q: (first(raw.q) ?? "").trim().slice(0, 100),
      status: pick("status", (v) => STATUSES.includes(v as InquiryStatus)),
      sales: pick("sales", (v) => v === "none" || UUID.test(v)),
      from: pick("from", day), to: pick("to", day),
    },
  };
}

export async function listInquiries({ page, values }: ReturnType<typeof parseInquiryFilters>) {
  const db = await createSessionClient();
  let query = db.from("inquiry_overview").select("*", { count: "exact" });
  for (const term of searchTerms(values.q)) query = query.like("search_text", `%${term}%`);
  if (values.status) query = query.eq("status", values.status as InquiryStatus);
  if (values.sales === "none") query = query.is("assigned_to", null);
  else if (values.sales) query = query.eq("assigned_to", values.sales);
  if (values.from) query = query.gte("submitted_at", `${values.from}T00:00:00+07:00`);
  if (values.to) query = query.lte("submitted_at", `${values.to}T23:59:59.999+07:00`);
  const from = (page - 1) * INQUIRY_PAGE_SIZE;
  const { data, error, count } = await query.order("submitted_at", { ascending: false }).range(from, from + INQUIRY_PAGE_SIZE - 1);
  if (error?.code === "PGRST103") return { rows: [], total: 0 };
  if (error) throw new Error(error.message);
  return { rows: data as InquiryRow[], total: count ?? 0 };
}

/** id -> name of every staff member, for history and assignment labels. */
export async function getStaffNames() {
  const db = await createSessionClient();
  const { data, error } = await db.rpc("get_staff_directory");
  if (error) throw new Error(error.message);
  return new Map(data.map((s) => [s.id, s.full_name]));
}

export async function getActiveSales() {
  const db = await createSessionClient();
  const { data, error } = await db.from("profiles").select("id, full_name").eq("role", "SALES").eq("is_active", true).order("full_name");
  if (error) throw new Error(error.message);
  return data;
}

export async function getInquiry(id: string) {
  if (!UUID.test(id)) return null;
  const db = await createSessionClient();
  const { data, error } = await db.from("inquiries").select(`
    id, inquiry_number, status, message, contact_name, contact_company, contact_email, contact_phone, contact_country, locale,
    assigned_to, submitted_at, updated_at, customer_id,
    customers(id, full_name, company_name, email, phone, country),
    inquiry_items(id, product_id, product_name_id, product_name_en, sku_snapshot, quantity, unit_price_snapshot, products(slug, status)),
    inquiry_status_history(id, previous_status, new_status, changed_by, description, created_at),
    inquiry_internal_notes(id, body, author_id, created_at),
    inquiry_follow_ups(id, type, summary, scheduled_at, completed_at, author_id, created_at)
  `).eq("id", id)
    .order("created_at", { referencedTable: "inquiry_status_history", ascending: false })
    .order("created_at", { referencedTable: "inquiry_internal_notes", ascending: false })
    .order("scheduled_at", { referencedTable: "inquiry_follow_ups", ascending: false })
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getRecentActivity(limit = 8) {
  const db = await createSessionClient();
  const { data, error } = await db.from("inquiry_activity").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return data as ActivityRow[];
}
