import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Pick the localized half of a `*_id` / `*_en` column pair. */
export function localized<K extends string>(
  row: { [P in `${K}_id` | `${K}_en`]: string }, key: K, locale: string,
): string {
  return locale === "en" ? row[`${key}_en`] : row[`${key}_id`];
}

export function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
