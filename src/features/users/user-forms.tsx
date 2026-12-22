"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { useFormAction } from "@/hooks/use-form-action";
import { createUser, updateUser } from "./actions";
import { createUserSchema, ROLES, updateUserSchema } from "./schema";

export function CreateUserDialog() {
  const t = useTranslations("users");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><UserPlus />{t("add")}</Button></DialogTrigger>
      <DialogContent title={t("createTitle")} description={t("createText")}><CreateUserForm onDone={() => setOpen(false)} /></DialogContent>
    </Dialog>
  );
}

function CreateUserForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations("users");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof createUserSchema>>({
    resolver: zodResolver(createUserSchema), defaultValues: { fullName: "", email: "", phone: "", role: "SALES", password: "" },
  });
  const submit = useFormAction(setError);
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => submit(createUser(v), t("created"), onDone))}>
      <Field label={t("fullName")} required error={errors.fullName?.message}><Input autoComplete="off" {...register("fullName")} /></Field>
      <Field label={t("email")} required error={errors.email?.message}><Input type="email" autoComplete="off" {...register("email")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("phone")} error={errors.phone?.message}><Input type="tel" autoComplete="off" {...register("phone")} /></Field>
        <Field label={t("role")}><NativeSelect {...register("role")}>{[...ROLES].reverse().map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</NativeSelect></Field>
      </div>
      <Field label={t("password")} required hint={t("passwordHint")} error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
      <div className="flex justify-end"><Button disabled={isSubmitting}>{t("create")}</Button></div>
    </form>
  );
}

export function EditUserForm({ user, self }: { user: { id: string } & z.infer<typeof updateUserSchema>; self: boolean }) {
  const t = useTranslations("users");
  const { id, ...values } = user;
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, isDirty } } = useForm<z.infer<typeof updateUserSchema>>({ resolver: zodResolver(updateUserSchema), values });
  const submit = useFormAction(setError);
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => submit(updateUser(id, v), t("saved"), () => {}))}>
      <Field label={t("fullName")} required error={errors.fullName?.message}><Input {...register("fullName")} /></Field>
      <Field label={t("phone")} error={errors.phone?.message}><Input type="tel" {...register("phone")} /></Field>
      <Field label={t("role")} hint={self ? t("selfHint") : undefined}>
        {/* aria-disabled instead of disabled: a disabled field would be left out of the submitted values. */}
        <NativeSelect aria-disabled={self} {...register("role")}>{ROLES.filter((r) => !self || r === user.role).map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</NativeSelect>
      </Field>
      <label className="flex items-center justify-between gap-3 text-sm font-semibold">{t("activeAccount")}
        <Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} disabled={self} onCheckedChange={field.onChange} />} />
      </label>
      <Button className="w-full" disabled={isSubmitting || !isDirty}>{t("save")}</Button>
    </form>
  );
}
