import { NotificationBell, type NotificationItem } from "@/features/notifications/bell";
import { getSettings } from "@/features/settings/queries";
import { homeFor, requirePageRole } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import type { InquiryStatus, Role } from "@/types";
import { DashboardSidebar, DashboardTopbar } from "./dashboard-nav";

async function loadNotifications() {
  const db = await createSessionClient();
  const [list, unread] = await Promise.all([
    db.from("notifications").select("id, type, inquiry_id, data, read_at, created_at, inquiries(inquiry_number, contact_company)").order("created_at", { ascending: false }).limit(12),
    db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  if (list.error) console.error("Notifications:", list.error.message);
  const items = (list.data ?? []).map((n): NotificationItem => {
    const data = n.data as { status?: InquiryStatus; inquiry_number?: string; company?: string };
    return {
      id: n.id, type: n.type, read: Boolean(n.read_at), at: n.created_at, status: data.status ?? null,
      // Null when the inquiry has since been reassigned away from this user.
      inquiryId: n.inquiries ? n.inquiry_id : null, number: n.inquiries?.inquiry_number ?? data.inquiry_number ?? "", company: n.inquiries?.contact_company ?? data.company ?? "",
    };
  });
  return { items, unread: unread.count ?? 0 };
}

export async function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const staff = await requirePageRole(role);
  const [settings, notifications] = await Promise.all([getSettings(), loadNotifications()]);
  const brand = { name: settings.company_name, logoPath: settings.logo_path };
  return (
    <div className="flex min-h-dvh bg-surface">
      <DashboardSidebar role={role} brand={brand} />
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar role={role} brand={brand} user={{ name: staff.full_name, email: staff.email }}
          notifications={<NotificationBell {...notifications} basePath={homeFor(role)} />} />
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
