import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { createPublicClient } from "@/lib/supabase/public";
import type { BrandRow, CategoryRow, ProductRow } from "@/types";
import { PAGE_SIZE, searchTerms, type CatalogParams } from "./params";

export const CATALOG_TAG = "catalog";
const cached = { tags: [CATALOG_TAG], revalidate: 300 };

export const getCategories = unstable_cache(async () => {
  const { data, error } = await createPublicClient().from("category_overview").select("*").order("sort_order").order("slug");
  if (error) throw new Error(error.message);
  return data as CategoryRow[];
}, ["public-categories"], cached);

export const getBrands = unstable_cache(async () => {
  const { data, error } = await createPublicClient().from("brand_overview").select("*").order("name");
  if (error) throw new Error(error.message);
  return data as BrandRow[];
}, ["public-brands"], cached);

export const getFeaturedProducts = unstable_cache(async () => {
  const { data, error } = await createPublicClient().from("product_catalog").select("*")
    .eq("status", "PUBLISHED").eq("is_featured", true).order("created_at", { ascending: false }).limit(8);
  if (error) throw new Error(error.message);
  return data as ProductRow[];
}, ["featured-products"], cached);

export async function searchProducts(params: CatalogParams, locale: Locale) {
  const from = (params.page - 1) * PAGE_SIZE;
  let query = createPublicClient().from("product_catalog").select("*", { count: "exact" }).eq("status", "PUBLISHED");
  for (const term of searchTerms(params.q)) query = query.like("search_text", `%${term}%`);
  if (params.category.length) query = query.in("category_slug", params.category);
  if (params.brand.length) query = query.in("brand_slug", params.brand);
  if (params.availability.length) query = query.in("availability", params.availability);
  if (params.min !== null) query = query.gte("effective_price", params.min);
  if (params.max !== null) query = query.lte("effective_price", params.max);
  const [column, ascending] = ({
    newest: ["created_at", false], name: [`name_${locale}`, true],
    "price-asc": ["effective_price", true], "price-desc": ["effective_price", false],
  } as const)[params.sort];
  const { data, error, count } = await query.order(column, { ascending }).order("id").range(from, from + PAGE_SIZE - 1);
  // PostgREST answers 416 for a page past the end; show it as an empty page.
  if (error?.code === "PGRST103") return { products: [], total: 0 };
  if (error) throw new Error(error.message);
  return { products: data as ProductRow[], total: count ?? 0 };
}

export const getProduct = cache(async (slug: string, locale: Locale) => {
  const db = createPublicClient();
  const { data: row, error } = await db.from("product_catalog").select("*").eq("slug", slug).eq("status", "PUBLISHED").maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return null;
  const product = row as ProductRow;
  const [text, images, specs, related] = await Promise.all([
    db.from("product_translations").select("name, description, highlights, seo_title, seo_description").eq("product_id", product.id).eq("locale", locale).single(),
    db.from("product_images").select("id, storage_path, alt_id, alt_en").eq("product_id", product.id).order("sort_order"),
    db.from("product_specifications").select("id, name_id, name_en, value_id, value_en").eq("product_id", product.id).order("sort_order"),
    db.from("product_catalog").select("*").eq("status", "PUBLISHED").eq("category_id", product.category_id).neq("id", product.id)
      .order("is_featured", { ascending: false }).order("created_at", { ascending: false }).limit(4),
  ]);
  for (const r of [text, images, specs, related]) if (r.error) throw new Error(r.error.message);
  return { product, text: text.data!, images: images.data!, specs: specs.data!, related: related.data as ProductRow[] };
});

export async function getProductsByIds(ids: string[]) {
  if (!ids.length) return [];
  const { data, error } = await createPublicClient().from("product_catalog").select("*").eq("status", "PUBLISHED").in("id", ids);
  if (error) throw new Error(error.message);
  return data as ProductRow[];
}

export async function getSitemapEntries() {
  const { data, error } = await createPublicClient().from("product_catalog").select("slug, updated_at").eq("status", "PUBLISHED").limit(1000);
  if (error) throw new Error(error.message);
  return data as Pick<ProductRow, "slug" | "updated_at">[];
}
