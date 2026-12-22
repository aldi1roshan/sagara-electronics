import { z } from "zod";
import { locales } from "@/i18n/routing";

const text = (max: number) => z.string().trim().max(max, "tooLong");
const link = text(300).refine((v) => v === "" || (/^https:\/\//.test(v) && URL.canParse(v)), "url");

export const settingsSchema = z.object({
  company_name: text(120).min(1, "required"), logo_path: z.string().max(500).nullable(), description_id: text(500), description_en: text(500),
  address: text(300), phone: text(40), email: text(254).refine((v) => v === "" || z.email().safeParse(v).success, "email"),
  whatsapp_number: z.string().trim().transform((v) => v.replace(/[^\d]/g, "")).refine((v) => v === "" || /^[1-9][0-9]{7,14}$/.test(v), "whatsapp"),
  linkedin_url: link, instagram_url: link, facebook_url: link, youtube_url: link,
  meta_title_id: text(120), meta_title_en: text(120), meta_description_id: text(320), meta_description_en: text(320), default_locale: z.enum(locales),
});
export type SettingsInput = z.infer<typeof settingsSchema>;
