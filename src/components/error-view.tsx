"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { EmptyState } from "./empty-state";
import { Button } from "./ui/button";

export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errorPage");
  useEffect(() => console.error(error), [error]);
  return (
    <EmptyState icon={TriangleAlert} className="py-24" title={t("title")}
      description={`${t("description")}${error.digest ? ` (${error.digest})` : ""}`}
      action={<Button onClick={reset}>{t("retry")}</Button>} />
  );
}
