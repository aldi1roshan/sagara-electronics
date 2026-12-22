"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ImageField } from "@/components/image-field";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { useFormAction } from "@/hooks/use-form-action";
import { slugify } from "@/lib/utils";
import type { BrandRow } from "@/types";
import { saveBrand, setBrandActive } from "./actions";
import { brandSchema, type BrandInput } from "./schema";

export function BrandDialog({ brand }: { brand?: BrandRow }) {
  const t = useTranslations("brands");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{brand ? <Button variant="ghost" size="icon-sm" aria-label={t("editLabel", { name: brand.name })}><Pencil /></Button> : <Button><Plus />{t("add")}</Button>}</DialogTrigger>
      <DialogContent title={t(brand ? "editTitle" : "createTitle")} className="max-w-2xl"><BrandForm brand={brand} onDone={() => setOpen(false)} /></DialogContent>
    </Dialog>
  );
}

function BrandForm({ brand, onDone }: { brand?: BrandRow; onDone: () => void }) {
  const t = useTranslations("brands");
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<BrandInput>({
    resolver: zodResolver(brandSchema),
    defaultValues: brand
      ? { name: brand.name, slug: brand.slug, logoPath: brand.logo_path, descriptionId: brand.description_id, descriptionEn: brand.description_en, isActive: brand.is_active }
      : { name: "", slug: "", logoPath: null, descriptionId: "", descriptionEn: "", isActive: true },
  });
  const submit = useFormAction(setError);
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => submit(saveBrand(brand?.id ?? null, v), t("saved"), onDone))}>
      <Field label={t("name")} required error={errors.name?.message}><Input {...register("name", { onBlur: (e) => { if (!brand && !dirtyFields.slug) setValue("slug", slugify(e.target.value)); } })} /></Field>
      <Field label={t("slug")} required error={errors.slug?.message}><Input {...register("slug")} /></Field>
      <Field label={t("descriptionId")} error={errors.descriptionId?.message}><Textarea className="min-h-20" {...register("descriptionId")} /></Field>
      <Field label={t("descriptionEn")} error={errors.descriptionEn?.message}><Textarea className="min-h-20" {...register("descriptionEn")} /></Field>
      <div className="sm:col-span-2"><Controller control={control} name="logoPath" render={({ field }) => <ImageField label={t("logo")} folder="brands" value={field.value} onChange={field.onChange} />} /><p className="mt-2 text-[0.8125rem] text-muted-foreground">{t("logoNote")}</p></div>
      <div className="flex items-center justify-between sm:col-span-2">
        <label className="flex items-center gap-3 text-sm font-semibold"><Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />{t("active")}</label>
        <Button disabled={isSubmitting}>{t("save")}</Button>
      </div>
    </form>
  );
}

export function BrandActiveSwitch({ id, name, active }: { id: string; name: string; active: boolean }) {
  const t = useTranslations("brands");
  const { pending, run } = useAction();
  return <Switch checked={active} disabled={pending} aria-label={t("activeLabel", { name })} onCheckedChange={(on) => run(() => setBrandActive(id, on), t(on ? "activated" : "deactivated"))} />;
}
