"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { clampQuantity, MAX_QUANTITY } from "./limits";

export function QuantityInput({ value, onChange, name, className }:
  { value: number; onChange: (value: number) => void; name: string; className?: string }) {
  const t = useTranslations("inquiry");
  // While typing the field may be empty; it is committed on blur or Enter.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => { if (draft !== null) { onChange(clampQuantity(Number(draft))); setDraft(null); } };
  const step = "grid w-10 place-content-center hover:bg-surface disabled:opacity-40";
  return (
    <div className={cn("flex h-10 w-fit overflow-hidden rounded-md border border-input bg-background", className)}>
      <button type="button" className={step} disabled={value <= 1} onClick={() => onChange(clampQuantity(value - 1))} aria-label={t("decrease", { name })}><Minus className="size-4" /></button>
      <input type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} value={draft ?? value} aria-label={t("quantityFor", { name })}
        onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= MAX_QUANTITY) onChange(n); }}
        onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
        className="w-14 [appearance:textfield] border-x text-center text-sm font-semibold tabular-nums focus-visible:outline-offset-[-2px] [&::-webkit-inner-spin-button]:appearance-none" />
      <button type="button" className={step} disabled={value >= MAX_QUANTITY} onClick={() => onChange(clampQuantity(value + 1))} aria-label={t("increase", { name })}><Plus className="size-4" /></button>
    </div>
  );
}
