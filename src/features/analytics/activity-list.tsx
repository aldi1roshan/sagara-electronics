import { ArrowRightLeft, CalendarCheck, NotebookPen } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import type { ActivityRow } from "@/types";

const ICONS = { STATUS: ArrowRightLeft, NOTE: NotebookPen, FOLLOW_UP: CalendarCheck };

export async function ActivityList({ rows, names, basePath }: { rows: ActivityRow[]; names: Map<string, string>; basePath: string }) {
  const [t, ts, locale] = await Promise.all([getTranslations("analytics"), getTranslations("status"), getLocale()]);
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">{t("noActivity")}</p>;
  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const Icon = ICONS[r.kind as keyof typeof ICONS];
        const text = r.kind === "NOTE" ? t("activityNote") : r.kind === "FOLLOW_UP" ? t("activityFollowUp")
          : r.previous_status === null ? t("activityNew") : r.previous_status === r.new_status ? t("activityReassigned") : t("activityStatus", { status: ts(r.new_status!) });
        return (
          <li key={r.id} className="flex gap-3.5 py-3 text-sm first:pt-0 last:pb-0">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-electric" />
            <div className="min-w-0">
              <p><Link href={`${basePath}/inquiries/${r.inquiry_id}`} className="font-semibold tabular-nums hover:text-electric hover:underline">{r.inquiry_number}</Link> · {r.contact_company}</p>
              <p className="text-muted-foreground">{text}{r.actor_id && names.has(r.actor_id) ? ` · ${names.get(r.actor_id)}` : ""} · {formatDate(r.created_at, locale, true)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
