import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { Toaster } from "sonner";
import { getSettings } from "@/features/settings/queries";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { localized } from "@/lib/utils";
import "../globals.css";

const jakarta = localFont({ src: "../plus-jakarta-sans.woff2", variable: "--font-jakarta", weight: "200 800", display: "swap" });

// Content comes from the database, so pages are rendered on request; queries are cached by tag instead.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#0b1f45" };

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const settings = await getSettings();
  const title = localized(settings, "meta_title", locale) || settings.company_name;
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s | ${settings.company_name}` },
    description: localized(settings, "meta_description", locale) || undefined,
    openGraph: { type: "website", siteName: settings.company_name, locale: locale === "id" ? "id_ID" : "en_US" },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Long-form copy is only rendered on the server; leave it out of the browser payload.
  const clientMessages: Record<string, unknown> = { ...(await getMessages()) };
  for (const namespace of ["home", "about", "contact", "privacy", "terms", "footer", "meta"]) delete clientMessages[namespace];
  return (
    <html lang={locale} className={jakarta.variable}>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          {children}
          <Toaster position="bottom-right" toastOptions={{ classNames: { actionButton: "bg-navy!" } }} style={{ fontFamily: "inherit" }} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
