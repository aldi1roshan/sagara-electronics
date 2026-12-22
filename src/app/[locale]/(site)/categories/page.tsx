import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { ProductImage } from "@/components/product-image";
import { getCategories } from "@/features/catalog/queries";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("categoriesPage");
  return pageMetadata(await getLocale(), "/categories", { title: t("title"), description: t("description") });
}

export default async function CategoriesPage() {
  const [t, locale, categories] = await Promise.all([getTranslations("categoriesPage"), getLocale(), getCategories()]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ul className="container-page grid gap-x-12 py-8 lg:grid-cols-2">
        {categories.map((c) => (
          <li key={c.id} className="group relative grid grid-cols-[7.5rem_1fr] items-center gap-5 border-b py-6 sm:grid-cols-[11rem_1fr] sm:gap-7">
            <ProductImage path={c.image_path} alt="" sizes="11rem" className="rounded-lg" />
            <div>
              <h2 className="text-lg font-bold tracking-tight sm:text-xl"><Link href={{ pathname: "/products", query: { category: c.slug } }} className="after:absolute after:inset-0 group-hover:text-electric">{localized(c, "name", locale)}</Link></h2>
              <p className="mt-1 leading-relaxed text-muted-foreground">{localized(c, "description", locale)}</p>
              <p className="mt-2 text-sm font-semibold text-electric">{t("count", { count: c.product_count })}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
