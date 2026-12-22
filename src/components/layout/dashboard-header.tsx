import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function DashboardHeader({ title, description, back, children }:
  { title: React.ReactNode; description?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-electric hover:underline"><ArrowLeft className="size-4" />{back.label}</Link>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0"><h1 className="text-2xl font-bold text-navy">{title}</h1>{description && <div className="mt-1 text-sm text-muted-foreground">{description}</div>}</div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}
