import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/types";

export const SETTINGS_TAG = "settings";
export type Settings = Omit<Tables<"website_settings">, "id" | "singleton" | "updated_at">;

/** Keeps the shell of the site rendering while the database is unreachable or not configured yet. */
const FALLBACK: Settings = {
  company_name: "Sagara Electronics", logo_path: null, description_id: "", description_en: "", address: "", phone: "", email: "",
  whatsapp_number: "", linkedin_url: "", instagram_url: "", facebook_url: "", youtube_url: "",
  meta_title_id: "Sagara Electronics", meta_title_en: "Sagara Electronics", meta_description_id: "", meta_description_en: "", default_locale: "id",
};

const load = unstable_cache(async (): Promise<Settings> => {
  const { data, error } = await createPublicClient().from("website_settings").select("*").single();
  if (error) throw new Error(error.message);
  return data;
}, ["website-settings"], { tags: [SETTINGS_TAG], revalidate: 300 });

export async function getSettings(): Promise<Settings> {
  try {
    return await load();
  } catch (error) {
    console.error("Website settings unavailable:", error instanceof Error ? error.message : error);
    return FALLBACK;
  }
}
