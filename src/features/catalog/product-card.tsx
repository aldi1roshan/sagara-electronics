import { useLocale } from "next-intl";
import { ProductImage } from "@/components/product-image";
import { Skeleton } from "@/components/ui/skeleton";
import { AddToInquiry } from "@/features/inquiry/add-to-inquiry";
import { Link } from "@/i18n/navigation";
import { localized } from "@/lib/utils";
import type { ProductRow } from "@/types";
import { AvailabilityBadge } from "./availability-badge";
import { Price } from "./price";

export function ProductCard({ product, priority }: { product: ProductRow; priority?: boolean }) {
  const locale = useLocale();
  const name = localized(product, "name", locale);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-[border-color,box-shadow] hover:border-navy/30 hover:shadow-[0_8px_24px_-12px_rgb(11_31_69/.25)]">
      <div className="relative">
        <ProductImage path={product.image_path} alt={name} priority={priority} sizes="(min-width: 1280px) 18rem, (min-width: 640px) 45vw, 90vw" />
        <span className="absolute top-3 left-3"><AvailabilityBadge value={product.availability} /></span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[0.8125rem] text-muted-foreground"><span className="font-semibold text-electric">{product.brand_name}</span> · {localized(product, "category_name", locale)}</p>
        <h3 className="mt-1.5 line-clamp-2 leading-snug font-bold tracking-tight">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">{name}</Link>
        </h3>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground tabular-nums">SKU {product.sku}</p>
        <div className="mt-auto pt-4">
          <Price regular={product.regular_price} promo={product.promo_price} />
          <div className="relative z-10 mt-3"><AddToInquiry productId={product.id} productName={name} variant="secondary" size="sm" className="w-full" /></div>
        </div>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-4"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-3 w-1/3" /><Skeleton className="mt-6 h-5 w-2/5" /><Skeleton className="h-9" /></div>
        </div>
      ))}
    </div>
  );
}
