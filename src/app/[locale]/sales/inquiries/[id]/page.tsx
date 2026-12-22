import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { InquiryDetailPage } from "@/features/inquiries/inquiry-detail-page";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("inquiries"))("detailTitle") };
}

export default function SalesInquiryPage({ params }: { params: Promise<{ id: string }> }) {
  return <InquiryDetailPage role="SALES" params={params} />;
}
