import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { listUsers } from "@/features/users/queries";
import { CreateUserDialog } from "@/features/users/user-forms";
import { Link } from "@/i18n/navigation";
import { requirePageRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("users"))("title") };
}

export default async function UsersPage() {
  await requirePageRole("ADMIN");
  const [t, locale, users] = await Promise.all([getTranslations("users"), getLocale(), listUsers()]);
  return (
    <>
      <DashboardHeader title={t("title")} description={t("listText")}><CreateUserDialog /></DashboardHeader>
      <Card><Table>
        <thead><tr><Th>{t("fullName")}</Th><Th>{t("email")}</Th><Th>{t("role")}</Th><Th className="text-right">{t("openInquiries")}</Th><Th>{t("status")}</Th><Th>{t("joined")}</Th></tr></thead>
        <tbody>
          {users.map((u) => (
            <Tr key={u.id}>
              <Td><Link href={`/admin/users/${u.id}`} className="font-semibold text-electric hover:underline">{u.full_name}</Link></Td><Td>{u.email}</Td>
              <Td><Badge tone={u.role === "ADMIN" ? "navy" : "blue"}>{t(`roles.${u.role}`)}</Badge></Td><Td className="text-right tabular-nums">{u.role === "SALES" ? u.openInquiries : "–"}</Td>
              <Td><Badge tone={u.is_active ? "green" : "neutral"}>{t(u.is_active ? "active" : "inactive")}</Badge></Td><Td className="whitespace-nowrap text-muted-foreground">{formatDate(u.created_at, locale)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table></Card>
    </>
  );
}
