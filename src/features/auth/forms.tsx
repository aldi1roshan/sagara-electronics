"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useErrorMessage } from "@/hooks/use-action-error";
import { Link, useRouter } from "@/i18n/navigation";
import type { ErrorCode } from "@/lib/action-result";
import { login, requestPasswordReset, updatePassword } from "./actions";
import { forgotSchema, loginSchema, resetSchema } from "./schema";

const unreachable = () => ({ ok: false as const, error: "UNKNOWN" as const });

function FormError({ code }: { code: ErrorCode | null }) {
  const message = useErrorMessage();
  return code && <p role="alert" className="rounded-md bg-[#fbe5e6] px-4 py-3 text-sm text-[#8c1a20]">{message(code)}</p>;
}
function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending && <LoaderCircle className="animate-spin" />}{children}</Button>;
}

export function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [error, setError] = useState<ErrorCode | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  return (
    <form method="post" noValidate className="space-y-4" onSubmit={handleSubmit(async (values) => {
      setError(null);
      const result = await login(values).catch(unreachable);
      if (!result.ok) return setError(result.error);
      router.replace(result.data.home);
      router.refresh();
    })}>
      <Field label={t("email")} error={errors.email?.message}><Input type="email" autoComplete="username" autoFocus {...register("email")} /></Field>
      <Field label={t("password")} error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register("password")} /></Field>
      <FormError code={error} />
      <Submit pending={isSubmitting}>{t("login")}</Submit>
      <p className="text-center text-sm"><Link href="/forgot-password" className="font-semibold text-electric hover:underline">{t("forgot")}</Link></p>
    </form>
  );
}

export function ForgotForm({ expired }: { expired: boolean }) {
  const t = useTranslations("auth");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  if (sent) return (
    <div role="status" className="text-center">
      <MailCheck aria-hidden className="mx-auto size-10 text-success" strokeWidth={1.5} />
      <p className="mt-4 font-bold">{t("sentTitle")}</p><p className="mt-1 text-sm text-muted-foreground">{t("sentText")}</p>
      <Button asChild variant="outline" className="mt-6"><Link href="/login">{t("backToLogin")}</Link></Button>
    </div>
  );
  return (
    <form method="post" noValidate className="space-y-4" onSubmit={handleSubmit(async (values) => {
      setError(null);
      const result = await requestPasswordReset(values).catch(unreachable);
      if (result.ok) setSent(true); else setError(result.error);
    })}>
      {expired && <p role="alert" className="rounded-md bg-[#fcefd8] px-4 py-3 text-sm text-[#6b3e00]">{t("linkExpired")}</p>}
      <Field label={t("email")} error={errors.email?.message}><Input type="email" autoComplete="username" {...register("email")} /></Field>
      <FormError code={error} />
      <Submit pending={isSubmitting}>{t("sendLink")}</Submit>
      <p className="text-center text-sm"><Link href="/login" className="font-semibold text-electric hover:underline">{t("backToLogin")}</Link></p>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [error, setError] = useState<ErrorCode | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" } });
  return (
    <form method="post" noValidate className="space-y-4" onSubmit={handleSubmit(async (values) => {
      setError(null);
      const result = await updatePassword(values).catch(unreachable);
      if (!result.ok) return setError(result.error);
      toast.success(t("passwordChanged"));
      router.replace(result.data.home);
    })}>
      <Field label={t("newPassword")} hint={t("passwordHint")} error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
      <Field label={t("confirmPassword")} error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register("confirm")} /></Field>
      <FormError code={error} />
      <Submit pending={isSubmitting}>{t("savePassword")}</Submit>
    </form>
  );
}
