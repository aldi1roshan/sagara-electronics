import "server-only";
import { UPLOAD_FOLDERS, MEDIA_BUCKET } from "./media";
import { createSessionClient } from "./supabase/server";

export const STORAGE_PATH = new RegExp(`^(${UPLOAD_FOLDERS.join("|")})/[\\w./-]{1,200}$`);

/** Best effort: an orphaned file is harmless, a failed save is not. */
export async function removeMedia(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => Boolean(p));
  if (!list.length) return;
  const { error } = await (await createSessionClient()).storage.from(MEDIA_BUCKET).remove(list);
  if (error) console.error("Media cleanup failed:", error.message);
}
