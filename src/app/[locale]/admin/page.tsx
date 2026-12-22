import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { StatGrid } from "@/components/stat";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { ActivityList } from "@/features/analytics/activity-list";
import { ActivityChart, ChartTable, RankedBars, VolumeChart } from "@/features/analytics/charts";
import { getAnalytics, getCatalogCounts, getStatusCounts } from "@/features/analytics/queries";
import { bucketize, parseRange } from "@/features/analytics/range";
import { RangePicker } from "@/features/analytics/range-picker";
import type { RawParams } from "@/features/catalog/params";
import { InquiryTable } from "@/features/inquiries/inquiry-table";
import { getRecentActivity, getStaffNames, listInquiries, parseInquiryFilters } from "@/features/inquiries/queries";
import { IN_PROGRESS, STATUSES } from "@/features/inquiries/status";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("overview"))("title") };
}

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const admin = await requirePageRole("ADMIN");
  const range = parseRange(await searchParams);
  const [t, ta, ts, locale, analytics, status, catalog, recent, activity, names] = await Promise.all([
    getTranslations("overview"), getTranslations("analytics"), getTranslations("status"), getLocale(), getAnalytics(range), getStatusCounts(), getCatalogCounts(),
    listInquiries(parseInquiryFilters({})), getRecentActivity(), getStaffNames(),
  ]);
  const n = (value: number) => formatNumber(value, locale);
  const volume = bucketize(analytics.volume, ["count"]), acts = bucketize(analytics.activity, ["STATUS", "NOTE", "FOLLOW_UP"]);
  const inRange = analytics.volume.reduce((s, d) => s + d.count, 0);
  const statusRows = STATUSES.map((s) => ({ label: ts(s), value: analytics.statuses.find((x) => x.status === s)?.count ?? 0 }));
  const empty = <p className="py-16 text-center text-sm text-muted-foreground">{ta("noData")}</p>;
  return (
    <>
      <DashboardHeader title={t("greeting", { name: admin.full_name.split(" ")[0] })} description={t("adminText")} />
      <StatGrid items={[
        { label: t("newInquiries"), value: n(status.NEW), href: { pathname: "/admin/inquiries", query: { status: "NEW" } } },
        { label: t("inProgress"), value: n(IN_PROGRESS.reduce((s, k) => s + status[k], 0)), href: "/admin/inquiries" },
        { label: t("totalInquiries"), value: n(Object.values(status).reduce((a, b) => a + b, 0)), href: "/admin/inquiries" },
        { label: t("totalCustomers"), value: n(catalog.customers), href: "/admin/customers" },
        { label: t("totalProducts"), value: n(catalog.products), href: "/admin/products" },
        { label: t("publishedProducts"), value: n(catalog.published), href: { pathname: "/admin/products", query: { status: "PUBLISHED" } } },
        { label: t("categories"), value: n(catalog.categories), href: "/admin/categories" }, { label: t("brands"), value: n(catalog.brands), href: "/admin/brands" },
      ]} />
      <section className="mt-8" aria-labelledby="analytics">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="analytics" className="text-lg font-bold text-navy">{ta("title")}</h2><RangePicker range={range} /></div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card><CardHeader title={ta("volume")} description={ta("volumeText", { count: inRange, unit: ta(`unit.${volume.unit}`) })} /><CardContent>{inRange ? <><VolumeChart {...volume} /><ChartTable {...volume} series={[{ key: "count", label: ta("inquiries") }]} /></> : empty}</CardContent></Card>
          <Card><CardHeader title={ta("statuses")} description={ta("statusesText")} /><CardContent>{inRange ? <RankedBars rows={statusRows} valueName={ta("inquiries")} /> : empty}</CardContent></Card>
          <Card><CardHeader title={ta("topProducts")} description={ta("topProductsText")} /><CardContent>{analytics.products.length ? <RankedBars rows={analytics.products.map((p) => ({ label: localized(p, "name", locale), value: p.inquiries }))} valueName={ta("inquiries")} /> : empty}</CardContent></Card>
          <Card><CardHeader title={ta("activity")} description={ta("activityText", { unit: ta(`unit.${acts.unit}`) })} /><CardContent>{analytics.activity.some((d) => d.STATUS + d.NOTE + d.FOLLOW_UP) ? <><ActivityChart {...acts} /><ChartTable {...acts} series={(["STATUS", "NOTE", "FOLLOW_UP"] as const).map((key) => ({ key, label: ta(`kind.${key}`) }))} /></> : empty}</CardContent></Card>
        </div>
      </section>
      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card><CardHeader title={t("recentInquiries")} className="pb-4" action={<Link href="/admin/inquiries" className="text-sm font-semibold text-electric hover:underline">{t("viewAll")}</Link>} /><InquiryTable compact rows={recent.rows.slice(0, 6)} basePath="/admin" names={names} /></Card>
          <Card><CardHeader title={t("popularProducts")} description={t("popularText")} className="pb-4" />
            {analytics.products.length ? <Table><thead><tr><Th>{t("product")}</Th><Th className="text-right">{ta("inquiries")}</Th><Th className="text-right">{t("unitsRequested")}</Th></tr></thead>
              <tbody>{analytics.products.slice(0, 5).map((p) => <Tr key={p.sku}><Td>{p.product_id ? <Link href={`/admin/products/${p.product_id}/edit`} className="font-semibold hover:text-electric hover:underline">{localized(p, "name", locale)}</Link> : localized(p, "name", locale)}<span className="block text-[0.8125rem] text-muted-foreground">{p.sku}</span></Td><Td className="text-right tabular-nums">{n(p.inquiries)}</Td><Td className="text-right tabular-nums">{n(p.quantity)}</Td></Tr>)}</tbody></Table> : empty}
          </Card>
        </div>
        <Card><CardHeader title={t("latestActivity")} /><CardContent><ActivityList rows={activity} names={names} basePath="/admin" /></CardContent></Card>
      </div>
    </>
  );
}
