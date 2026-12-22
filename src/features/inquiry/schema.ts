import { z } from "zod";
import { locales } from "@/i18n/routing";
import { COUNTRY_CODES } from "./countries";
import { MAX_ITEMS, MAX_QUANTITY } from "./limits";

/** Messages are keys in the `validation` namespace. */
export const contactSchema = z.object({
  fullName: z.string().trim().min(1, "required").min(2, "tooShort").max(120, "tooLong"),
  companyName: z.string().trim().min(1, "required").min(2, "tooShort").max(160, "tooLong"),
  email: z.string().trim().min(1, "required").max(254, "tooLong").pipe(z.email("email")),
  phone: z.string().trim().min(1, "required").regex(/^\+?[0-9][0-9 ()-]{6,22}[0-9]$/, "phone"),
  country: z.string().min(1, "required").refine((c) => COUNTRY_CODES.includes(c), "invalid"),
  message: z.string().trim().max(2000, "tooLong"),
  consent: z.boolean().refine((v) => v, "consent"),
  /** Honeypot: hidden from people, tempting for bots. */
  website: z.string().max(200),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const submissionSchema = contactSchema.extend({
  submissionKey: z.uuid("invalid"),
  /** Milliseconds between showing the form and sending it. */
  elapsed: z.number().nonnegative(),
  locale: z.enum(locales),
  items: z.array(z.object({ productId: z.uuid("invalid"), quantity: z.number().int().min(1).max(MAX_QUANTITY) }))
    .min(1, "required").max(MAX_ITEMS)
    .refine((items) => new Set(items.map((i) => i.productId)).size === items.length, "invalid"),
});
export type Submission = z.infer<typeof submissionSchema>;
