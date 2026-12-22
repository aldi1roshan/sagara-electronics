import { Check } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AvailabilityBadge } from "@/features/catalog/availability-badge";
import { Gallery } from "@/features/catalog/gallery";
import { Price } from "@/features/catalog/price";
import { ProductCard } from "@/features/catalog/product-card";
import { getProduct } from "@/features/catalog/queries";
import { AddWithQuantity } from "@/features/inquiry/add-to-inquiry";
import { Link } from "@/i18n/navigation";
import { env } from "@/lib/env";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/metadata";
import { localized } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const found = await getProduct(slug, locale);
  if (!found) return {};
  const { product, text } = found;
  return pageMetadata(locale, `/products/${slug}`, {
    title: text.seo_title || text.name, description: text.seo_description || text.description.slice(0, 160),
    openGraph: product.image_path ? { images: [mediaUrl(product.image_path)] } : undefined,
  });
}

const SCHEMA_AVAILABILITY = { IN_STOCK: "InStock", LIMITED: "LimitedAvailability", PRE_ORDER: "PreOrder", OUT_OF_STOCK: "OutOfStock" } as const;

export default async function ProductPage({ params }: Props) {
  const [{ slug }, locale, t, nav] = await Promise.all([params, getLocale(), getTranslations("product"), getTranslations("nav")]);
  const found = await getProduct(slug, locale);
  if (!found) notFound();
  const { product, text, images, specs, related } = found;
  const category = localized(product, "category_name", locale);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: text.name, sku: product.sku, mpn: product.model, description: text.description,
    image: images.map((i) => mediaUrl(i.storage_path)), brand: { "@type": "Brand", name: product.brand_name }, category,
    offers: { "@type": "Offer", price: product.effective_price, priceCurrency: product.currency, availability: `https://schema.org/${SCHEMA_AVAILABILITY[product.availability]}`, url: `${env.siteUrl}/${locale}/products/${slug}` },
  };
  return (
    <div className="container-page py-6 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs label={nav("breadcrumb")} items={[{ label: nav("products"), href: "/products" }, { label: category, href: `/products?category=${product.category_slug}` }, { label: text.name }]} />
      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <Gallery name={text.name} images={images.map((i) => ({ id: i.id, path: i.storage_path, alt: localized(i, "alt", locale) }))} />
        <div>
          <Link href={{ pathname: "/products", query: { brand: product.brand_slug } }} className="text-sm font-semibold text-electric hover:underline">{product.brand_name}</Link>
          <h1 className="mt-1.5 text-3xl leading-tight font-bold text-navy">{text.name}</h1>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-1.5"><dt className="text-muted-foreground">SKU</dt><dd className="font-semibold tabular-nums">{product.sku}</dd></div>
            <div className="flex gap-1.5"><dt className="text-muted-foreground">{t("model")}</dt><dd className="font-semibold">{product.model}</dd></div>
            <div className="flex gap-1.5"><dt className="text-muted-foreground">{t("category")}</dt><dd className="font-semibold">{category}</dd></div>
          </dl>
          <div className="mt-6 border-y py-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><Price regular={product.regular_price} promo={product.promo_price} size="lg" /><AvailabilityBadge value={product.availability} /></div>
            <p className="mt-1.5 text-sm text-muted-foreground">{t(`availabilityNote.${product.availability}`)}</p>
          </div>
          <div className="mt-6 space-y-3">
            <AddWithQuantity productId={product.id} productName={text.name} />
            <Button asChild variant="outline" size="lg" className="w-full"><Link href={{ pathname: "/contact", query: { product: slug } }}>{t("contactSales")}</Link></Button>
            <p className="text-[0.8125rem] text-muted-foreground">{t("priceNote")}</p>
          </div>
          {text.highlights.length > 0 && (
            <ul className="mt-7 space-y-2.5">
              {text.highlights.map((h) => <li key={h} className="flex gap-3"><Check aria-hidden className="mt-1 size-4 shrink-0 text-electric" strokeWidth={2.75} />{h}</li>)}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-14 grid gap-10 border-t pt-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <section>
          <h2 className="text-2xl font-bold text-navy">{t("description")}</h2>
          <p className="mt-4 max-w-prose leading-relaxed whitespace-pre-line text-[#38445a]">{text.description}</p>
        </section>
        {specs.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-navy">{t("specifications")}</h2>
            <dl data-testid="specifications" className="mt-4 border-t">
              {specs.map((s) => (
                <div key={s.id} className="grid grid-cols-[2fr_3fr] gap-4 border-b py-3 text-[0.9375rem]">
                  <dt className="text-muted-foreground">{localized(s, "name", locale)}</dt><dd className="font-semibold">{localized(s, "value", locale)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold text-navy">{t("related", { category })}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
