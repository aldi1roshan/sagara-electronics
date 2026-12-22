"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";
import { useErrorMessage } from "./use-action-error";

/** Runs a server action with a pending flag and a toast for the outcome. */
export function useAction() {
  const [pending, start] = useTransition();
  const message = useErrorMessage();
  const run = useCallback(<T,>(action: () => Promise<ActionResult<T>>, success: string, onSuccess?: (data: T) => void) => start(async () => {
    const result = await action().catch(() => ({ ok: false as const, error: "UNKNOWN" as const }));
    if (!result.ok) return void toast.error(message(result.error));
    toast.success(success);
    onSuccess?.(result.data);
  }), [message]);
  return { pending, run };
}
