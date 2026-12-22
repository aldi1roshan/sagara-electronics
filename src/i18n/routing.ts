import { defineRouting } from "next-intl/routing";

export const locales = ["id", "en"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "id",
  localePrefix: "always",
  // The first visit follows the configured default locale (see src/proxy.ts), not the browser.
  localeDetection: false,
});

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);
