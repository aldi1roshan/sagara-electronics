import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { InquiryTable } from "@/features/inquiries/inquiry-table";
import { getUser } from "@/features/users/queries";
import { EditUserForm } from "@/features/users/user-forms";
import { requirePageRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("users"))("detailTitle") };
}

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requirePageRole("ADMIN");
  const { id } = await params;
  const [t, locale, found] = await Promise.all([getTranslations("users"), getLocale(), getUser(id)]);
  if (!found) notFound();
  const { profile: u, inquiries, lastSignIn } = found;
  return (
    <>
      <DashboardHeader back={{ href: "/admin/users", label: t("title") }}
        title={<span className="flex flex-wrap items-center gap-3">{u.full_name}<Badge tone={u.is_active ? "green" : "neutral"}>{t(u.is_active ? "active" : "inactive")}</Badge></span>}
        description={`${u.email} · ${lastSignIn ? t("lastSignIn", { date: formatDate(lastSignIn, locale, true) }) : t("neverSignedIn")}`} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <Card><CardHeader title={t("account")} /><CardContent><EditUserForm self={u.id === admin.id} user={{ id: u.id, fullName: u.full_name, phone: u.phone ?? "", role: u.role, isActive: u.is_active }} /></CardContent></Card>
        <Card><CardHeader title={t("assignedInquiries")} className="pb-4" /><InquiryTable rows={inquiries} basePath="/admin" /></Card>
      </div>
    </>
  );
}
