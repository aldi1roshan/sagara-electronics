"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type SelectFilter = { name: string; label: string; options: { value: string; label: string }[] };

/** URL-driven search and filters for dashboard lists. Changing any filter returns to page one. */
export function ListFilters({ values, placeholder, selects = [], dates = false }:
  { values: Record<string, string>; placeholder: string; selects?: SelectFilter[]; dates?: boolean }) {
  const t = useTranslations("list");
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const apply = (patch: Record<string, string>) => start(() => router.push({
    pathname, query: Object.fromEntries(Object.entries({ ...values, ...patch }).filter(([, v]) => v)),
  }));
  return (
    <div aria-busy={pending} className={cn("flex flex-wrap items-end gap-3 border-b p-4 transition-opacity", pending && "opacity-60")}>
      <form role="search" key={values.q} className="relative min-w-0 flex-1 basis-60" onSubmit={(e) => { e.preventDefault(); apply({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() }); }}>
        <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" type="search" defaultValue={values.q} aria-label={placeholder} placeholder={placeholder} maxLength={100} className="pr-16 pl-9" />
        <Button size="sm" variant="ghost" className="absolute top-0.5 right-0.5 text-electric">{t("search")}</Button>
      </form>
      {selects.map((s) => (
        <NativeSelect key={s.name} aria-label={s.label} value={values[s.name] ?? ""} onChange={(e) => apply({ [s.name]: e.target.value })} className="w-full sm:w-44">
          <option value="">{s.label}: {t("all")}</option>
          {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </NativeSelect>
      ))}
      {dates && (["from", "to"] as const).map((name) => (
        <label key={name} className="flex w-full items-center gap-2 text-sm text-muted-foreground sm:w-auto">{t(name)}
          <Input type="date" value={values[name] ?? ""} onChange={(e) => apply({ [name]: e.target.value })} className="sm:w-40" />
        </label>
      ))}
      {Object.values(values).some(Boolean) && <Button variant="ghost" onClick={() => start(() => router.push(pathname))}><X />{t("reset")}</Button>}
    </div>
  );
}
