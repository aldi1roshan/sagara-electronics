"use client";

import { useTranslations } from "next-intl";
import { cloneElement, useId } from "react";
import { cn } from "@/lib/utils";

type ControlProps = { id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string };

/** Label + control + hint/error with the accessibility wiring done once. `error` is a `validation.*` key. */
export function Field({ label, error, hint, required, className, children }: {
  label: string; error?: string; hint?: string; required?: boolean; className?: string;
  children: React.ReactElement<ControlProps>;
}) {
  const id = useId();
  const message = useValidationMessage(error);
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}{required && <span aria-hidden className="text-destructive"> *</span>}
      </label>
      {cloneElement(children, { id, "aria-invalid": Boolean(error), "aria-describedby": message || hint ? `${id}-help` : undefined })}
      {message ? <p id={`${id}-help`} className="text-sm text-destructive">{message}</p>
        : hint ? <p id={`${id}-help`} className="text-[0.8125rem] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function useValidationMessage(code?: string) {
  const t = useTranslations("validation");
  if (!code) return undefined;
  return t.has(code as "invalid") ? t(code as "invalid") : t("invalid");
}
