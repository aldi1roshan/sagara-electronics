"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { removeMedia, STORAGE_PATH } from "@/lib/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { brandSchema, categorySchema } from "./schema";

const validId = (id: string | null) => id === null || z.uuid().safeParse(id).success;
const validPath = (path: string | null) => path === null || (STORAGE_PATH.test(path) && !path.includes(".."));
const changed = () => { updateTag(CATALOG_TAG); refresh(); return done(); };

export async function saveCategory(id: string | null, input: unknown): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  if (!validId(id) || !validPath(v.imagePath)) return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const db = await createSessionClient();
  const previous = id ? (await db.from("categories").select("image_path").eq("id", id).maybeSingle()).data?.image_path : null;
  const { error } = await db.rpc("save_category", {
    p_id: id as string,
    p: { slug: v.slug, image_path: v.imagePath, sort_order: Number(v.sortOrder), name_id: v.nameId, name_en: v.nameEn, description_id: v.descriptionId, description_en: v.descriptionEn },
  });
  if (error) return dbFailure(error);
  if (previous !== v.imagePath) await removeMedia([previous]);
  return changed();
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<ActionResult> {
  if (!validId(id) || typeof archived !== "boolean") return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const { error } = await (await createSessionClient()).from("categories").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id);
  return error ? dbFailure(error) : changed();
}

export async function saveBrand(id: string | null, input: unknown): Promise<ActionResult> {
  const parsed = brandSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  if (!validId(id) || !validPath(v.logoPath)) return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const db = await createSessionClient();
  const previous = id ? (await db.from("brands").select("logo_path").eq("id", id).maybeSingle()).data?.logo_path : null;
  const row = { name: v.name, slug: v.slug, logo_path: v.logoPath, description_id: v.descriptionId, description_en: v.descriptionEn, is_active: v.isActive };
  const { error } = id ? await db.from("brands").update(row).eq("id", id) : await db.from("brands").insert(row);
  if (error) return dbFailure(error);
  if (previous !== v.logoPath) await removeMedia([previous]);
  return changed();
}

export async function setBrandActive(id: string, active: boolean): Promise<ActionResult> {
  if (!validId(id) || typeof active !== "boolean") return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const { error } = await (await createSessionClient()).from("brands").update({ is_active: active }).eq("id", id);
  return error ? dbFailure(error) : changed();
}
