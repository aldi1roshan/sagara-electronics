import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/features/catalog/product-card";
import { getBrands, getCategories, getFeaturedProducts } from "@/features/catalog/queries";
import { getSettings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLocale(), "", {});
}

const VALUES = ["pricing", "inquiry", "sales"] as const;
const REASONS = ["specs", "category", "history", "language"] as const;
const SERVICES = ["procurement", "network", "server", "security"] as const;

export default async function HomePage() {
  const [t, locale, settings, categories, brands, featured] = await Promise.all([
    getTranslations("home"), getLocale(), getSettings(), getCategories(), getBrands(), getFeaturedProducts(),
  ]);
  const productTotal = categories.reduce((sum, c) => sum + c.product_count, 0);
  const image = (slug: string) => categories.find((c) => c.slug === slug)?.image_path ?? null;
  return (
    <>
      <section className="overflow-hidden bg-navy text-white">
        <div className="contours">
          <div className="container-page grid items-center gap-10 pt-14 pb-12 sm:pt-20 lg:grid-cols-[1fr_1.15fr] lg:gap-6 lg:pt-16 lg:pb-20">
            <div>
              <h1 className="text-[2.375rem] leading-[1.08] font-extrabold sm:text-5xl xl:text-[3.5rem]">{t("hero.title")}</h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/80">{t("hero.description")}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" variant="electric"><Link href="/products">{t("hero.primary")}<ArrowRight /></Link></Button>
                <Button asChild size="lg" variant="inverse"><Link href="/contact">{t("hero.secondary")}</Link></Button>
              </div>
            </div>
            <Image src="/images/hero.webp" alt={t("hero.imageAlt")} width={1840} height={839} preload sizes="(min-width: 1024px) 52vw, 100vw" className="w-full lg:w-[116%] lg:max-w-none" />
          </div>
        </div>
      </section>

      <section aria-label={t("values.label")} className="border-b">
        <div className="container-page grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
          {VALUES.map((key) => (
            <div key={key} className="py-7 md:px-8 md:first:pl-0 md:last:pr-0">
              <h2 className="font-bold tracking-tight text-navy">{t(`values.${key}.title`)}</h2>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{t(`values.${key}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <SectionHeading title={t("categories.title")} text={t("categories.text", { products: productTotal, categories: categories.length })} href="/categories" link={t("categories.link")} />
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.id} className="group relative">
              <ProductImage path={c.image_path} alt="" sizes="(min-width: 1024px) 19rem, 45vw" className="rounded-lg transition-transform duration-300 group-hover:-translate-y-1" />
              <h3 className="mt-3 leading-snug font-bold"><Link href={{ pathname: "/products", query: { category: c.slug } }} className="after:absolute after:inset-0 group-hover:text-electric">{localized(c, "name", locale)}</Link></h3>
              <p className="text-sm text-muted-foreground">{t("categories.count", { count: c.product_count })}</p>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="bg-surface py-16 sm:py-20">
          <div className="container-page">
            <SectionHeading title={t("featured.title")} text={t("featured.text")} href="/products" link={t("featured.link")} />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </div>
        </section>
      )}

      <section className="container-page py-16 sm:py-20">
        <SectionHeading title={t("brands.title")} text={t("brands.text")} href="/brands" link={t("brands.link")} />
        <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3 lg:grid-cols-5">
          {brands.map((b) => (
            <li key={b.id} className="bg-white">
              <Link href={{ pathname: "/products", query: { brand: b.slug } }} className="grid h-24 place-content-center text-xl font-bold tracking-tight text-[#5b687c] transition-colors hover:bg-surface hover:text-navy focus-visible:-outline-offset-2">{b.name}</Link>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[0.8125rem] text-muted-foreground">{t("brands.note")}</p>
      </section>

      <section className="border-t">
        <div className="container-page grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <h2 className="text-3xl leading-tight font-bold text-navy">{t("why.title", { company: settings.company_name })}</h2>
          <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            {REASONS.map((key) => (
              <div key={key} className="border-t-2 border-electric pt-4">
                <dt className="font-bold tracking-tight">{t(`why.${key}.title`)}</dt>
                <dd className="mt-1.5 leading-relaxed text-muted-foreground">{t(`why.${key}.text`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-surface">
        <div className="container-page grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="grid grid-cols-2 gap-4">
            <ProductImage path={image("servers-data-center")} alt="" sizes="(min-width: 1024px) 38rem, 100vw" className="col-span-2 aspect-[2/1] rounded-lg bg-white" />
            <ProductImage path={image("cctv-security")} alt="" sizes="20rem" className="rounded-lg" />
            <ProductImage path={image("networking")} alt="" sizes="20rem" className="rounded-lg" />
          </div>
          <div>
            <h2 className="text-3xl leading-tight font-bold text-navy">{t("company.title")}</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{t("company.p1", { company: settings.company_name })}</p>
            <p className="mt-3 leading-relaxed text-muted-foreground">{t("company.p2")}</p>
            <Button asChild variant="outline" className="mt-7"><Link href="/about">{t("company.link")}</Link></Button>
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <h2 className="text-3xl leading-tight font-bold text-navy">{t("services.title")}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{t("services.text")}</p>
        <dl className="mt-8 border-t">
          {SERVICES.map((key) => (
            <div key={key} className="grid gap-1 border-b py-5 md:grid-cols-[1fr_1.7fr] md:gap-16">
              <dt className="text-lg font-bold tracking-tight">{t(`services.${key}.title`)}</dt>
              <dd className="leading-relaxed text-muted-foreground">{t(`services.${key}.text`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="contours bg-navy text-white">
        <div className="container-page flex flex-col items-start justify-between gap-8 py-14 sm:py-16 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-3xl leading-tight font-bold">{t("cta.title")}</h2>
            <p className="mt-2 max-w-xl text-white/80">{t("cta.text")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="electric"><Link href="/products">{t("cta.primary")}</Link></Button>
            <Button asChild size="lg" variant="inverse"><Link href="/contact">{t("cta.secondary")}</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ title, text, href, link }: { title: string; text: string; href: string; link: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 className="text-3xl leading-tight font-bold text-navy">{title}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{text}</p>
      </div>
      <Link href={href} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-electric hover:underline">{link}<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>
    </div>
  );
}
