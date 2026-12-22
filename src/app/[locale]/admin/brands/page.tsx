import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { getTaxonomy } from "@/features/products/queries";
import { BrandActiveSwitch, BrandDialog } from "@/features/taxonomy/brand-dialog";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { mediaUrl } from "@/lib/media";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("brands"))("title") };
}

export default async function AdminBrandsPage() {
  await requirePageRole("ADMIN");
  const [t, locale, { brands }] = await Promise.all([getTranslations("brands"), getLocale(), getTaxonomy()]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t("listText")}><BrandDialog /></DashboardHeader>
      <Card><Table>
        <thead><tr><Th>{t("brand")}</Th><Th>{t("description")}</Th><Th className="text-right">{t("productCount")}</Th><Th>{t("active")}</Th><Th><span className="sr-only">{t("actions")}</span></Th></tr></thead>
        <tbody>
          {brands.map((b) => (
            <Tr key={b.id}>
              <Td><div className="flex items-center gap-3.5">
                <span aria-hidden className="relative grid h-10 w-16 shrink-0 place-content-center overflow-hidden rounded-sm bg-media text-sm font-bold text-muted-foreground">{b.logo_path ? <Image src={mediaUrl(b.logo_path)} alt="" fill sizes="4rem" className="object-contain p-1" /> : b.name.slice(0, 2).toUpperCase()}</span>
                <div><p className="font-semibold">{b.name}</p><p className="text-[0.8125rem] text-muted-foreground">{b.slug}</p></div></div></Td>
              <Td className="min-w-64 text-muted-foreground">{localized(b, "description", locale)}</Td>
              <Td className="text-right tabular-nums"><Link href={{ pathname: "/admin/products", query: { brand: b.slug } }} className="font-semibold text-electric hover:underline">{b.product_count}</Link></Td>
              <Td><BrandActiveSwitch id={b.id} name={b.name} active={b.is_active} /></Td>
              <Td className="text-right"><BrandDialog brand={b} /></Td>
            </Tr>
          ))}
        </tbody>
      </Table></Card>
    </>
  );
}
