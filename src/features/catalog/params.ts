import { first } from "@/lib/utils";
import type { Availability } from "@/types";

export const AVAILABILITIES = ["IN_STOCK", "LIMITED", "PRE_ORDER", "OUT_OF_STOCK"] as const satisfies readonly Availability[];
export const SORTS = ["newest", "name", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

export type RawParams = Record<string, string | string[] | undefined>;
export type CatalogParams = {
  q: string; category: string[]; brand: string[]; availability: Availability[];
  min: number | null; max: number | null; sort: Sort; page: number;
};

const list = (value: string | string[] | undefined) =>
  [...new Set([value ?? []].flat().flatMap((v) => v.split(",")).map((v) => v.trim()).filter((v) => /^[\w-]{1,80}$/.test(v)))];
const price = (value: string | string[] | undefined) => {
  const n = Number(first(value) || NaN);
  return Number.isFinite(n) && n >= 0 && n < 1e13 ? Math.floor(n) : null;
};
export const parsePage = (value: string | string[] | undefined) => {
  const n = Number(first(value));
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
};

/** URL parameters are untrusted: anything unexpected falls back to its default. */
export function parseCatalogParams(raw: RawParams): CatalogParams {
  let min = price(raw.min), max = price(raw.max);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const sort = first(raw.sort) as Sort;
  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    category: list(raw.category), brand: list(raw.brand),
    availability: list(raw.availability).filter((v): v is Availability => AVAILABILITIES.includes(v as Availability)),
    min, max, sort: SORTS.includes(sort) ? sort : "newest", page: parsePage(raw.page),
  };
}

/** Inverse of parseCatalogParams, without defaults and without the page. */
export function toQuery(p: Omit<CatalogParams, "page">): Record<string, string> {
  return Object.fromEntries(Object.entries({
    q: p.q, category: p.category.join(","), brand: p.brand.join(","), availability: p.availability.join(","),
    min: p.min?.toString() ?? "", max: p.max?.toString() ?? "", sort: p.sort === "newest" ? "" : p.sort,
  }).filter(([, v]) => v !== ""));
}

/** Split into words that must all match; strip characters with a meaning in LIKE patterns. */
export const searchTerms = (q: string) =>
  q.toLowerCase().replace(/[%_*\\(),"]/g, " ").split(/\s+/).filter(Boolean).slice(0, 8);
