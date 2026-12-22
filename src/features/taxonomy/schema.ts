import { z } from "zod";
import { slugField } from "@/features/products/schema";

export const categorySchema = z.object({
  slug: slugField, imagePath: z.string().max(500).nullable(),
  nameId: z.string().trim().min(1, "required").max(120, "tooLong"), nameEn: z.string().trim().min(1, "required").max(120, "tooLong"),
  descriptionId: z.string().trim().max(600, "tooLong"), descriptionEn: z.string().trim().max(600, "tooLong"),
  sortOrder: z.string().trim().regex(/^\d{1,4}$/, "number"),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const brandSchema = z.object({
  name: z.string().trim().min(1, "required").max(120, "tooLong"), slug: slugField, logoPath: z.string().max(500).nullable(),
  descriptionId: z.string().trim().max(600, "tooLong"), descriptionEn: z.string().trim().max(600, "tooLong"),
  isActive: z.boolean(),
});
export type BrandInput = z.infer<typeof brandSchema>;
