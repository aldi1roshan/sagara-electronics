import "server-only";
import { AVAILABILITIES, parsePage, searchTerms, type RawParams } from "@/features/catalog/params";
import { createSessionClient } from "@/lib/supabase/server";
import { first } from "@/lib/utils";
import type { Availability, BrandRow, CategoryRow, ProductRow, ProductStatus } from "@/types";
import { PRODUCT_STATUSES, type ProductInput } from "./schema";

export const PRODUCT_PAGE_SIZE = 15;
const SLUG = /^[a-z0-9-]{1,120}$/;

export function parseProductFilters(raw: RawParams) {
  const pick = (key: string, valid: (v: string) => boolean) => { const v = first(raw[key]) ?? ""; return valid(v) ? v : ""; };
  return {
    page: parsePage(raw.page),
    values: {
      q: (first(raw.q) ?? "").trim().slice(0, 100),
      status: pick("status", (v) => PRODUCT_STATUSES.includes(v as ProductStatus)),
      category: pick("category", (v) => SLUG.test(v)), brand: pick("brand", (v) => SLUG.test(v)),
      availability: pick("availability", (v) => AVAILABILITIES.includes(v as Availability)),
    },
  };
}

export async function listProducts({ page, values }: ReturnType<typeof parseProductFilters>) {
  const db = await createSessionClient();
  let query = db.from("product_catalog").select("*", { count: "exact" });
  for (const term of searchTerms(values.q)) query = query.like("search_text", `%${term}%`);
  // Archived products stay out of the way unless asked for.
  query = values.status ? query.eq("status", values.status as ProductStatus) : query.neq("status", "ARCHIVED");
  if (values.category) query = query.eq("category_slug", values.category);
  if (values.brand) query = query.eq("brand_slug", values.brand);
  if (values.availability) query = query.eq("availability", values.availability as Availability);
  const from = (page - 1) * PRODUCT_PAGE_SIZE;
  const { data, error, count } = await query.order("updated_at", { ascending: false }).order("id").range(from, from + PRODUCT_PAGE_SIZE - 1);
  if (error?.code === "PGRST103") return { rows: [], total: 0 };
  if (error) throw new Error(error.message);
  return { rows: data as ProductRow[], total: count ?? 0 };
}

/** Categories and brands as an admin sees them, including archived and inactive ones. */
export async function getTaxonomy() {
  const db = await createSessionClient();
  const [categories, brands] = await Promise.all([
    db.from("category_overview").select("*").order("sort_order").order("slug"), db.from("brand_overview").select("*").order("name"),
  ]);
  if (categories.error || brands.error) throw new Error((categories.error ?? brands.error)!.message);
  return { categories: categories.data as CategoryRow[], brands: brands.data as BrandRow[] };
}

export async function getProductForEdit(id: string): Promise<{ input: ProductInput; name: string } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createSessionClient();
  const { data: p, error } = await db.from("products").select(`
    sku, model, slug, brand_id, category_id, regular_price, promo_price, availability, status, is_featured,
    product_translations(locale, name, description, highlights, seo_title, seo_description),
    product_specifications(name_id, name_en, value_id, value_en, sort_order), product_images(storage_path, alt_id, alt_en, sort_order)
  `).eq("id", id).order("sort_order", { referencedTable: "product_specifications" }).order("sort_order", { referencedTable: "product_images" }).maybeSingle();
  if (error) throw new Error(error.message);
  if (!p) return null;
  const [tid, ten] = (["id", "en"] as const).map((l) => p.product_translations.find((t) => t.locale === l));
  return {
    name: tid?.name || p.sku,
    input: {
      sku: p.sku, model: p.model, slug: p.slug, brandId: p.brand_id, categoryId: p.category_id,
      nameId: tid?.name ?? "", nameEn: ten?.name ?? "", descriptionId: tid?.description ?? "", descriptionEn: ten?.description ?? "",
      highlightsId: (tid?.highlights ?? []).join("\n"), highlightsEn: (ten?.highlights ?? []).join("\n"),
      regularPrice: String(Math.round(p.regular_price)), promoPrice: p.promo_price === null ? "" : String(Math.round(p.promo_price)),
      availability: p.availability, status: p.status, isFeatured: p.is_featured,
      seoTitleId: tid?.seo_title ?? "", seoTitleEn: ten?.seo_title ?? "", seoDescriptionId: tid?.seo_description ?? "", seoDescriptionEn: ten?.seo_description ?? "",
      specifications: p.product_specifications.map((s) => ({ nameId: s.name_id, nameEn: s.name_en, valueId: s.value_id, valueEn: s.value_en })),
      images: p.product_images.map((i) => ({ path: i.storage_path, altId: i.alt_id, altEn: i.alt_en })),
    },
  };
}
