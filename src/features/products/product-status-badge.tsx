import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "@/types";

const tones = { DRAFT: "amber", PUBLISHED: "green", ARCHIVED: "neutral" } as const;

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const t = useTranslations("productStatus");
  return <Badge tone={tones[status]}>{t(status)}</Badge>;
}
