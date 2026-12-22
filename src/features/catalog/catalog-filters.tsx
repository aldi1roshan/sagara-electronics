"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { createContext, use, useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogClose, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import { cn, localized } from "@/lib/utils";
import type { BrandRow, CategoryRow } from "@/types";
import { AVAILABILITIES, parseCatalogParams, SORTS, toQuery, type CatalogParams, type Sort } from "./params";

type Ctx = { params: CatalogParams; pending: boolean; apply: (patch: Partial<CatalogParams>) => void; reset: () => void };
const CatalogContext = createContext<Ctx | null>(null);
const useCatalog = () => use(CatalogContext)!;

/** Filter state lives in the URL, so every result page can be shared and bookmarked. */
export function CatalogProvider({ params, children }: { params: CatalogParams; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // Controls follow the click at once; quick successive clicks build on each other instead of the last loaded page.
  const [shown, show] = useOptimistic(params);
  const go = (next: CatalogParams) => start(() => {
    show(next);
    router.push({ pathname: "/products", query: toQuery(next) }, { scroll: false });
  });
  return (
    <CatalogContext value={{ params: shown, pending, apply: (patch) => go({ ...shown, ...patch }), reset: () => go(parseCatalogParams({})) }}>
      {children}
    </CatalogContext>
  );
}

export function CatalogResults({ children }: { children: React.ReactNode }) {
  const { pending } = useCatalog();
  return <div aria-busy={pending} className={cn("transition-opacity", pending && "pointer-events-none opacity-50")}>{children}</div>;
}

export function CatalogToolbar({ facets }: { facets: React.ReactNode }) {
  const t = useTranslations("catalog");
  const { params, apply } = useCatalog();
  const active = params.category.length + params.brand.length + params.availability.length + Number(params.min !== null || params.max !== null);
  return (
    <div className="flex flex-wrap gap-3">
      <form role="search" className="relative min-w-0 flex-1 basis-full sm:basis-64" key={params.q}
        onSubmit={(e) => { e.preventDefault(); apply({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() }); }}>
        <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" type="search" defaultValue={params.q} maxLength={100} aria-label={t("searchLabel")} placeholder={t("searchPlaceholder")} className="pr-20 pl-9" />
        <Button size="sm" variant="ghost" className="absolute top-0.5 right-0.5 text-electric">{t("search")}</Button>
      </form>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" className="lg:hidden"><SlidersHorizontal />{t("filters")}{active > 0 && ` (${active})`}</Button>
        </DialogTrigger>
        <SheetContent title={t("filters")} side="left">
          <div className="flex-1 px-5 pb-4">{facets}</div>
          <div className="sticky bottom-0 border-t bg-background p-4"><DialogClose asChild><Button className="w-full">{t("showResults")}</Button></DialogClose></div>
        </SheetContent>
      </Dialog>
      <NativeSelect aria-label={t("sortLabel")} value={params.sort} onChange={(e) => apply({ sort: e.target.value as Sort })} className="min-w-0 flex-1 sm:w-52 sm:flex-none">
        {SORTS.map((s) => <option key={s} value={s}>{t(`sort.${s}`)}</option>)}
      </NativeSelect>
    </div>
  );
}

function Facet<T extends string>({ title, options, selected, onChange }:
  { title: string; options: { value: T; label: string; count?: number }[]; selected: T[]; onChange: (next: T[]) => void }) {
  return (
    <fieldset className="border-b py-5">
      <legend className="float-left mb-3 w-full text-sm font-bold">{title}</legend>
      <ul className="clear-both space-y-0.5">
        {options.map((o) => (
          <li key={o.value}>
            <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm hover:text-electric">
              <Checkbox checked={selected.includes(o.value)} onCheckedChange={(on) => onChange(on ? [...selected, o.value] : selected.filter((v) => v !== o.value))} />
              <span className="flex-1">{o.label}</span>
              {o.count !== undefined && <span className="text-[0.8125rem] text-muted-foreground tabular-nums">{o.count}</span>}
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

export function CatalogFacets({ categories, brands }: { categories: CategoryRow[]; brands: BrandRow[] }) {
  const t = useTranslations("catalog");
  const ta = useTranslations("availability");
  const locale = useLocale();
  const { params, apply, reset } = useCatalog();
  const [error, setError] = useState(false);
  const dirty = Object.keys(toQuery({ ...params, sort: "newest" })).length > 0;
  return (
    <div>
      <div className={cn("flex h-10 items-center justify-between border-b pb-2", !dirty && "max-lg:hidden")}>
        <h2 className="text-sm font-bold max-lg:invisible">{t("filters")}</h2>
        {dirty && <Button variant="link" size="sm" onClick={reset}><X />{t("reset")}</Button>}
      </div>
      <Facet title={t("category")} selected={params.category} onChange={(category) => apply({ category })}
        options={categories.map((c) => ({ value: c.slug, label: localized(c, "name", locale), count: c.product_count }))} />
      <Facet title={t("brand")} selected={params.brand} onChange={(brand) => apply({ brand })}
        options={brands.map((b) => ({ value: b.slug, label: b.name, count: b.product_count }))} />
      <fieldset className="border-b py-5">
        <legend className="float-left mb-3 w-full text-sm font-bold">{t("priceRange")}</legend>
        <form key={`${params.min}-${params.max}`} className="clear-both space-y-2" onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const read = (k: string) => (data.get(k) ? Number(data.get(k)) : null);
          const min = read("min"), max = read("max");
          const bad = min !== null && max !== null && min > max;
          setError(bad);
          if (!bad) apply({ min, max });
        }}>
          <div className="grid grid-cols-2 gap-2">
            <Input name="min" type="number" min={0} step={1} inputMode="numeric" defaultValue={params.min ?? ""} aria-label={t("priceMin")} placeholder="Min" />
            <Input name="max" type="number" min={0} step={1} inputMode="numeric" defaultValue={params.max ?? ""} aria-label={t("priceMax")} placeholder="Max" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{t("priceInvalid")}</p>}
          <Button variant="outline" size="sm" className="w-full">{t("applyPrice")}</Button>
        </form>
      </fieldset>
      <Facet title={t("availability")} selected={params.availability} onChange={(availability) => apply({ availability })}
        options={AVAILABILITIES.map((a) => ({ value: a, label: ta(a) }))} />
    </div>
  );
}
