import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ProductForm } from "@/features/products/product-form";
import { getTaxonomy } from "@/features/products/queries";
import { requirePageRole } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("createTitle") };
}

export default async function CreateProductPage() {
  await requirePageRole("ADMIN");
  const [t, { categories, brands }] = await Promise.all([getTranslations("products"), getTaxonomy()]);
  return (
    <>
      <DashboardHeader title={t("createTitle")} back={{ href: "/admin/products", label: t("title") }} />
      <ProductForm id={null} categories={categories.filter((c) => !c.archived_at)} brands={brands.filter((b) => b.is_active)} />
    </>
  );
}
