import { Link } from "@/i18n/navigation";

/** A row of figures separated by hairlines. Figures with an `href` open the matching list. */
export function StatGrid({ items }: { items: { label: string; value: string; href?: React.ComponentProps<typeof Link>["href"]; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="relative bg-white p-5 transition-colors has-[a:hover]:bg-[#fafcff]">
          <dt className="text-sm text-muted-foreground">{s.href ? <Link href={s.href} className="after:absolute after:inset-0 hover:text-electric">{s.label}</Link> : s.label}</dt>
          <dd className="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight text-navy tabular-nums">{s.value}</dd>
          {s.note && <dd className="mt-0.5 text-[0.8125rem] text-muted-foreground">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
