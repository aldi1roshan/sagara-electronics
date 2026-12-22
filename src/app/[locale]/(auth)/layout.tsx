import type { Metadata } from "next";
import { Suspense } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Logo } from "@/components/logo";
import { getSettings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div className="contours flex min-h-dvh flex-col bg-navy text-white">
      <header className="container-page flex h-16 items-center justify-between">
        <Link href="/"><Logo name={settings.company_name} logoPath={settings.logo_path} /></Link>
        <Suspense><LocaleSwitcher inverse /></Suspense>
      </header>
      <main className="grid flex-1 place-items-center px-5 pt-6 pb-20">{children}</main>
    </div>
  );
}

