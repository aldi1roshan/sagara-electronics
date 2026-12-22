import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import type { InquiryRow } from "@/types";

export async function listUsers() {
  const db = await createSessionClient();
  const [users, open] = await Promise.all([
    db.from("profiles").select("id, email, full_name, phone, role, is_active, created_at").order("role").order("full_name"),
    db.from("inquiries").select("assigned_to").in("status", ["ASSIGNED", "CONTACTED", "QUOTED"]).not("assigned_to", "is", null),
  ]);
  if (users.error || open.error) throw new Error((users.error ?? open.error)!.message);
  return users.data.map((u) => ({ ...u, openInquiries: open.data.filter((i) => i.assigned_to === u.id).length }));
}

/** Caller must have passed requirePageRole("ADMIN"): the last sign-in time comes from the Auth admin API. */
export async function getUser(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createSessionClient();
  const [profile, inquiries, auth] = await Promise.all([
    db.from("profiles").select("id, email, full_name, phone, role, is_active, created_at").eq("id", id).maybeSingle(),
    db.from("inquiry_overview").select("*").eq("assigned_to", id).order("submitted_at", { ascending: false }).limit(100),
    createServiceClient().auth.admin.getUserById(id),
  ]);
  if (profile.error || inquiries.error) throw new Error((profile.error ?? inquiries.error)!.message);
  return profile.data ? { profile: profile.data, inquiries: inquiries.data as InquiryRow[], lastSignIn: auth.data.user?.last_sign_in_at ?? null } : null;
}
