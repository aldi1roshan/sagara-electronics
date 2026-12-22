import { useTranslations } from "next-intl";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Availability } from "@/types";

const tones: Record<Availability, BadgeTone> = { IN_STOCK: "green", LIMITED: "amber", PRE_ORDER: "blue", OUT_OF_STOCK: "neutral" };

export function AvailabilityBadge({ value }: { value: Availability }) {
  const t = useTranslations("availability");
  return <Badge tone={tones[value]}>{t(value)}</Badge>;
}
