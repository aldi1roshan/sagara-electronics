import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { countryName } from "@/features/inquiry/countries";
import { Link } from "@/i18n/navigation";
import { homeFor, requirePageRole } from "@/lib/auth";
import { formatDate, formatIDR } from "@/lib/format";
import { localized } from "@/lib/utils";
import type { Role } from "@/types";
import { AssignForm, CompleteFollowUp, FollowUpForm, NoteForm, StatusForm } from "./inquiry-forms";
import { getActiveSales, getInquiry, getStaffNames } from "./queries";
import { allowedTransitions } from "./status";
import { StatusBadge } from "./status-badge";

/** Current Jakarta time in the format of <input type="datetime-local">. */
const jakartaNow = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 16);

export async function InquiryDetailPage({ role, params }: { role: Role; params: Promise<{ id: string }> }) {
  await requirePageRole(role);
  const { id } = await params;
  const admin = role === "ADMIN", basePath = homeFor(role);
  const [t, ts, tf, locale, inquiry, names, sales] = await Promise.all([
    getTranslations("inquiries"), getTranslations("status"), getTranslations("followUpType"), getLocale(), getInquiry(id), getStaffNames(), admin ? getActiveSales() : [],
  ]);
  if (!inquiry) notFound();
  const who = (staffId: string | null) => (staffId ? names.get(staffId) ?? t("formerStaff") : t("system"));
  const total = inquiry.inquiry_items.reduce((sum, i) => sum + i.quantity * i.unit_price_snapshot, 0);
  const details: [string, React.ReactNode][] = [
    [t("contactName"), inquiry.contact_name], [t("company"), inquiry.contact_company],
    [t("email"), <a key="e" className="break-all text-electric hover:underline" href={`mailto:${inquiry.contact_email}?subject=${encodeURIComponent(inquiry.inquiry_number)}`}>{inquiry.contact_email}</a>],
    [t("phone"), <a key="p" className="text-electric hover:underline" href={`tel:${inquiry.contact_phone.replace(/[^+\d]/g, "")}`}>{inquiry.contact_phone}</a>],
    [t("country"), countryName(inquiry.contact_country, locale)], [t("language"), inquiry.locale === "id" ? "Bahasa Indonesia" : "English"],
  ];
  return (
    <>
      <DashboardHeader back={{ href: `${basePath}/inquiries`, label: t("title") }}
        title={<span className="flex flex-wrap items-center gap-3 tabular-nums">{inquiry.inquiry_number}<StatusBadge status={inquiry.status} /></span>}
        description={t("submittedAt", { date: formatDate(inquiry.submitted_at, locale, true) })} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={t("requestedProducts")} description={t("snapshotNote")} />
            <div className="mt-4"><Table>
              <thead><tr><Th>{t("product")}</Th><Th className="text-right">{t("quantity")}</Th><Th className="text-right">{t("unitPrice")}</Th><Th className="text-right">{t("subtotal")}</Th></tr></thead>
              <tbody>
                {inquiry.inquiry_items.map((i) => (
                  <Tr key={i.id}>
                    <Td className="min-w-52">
                      {i.products?.status === "PUBLISHED" ? <Link href={`/products/${i.products.slug}`} target="_blank" className="font-semibold hover:text-electric hover:underline">{localized(i, "product_name", locale)}</Link> : <span className="font-semibold">{localized(i, "product_name", locale)}</span>}
                      <span className="block text-[0.8125rem] text-muted-foreground tabular-nums">{i.sku_snapshot}</span>
                    </Td>
                    <Td className="text-right tabular-nums">{i.quantity}</Td><Td className="text-right whitespace-nowrap tabular-nums">{formatIDR(i.unit_price_snapshot)}</Td>
                    <Td className="text-right font-semibold whitespace-nowrap tabular-nums">{formatIDR(i.quantity * i.unit_price_snapshot)}</Td>
                  </Tr>
                ))}
              </tbody>
              <tfoot><tr className="border-t bg-surface"><td colSpan={3} className="px-5 py-3 text-right font-semibold">{t("referenceTotal")}</td><td className="px-5 py-3 text-right font-bold whitespace-nowrap tabular-nums">{formatIDR(total)}</td></tr></tfoot>
            </Table></div>
          </Card>
          <Card><CardHeader title={t("message")} /><CardContent><p className="leading-relaxed break-words whitespace-pre-line">{inquiry.message || <span className="text-muted-foreground">{t("noMessage")}</span>}</p></CardContent></Card>

          <Card>
            <CardHeader title={t("followUps")} />
            <CardContent className="space-y-5">
              {inquiry.inquiry_follow_ups.length > 0 && (
                <ul className="divide-y rounded-md border">
                  {inquiry.inquiry_follow_ups.map((f) => (
                    <li key={f.id} data-testid="follow-up" className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1 basis-60">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{tf(f.type)} · {formatDate(f.scheduled_at, locale, true)}<Badge tone={f.completed_at ? "green" : "amber"}>{f.completed_at ? t("done") : t("planned")}</Badge></p>
                        <p className="mt-1 text-sm break-words whitespace-pre-line">{f.summary}</p><p className="mt-1 text-[0.8125rem] text-muted-foreground">{who(f.author_id)}</p>
                      </div>
                      {!f.completed_at && <CompleteFollowUp id={f.id} />}
                    </li>
                  ))}
                </ul>
              )}
              <FollowUpForm inquiryId={inquiry.id} now={jakartaNow()} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader title={t("notes")} />
            <CardContent className="space-y-5">
              {inquiry.inquiry_internal_notes.length > 0 && (
                <ul className="divide-y rounded-md border">
                  {inquiry.inquiry_internal_notes.map((n) => (
                    <li key={n.id} className="p-4"><p className="text-sm leading-relaxed break-words whitespace-pre-line">{n.body}</p><p className="mt-1.5 text-[0.8125rem] text-muted-foreground">{who(n.author_id)} · {formatDate(n.created_at, locale, true)}</p></li>
                  ))}
                </ul>
              )}
              <NoteForm inquiryId={inquiry.id} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card><CardHeader title={t("updateStatus")} /><CardContent><StatusForm inquiryId={inquiry.id} options={allowedTransitions(inquiry.status, role, Boolean(inquiry.assigned_to))} /></CardContent></Card>
          {admin && <Card><CardHeader title={t("assignment")} description={inquiry.assigned_to ? names.get(inquiry.assigned_to) : t("unassigned")} /><CardContent><AssignForm key={inquiry.assigned_to} inquiryId={inquiry.id} sales={sales} current={inquiry.assigned_to} /></CardContent></Card>}
          <Card>
            <CardHeader title={t("customerDetails")} action={admin && <Link href={`/admin/customers/${inquiry.customer_id}`} className="text-sm font-semibold text-electric hover:underline">{t("viewCustomer")}</Link>} />
            <CardContent><dl className="space-y-3 text-sm">{details.map(([label, value]) => <div key={label}><dt className="text-[0.8125rem] text-muted-foreground">{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl></CardContent>
          </Card>
          <Card>
            <CardHeader title={t("history")} />
            <CardContent>
              <ol data-testid="status-history" className="space-y-5 border-l-2 border-[#d4deec] pl-5">
                {inquiry.inquiry_status_history.map((h) => (
                  <li key={h.id} className="relative text-sm before:absolute before:top-1.5 before:-left-[1.625rem] before:size-2.5 before:rounded-full before:bg-electric before:ring-4 before:ring-white">
                    <p className="font-semibold">{h.previous_status === null ? t("historyCreated") : h.previous_status === h.new_status ? t("historyReassigned") : t("historyChange", { from: ts(h.previous_status), to: ts(h.new_status) })}</p>
                    {h.description && <p className="mt-0.5 break-words">{h.description}</p>}
                    <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{h.previous_status === null ? t("byCustomer") : who(h.changed_by)} · {formatDate(h.created_at, locale, true)}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
