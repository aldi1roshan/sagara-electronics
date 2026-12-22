import type { Locale } from "@/i18n/routing";

const TZ = "Asia/Jakarta";
const tag = (locale: Locale) => (locale === "id" ? "id-ID" : "en-GB");

/** Rupiah is always written the Indonesian way (Rp 12.500.000), in both languages. */
export function formatIDR(amount: number) {
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatDate(value: string | Date, locale: Locale, withTime = false) {
  return new Intl.DateTimeFormat(tag(locale), {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  }).format(new Date(value));
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(tag(locale)).format(value);
}

/** Calendar day in Jakarta as YYYY-MM-DD, optionally shifted by whole days. */
export function jakartaDay(offsetDays = 0, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(now.getTime() + offsetDays * 86_400_000));
}
