"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { ImageField } from "@/components/image-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useFormAction } from "@/hooks/use-form-action";
import { saveSettings } from "./actions";
import { settingsSchema, type SettingsInput } from "./schema";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const t = useTranslations("settings");
  const { register, control, handleSubmit, setError, reset, getValues, formState: { errors, isSubmitting } } = useForm<SettingsInput>({ resolver: zodResolver(settingsSchema), defaultValues: initial });
  const submit = useFormAction(setError);
  const input = (name: Exclude<keyof SettingsInput, "logo_path" | "default_locale">, props: React.ComponentProps<"input"> & { hint?: string } = {}) => {
    const { hint, ...rest } = props;
    return <Field label={t(name)} hint={hint} required={name === "company_name"} error={errors[name]?.message}><Input {...rest} {...register(name)} /></Field>;
  };
  const area = (name: "description_id" | "description_en" | "meta_description_id" | "meta_description_en" | "address") =>
    <Field label={t(name)} error={errors[name]?.message}><Textarea className="min-h-20" {...register(name)} /></Field>;
  return (
    <form noValidate className="max-w-4xl space-y-6" onSubmit={handleSubmit((v) => submit(saveSettings(v), t("saved"), () => reset(getValues())))}>
      <Card><CardHeader title={t("company")} /><CardContent className="grid gap-4 md:grid-cols-2">
        {input("company_name")}
        <Field label={t("default_locale")} hint={t("localeHint")}><NativeSelect {...register("default_locale")}><option value="id">Bahasa Indonesia</option><option value="en">English</option></NativeSelect></Field>
        {area("description_id")}{area("description_en")}
        <Controller control={control} name="logo_path" render={({ field }) => <ImageField label={t("logo_path")} folder="company" value={field.value} onChange={field.onChange} />} />
      </CardContent></Card>
      <Card><CardHeader title={t("contact")} /><CardContent className="grid gap-4 md:grid-cols-2">
        {input("email", { type: "email" })}{input("phone", { type: "tel" })}{input("whatsapp_number", { inputMode: "tel", hint: t("whatsappHint") })}{area("address")}
      </CardContent></Card>
      <Card><CardHeader title={t("social")} description={t("socialText")} /><CardContent className="grid gap-4 md:grid-cols-2">
        {(["linkedin_url", "instagram_url", "facebook_url", "youtube_url"] as const).map((n) => <div key={n}>{input(n, { type: "url", placeholder: "https://" })}</div>)}
      </CardContent></Card>
      <Card><CardHeader title={t("metadata")} description={t("metadataText")} /><CardContent className="grid gap-4 md:grid-cols-2">
        {input("meta_title_id")}{input("meta_title_en")}{area("meta_description_id")}{area("meta_description_en")}
      </CardContent></Card>
      <Button size="lg" disabled={isSubmitting}>{isSubmitting && <LoaderCircle className="animate-spin" />}{t("save")}</Button>
    </form>
  );
}
