import { getLocale, getTranslations } from "next-intl/server";
import { Logo } from "@/components/logo";
import { getCategories } from "@/features/catalog/queries";
import type { Settings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";
import { localized } from "@/lib/utils";

export async function SiteFooter({ settings }: { settings: Settings }) {
  const [t, nav, locale, categories] = await Promise.all([
    getTranslations("footer"), getTranslations("nav"), getLocale(), getCategories().catch(() => []),
  ]);
  const social = ([["LinkedIn", settings.linkedin_url], ["Instagram", settings.instagram_url], ["Facebook", settings.facebook_url], ["YouTube", settings.youtube_url]] as const).filter(([, url]) => url);
  const link = "text-white/75 transition-colors hover:text-white";
  return (
    <footer className="bg-navy-deep text-sm text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.4fr_1fr_1.3fr]">
        <div>
          <Logo name={settings.company_name} logoPath={settings.logo_path} />
          <p className="mt-4 max-w-xs leading-relaxed text-white/75">{localized(settings, "description", locale)}</p>
          {social.length > 0 && <ul className="mt-5 flex flex-wrap gap-4">{social.map(([label, url]) => <li key={label}><a href={url} target="_blank" rel="noreferrer" className={link}>{label}</a></li>)}</ul>}
        </div>
        {categories.length > 0 && <FooterList title={nav("categories")}>
          {categories.map((c) => <li key={c.id}><Link className={link} href={{ pathname: "/products", query: { category: c.slug } }}>{localized(c, "name", locale)}</Link></li>)}
        </FooterList>}
        <FooterList title={t("company")}>
          <li><Link className={link} href="/about">{nav("about")}</Link></li>
          <li><Link className={link} href="/brands">{nav("brands")}</Link></li>
          <li><Link className={link} href="/contact">{nav("contact")}</Link></li>
          <li><Link className={link} href="/privacy">{t("privacy")}</Link></li>
          <li><Link className={link} href="/terms">{t("terms")}</Link></li>
          <li><Link className={link} href="/login">{t("staff")}</Link></li>
        </FooterList>
        <FooterList title={t("contact")}>
          {settings.address && <li className="leading-relaxed text-white/75">{settings.address}</li>}
          {settings.phone && <li><a className={link} href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a></li>}
          {settings.email && <li><a className={`${link} break-all`} href={`mailto:${settings.email}`}>{settings.email}</a></li>}
        </FooterList>
      </div>
      <div className="border-t border-white/12">
        <div className="container-page flex flex-wrap justify-between gap-x-10 gap-y-2 py-6 text-[0.8125rem] text-white/65">
          <p>© {new Date().getFullYear()} {settings.company_name}</p>
          <p className="max-w-3xl">{t("disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><h2 className="font-bold tracking-normal">{title}</h2><ul className="mt-4 space-y-2.5">{children}</ul></div>;
}
