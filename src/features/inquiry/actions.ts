"use server";

import { getProductsByIds } from "@/features/catalog/queries";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { allowRequest } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/admin";
import type { ProductRow } from "@/types";
import { z } from "zod";
import { MIN_FILL_MS } from "./limits";
import { submissionSchema } from "./schema";


/** Current names, prices and availability for the visitor's list. Unpublished products are left out. */
export async function loadInquiryProducts(ids: string[]): Promise<ActionResult<ProductRow[]>> {
  const parsed = z.array(z.uuid()).max(50).safeParse(ids);
  if (!parsed.success) return fail("VALIDATION");
  try {
    return done(await getProductsByIds(parsed.data));
  } catch (error) {
    console.error("Inquiry list lookup failed:", error);
    return fail("UNKNOWN");
  }
}

export async function submitInquiry(input: unknown): Promise<ActionResult<{ number: string }>> {
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  // Same answer as a validation error, so a bot learns nothing about why it was rejected.
  if (v.website !== "" || v.elapsed < MIN_FILL_MS) return fail("VALIDATION");

  try {
    const allowed = await allowRequest("inquiry", 5, 3600)
      && await allowRequest("inquiry-email", 5, 86_400, v.email.toLowerCase());
    if (!allowed) return fail("RATE_LIMITED");

    const { data, error } = await createServiceClient().rpc("submit_inquiry", {
      p_submission_key: v.submissionKey, p_full_name: v.fullName, p_company_name: v.companyName, p_email: v.email,
      p_phone: v.phone, p_country: v.country, p_message: v.message, p_locale: v.locale,
      p_items: v.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    }).single();
    if (error) return dbFailure(error);
    return done({ number: data.inquiry_number });
  } catch (error) {
    console.error("Inquiry submission failed:", error);
    return fail("UNKNOWN");
  }
}
