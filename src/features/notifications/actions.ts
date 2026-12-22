"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";

/** Marks one notification, or all of them, as read. RLS limits this to the caller's own rows. */
export async function markNotificationsRead(id?: string) {
  if (!(await authorize()) || (id !== undefined && !z.uuid().safeParse(id).success)) return;
  const supabase = await createSessionClient();
  let query = supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (id) query = query.eq("id", id);
  const { error } = await query;
  if (error) console.error("Notifications:", error.message);
  refresh();
}
