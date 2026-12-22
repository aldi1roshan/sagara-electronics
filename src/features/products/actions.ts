"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { removeMedia, STORAGE_PATH } from "@/lib/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { PRODUCT_STATUSES, productSchema, splitLines } from "./schema";

export async function saveProduct(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  if (id !== null && !z.uuid().safeParse(id).success) return fail("NOT_FOUND");
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const v = parsed.data;
  if (v.images.some((i) => !STORAGE_PATH.test(i.path) || i.path.includes(".."))) return fail("VALIDATION");

  const db = await createSessionClient();
  const before = id ? (await db.from("product_images").select("storage_path").eq("product_id", id)).data ?? [] : [];
  const { data, error } = await db.rpc("save_product", {
    // The generated types do not know that a null id means "create".
    p_id: id as string,
    p: {
      sku: v.sku, model: v.model, slug: v.slug, brand_id: v.brandId, category_id: v.categoryId,
      regular_price: Number(v.regularPrice), promo_price: v.promoPrice ? Number(v.promoPrice) : null,
      availability: v.availability, status: v.status, is_featured: v.isFeatured,
      translations: [
        { locale: "id", name: v.nameId, description: v.descriptionId, highlights: splitLines(v.highlightsId), seo_title: v.seoTitleId, seo_description: v.seoDescriptionId },
        { locale: "en", name: v.nameEn, description: v.descriptionEn, highlights: splitLines(v.highlightsEn), seo_title: v.seoTitleEn, seo_description: v.seoDescriptionEn },
      ],
      specifications: v.specifications.map((s) => ({ name_id: s.nameId, name_en: s.nameEn, value_id: s.valueId, value_en: s.valueEn })),
      images: v.images.map((i) => ({ storage_path: i.path, alt_id: i.altId, alt_en: i.altEn })),
    },
  });
  if (error) return dbFailure(error);
  const kept = new Set(v.images.map((i) => i.path));
  await removeMedia(before.map((i) => i.storage_path).filter((path) => !kept.has(path)));
  updateTag(CATALOG_TAG);
  return done({ id: data });
}

export async function setProductStatus(id: string, status: unknown): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), status: z.enum(PRODUCT_STATUSES) }).safeParse({ id, status });
  if (!parsed.success) return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const { data, error } = await (await createSessionClient()).from("products").update({ status: parsed.data.status }).eq("id", parsed.data.id).select("id");
  if (error) return dbFailure(error);
  if (!data.length) return fail("NOT_FOUND");
  updateTag(CATALOG_TAG);
  refresh();
  return done();
}
