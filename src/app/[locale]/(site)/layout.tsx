import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSettings } from "@/features/settings/queries";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations("nav")]);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-white px-4 py-2 font-semibold text-navy focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t("skip")}</a>
      <SiteHeader name={settings.company_name} logoPath={settings.logo_path} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
