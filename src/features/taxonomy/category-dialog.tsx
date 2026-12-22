"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Archive, ArchiveRestore, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ImageField } from "@/components/image-field";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { useFormAction } from "@/hooks/use-form-action";
import { slugify } from "@/lib/utils";
import type { CategoryRow } from "@/types";
import { saveCategory, setCategoryArchived } from "./actions";
import { categorySchema, type CategoryInput } from "./schema";

export function CategoryDialog({ category, nextOrder = 1 }: { category?: CategoryRow; nextOrder?: number }) {
  const t = useTranslations("categories");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{category ? <Button variant="ghost" size="icon-sm" aria-label={t("editLabel", { name: category.name_en })}><Pencil /></Button> : <Button><Plus />{t("add")}</Button>}</DialogTrigger>
      <DialogContent title={t(category ? "editTitle" : "createTitle")} className="max-w-2xl"><CategoryForm category={category} nextOrder={nextOrder} onDone={() => setOpen(false)} /></DialogContent>
    </Dialog>
  );
}

function CategoryForm({ category, nextOrder, onDone }: { category?: CategoryRow; nextOrder: number; onDone: () => void }) {
  const t = useTranslations("categories");
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: category
      ? { slug: category.slug, imagePath: category.image_path, nameId: category.name_id, nameEn: category.name_en, descriptionId: category.description_id, descriptionEn: category.description_en, sortOrder: String(category.sort_order) }
      : { slug: "", imagePath: null, nameId: "", nameEn: "", descriptionId: "", descriptionEn: "", sortOrder: String(nextOrder) },
  });
  const submit = useFormAction(setError);
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => submit(saveCategory(category?.id ?? null, v), t("saved"), onDone))}>
      <Field label={t("nameId")} required error={errors.nameId?.message}><Input {...register("nameId")} /></Field>
      <Field label={t("nameEn")} required error={errors.nameEn?.message}><Input {...register("nameEn", { onBlur: (e) => { if (!category && !dirtyFields.slug) setValue("slug", slugify(e.target.value)); } })} /></Field>
      <Field label={t("descriptionId")} error={errors.descriptionId?.message}><Textarea className="min-h-20" {...register("descriptionId")} /></Field>
      <Field label={t("descriptionEn")} error={errors.descriptionEn?.message}><Textarea className="min-h-20" {...register("descriptionEn")} /></Field>
      <Field label={t("slug")} required error={errors.slug?.message}><Input {...register("slug")} /></Field>
      <Field label={t("order")} error={errors.sortOrder?.message}><Input inputMode="numeric" {...register("sortOrder")} /></Field>
      <div className="sm:col-span-2"><Controller control={control} name="imagePath" render={({ field }) => <ImageField label={t("image")} folder="categories" value={field.value} onChange={field.onChange} />} /></div>
      <div className="flex justify-end sm:col-span-2"><Button disabled={isSubmitting}>{t("save")}</Button></div>
    </form>
  );
}

export function ArchiveCategory({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const t = useTranslations("categories");
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  if (archived) return <Button variant="ghost" size="icon-sm" disabled={pending} aria-label={t("restoreLabel", { name })} onClick={() => run(() => setCategoryArchived(id, false), t("restored"))}><ArchiveRestore /></Button>;
  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={t("archiveLabel", { name })} onClick={() => setOpen(true)}><Archive /></Button>
      <ConfirmDialog open={open} onOpenChange={setOpen} destructive pending={pending} title={t("archiveTitle")} description={t("archiveText", { name })} confirmLabel={t("archive")}
        onConfirm={() => run(() => setCategoryArchived(id, true), t("archived"), () => setOpen(false))} />
    </>
  );
}
