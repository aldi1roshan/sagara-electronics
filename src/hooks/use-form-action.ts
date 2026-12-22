"use client";

import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";
import { useErrorMessage } from "./use-action-error";

/** Submit helper for react-hook-form: maps server field errors back onto the form and toasts the rest. */
export function useFormAction<V extends FieldValues>(setError: UseFormSetError<V>) {
  const message = useErrorMessage();
  return async <T,>(action: Promise<ActionResult<T>>, success: string, onSuccess: (data: T) => void) => {
    const result = await action.catch(() => ({ ok: false as const, error: "UNKNOWN" as const, fieldErrors: undefined }));
    if (result.ok) { toast.success(success); return onSuccess(result.data); }
    for (const [field, code] of Object.entries(result.fieldErrors ?? {})) setError(field as FieldPath<V>, { message: code });
    toast.error(message(result.error));
  };
}
