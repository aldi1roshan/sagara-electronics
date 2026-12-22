"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Switches language on the same page, keeping filters and other query parameters. */
export function LocaleSwitcher({ inverse }: { inverse?: boolean }) {
  const t = useTranslations("common");
  const active = useLocale();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={t("language")} className={cn("flex rounded-md border p-0.5 text-[0.8125rem] font-semibold", inverse && "border-white/25", pending && "opacity-60")}>
      {locales.map((locale) => (
        <button key={locale} type="button" lang={locale} aria-pressed={locale === active} aria-label={locale === "id" ? "Bahasa Indonesia" : "English"}
          onClick={() => start(() => router.replace(params.size ? `${pathname}?${params}` : pathname, { locale }))}
          className={cn("h-8 min-w-9 rounded-sm px-2 uppercase transition-colors",
            locale === active ? (inverse ? "bg-white text-navy" : "bg-navy text-white") : inverse ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-foreground")}>
          {locale}
        </button>
      ))}
    </div>
  );
}
