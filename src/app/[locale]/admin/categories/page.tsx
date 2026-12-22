import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ProductImage } from "@/components/product-image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { getTaxonomy } from "@/features/products/queries";
import { ArchiveCategory, CategoryDialog } from "@/features/taxonomy/category-dialog";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("categories"))("title") };
}

export default async function AdminCategoriesPage() {
  await requirePageRole("ADMIN");
  const [t, locale, { categories }] = await Promise.all([getTranslations("categories"), getLocale(), getTaxonomy()]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t("listText")}><CategoryDialog nextOrder={Math.max(0, ...categories.map((c) => c.sort_order)) + 1} /></DashboardHeader>
      <Card><Table>
        <thead><tr><Th>{t("category")}</Th><Th>{t("slug")}</Th><Th className="text-right">{t("productCount")}</Th><Th>{t("status")}</Th><Th><span className="sr-only">{t("actions")}</span></Th></tr></thead>
        <tbody>
          {categories.map((c) => (
            <Tr key={c.id}>
              <Td className="min-w-72"><div className="flex items-center gap-3.5"><ProductImage path={c.image_path} alt="" sizes="4rem" className="w-16 shrink-0 rounded-sm" /><div><p className="font-semibold">{localized(c, "name", locale)}</p><p className="text-[0.8125rem] text-muted-foreground">{locale === "id" ? c.name_en : c.name_id}</p></div></div></Td>
              <Td className="text-muted-foreground">{c.slug}</Td>
              <Td className="text-right tabular-nums"><Link href={{ pathname: "/admin/products", query: { category: c.slug } }} className="font-semibold text-electric hover:underline">{c.product_count}</Link></Td>
              <Td><Badge tone={c.archived_at ? "neutral" : "green"}>{t(c.archived_at ? "statusArchived" : "statusActive")}</Badge></Td>
              <Td className="text-right whitespace-nowrap"><CategoryDialog category={c} /><ArchiveCategory id={c.id} name={localized(c, "name", locale)} archived={Boolean(c.archived_at)} /></Td>
            </Tr>
          ))}
        </tbody>
      </Table></Card>
    </>
  );
}
