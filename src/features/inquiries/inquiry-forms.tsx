"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import type { InquiryStatus } from "@/types";
import { addFollowUp, addNote, assignInquiry, changeStatus, completeFollowUp } from "./actions";
import { FOLLOW_UP_TYPES, followUpSchema, noteSchema } from "./schema";

export function StatusForm({ inquiryId, options }: { inquiryId: string; options: InquiryStatus[] }) {
  const t = useTranslations("inquiries");
  const ts = useTranslations("status");
  const { pending, run } = useAction();
  const [selected, setStatus] = useState<InquiryStatus | "">("");
  const [description, setDescription] = useState("");
  // The options change after an update; a stale choice must not linger.
  const status = selected && options.includes(selected) ? selected : "";
  if (!options.length) return <p className="text-sm text-muted-foreground">{t("noTransitions")}</p>;
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => changeStatus({ inquiryId, status, description }), t("statusSaved"), () => { setStatus(""); setDescription(""); }); }}>
      <Field label={t("newStatus")}>
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as InquiryStatus)}>
          <option value="" disabled>{t("chooseStatus")}</option>{options.map((s) => <option key={s} value={s}>{ts(s)}</option>)}
        </NativeSelect>
      </Field>
      <Field label={t("statusNote")}><Input value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} /></Field>
      <Button className="w-full" disabled={pending || !status}>{t("saveStatus")}</Button>
    </form>
  );
}

export function AssignForm({ inquiryId, sales, current }: { inquiryId: string; sales: { id: string; full_name: string }[]; current: string | null }) {
  const t = useTranslations("inquiries");
  const { pending, run } = useAction();
  const [value, setValue] = useState(current ?? "");
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => assignInquiry({ inquiryId, salesId: value }), t("assignSaved")); }}>
      <Field label={t("salesRep")}>
        <NativeSelect value={sales.some((s) => s.id === value) ? value : ""} onChange={(e) => setValue(e.target.value)}>
          <option value="" disabled>{t("chooseSales")}</option>{sales.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </NativeSelect>
      </Field>
      <Button variant="outline" className="w-full" disabled={pending || !value || value === current}>{current ? t("reassign") : t("assign")}</Button>
    </form>
  );
}

export function NoteForm({ inquiryId }: { inquiryId: string }) {
  const t = useTranslations("inquiries");
  const { pending, run } = useAction();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof noteSchema>>({ resolver: zodResolver(noteSchema), defaultValues: { inquiryId, body: "" } });
  return (
    <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => run(() => addNote(v), t("noteSaved"), () => reset()))}>
      <Field label={t("addNote")} hint={t("noteHint")} error={errors.body?.message}><Textarea className="min-h-20" maxLength={2000} {...register("body")} /></Field>
      <Button size="sm" disabled={pending}>{t("saveNote")}</Button>
    </form>
  );
}

export function FollowUpForm({ inquiryId, now }: { inquiryId: string; now: string }) {
  const t = useTranslations("inquiries");
  const tf = useTranslations("followUpType");
  const { pending, run } = useAction();
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof followUpSchema>>({
    resolver: zodResolver(followUpSchema), defaultValues: { inquiryId, type: "CALL", summary: "", scheduledAt: now, completed: false },
  });
  return (
    <form noValidate className="space-y-3" onSubmit={handleSubmit((v) => run(() => addFollowUp(v), t("followUpSaved"), () => reset()))}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("followUpKind")}><NativeSelect {...register("type")}>{FOLLOW_UP_TYPES.map((x) => <option key={x} value={x}>{tf(x)}</option>)}</NativeSelect></Field>
        <Field label={t("followUpTime")} error={errors.scheduledAt?.message}><Input type="datetime-local" {...register("scheduledAt")} /></Field>
      </div>
      <Field label={t("followUpSummary")} error={errors.summary?.message}><Textarea className="min-h-20" maxLength={1000} {...register("summary")} /></Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2.5 text-sm"><Controller control={control} name="completed" render={({ field }) => <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />} />{t("alreadyDone")}</label>
        <Button size="sm" disabled={pending}>{t("saveFollowUp")}</Button>
      </div>
    </form>
  );
}

export function CompleteFollowUp({ id }: { id: string }) {
  const t = useTranslations("inquiries");
  const { pending, run } = useAction();
  return <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => completeFollowUp(id), t("followUpDone"))}><Check />{t("markDone")}</Button>;
}
