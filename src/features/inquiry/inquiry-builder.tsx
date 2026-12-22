"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, ClipboardList, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { EmptyState } from "@/components/empty-state";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/controls";
import { Field, useValidationMessage } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useErrorMessage } from "@/hooks/use-action-error";
import { Link } from "@/i18n/navigation";
import type { ErrorCode } from "@/lib/action-result";
import { formatIDR } from "@/lib/format";
import { localized } from "@/lib/utils";
import type { ProductRow } from "@/types";
import { loadInquiryProducts, submitInquiry } from "./actions";
import { countryOptions } from "./countries";
import { QuantityInput } from "./quantity-input";
import { contactSchema, type ContactInput } from "./schema";
import { MIN_FILL_MS } from "./limits";
import { inquiryStore, useHydrated, useInquiryItems } from "./store";

export function InquiryBuilder() {
  const t = useTranslations("inquiry");
  const items = useInquiryItems();
  const hydrated = useHydrated();
  const [reference, setReference] = useState<string | null>(null);
  const [products, setProducts] = useState<Map<string, ProductRow | null>>(new Map());
  const [failed, setFailed] = useState(false);
  const missing = items.filter((i) => !products.has(i.productId)).map((i) => i.productId).join(",");

  useEffect(() => {
    if (!missing || failed) return;
    let current = true;
    const ids = missing.split(",");
    loadInquiryProducts(ids).catch(() => ({ ok: false as const })).then((result) => {
      if (!current) return;
      if (!result.ok) return setFailed(true);
      setProducts((old) => new Map([...old, ...ids.map((id) => [id, result.data.find((p) => p.id === id) ?? null] as const)]));
    });
    return () => { current = false; };
  }, [missing, failed]);

  if (reference) return <Success reference={reference} />;
  if (hydrated && !items.length) {
    return (
      <Card><EmptyState icon={ClipboardList} title={t("emptyTitle")} description={t("emptyDescription")}
        action={<Button asChild variant="electric"><Link href="/products">{t("browse")}</Link></Button>} /></Card>
    );
  }
  if (failed) {
    return (
      <Card><EmptyState icon={TriangleAlert} title={t("loadFailed")} description={t("loadFailedDescription")}
        action={<Button variant="outline" onClick={() => setFailed(false)}>{t("retry")}</Button>} /></Card>
    );
  }
  if (!hydrated || missing) return <div className="grid gap-8 lg:grid-cols-[1fr_26rem]"><Skeleton className="h-72" /><Skeleton className="h-[32rem]" /></div>;

  const unavailable = items.filter((i) => !products.get(i.productId));
  const lines = items.flatMap((i) => { const product = products.get(i.productId); return product ? [{ product, quantity: i.quantity }] : []; });
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="space-y-4">
        {unavailable.length > 0 && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md border border-[#ecd3a6] bg-[#fdf6e9] px-4 py-3 text-sm text-[#6b3e00]">
            <TriangleAlert className="size-4 shrink-0" /><p className="flex-1">{t("unavailable", { count: unavailable.length })}</p>
            <Button size="sm" variant="outline" onClick={() => inquiryStore.remove(...unavailable.map((i) => i.productId))}>{t("removeUnavailable")}</Button>
          </div>
        )}
        <Lines lines={lines} />
      </div>
      <InquiryForm lines={lines} blocked={unavailable.length > 0 || !lines.length} onSuccess={(number) => { setReference(number); inquiryStore.clear(); window.scrollTo({ top: 0 }); }} />
    </div>
  );
}

type Line = { product: ProductRow; quantity: number };

