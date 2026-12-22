import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { InquiryStatus } from "@/types";
import { STATUS_TONES } from "./status";

export function StatusBadge({ status }: { status: InquiryStatus }) {
  const t = useTranslations("status");
  return <Badge tone={STATUS_TONES[status]}>{t(status)}</Badge>;
}
