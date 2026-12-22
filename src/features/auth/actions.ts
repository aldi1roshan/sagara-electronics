"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { getStaff, homeFor } from "@/lib/auth";
import { env } from "@/lib/env";
import { allowRequest } from "@/lib/rate-limit";
import { createSessionClient } from "@/lib/supabase/server";
import { forgotSchema, loginSchema, resetSchema } from "./schema";

export async function login(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { email, password } = parsed.data;
  try {
    if (!(await allowRequest("login", 20, 900)) || !(await allowRequest("login-email", 8, 900, email.toLowerCase()))) return fail("RATE_LIMITED");
    const supabase = await createSessionClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.code === "user_banned") return fail("ACCOUNT_INACTIVE");
      return fail(error.status === 400 ? "INVALID_CREDENTIALS" : error.status === 429 ? "RATE_LIMITED" : "UNKNOWN");
    }
    const { data: profile } = await supabase.from("profiles").select("role, is_active").eq("id", data.user.id).maybeSingle();
    if (!profile?.is_active) {
      await supabase.auth.signOut();
      return fail("ACCOUNT_INACTIVE");
    }
    return done({ home: homeFor(profile.role) });
  } catch (error) {
    console.error("Login failed:", error);
    return fail("UNKNOWN");
  }
}

export async function logout() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect({ href: "/login", locale: await getLocale() });
}

/** Always reports success, so the form cannot be used to discover which emails have accounts. */
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  try {
    if (!(await allowRequest("reset", 5, 3600))) return fail("RATE_LIMITED");
    const locale = await getLocale();
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${env.siteUrl}/auth/callback?next=/${locale}/reset-password`,
    });
    if (error) console.error("Password reset email:", error.code, error.message);
    return done();
  } catch (error) {
    console.error("Password reset failed:", error);
    return fail("UNKNOWN");
  }
}

export async function updatePassword(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const staff = await getStaff();
  if (!staff) return fail("SESSION_EXPIRED");
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password" || error.code === "same_password") return fail("WEAK_PASSWORD");
    return dbFailure(error);
  }
  // Sign out other devices: a reset often follows a suspected compromise.
  await supabase.auth.signOut({ scope: "others" });
  return done({ home: homeFor(staff.role) });
}
