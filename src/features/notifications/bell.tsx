"use client";

import { Bell } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useRouter } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Enums, InquiryStatus } from "@/types";
import { markNotificationsRead } from "./actions";

export type NotificationItem = {
  id: string; type: Enums<"notification_type">; inquiryId: string | null; number: string; company: string; status: InquiryStatus | null; read: boolean; at: string;
};

export function NotificationBell({ items, unread, basePath }: { items: NotificationItem[]; unread: number; basePath: string }) {
  const t = useTranslations("notifications");
  const ts = useTranslations("status");
  const locale = useLocale();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t("label", { count: unread })}>
          <Bell className="size-5!" />
          {unread > 0 && <span className="absolute top-1 right-1 grid h-4 min-w-4 place-content-center rounded-full bg-destructive px-1 text-[0.625rem] font-bold text-white tabular-nums">{unread > 9 ? "9+" : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(22rem,calc(100vw-2rem))]">
        <p className="px-2.5 py-2 text-sm font-bold">{t("title")}</p>
        <DropdownMenuSeparator />
        {items.length === 0 && <p className="px-2.5 py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>}
        <div className="max-h-96 overflow-y-auto">
          {items.map((n) => (
            <DropdownMenuItem key={n.id} className="items-start" onSelect={() => { if (!n.read) void markNotificationsRead(n.id); if (n.inquiryId) router.push(`${basePath}/inquiries/${n.inquiryId}`); }}>
              <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-electric")} />
              <span className="min-w-0">
                <span className={cn("block", !n.read && "font-semibold")}>
                  {n.type === "INQUIRY_CREATED" ? t("created", { company: n.company }) : n.type === "INQUIRY_ASSIGNED" ? t("assigned", { company: n.company }) : t("statusChanged", { status: n.status ? ts(n.status) : "" })}
                </span>
                <span className="block text-[0.8125rem] text-muted-foreground tabular-nums">{n.number} · {formatDate(n.at, locale, true)}</span>
              </span>
            </DropdownMenuItem>
          ))}
        </div>
        {unread > 0 && <><DropdownMenuSeparator /><DropdownMenuItem className="justify-center font-semibold text-electric" onSelect={() => void markNotificationsRead()}>{t("markAll")}</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
