import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/routing";

/** Canonical and hreflang links for a page that exists in every language. */
export function pageMetadata(locale: Locale, path: string, meta: Metadata): Metadata {
  return {
    ...meta,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])), "x-default": `/id${path}` },
    },
  };
}
