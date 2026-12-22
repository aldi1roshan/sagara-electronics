import type { RawParams } from "@/features/catalog/params";
import { jakartaDay } from "@/lib/format";
import { first } from "@/lib/utils";

export const PRESETS = [7, 30, 90, 365] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS = 86_400_000;
export type Range = { from: string; to: string; preset: number | null };

/** `?days=30` or `?from=…&to=…`; anything invalid or longer than two years falls back to 90 days. */
export function parseRange(raw: RawParams, now = new Date()): Range {
  const from = first(raw.from) ?? "", to = first(raw.to) ?? "";
  const valid = (d: string) => DAY.test(d) && !Number.isNaN(Date.parse(d));
  if (valid(from) && valid(to) && from <= to && Date.parse(to) - Date.parse(from) <= 731 * MS) return { from, to, preset: null };
  const days = PRESETS.find((p) => String(p) === first(raw.days)) ?? 90;
  return { from: jakartaDay(1 - days, now), to: jakartaDay(0, now), preset: days };
}

/** Daily points for short ranges, weekly up to about half a year, monthly beyond that. */
export function bucketize<K extends string>(rows: ({ day: string } & Record<K, number>)[], keys: K[]) {
  const unit = rows.length <= 31 ? "day" : rows.length <= 190 ? "week" : "month";
  const start = (day: string) => {
    if (unit === "day") return day;
    if (unit === "month") return `${day.slice(0, 7)}-01`;
    const d = new Date(`${day}T00:00:00Z`);
    return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * MS).toISOString().slice(0, 10);
  };
  const buckets = new Map<string, { day: string } & Record<K, number>>();
  for (const row of rows) {
    const key = start(row.day);
    const bucket = buckets.get(key) ?? ({ day: key, ...Object.fromEntries(keys.map((k) => [k, 0])) } as { day: string } & Record<K, number>);
    for (const k of keys) (bucket as Record<K, number>)[k] += row[k];
    buckets.set(key, bucket);
  }
  return { unit: unit as "day" | "week" | "month", points: [...buckets.values()] };
}
