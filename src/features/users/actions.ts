"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import { createUserSchema, updateUserSchema } from "./schema";

// Auth administration needs the service key, so authorize("ADMIN") is the gate for everything here.

export async function createUser(input: unknown): Promise<ActionResult> {
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const v = parsed.data;
  // The database trigger turns app_metadata.role into a staff profile.
  const { error } = await createServiceClient().auth.admin.createUser({
    email: v.email, password: v.password, email_confirm: true,
    user_metadata: { full_name: v.fullName, phone: v.phone }, app_metadata: { role: v.role },
  });
  if (error) {
    if (error.code === "email_exists") return fail("EMAIL_EXISTS", { email: "taken" });
    if (error.code === "weak_password") return fail("WEAK_PASSWORD");
    console.error("Create user failed:", error.code, error.message);
    return fail("UNKNOWN");
  }
  refresh();
  return done();
}

export async function updateUser(id: string, input: unknown): Promise<ActionResult> {
  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const admin = await authorize("ADMIN");
  if (!admin) return fail("FORBIDDEN");
  if (!z.uuid().safeParse(id).success) return fail("NOT_FOUND");
  const v = parsed.data;
  if (admin.id === id && (v.role !== "ADMIN" || !v.isActive)) return fail("SELF_CHANGE");

  const db = createServiceClient();
  // The profile goes first: it is what every policy checks, and it rejects removing the last admin.
  const { data, error } = await db.from("profiles")
    .update({ full_name: v.fullName, phone: v.phone || null, role: v.role, is_active: v.isActive }).eq("id", id).select("id");
  if (error) return dbFailure(error);
  if (!data.length) return fail("NOT_FOUND");
  const { error: authError } = await db.auth.admin.updateUserById(id, {
    app_metadata: { role: v.role }, user_metadata: { full_name: v.fullName, phone: v.phone }, ban_duration: v.isActive ? "none" : "876000h",
  });
  if (authError) {
    console.error("Auth user update failed:", authError.code, authError.message);
    return fail("UNKNOWN");
  }
  refresh();
  return done();
}
