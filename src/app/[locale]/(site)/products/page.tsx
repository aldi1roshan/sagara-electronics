import { PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogFacets, CatalogProvider, CatalogResults, CatalogToolbar } from "@/features/catalog/catalog-filters";
import { PAGE_SIZE, parseCatalogParams, toQuery, type CatalogParams, type RawParams } from "@/features/catalog/params";
import { ProductCard, ProductGridSkeleton } from "@/features/catalog/product-card";
import { getBrands, getCategories, searchProducts } from "@/features/catalog/queries";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";
import { localized } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("catalog");
  return pageMetadata(await getLocale(), "/products", { title: t("title"), description: t("description") });
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = parseCatalogParams(await searchParams);
  const [t, locale, categories, brands] = await Promise.all([getTranslations("catalog"), getLocale(), getCategories(), getBrands()]);
  const only = params.category.length === 1 ? categories.find((c) => c.slug === params.category[0]) : undefined;
  const facets = <CatalogFacets categories={categories} brands={brands} />;
  return (
    <>
      <PageHeader title={only ? localized(only, "name", locale) : t("title")} description={only ? localized(only, "description", locale) : t("description")} />
      <CatalogProvider params={params}>
        <div className="container-page grid gap-8 py-8 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-10">
          <aside className="hidden lg:block">{facets}</aside>
          <div>
            <CatalogToolbar facets={facets} />
            <CatalogResults>
              <Suspense fallback={<div className="mt-6"><Skeleton className="mb-5 h-5 w-40" /><ProductGridSkeleton /></div>}><Results params={params} /></Suspense>
            </CatalogResults>
          </div>
        </div>
      </CatalogProvider>
    </>
  );
}

async function Results({ params }: { params: CatalogParams }) {
  const [t, locale] = await Promise.all([getTranslations("catalog"), getLocale()]);
  const { products, total } = await searchProducts(params, locale);
  return (
    <div className="mt-6">
      <p role="status" className="mb-5 text-sm text-muted-foreground">{t("resultCount", { count: total })}</p>
      {products.length === 0
        ? <EmptyState className="rounded-lg border" icon={PackageSearch} title={t("emptyTitle")} description={params.q ? t("emptyQuery", { query: params.q }) : t("emptyFilters")}
            action={<Button asChild variant="outline"><Link href="/products">{t("showAll")}</Link></Button>} />
        : <div data-testid="product-grid" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 3} />)}</div>}
      <div className="mt-8"><Pagination page={params.page} pageSize={PAGE_SIZE} total={total} pathname="/products" query={toQuery(params)} /></div>
    </div>
  );
}
