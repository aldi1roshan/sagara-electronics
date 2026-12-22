import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { RawParams } from "@/features/catalog/params";
import { AuthCard } from "@/features/auth/auth-card";
import { ForgotForm } from "@/features/auth/forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("forgotTitle") };
}

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const [t, query] = await Promise.all([getTranslations("auth"), searchParams]);
  return <AuthCard title={t("forgotTitle")} description={t("forgotText")}><ForgotForm expired={query.expired === "1"} /></AuthCard>;
}
