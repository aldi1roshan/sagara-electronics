import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { StatGrid } from "@/components/stat";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ActivityList } from "@/features/analytics/activity-list";
import { getStatusCounts } from "@/features/analytics/queries";
import { InquiryTable } from "@/features/inquiries/inquiry-table";
import { getRecentActivity, getStaffNames, listInquiries, parseInquiryFilters } from "@/features/inquiries/queries";
import { IN_PROGRESS } from "@/features/inquiries/status";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import type { InquiryStatus } from "@/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("overview"))("title") };
}

export default async function SalesOverviewPage() {
  const staff = await requirePageRole("SALES");
  const [t, locale, status, recent, activity, names] = await Promise.all([
    getTranslations("overview"), getLocale(), getStatusCounts(), listInquiries(parseInquiryFilters({})), getRecentActivity(), getStaffNames(),
  ]);
  const stat = (label: string, value: number, s?: InquiryStatus) => ({ label, value: formatNumber(value, locale), href: s ? { pathname: "/sales/inquiries", query: { status: s } } : "/sales/inquiries" });
  return (
    <>
      <DashboardHeader title={t("greeting", { name: staff.full_name.split(" ")[0] })} description={t("salesText")} />
      <StatGrid items={[
        stat(t("myAssigned"), Object.values(status).reduce((a, b) => a + b, 0)), stat(t("newForYou"), status.ASSIGNED, "ASSIGNED"),
        stat(t("inProgress"), IN_PROGRESS.reduce((s, k) => s + status[k], 0)), stat(t("contacted"), status.CONTACTED, "CONTACTED"),
        stat(t("quoted"), status.QUOTED, "QUOTED"), stat(t("won"), status.WON, "WON"), stat(t("lost"), status.LOST, "LOST"), stat(t("closed"), status.CLOSED, "CLOSED"),
      ]} />
      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card><CardHeader title={t("myRecent")} className="pb-4" action={<Link href="/sales/inquiries" className="text-sm font-semibold text-electric hover:underline">{t("viewAll")}</Link>} /><InquiryTable compact rows={recent.rows.slice(0, 8)} basePath="/sales" /></Card>
        <Card><CardHeader title={t("latestActivity")} /><CardContent><ActivityList rows={activity} names={names} basePath="/sales" /></CardContent></Card>
      </div>
    </>
  );
}
