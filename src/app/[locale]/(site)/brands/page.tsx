import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";
import { getBrands } from "@/features/catalog/queries";
import { Link } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/metadata";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("brandsPage");
  return pageMetadata(await getLocale(), "/brands", { title: t("title"), description: t("description") });
}

export default async function BrandsPage() {
  const [t, locale, brands] = await Promise.all([getTranslations("brandsPage"), getLocale(), getBrands()]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="container-page py-12">
        <ul className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => (
            <li key={b.id} className="group relative bg-white p-6 transition-colors hover:bg-surface sm:p-7">
              {b.logo_path
                ? <Image src={mediaUrl(b.logo_path)} alt="" width={160} height={48} className="mb-3 h-10 w-auto max-w-40 object-contain object-left" />
                : null}
              <h2 className="text-2xl font-bold text-navy"><Link href={{ pathname: "/products", query: { brand: b.slug } }} className="after:absolute after:inset-0 group-hover:text-electric">{b.name}</Link></h2>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">{localized(b, "description", locale)}</p>
              <p className="mt-3 text-sm font-semibold text-electric">{t("count", { count: b.product_count })}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-3xl text-sm text-muted-foreground">{t("disclaimer")}</p>
      </div>
    </>
  );
}
