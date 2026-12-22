import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { getSettings } from "@/features/settings/queries";

const SECTIONS = {
  privacy: ["collect", "use", "access", "storage", "retention", "rights"],
  terms: ["catalog", "pricing", "inquiries", "trademarks", "use", "changes"],
} as const;

export async function LegalPage({ page }: { page: "privacy" | "terms" }) {
  const [t, settings] = await Promise.all([getTranslations(page), getSettings()]);
  return (
    <>
      <PageHeader title={t("title")} description={t("intro", { company: settings.company_name })} />
      <div className="container-page py-12">
        <div className="max-w-3xl">
          {SECTIONS[page].map((key) => (
            <section key={key} className="border-b py-7 first:pt-0 last:border-0">
              <h2 className="text-xl font-bold text-navy">{t(`${key}.title` as "title")}</h2>
              <p className="mt-2 leading-relaxed text-[#38445a]">{t(`${key}.text` as "intro", { company: settings.company_name, email: settings.email })}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
