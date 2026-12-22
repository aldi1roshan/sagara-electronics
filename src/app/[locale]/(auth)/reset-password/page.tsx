import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/auth-card";
import { ResetForm } from "@/features/auth/forms";
import { redirect } from "@/i18n/navigation";
import { getStaff } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("resetTitle") };
}

/** Reached from a reset email, or from the account menu to change a password. */
export default async function ResetPasswordPage() {
  const [t, staff] = await Promise.all([getTranslations("auth"), getStaff()]);
  if (!staff) return redirect({ href: "/forgot-password", locale: await getLocale() });
  return <AuthCard title={t("resetTitle")} description={t("resetText", { email: staff.email })}><ResetForm /></AuthCard>;
}
