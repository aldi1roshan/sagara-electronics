import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("terms");
  return pageMetadata(await getLocale(), "/terms", { title: t("title") });
}

export default function TermsPage() {
  return <LegalPage page="terms" />;
}
