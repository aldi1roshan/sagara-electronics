"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { PRESETS, type Range } from "./range";

export function RangePicker({ range }: { range: Range }) {
  const t = useTranslations("analytics");
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [invalid, setInvalid] = useState(false);
  const go = (query: Record<string, string>) => start(() => router.push({ pathname, query }, { scroll: false }));
  return (
    <div aria-busy={pending} className={cn("flex flex-wrap items-center gap-3", pending && "opacity-60")}>
      <div role="group" aria-label={t("range")} className="flex rounded-md border bg-white p-0.5">
        {PRESETS.map((d) => <button key={d} type="button" aria-pressed={range.preset === d} onClick={() => go({ days: String(d) })} className="h-8 rounded-sm px-3 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground aria-pressed:bg-navy aria-pressed:text-white">{t("lastDays", { days: d })}</button>)}
      </div>
      <form key={`${range.from}${range.to}`} className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget), from = String(d.get("from")), to = String(d.get("to"));
        const bad = !from || !to || from > to;
        setInvalid(bad);
        if (!bad) go({ from, to });
      }}>
        <Input type="date" name="from" defaultValue={range.from} aria-label={t("from")} aria-invalid={invalid} className="h-9 w-37" /><span aria-hidden>–</span>
        <Input type="date" name="to" defaultValue={range.to} aria-label={t("to")} aria-invalid={invalid} className="h-9 w-37" />
        <Button size="sm" variant="outline">{t("apply")}</Button>
      </form>
    </div>
  );
}
