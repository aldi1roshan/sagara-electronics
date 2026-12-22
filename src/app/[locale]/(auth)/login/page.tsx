import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/auth-card";
import { LoginForm } from "@/features/auth/forms";
import { redirect } from "@/i18n/navigation";
import { getStaff, homeFor } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("loginTitle") };
}

export default async function LoginPage() {
  const [t, staff] = await Promise.all([getTranslations("auth"), getStaff()]);
  if (staff) redirect({ href: homeFor(staff.role), locale: await getLocale() });
  return <AuthCard title={t("loginTitle")} description={t("loginText")}><LoginForm /></AuthCard>;
}
