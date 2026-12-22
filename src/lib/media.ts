import { env } from "./env";

export const MEDIA_BUCKET = "catalog";
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel rejects request bodies above 4.5 MB.
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_FOLDERS = ["products", "categories", "brands", "company"] as const;

export function mediaUrl(path: string) {
  return `${env.supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
