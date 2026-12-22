import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { InquiryBuilder } from "@/features/inquiry/inquiry-builder";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("inquiry");
  return pageMetadata(await getLocale(), "/inquiry", { title: t("title"), robots: { index: false } });
}

export default async function InquiryPage() {
  const t = await getTranslations("inquiry");
  return (
    <>
      <PageHeader title={t("title")} description={t("pageDescription")} />
      <div className="container-page py-10"><InquiryBuilder /></div>
    </>
  );
}
