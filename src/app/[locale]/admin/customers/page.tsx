import { Users } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ListFilters } from "@/components/list-filters";
import { Pagination } from "@/components/pagination";
import { Card } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import type { RawParams } from "@/features/catalog/params";
import { CUSTOMER_PAGE_SIZE, listCustomers } from "@/features/customers/queries";
import { countryName } from "@/features/inquiry/countries";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("customers"))("title") };
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  await requirePageRole("ADMIN");
  const [t, locale, { page, q, rows, total }] = await Promise.all([getTranslations("customers"), getLocale(), listCustomers(await searchParams)]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t("listText")} />
      <Card>
        <ListFilters values={{ q }} placeholder={t("searchPlaceholder")} />
        {rows.length === 0 ? <EmptyState icon={Users} title={t("emptyTitle")} description={t("emptyText")} /> : (
          <Table>
            <thead><tr><Th>{t("company")}</Th><Th>{t("contact")}</Th><Th>{t("country")}</Th><Th className="text-right">{t("inquiries")}</Th><Th className="text-right">{t("open")}</Th><Th>{t("lastInquiry")}</Th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <Tr key={c.id}>
                  <Td><Link href={`/admin/customers/${c.id}`} className="font-semibold text-electric hover:underline">{c.company_name}</Link></Td>
                  <Td><span className="block font-semibold">{c.full_name}</span><span className="text-[0.8125rem] text-muted-foreground">{c.email}</span></Td>
                  <Td>{countryName(c.country, locale)}</Td><Td className="text-right tabular-nums">{c.inquiry_count}</Td><Td className="text-right tabular-nums">{c.open_count}</Td>
                  <Td className="whitespace-nowrap text-muted-foreground">{c.last_inquiry_at ? formatDate(c.last_inquiry_at, locale) : "–"}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <div className="mt-5"><Pagination page={page} pageSize={CUSTOMER_PAGE_SIZE} total={total} pathname="/admin/customers" query={q ? { q } : {}} /></div>
    </>
  );
}
