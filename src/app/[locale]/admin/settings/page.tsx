import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { SettingsForm } from "@/features/settings/settings-form";
import { requirePageRole } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("settings"))("title") };
}

export default async function SettingsPage() {
  await requirePageRole("ADMIN");
  const t = await getTranslations("settings");
  // Read uncached, so the form never starts from a stale copy.
  const { data, error } = await (await createSessionClient()).from("website_settings").select("company_name, logo_path, description_id, description_en, address, phone, email, whatsapp_number, linkedin_url, instagram_url, facebook_url, youtube_url, meta_title_id, meta_title_en, meta_description_id, meta_description_en, default_locale").single();
  if (error) throw new Error(error.message);
  return <><DashboardHeader title={t("title")} description={t("text")} /><SettingsForm initial={data} /></>;
}
