import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { StatGrid } from "@/components/stat";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCustomer } from "@/features/customers/queries";
import { InquiryTable } from "@/features/inquiries/inquiry-table";
import { getStaffNames } from "@/features/inquiries/queries";
import { countryName } from "@/features/inquiry/countries";
import { requirePageRole } from "@/lib/auth";
import { formatDate, formatIDR } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("customers"))("detailTitle") };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("ADMIN");
  const { id } = await params;
  const [t, locale, found, names] = await Promise.all([getTranslations("customers"), getLocale(), getCustomer(id), getStaffNames()]);
  if (!found) notFound();
  const { customer: c, inquiries } = found;
  return (
    <>
      <DashboardHeader back={{ href: "/admin/customers", label: t("title") }} title={c.company_name} description={t("since", { date: formatDate(c.created_at, locale) })} />
      <div className="space-y-6">
        <StatGrid items={[
          { label: t("inquiries"), value: String(c.inquiry_count) }, { label: t("open"), value: String(c.open_count) }, { label: t("won"), value: String(c.won_count) },
          { label: t("requestedValue"), value: formatIDR(inquiries.reduce((s, i) => s + i.total_value, 0)) },
        ]} />
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
          <Card><CardHeader title={t("contactDetails")} /><CardContent>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-[0.8125rem] text-muted-foreground">{t("contact")}</dt><dd className="font-semibold">{c.full_name}</dd></div>
              <div><dt className="text-[0.8125rem] text-muted-foreground">{t("email")}</dt><dd><a href={`mailto:${c.email}`} className="font-semibold break-all text-electric hover:underline">{c.email}</a></dd></div>
              <div><dt className="text-[0.8125rem] text-muted-foreground">{t("phone")}</dt><dd><a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`} className="font-semibold text-electric hover:underline">{c.phone}</a></dd></div>
              <div><dt className="text-[0.8125rem] text-muted-foreground">{t("country")}</dt><dd className="font-semibold">{countryName(c.country, locale)}</dd></div>
            </dl>
          </CardContent></Card>
          <Card><CardHeader title={t("inquiryHistory")} className="pb-4" /><InquiryTable rows={inquiries} basePath="/admin" names={names} /></Card>
        </div>
      </div>
    </>
  );
}
