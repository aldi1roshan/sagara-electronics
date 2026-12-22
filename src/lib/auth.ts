import "server-only";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import type { Role } from "@/types";
import { createSessionClient } from "./supabase/server";

export type Staff = { id: string; email: string; full_name: string; phone: string | null; role: Role };

export const homeFor = (role: Role) => (role === "ADMIN" ? "/admin" : "/sales");

/** The signed-in, active staff member, verified with the Auth server. Deduplicated per request. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles")
    .select("id, email, full_name, phone, role, is_active").eq("id", user.id).maybeSingle();
  if (!data?.is_active) return null;
  const { id, email, full_name, phone, role } = data;
  return { id, email, full_name, phone, role };
});

/** Page guard: call at the top of every dashboard page, not only in layouts. */
export async function requirePageRole(role: Role): Promise<Staff> {
  const [staff, locale] = await Promise.all([getStaff(), getLocale()]);
  if (!staff) return redirect({ href: "/login", locale });
  if (staff.role !== role) return redirect({ href: homeFor(staff.role), locale });
  return staff;
}

/** Action guard: returns null when the caller may not proceed. */
export async function authorize(role?: Role): Promise<Staff | null> {
  const staff = await getStaff();
  return staff && (!role || staff.role === role) ? staff : null;
}
