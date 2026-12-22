"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { Controller, useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { Field, useValidationMessage } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { AVAILABILITIES } from "@/features/catalog/params";
import { useErrorMessage } from "@/hooks/use-action-error";
import { useUpload } from "@/hooks/use-upload";
import { Link, useRouter } from "@/i18n/navigation";
import { formatIDR } from "@/lib/format";
import { UPLOAD_TYPES } from "@/lib/media";
import { cn, localized, slugify } from "@/lib/utils";
import type { BrandRow, CategoryRow } from "@/types";
import { saveProduct } from "./actions";
import { PRODUCT_STATUSES, productSchema, type ProductInput } from "./schema";

const EMPTY: ProductInput = {
  sku: "", model: "", slug: "", brandId: "", categoryId: "", nameId: "", nameEn: "", descriptionId: "", descriptionEn: "", highlightsId: "", highlightsEn: "",
  regularPrice: "", promoPrice: "", availability: "IN_STOCK", status: "DRAFT", isFeatured: false,
  seoTitleId: "", seoTitleEn: "", seoDescriptionId: "", seoDescriptionEn: "", specifications: [], images: [],
};

export function ProductForm({ id, initial, categories, brands }: { id: string | null; initial?: ProductInput; categories: CategoryRow[]; brands: BrandRow[] }) {
  const t = useTranslations("products");
  const ta = useTranslations("availability");
  const ts = useTranslations("productStatus");
  const locale = useLocale();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const uploadId = useId();
  const { uploading, upload } = useUpload("products");
  const { register, control, handleSubmit, setValue, getValues, setError, watch, formState: { errors, isSubmitting, dirtyFields } } =
    useForm<ProductInput>({ resolver: zodResolver(productSchema), defaultValues: initial ?? EMPTY });
  const specs = useFieldArray({ control, name: "specifications" });
  const images = useFieldArray({ control, name: "images" });
  const imagesError = useValidationMessage(errors.images?.message ?? errors.images?.root?.message);
  const specsError = useValidationMessage(errors.specifications?.message ?? errors.specifications?.root?.message);
  // eslint-disable-next-line react-hooks/incompatible-library -- watch() only drives the price preview below
  const [regular, promo] = watch(["regularPrice", "promoPrice"]);
  const preview = (v: string) => (/^\d+$/.test(v) ? formatIDR(Number(v)) : undefined);

  const save = handleSubmit(async (values) => {
    const result = await saveProduct(id, values).catch(() => ({ ok: false as const, error: "UNKNOWN" as const, fieldErrors: undefined }));
    if (!result.ok) {
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) setError(field as FieldPath<ProductInput>, { message }, { shouldFocus: true });
      return void toast.error(errorMessage(result.error));
    }
    toast.success(t(id ? "saved" : "created"));
    router.push("/admin/products");
  }, () => { toast.error(errorMessage("VALIDATION")); });

  return (
    <form onSubmit={save} noValidate className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-6">
        <Card>
          <CardHeader title={t("content")} description={t("contentText")} />
          <CardContent className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
            <Field label={t("nameId")} required error={errors.nameId?.message}><Input {...register("nameId")} /></Field>
            <Field label={t("nameEn")} required error={errors.nameEn?.message}>
              <Input {...register("nameEn", { onBlur: (e) => { if (!id && !dirtyFields.slug && e.target.value) setValue("slug", slugify(e.target.value)); } })} />
            </Field>
            <Field label={t("descriptionId")} required error={errors.descriptionId?.message}><Textarea className="min-h-36" {...register("descriptionId")} /></Field>
            <Field label={t("descriptionEn")} required error={errors.descriptionEn?.message}><Textarea className="min-h-36" {...register("descriptionEn")} /></Field>
            <Field label={t("highlightsId")} hint={t("highlightsHint")} error={errors.highlightsId?.message}><Textarea className="min-h-20" {...register("highlightsId")} /></Field>
            <Field label={t("highlightsEn")} hint={t("highlightsHint")} error={errors.highlightsEn?.message}><Textarea className="min-h-20" {...register("highlightsEn")} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={t("images")} description={t("imagesText")} action={
            <span>
              <input id={uploadId} type="file" multiple accept={UPLOAD_TYPES.join(",")} disabled={uploading} className="peer sr-only" data-testid="product-image-input"
                onChange={async (e) => {
                  const input = e.currentTarget;
                  const room = 10 - getValues("images").length;
                  const paths = await upload([...(input.files ?? [])].slice(0, room));
                  input.value = "";
                  paths.forEach((path) => images.append({ path, altId: getValues("nameId"), altEn: getValues("nameEn") }));
                }} />
              <label htmlFor={uploadId} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-disabled:opacity-50")}>
                {uploading ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}{t(uploading ? "uploading" : "addImages")}
              </label>
            </span>} />
          <CardContent>
            {images.fields.length === 0 && <p className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">{t("noImages")}</p>}
            <ul className="space-y-3">
              {images.fields.map((image, i) => (
                <li key={image.id} data-testid="product-image" className="grid grid-cols-[6rem_1fr] gap-4 rounded-md border p-3 md:grid-cols-[7rem_1fr_auto]">
                  <div><ProductImage path={image.path} alt="" sizes="7rem" className="rounded-sm" />{i === 0 && <p className="mt-1 text-center text-xs font-semibold text-electric">{t("mainImage")}</p>}</div>
                  <div className="grid content-start gap-2 lg:grid-cols-2">
                    <Input aria-label={t("altId", { number: i + 1 })} placeholder={t("altIdShort")} {...register(`images.${i}.altId`)} />
                    <Input aria-label={t("altEn", { number: i + 1 })} placeholder={t("altEnShort")} {...register(`images.${i}.altEn`)} />
                  </div>
                  <RowButtons index={i} count={images.fields.length} move={images.move} remove={images.remove} label={t("image")} />
                </li>
              ))}
            </ul>
            {imagesError && <p role="alert" className="mt-3 text-sm text-destructive">{imagesError}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={t("specifications")} description={t("specificationsText")} action={<Button type="button" variant="outline" size="sm" onClick={() => specs.append({ nameId: "", nameEn: "", valueId: "", valueEn: "" })}><Plus />{t("addSpec")}</Button>} />
          <CardContent>
            {specs.fields.length === 0 && <p className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">{t("noSpecs")}</p>}
            <ul className="space-y-3">
              {specs.fields.map((spec, i) => (
                <li key={spec.id} data-testid="spec-row" className="grid gap-3 rounded-md border p-3 md:grid-cols-[1fr_auto]">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {([["nameId", t("specNameId")], ["nameEn", t("specNameEn")], ["valueId", t("specValueId")], ["valueEn", t("specValueEn")]] as const).map(([key, label]) => (
                      <SpecInput key={key} label={`${label} ${i + 1}`} placeholder={label} error={errors.specifications?.[i]?.[key]?.message} {...register(`specifications.${i}.${key}`)} />
                    ))}
                  </div>
                  <RowButtons index={i} count={specs.fields.length} move={specs.move} remove={specs.remove} label={t("specification")} />
                </li>
              ))}
            </ul>
            {specsError && <p role="alert" className="mt-3 text-sm text-destructive">{specsError}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={t("seo")} description={t("seoText")} />
          <CardContent className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
            <Field label={t("seoTitleId")} error={errors.seoTitleId?.message}><Input {...register("seoTitleId")} /></Field>
            <Field label={t("seoTitleEn")} error={errors.seoTitleEn?.message}><Input {...register("seoTitleEn")} /></Field>
            <Field label={t("seoDescriptionId")} error={errors.seoDescriptionId?.message}><Textarea className="min-h-20" {...register("seoDescriptionId")} /></Field>
            <Field label={t("seoDescriptionEn")} error={errors.seoDescriptionEn?.message}><Textarea className="min-h-20" {...register("seoDescriptionEn")} /></Field>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 xl:sticky xl:top-22">
        <Card>
          <CardHeader title={t("publication")} />
          <CardContent className="space-y-4">
            <Field label={t("status")} hint={t("statusHint")}><NativeSelect {...register("status")}>{PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</NativeSelect></Field>
            <label className="flex items-center justify-between gap-3 text-sm font-semibold">{t("featured")}
              <Controller control={control} name="isFeatured" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />
            </label>
            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1" disabled={isSubmitting || uploading}>{isSubmitting && <LoaderCircle className="animate-spin" />}{t("save")}</Button>
              <Button asChild variant="outline"><Link href="/admin/products">{t("cancel")}</Link></Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={t("identity")} />
          <CardContent className="space-y-4">
            <Field label="SKU" required error={errors.sku?.message}><Input className="uppercase" {...register("sku")} /></Field>
            <Field label={t("model")} required error={errors.model?.message}><Input {...register("model")} /></Field>
            <Field label={t("slug")} required hint={t("slugHint")} error={errors.slug?.message}><Input {...register("slug")} /></Field>
            <Field label={t("category")} required error={errors.categoryId?.message}><NativeSelect {...register("categoryId")}><option value="" disabled>{t("choose")}</option>{categories.map((c) => <option key={c.id} value={c.id}>{localized(c, "name", locale)}{c.archived_at ? ` (${t("archivedSuffix")})` : ""}</option>)}</NativeSelect></Field>
            <Field label={t("brand")} required error={errors.brandId?.message}><NativeSelect {...register("brandId")}><option value="" disabled>{t("choose")}</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}{b.is_active ? "" : ` (${t("inactiveSuffix")})`}</option>)}</NativeSelect></Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={t("pricing")} description={t("pricingText")} />
          <CardContent className="space-y-4">
            <Field label={t("regularPrice")} required hint={preview(regular)} error={errors.regularPrice?.message}><Input inputMode="numeric" {...register("regularPrice")} /></Field>
            <Field label={t("promoPrice")} hint={preview(promo) ?? t("optional")} error={errors.promoPrice?.message}><Input inputMode="numeric" {...register("promoPrice")} /></Field>
            <Field label={t("availability")}><NativeSelect {...register("availability")}>{AVAILABILITIES.map((a) => <option key={a} value={a}>{ta(a)}</option>)}</NativeSelect></Field>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

function SpecInput({ label, error, ...props }: React.ComponentProps<"input"> & { label: string; error?: string }) {
  const message = useValidationMessage(error);
  return <div><Input aria-label={label} aria-invalid={Boolean(error)} {...props} />{message && <p className="mt-1 text-[0.8125rem] text-destructive">{message}</p>}</div>;
}

function RowButtons({ index, count, move, remove, label }: { index: number; count: number; move: (a: number, b: number) => void; remove: (i: number) => void; label: string }) {
  const t = useTranslations("products");
  const name = `${label} ${index + 1}`;
  return (
    <div className="flex justify-end max-md:col-span-full">
      <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={t("moveUp", { name })}><ArrowUp /></Button>
      <Button type="button" variant="ghost" size="icon-sm" disabled={index === count - 1} onClick={() => move(index, index + 1)} aria-label={t("moveDown", { name })}><ArrowDown /></Button>
      <Button type="button" variant="ghost" size="icon-sm" className="text-destructive" onClick={() => remove(index)} aria-label={t("removeRow", { name })}><Trash2 /></Button>
    </div>
  );
}
