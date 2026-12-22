import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import type { RawParams } from "@/features/catalog/params";
import { getProduct } from "@/features/catalog/queries";
import { getSettings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";
import { env } from "@/lib/env";
import { pageMetadata } from "@/lib/metadata";
import { first } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contact");
  return pageMetadata(await getLocale(), "/contact", { title: t("title"), description: t("description") });
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const [query, t, locale, settings] = await Promise.all([searchParams, getTranslations("contact"), getLocale(), getSettings()]);
  const slug = first(query.product);
  const product = slug ? (await getProduct(slug, locale).catch(() => null)) : null;
  const subject = product ? t("productSubject", { product: product.text.name, sku: product.product.sku }) : t("generalSubject");
  const body = product ? `${t("productBody", { product: product.text.name, sku: product.product.sku })}\n${env.siteUrl}/${locale}/products/${slug}` : t("generalBody");
  const channels = [
    settings.email && { icon: Mail, label: t("email"), value: settings.email, action: t("emailAction"), href: `mailto:${settings.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` },
    settings.phone && { icon: Phone, label: t("phone"), value: settings.phone, action: t("phoneAction"), href: `tel:${settings.phone.replace(/[^+\d]/g, "")}` },
    settings.whatsapp_number && { icon: MessageCircle, label: "WhatsApp", value: `+${settings.whatsapp_number}`, action: t("whatsappAction"), href: `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(body)}` },
    settings.address && { icon: MapPin, label: t("address"), value: settings.address, action: t("addressAction"), href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}` },
  ].filter((c) => !!c);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="container-page grid items-start gap-10 py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          {product && (
            <div className="mb-8 flex items-center gap-4 rounded-lg border p-4">
              <ProductImage path={product.product.image_path} alt="" sizes="7rem" className="w-28 shrink-0 rounded-md" />
              <div><p className="text-sm text-muted-foreground">{t("about")}</p><Link href={`/products/${slug}`} className="font-bold hover:text-electric">{product.text.name}</Link><p className="text-sm text-muted-foreground tabular-nums">SKU {product.product.sku}</p></div>
            </div>
          )}
          <ul className="border-t">
            {channels.map(({ icon: Icon, label, value, action, href }) => (
              <li key={label} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b py-6">
                <Icon aria-hidden className="size-6 shrink-0 text-electric" strokeWidth={1.75} />
                <div className="min-w-0 flex-1 basis-52"><h2 className="text-sm font-normal tracking-normal text-muted-foreground">{label}</h2><p className="text-lg font-bold break-words">{value}</p></div>
                <Button asChild variant="outline"><a href={href} {...(href.startsWith("https") && { target: "_blank", rel: "noreferrer" })}>{action}</a></Button>
              </li>
            ))}
          </ul>
        </div>
        <aside className="contours rounded-lg bg-navy p-7 text-white">
          <h2 className="text-xl font-bold">{t("quoteTitle")}</h2>
          <p className="mt-2 leading-relaxed text-white/80">{t("quoteText")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="electric"><Link href="/products">{t("quotePrimary")}</Link></Button>
            <Button asChild variant="inverse"><Link href="/inquiry">{t("quoteSecondary")}</Link></Button>
          </div>
        </aside>
      </div>
    </>
  );
}
