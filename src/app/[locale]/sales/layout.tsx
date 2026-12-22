import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="SALES">{children}</DashboardShell>;
}
