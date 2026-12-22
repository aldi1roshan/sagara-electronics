import { Inbox } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { formatDate, formatIDR } from "@/lib/format";
import type { InquiryRow } from "@/types";
import { StatusBadge } from "./status-badge";

export async function InquiryTable({ rows, basePath, names, compact = false }: { rows: InquiryRow[]; basePath: string; names?: Map<string, string>; compact?: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("inquiries"), getLocale()]);
  if (!rows.length) return <EmptyState icon={Inbox} title={t("emptyTitle")} description={t("emptyText")} />;
  return (
    <Table>
      <thead><tr><Th>{t("number")}</Th><Th>{t("customer")}</Th><Th>{t("status")}</Th>{!compact && <><Th className="text-right">{t("items")}</Th><Th className="text-right">{t("value")}</Th></>}{names && <Th>{t("assignee")}</Th>}{!(compact && names) && <Th>{t("submitted")}</Th>}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <Tr key={r.id}>
            <Td><Link href={`${basePath}/inquiries/${r.id}`} className="font-bold whitespace-nowrap text-electric tabular-nums hover:underline">{r.inquiry_number}</Link></Td>
            <Td className="min-w-44"><span className="block font-semibold">{r.contact_company}</span><span className="text-[0.8125rem] text-muted-foreground">{r.contact_name}</span></Td>
            <Td><StatusBadge status={r.status} /></Td>
            {!compact && <><Td className="text-right tabular-nums">{r.item_count}</Td><Td className="text-right whitespace-nowrap tabular-nums">{formatIDR(r.total_value)}</Td></>}
            {names && <Td className="whitespace-nowrap">{r.assigned_to ? names.get(r.assigned_to) ?? "–" : <span className="text-muted-foreground">{t("unassigned")}</span>}</Td>}
            {!(compact && names) && <Td className="whitespace-nowrap text-muted-foreground">{formatDate(r.submitted_at, locale)}</Td>}
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
