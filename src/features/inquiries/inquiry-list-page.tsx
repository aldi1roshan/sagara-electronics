import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ListFilters } from "@/components/list-filters";
import { Pagination } from "@/components/pagination";
import { Card } from "@/components/ui/card";
import type { RawParams } from "@/features/catalog/params";
import { homeFor, requirePageRole } from "@/lib/auth";
import type { Role } from "@/types";
import { InquiryTable } from "./inquiry-table";
import { getActiveSales, getStaffNames, INQUIRY_PAGE_SIZE, listInquiries, parseInquiryFilters } from "./queries";
import { STATUSES } from "./status";

export async function InquiryListPage({ role, searchParams }: { role: Role; searchParams: Promise<RawParams> }) {
  await requirePageRole(role);
  const filters = parseInquiryFilters(await searchParams);
  const admin = role === "ADMIN", basePath = homeFor(role);
  if (!admin) filters.values.sales = "";
  const [t, ts, { rows, total }, names, sales] = await Promise.all([
    getTranslations("inquiries"), getTranslations("status"), listInquiries(filters), admin ? getStaffNames() : undefined, admin ? getActiveSales() : [],
  ]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t(admin ? "adminText" : "salesText")} />
      <Card>
        <ListFilters values={filters.values} placeholder={t("searchPlaceholder")} dates selects={[
          { name: "status", label: t("status"), options: STATUSES.map((s) => ({ value: s, label: ts(s) })) },
          ...(admin ? [{ name: "sales", label: t("assignee"), options: [{ value: "none", label: t("unassigned") }, ...sales.map((s) => ({ value: s.id, label: s.full_name }))] }] : []),
        ]} />
        <InquiryTable rows={rows} basePath={basePath} names={names} />
      </Card>
      <div className="mt-5"><Pagination page={filters.page} pageSize={INQUIRY_PAGE_SIZE} total={total} pathname={`${basePath}/inquiries`} query={Object.fromEntries(Object.entries(filters.values).filter(([, v]) => v))} /></div>
    </>
  );
}
