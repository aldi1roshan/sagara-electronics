"use client";

import { ClipboardList, Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { useInquiryItems } from "@/features/inquiry/store";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAV = [["products", "/products"], ["categories", "/categories"], ["brands", "/brands"], ["about", "/about"], ["contact", "/contact"]] as const;

export function SiteHeader({ name, logoPath }: { name: string; logoPath: string | null }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const count = useInquiryItems().length;
  const [open, setOpen] = useState(false);
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);
  return (
    <header className="sticky top-0 z-40 bg-navy text-white">
      <div className="container-page flex h-16 items-center gap-3 sm:gap-6">
        <Link href="/" className="rounded-sm"><Logo name={name} logoPath={logoPath} /></Link>
        <nav aria-label={t("main")} className="hidden h-full flex-1 items-center gap-1 lg:flex">
          {NAV.map(([key, href]) => (
            <Link key={href} href={href} aria-current={current(href)}
              className="relative flex h-full items-center px-3 text-sm font-medium text-white/80 transition-colors hover:text-white aria-[current=page]:text-white aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:bg-[#4d8dff]">
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="max-sm:hidden"><Suspense><LocaleSwitcher inverse /></Suspense></div>
          <Button asChild variant="inverse" className="relative max-sm:px-3">
            <Link href="/inquiry" aria-label={t("inquiryCount", { count })}>
              <ClipboardList /><span className="max-sm:sr-only">{t("inquiry")}</span>
              {count > 0 && <span data-testid="inquiry-count" className="grid h-5 min-w-5 place-content-center rounded-full bg-white px-1 text-xs font-bold text-navy tabular-nums">{count}</span>}
            </Link>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="icon" variant="ghost" className="text-white hover:bg-white/10 lg:hidden" aria-label={t("openMenu")}><Menu className="size-5!" /></Button></DialogTrigger>
            <SheetContent title={t("menu")} inverse>
              <nav aria-label={t("main")} className="flex flex-col border-t border-white/15 px-2 py-3">
                {NAV.map(([key, href]) => (
                  <Link key={href} href={href} aria-current={current(href)} onClick={() => setOpen(false)}
                    className={cn("rounded-md px-3 py-3 font-semibold hover:bg-white/10 aria-[current=page]:bg-white/10")}>{t(key)}</Link>
                ))}
              </nav>
              <div className="mt-auto flex p-5"><Suspense><LocaleSwitcher inverse /></Suspense></div>
            </SheetContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
