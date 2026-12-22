"use server";

import { refresh, updateTag } from "next/cache";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { removeMedia, STORAGE_PATH } from "@/lib/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "./queries";
import { settingsSchema } from "./schema";

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  if (v.logo_path !== null && (!STORAGE_PATH.test(v.logo_path) || v.logo_path.includes(".."))) return fail("VALIDATION");
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const db = await createSessionClient();
  const { data: previous } = await db.from("website_settings").select("logo_path").single();
  const { data, error } = await db.from("website_settings").update(v).eq("singleton", true).select("id");
  if (error) return dbFailure(error);
  if (!data.length) return fail("NOT_FOUND");
  if (previous?.logo_path !== v.logo_path) await removeMedia([previous?.logo_path]);
  updateTag(SETTINGS_TAG);
  refresh();
  return done();
}
