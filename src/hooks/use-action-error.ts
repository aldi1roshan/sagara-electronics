"use client";

import { useTranslations } from "next-intl";
import type { ErrorCode } from "@/lib/action-result";

export function useErrorMessage() {
  const t = useTranslations("errors");
  return (code: ErrorCode) => t(code);
}
