import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { RawParams } from "@/features/catalog/params";
import { InquiryListPage } from "@/features/inquiries/inquiry-list-page";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("inquiries"))("title") };
}

export default function AdminInquiriesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  return <InquiryListPage role="ADMIN" searchParams={searchParams} />;
}
