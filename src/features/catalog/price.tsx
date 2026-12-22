import { useTranslations } from "next-intl";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Price({ regular, promo, size = "md" }: { regular: number; promo: number | null; size?: "md" | "lg" }) {
  const t = useTranslations("product");
  const discounted = promo !== null && promo < regular;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className={cn("font-bold text-navy", size === "lg" ? "text-3xl tracking-tight" : "text-[1.0625rem]")}>{formatIDR(promo ?? regular)}</span>
      {discounted && (
        <span className={cn("text-muted-foreground", size === "lg" ? "text-base" : "text-[0.8125rem]")}>
          <span className="sr-only">{t("regularPrice")} </span><s>{formatIDR(regular)}</s>
        </span>
      )}
    </p>
  );
}
