"use client";

import { ChartNoAxesColumn, ExternalLink, FolderTree, Inbox, KeyRound, LogOut, Menu, Package, Settings, Tag, UserCog, Users, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useState, useTransition } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { logout } from "@/features/auth/actions";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { Role } from "@/types";

const NAV: Record<Role, [key: "overview" | "inquiries" | "products" | "categories" | "brands" | "customers" | "users" | "settings", href: string, icon: LucideIcon][]> = {
  ADMIN: [
    ["overview", "/admin", ChartNoAxesColumn], ["inquiries", "/admin/inquiries", Inbox], ["customers", "/admin/customers", Users],
    ["products", "/admin/products", Package], ["categories", "/admin/categories", FolderTree], ["brands", "/admin/brands", Tag],
    ["users", "/admin/users", UserCog], ["settings", "/admin/settings", Settings],
  ],
  SALES: [["overview", "/sales", ChartNoAxesColumn], ["inquiries", "/sales/inquiries", Inbox]],
};

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const t = useTranslations("dashboardNav");
  const pathname = usePathname();
  return (
    <nav aria-label={t("label")} className="flex flex-1 flex-col gap-0.5 px-3 py-4">
      {NAV[role].map(([key, href, Icon]) => {
        const active = pathname === href || (href.split("/").length > 2 && pathname.startsWith(`${href}/`));
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
            className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white aria-[current=page]:bg-electric aria-[current=page]:text-white">
            <Icon aria-hidden className="size-[1.125rem]" />{t(key)}
          </Link>
        );
      })}
      <Link href="/" className="mt-auto flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 hover:bg-white/8 hover:text-white"><ExternalLink aria-hidden className="size-[1.125rem]" />{t("viewSite")}</Link>
    </nav>
  );
}

type Brand = { name: string; logoPath: string | null };

export function DashboardSidebar({ role, brand }: { role: Role; brand: Brand }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto bg-navy text-white lg:flex">
      <div className="flex h-16 shrink-0 items-center border-b border-white/12 px-5"><Logo name={brand.name} logoPath={brand.logoPath} className="text-base" /></div>
      <NavLinks role={role} />
    </aside>
  );
}

export function DashboardTopbar({ role, brand, user, notifications }:
  { role: Role; brand: Brand; user: { name: string; email: string }; notifications: React.ReactNode }) {
  const t = useTranslations("dashboardNav");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-white px-4 sm:gap-3 sm:px-6">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("openMenu")}><Menu className="size-5!" /></Button></DialogTrigger>
        <SheetContent side="left" inverse title={brand.name}><NavLinks role={role} onNavigate={() => setOpen(false)} /></SheetContent>
      </Dialog>
      <span className="text-sm font-semibold text-muted-foreground">{t(role === "ADMIN" ? "adminArea" : "salesArea")}</span>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Suspense><LocaleSwitcher /></Suspense>
        {notifications}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="px-2" aria-label={t("account")}>
              <span aria-hidden className="grid size-8 place-content-center rounded-full bg-navy text-xs font-bold text-white">{user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <span className="max-md:hidden">{user.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-60">
            <DropdownMenuLabel><span className="block font-bold">{user.name}</span><span className="block truncate text-muted-foreground">{user.email}</span></DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/reset-password")}><KeyRound />{t("changePassword")}</DropdownMenuItem>
            <DropdownMenuItem disabled={pending} onSelect={(e) => { e.preventDefault(); start(() => logout()); }}><LogOut />{t("logout")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
