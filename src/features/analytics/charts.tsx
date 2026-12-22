"use client";

import { useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Categorical palette checked for contrast and color-vision deficiency on white.
const SERIES = { STATUS: "#1656e8", NOTE: "#12a08a", FOLLOW_UP: "#d97706" } as const;
const BLUE = SERIES.STATUS, GRID = "#e6ebf2", INK = "#546074";
const axis = { tick: { fill: INK, fontSize: 12 }, tickLine: false, axisLine: false } as const;
type Unit = "day" | "week" | "month";

function useDayLabel(unit: Unit) {
  const locale = useLocale();
  const t = useTranslations("analytics");
  const format = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", { timeZone: "UTC", ...options }).format(new Date(`${day}T00:00:00Z`));
  return {
    tick: (day: string) => format(day, unit === "month" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }),
    full: (day: string) => (unit === "month" ? format(day, { month: "long", year: "numeric" }) : unit === "week" ? t("weekOf", { date: format(day, { day: "numeric", month: "short", year: "numeric" }) }) : format(day, { day: "numeric", month: "long", year: "numeric" })),
  };
}

type TipProps = { active?: boolean; payload?: readonly { name?: unknown; value?: unknown; color?: string }[]; label?: unknown };
function Tip({ active, payload, label, title }: TipProps & { title: (label: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-white px-3 py-2 text-sm shadow-lg">
      <p className="font-semibold">{title(String(label))}</p>
      {payload.map((p, i) => <p key={i} className="mt-1 flex items-center gap-2 text-muted-foreground"><span className="size-2.5 rounded-[2px]" style={{ background: p.color }} />{String(p.name)}<span className="ml-auto pl-4 font-semibold text-foreground tabular-nums">{String(p.value)}</span></p>)}
    </div>
  );
}

export function VolumeChart({ points, unit }: { points: { day: string; count: number }[]; unit: Unit }) {
  const t = useTranslations("analytics");
  const day = useDayLabel(unit);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={points} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" tickFormatter={day.tick} minTickGap={24} {...axis} /><YAxis allowDecimals={false} {...axis} />
        <Tooltip cursor={{ fill: "#f3f6fa" }} content={(p) => <Tip {...p} title={day.full} />} />
        <Bar dataKey="count" name={t("inquiries")} fill={BLUE} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ActivityChart({ points, unit }: { points: { day: string; STATUS: number; NOTE: number; FOLLOW_UP: number }[]; unit: Unit }) {
  const t = useTranslations("analytics");
  const day = useDayLabel(unit);
  const keys = ["STATUS", "NOTE", "FOLLOW_UP"] as const;
  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] text-muted-foreground">{keys.map((k) => <li key={k} className="flex items-center gap-2"><span className="size-2.5 rounded-[2px]" style={{ background: SERIES[k] }} />{t(`kind.${k}`)}</li>)}</ul>
      <ResponsiveContainer width="100%" height={232}>
        <BarChart data={points} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" tickFormatter={day.tick} minTickGap={24} {...axis} /><YAxis allowDecimals={false} {...axis} />
          <Tooltip cursor={{ fill: "#f3f6fa" }} content={(p) => <Tip {...p} title={day.full} />} />
          {keys.map((k) => <Bar key={k} dataKey={k} stackId="a" name={t(`kind.${k}`)} fill={SERIES[k]} stroke="#fff" strokeWidth={1} maxBarSize={24} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

function RowLabel({ x, y, payload, max }: { x?: number | string; y?: number | string; payload?: { value: string }; max: number }) {
  const label = payload?.value ?? "";
  return <text x={x} y={y} dy="0.35em" textAnchor="end" fill="#1a2433" fontSize={13}>{label.length > max ? `${label.slice(0, max - 1).trimEnd()}…` : label}</text>;
}

/** Horizontal bars with a value at each tip, used where every row is a named thing. */
export function RankedBars({ rows, valueName }: { rows: { label: string; value: number }[]; valueName: string }) {
  const labelWidth = Math.min(200, 24 + 7 * Math.max(...rows.map((r) => r.label.length)));
  return (
    <ResponsiveContainer width="100%" height={rows.length * 36 + 8}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} accessibilityLayer>
        <XAxis type="number" hide /><YAxis type="category" dataKey="label" width={labelWidth} {...axis} tick={<RowLabel max={Math.floor(labelWidth / 7.8)} />} interval={0} />
        <Tooltip cursor={{ fill: "#f3f6fa" }} content={(p) => <Tip {...p} title={(l) => l} />} />
        <Bar dataKey="value" name={valueName} fill={BLUE} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey="value" position="right" fill="#1a2433" fontSize={13} fontWeight={600} /></Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** The same numbers as text, for screen readers and anyone who prefers a table. */
export function ChartTable({ points, unit, series }: { points: ({ day: string } & Record<string, string | number>)[]; unit: Unit; series: { key: string; label: string }[] }) {
  const t = useTranslations("analytics");
  const day = useDayLabel(unit);
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit cursor-pointer font-semibold text-electric hover:underline">{t("asTable")}</summary>
      <div className="mt-2 max-h-64 overflow-auto"><table className="w-full">
        <thead><tr className="border-b text-left"><th className="py-1.5 font-semibold">{t("period")}</th>{series.map((s) => <th key={s.key} className="py-1.5 pl-4 text-right font-semibold">{s.label}</th>)}</tr></thead>
        <tbody>{points.map((p) => <tr key={p.day} className="border-b last:border-0"><td className="py-1.5">{day.full(p.day)}</td>{series.map((s) => <td key={s.key} className="py-1.5 pl-4 text-right tabular-nums">{p[s.key]}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
  );
}
