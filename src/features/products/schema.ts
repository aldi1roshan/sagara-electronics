import { z } from "zod";
import { AVAILABILITIES } from "@/features/catalog/params";

export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const slugField = z.string().trim().min(1, "required").max(120, "tooLong").regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug");

const text = (max: number) => z.string().trim().max(max, "tooLong");
const required = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
const price = /^\d{1,13}$/;

export const productSchema = z.object({
  sku: z.string().trim().toUpperCase().min(1, "required").regex(/^[A-Z0-9][A-Z0-9._/-]{1,63}$/, "sku"),
  model: required(120),
  slug: slugField,
  brandId: z.uuid("required"),
  categoryId: z.uuid("required"),
  nameId: required(200),
  nameEn: text(200),
  descriptionId: text(5000),
  descriptionEn: text(5000),
  /** One highlight per line. */
  highlightsId: text(2000),
  highlightsEn: text(2000),
  regularPrice: z.string().trim().min(1, "required").regex(price, "price").refine((v) => Number(v) > 0, "price"),
  promoPrice: z.string().trim().refine((v) => v === "" || (price.test(v) && Number(v) > 0), "price"),
  availability: z.enum(AVAILABILITIES),
  status: z.enum(PRODUCT_STATUSES),
  isFeatured: z.boolean(),
  seoTitleId: text(120), seoTitleEn: text(120), seoDescriptionId: text(320), seoDescriptionEn: text(320),
  specifications: z.array(z.object({ nameId: required(120), nameEn: required(120), valueId: required(500), valueEn: required(500) })).max(40),
  images: z.array(z.object({ path: z.string().min(1).max(500), altId: text(250), altEn: text(250) })).max(10),
}).superRefine((v, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (v.promoPrice && price.test(v.regularPrice) && Number(v.promoPrice) > Number(v.regularPrice)) issue("promoPrice", "promoPrice");
  if (v.status !== "PUBLISHED") return;
  if (!v.nameEn) issue("nameEn", "publishRequired");
  if (!v.descriptionId) issue("descriptionId", "publishRequired");
  if (!v.descriptionEn) issue("descriptionEn", "publishRequired");
  if (!v.images.length) issue("images", "publishImage");
  if (!v.specifications.length) issue("specifications", "publishSpecs");
});
export type ProductInput = z.infer<typeof productSchema>;

export const splitLines = (value: string) => value.split("\n").map((l) => l.trim()).filter(Boolean);
