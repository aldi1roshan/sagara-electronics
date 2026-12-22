import { Package, Plus, Star } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ListFilters } from "@/components/list-filters";
import { Pagination } from "@/components/pagination";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { AvailabilityBadge } from "@/features/catalog/availability-badge";
import { AVAILABILITIES, type RawParams } from "@/features/catalog/params";
import { Price } from "@/features/catalog/price";
import { ProductActionsMenu } from "@/features/products/product-actions-menu";
import { ProductStatusBadge } from "@/features/products/product-status-badge";
import { getTaxonomy, listProducts, parseProductFilters, PRODUCT_PAGE_SIZE } from "@/features/products/queries";
import { PRODUCT_STATUSES } from "@/features/products/schema";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("title") };
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  await requirePageRole("ADMIN");
  const filters = parseProductFilters(await searchParams);
  const [t, ta, ts, locale, { rows, total }, { categories, brands }] = await Promise.all([
    getTranslations("products"), getTranslations("availability"), getTranslations("productStatus"), getLocale(), listProducts(filters), getTaxonomy(),
  ]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t("listText")}><Button asChild><Link href="/admin/products/create"><Plus />{t("add")}</Link></Button></DashboardHeader>
      <Card>
        <ListFilters values={filters.values} placeholder={t("searchPlaceholder")} selects={[
          { name: "status", label: t("status"), options: PRODUCT_STATUSES.map((s) => ({ value: s, label: ts(s) })) },
          { name: "category", label: t("category"), options: categories.map((c) => ({ value: c.slug, label: localized(c, "name", locale) })) },
          { name: "brand", label: t("brand"), options: brands.map((b) => ({ value: b.slug, label: b.name })) },
          { name: "availability", label: t("availability"), options: AVAILABILITIES.map((a) => ({ value: a, label: ta(a) })) },
        ]} />
        {rows.length === 0 ? <EmptyState icon={Package} title={t("emptyTitle")} description={t("emptyText")} /> : (
          <Table>
            <thead><tr><Th>{t("product")}</Th><Th>{t("category")}</Th><Th>{t("price")}</Th><Th>{t("availability")}</Th><Th>{t("status")}</Th><Th><span className="sr-only">{t("actions")}</span></Th></tr></thead>
            <tbody>
              {rows.map((p) => {
                const name = localized(p, "name", locale) || p.name_id || p.sku;
                return (
                  <Tr key={p.id}>
                    <Td className="min-w-72">
                      <div className="flex items-center gap-3.5">
                        <ProductImage path={p.image_path} alt="" sizes="4rem" className="w-16 shrink-0 rounded-sm" />
                        <div className="min-w-0">
                          <Link href={`/admin/products/${p.id}/edit`} className="font-semibold hover:text-electric hover:underline">{name}</Link>
                          <p className="flex items-center gap-2 text-[0.8125rem] text-muted-foreground tabular-nums">{p.sku} · {p.brand_name}{p.is_featured && <Star aria-label={t("featured")} className="size-3.5 fill-[#d97706] text-[#d97706]" />}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap">{localized(p, "category_name", locale)}</Td>
                    <Td className="whitespace-nowrap"><Price regular={p.regular_price} promo={p.promo_price} /></Td>
                    <Td><AvailabilityBadge value={p.availability} /></Td>
                    <Td><ProductStatusBadge status={p.status} /></Td>
                    <Td className="text-right"><ProductActionsMenu id={p.id} slug={p.slug} name={name} status={p.status} /></Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <div className="mt-5"><Pagination page={filters.page} pageSize={PRODUCT_PAGE_SIZE} total={total} pathname="/admin/products" query={Object.fromEntries(Object.entries(filters.values).filter(([, v]) => v))} /></div>
    </>
  );
}
