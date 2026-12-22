import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import { getCategories } from "@/features/catalog/queries";
import { getSettings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [t, s] = await Promise.all([getTranslations("about"), getSettings()]);
  return pageMetadata(await getLocale(), "/about", { title: t("title"), description: t("intro", { company: s.company_name }) });
}

export default async function AboutPage() {
  const [t, settings, categories] = await Promise.all([getTranslations("about"), getSettings(), getCategories()]);
  return (
    <>
      <PageHeader title={t("heading")} description={t("intro", { company: settings.company_name })} />
      <div className="container-page grid gap-12 py-14 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-4 text-lg leading-relaxed text-[#38445a]"><p>{t("p1")}</p><p>{t("p2")}</p><p>{t("p3")}</p></div>
        <div className="grid grid-cols-2 gap-4 self-start">
          {["laptops-computers", "networking", "printers-scanners", "consumer-electronics"].map((slug) => <ProductImage key={slug} path={categories.find((c) => c.slug === slug)?.image_path ?? null} alt="" sizes="20rem" className="rounded-lg" />)}
        </div>
      </div>
      <section className="border-t bg-surface">
        <div className="container-page py-14">
          <h2 className="text-3xl font-bold text-navy">{t("process.title")}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-4 md:gap-6">
            {(["browse", "send", "contact", "quote"] as const).map((step, i) => (
              <li key={step} className="border-t-2 border-navy pt-4">
                <span className="text-sm font-bold text-electric tabular-nums">{t("process.step", { number: i + 1 })}</span>
                <h3 className="mt-1 text-lg font-bold">{t(`process.${step}.title`)}</h3>
                <p className="mt-1.5 leading-relaxed text-muted-foreground">{t(`process.${step}.text`)}</p>
              </li>
            ))}
          </ol>
          <Button asChild variant="electric" size="lg" className="mt-10"><Link href="/products">{t("cta")}</Link></Button>
        </div>
      </section>
      <p className="container-page py-6 text-sm text-muted-foreground">{t("disclaimer")}</p>
    </>
  );
}