function Lines({ lines }: { lines: Line[] }) {
  const t = useTranslations("inquiry");
  const locale = useLocale();
  return (
    <Card>
      <CardHeader title={t("selected")} description={t("referenceOnly")} />
      <ul className="mt-4 divide-y border-t">
        {lines.map(({ product, quantity }) => {
          const name = localized(product, "name", locale);
          return (
            <li key={product.id} data-testid="inquiry-line" className="grid grid-cols-[5.5rem_1fr] gap-4 p-5 sm:grid-cols-[7rem_1fr_auto]">
              <ProductImage path={product.image_path} alt="" sizes="7rem" className="self-start rounded-md" />
              <div className="min-w-0">
                <Link href={`/products/${product.slug}`} className="leading-snug font-bold hover:text-electric">{name}</Link>
                <p className="mt-1 text-[0.8125rem] text-muted-foreground tabular-nums">SKU {product.sku}</p>
                <p className="mt-1 text-sm tabular-nums">{t("each", { price: formatIDR(product.effective_price) })}</p>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
                <QuantityInput value={quantity} name={name} onChange={(n) => inquiryStore.setQuantity(product.id, n)} />
                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  <span className="font-bold tabular-nums">{formatIDR(product.effective_price * quantity)}</span>
                  <Button variant="ghost" size="sm" className="-mr-3 text-muted-foreground" onClick={() => inquiryStore.remove(product.id)}><Trash2 />{t("remove")}<span className="sr-only">: {name}</span></Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function InquiryForm({ lines, blocked, onSuccess }: { lines: Line[]; blocked: boolean; onSuccess: (number: string) => void }) {
  const t = useTranslations("inquiry");
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const countries = useMemo(() => countryOptions(locale), [locale]);
  // One key per form: a double click or a retry after a lost response cannot create a second inquiry.
  const session = useRef({ key: "", opened: 0 });
  useEffect(() => { session.current = { key: crypto.randomUUID(), opened: performance.now() }; }, []);
  const [error, setError] = useState<ErrorCode | null>(null);
  const { register, control, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { fullName: "", companyName: "", email: "", phone: "", country: "ID", message: "", consent: false, website: "" },
  });
  const consentError = useValidationMessage(errors.consent?.message);
  const total = lines.reduce((sum, l) => sum + l.product.effective_price * l.quantity, 0);

  const send = async (values: ContactInput) => {
    setError(null);
    // The server treats instant submissions as bots. Autofill can be nearly as fast, so wait out the rest.
    const wait = MIN_FILL_MS - (performance.now() - session.current.opened);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait + 25));
    const result = await submitInquiry({
      ...values, locale, submissionKey: session.current.key, elapsed: performance.now() - session.current.opened,
      items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
    }).catch(() => ({ ok: false as const, error: "UNKNOWN" as const, fieldErrors: undefined }));
    if (result.ok) return onSuccess(result.data.number);
    setError(result.error);
    for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
      if (field in values) setFieldError(field as keyof ContactInput, { message });
    }
  };

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader title={t("formTitle")} description={t("formDescription")} />
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(send)(e)} noValidate className="space-y-4">
          <Field label={t("fullName")} required error={errors.fullName?.message}><Input autoComplete="name" {...register("fullName")} /></Field>
          <Field label={t("companyName")} required error={errors.companyName?.message}><Input autoComplete="organization" {...register("companyName")} /></Field>
          <Field label={t("email")} required error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("phone")} required error={errors.phone?.message}><Input type="tel" autoComplete="tel" placeholder="+62 …" {...register("phone")} /></Field>
            <Field label={t("country")} required error={errors.country?.message}>
              <NativeSelect autoComplete="country" {...register("country")}>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</NativeSelect>
            </Field>
          </div>
          <Field label={t("message")} hint={t("messageHint")} error={errors.message?.message}><Textarea maxLength={2000} {...register("message")} /></Field>
          <div aria-hidden className="absolute -left-[999rem]"><label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>

          <dl className="space-y-1.5 rounded-md bg-surface p-4 text-sm tabular-nums">
            <div className="flex justify-between"><dt className="text-muted-foreground">{t("summaryProducts")}</dt><dd className="font-semibold">{lines.length}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t("summaryUnits")}</dt><dd className="font-semibold">{lines.reduce((s, l) => s + l.quantity, 0)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t("summaryValue")}</dt><dd className="font-semibold">{formatIDR(total)}</dd></div>
          </dl>

          <div>
            <div className="flex items-start gap-3 text-sm">
              <Controller control={control} name="consent" render={({ field }) => (
                <Checkbox id="consent" ref={field.ref} checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} onBlur={field.onBlur}
                  aria-invalid={Boolean(errors.consent)} aria-describedby={consentError ? "consent-error" : undefined} className="mt-0.5" />
              )} />
              <label htmlFor="consent">{t.rich("consent", { link: (chunks) => <Link href="/privacy" target="_blank" className="font-semibold text-electric underline underline-offset-2">{chunks}</Link> })}</label>
            </div>
            {consentError && <p id="consent-error" className="mt-1.5 text-sm text-destructive">{consentError}</p>}
          </div>
          {error && <p role="alert" className="rounded-md bg-[#fbe5e6] px-4 py-3 text-sm text-[#8c1a20]">{errorMessage(error)}</p>}
          <Button type="submit" variant="electric" size="lg" className="w-full" disabled={isSubmitting || blocked}>
            {isSubmitting && <LoaderCircle className="animate-spin" />}{isSubmitting ? t("sending") : t("submit")}
          </Button>
          <p className="text-center text-[0.8125rem] text-muted-foreground">{t("noPayment")}</p>
        </form>
      </CardContent>
    </Card>
  );
}

function Success({ reference }: { reference: string }) {
  const t = useTranslations("inquiry");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <Card className="mx-auto max-w-2xl px-6 py-12 text-center sm:px-12">
      <CircleCheck aria-hidden className="mx-auto size-12 text-success" strokeWidth={1.5} />
      <h2 ref={heading} tabIndex={-1} className="mt-5 text-2xl font-bold outline-none">{t("successTitle")}</h2>
      <p className="mt-2 text-muted-foreground">{t("successDescription")}</p>
      <div className="mt-6 rounded-md bg-surface px-5 py-4">
        <p className="text-sm text-muted-foreground">{t("referenceLabel")}</p>
        <p data-testid="inquiry-reference" className="mt-1 text-2xl font-bold tracking-tight text-navy tabular-nums">{reference}</p>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{t("referenceHint")}</p>
      <Button asChild className="mt-8"><Link href="/products">{t("continueBrowsing")}</Link></Button>
    </Card>
  );
}
