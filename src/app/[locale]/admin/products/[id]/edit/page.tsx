import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { ProductForm } from "@/features/products/product-form";
import { ProductStatusBadge } from "@/features/products/product-status-badge";
import { getProductForEdit, getTaxonomy } from "@/features/products/queries";
import { requirePageRole } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("products"))("editTitle") };
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("ADMIN");
  const { id } = await params;
  const [t, product, { categories, brands }] = await Promise.all([getTranslations("products"), getProductForEdit(id), getTaxonomy()]);
  if (!product) notFound();
  return (
    <>
      <DashboardHeader back={{ href: "/admin/products", label: t("title") }} title={<span className="flex flex-wrap items-center gap-3">{product.name}<ProductStatusBadge status={product.input.status} /></span>} />
      <ProductForm id={id} initial={product.input} categories={categories} brands={brands} />
    </>
  );
}
