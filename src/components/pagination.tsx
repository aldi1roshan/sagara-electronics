import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Page numbers to show: first, last, and the neighbours of the current page. */
export function pageWindow(page: number, pages: number): (number | "gap")[] {
  const wanted = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return wanted.flatMap((n, i) => (i && n - wanted[i - 1] > 1 ? ["gap" as const, n] : [n]));
}

export async function Pagination({ page, pageSize, total, pathname, query }:
  { page: number; pageSize: number; total: number; pathname: string; query: Record<string, string> }) {
  const t = await getTranslations("pagination");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const href = (n: number) => ({ pathname, query: { ...query, ...(n > 1 ? { page: String(n) } : {}) } });
  const item = "grid h-9 min-w-9 place-content-center rounded-md border px-2 text-sm font-semibold tabular-nums";
  return (
    <nav aria-label={t("label")} className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground tabular-nums">
        {t("range", { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), total })}
      </p>
      {pages > 1 && (
        <ul className="flex items-center gap-1.5">
          <li>{page > 1
            ? <Link href={href(page - 1)} aria-label={t("previous")} className={cn(item, "hover:bg-surface")}><ChevronLeft className="size-4" /></Link>
            : <span aria-hidden className={cn(item, "opacity-40")}><ChevronLeft className="size-4" /></span>}</li>
          {pageWindow(page, pages).map((n, i) => (
            <li key={i} className={cn(n !== page && "max-sm:hidden")}>
              {n === "gap" ? <span className="px-1 text-muted-foreground">…</span>
                : <Link href={href(n)} aria-current={n === page ? "page" : undefined} aria-label={t("page", { page: n })}
                    className={cn(item, n === page ? "border-navy bg-navy text-white" : "hover:bg-surface")}>{n}</Link>}
            </li>
          ))}
          <li>{page < pages
            ? <Link href={href(page + 1)} aria-label={t("next")} className={cn(item, "hover:bg-surface")}><ChevronRight className="size-4" /></Link>
            : <span aria-hidden className={cn(item, "opacity-40")}><ChevronRight className="size-4" /></span>}</li>
        </ul>
      )}
    </nav>
  );
}
