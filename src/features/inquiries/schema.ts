import { z } from "zod";
import { STATUSES } from "./status";

export const FOLLOW_UP_TYPES = ["CALL", "EMAIL", "WHATSAPP", "MEETING", "OTHER"] as const;

export const statusSchema = z.object({ inquiryId: z.uuid(), status: z.enum(STATUSES, "required"), description: z.string().trim().max(500, "tooLong") });
export const assignSchema = z.object({ inquiryId: z.uuid(), salesId: z.uuid("required") });
export const noteSchema = z.object({ inquiryId: z.uuid(), body: z.string().trim().min(1, "required").max(2000, "tooLong") });
export const followUpSchema = z.object({
  inquiryId: z.uuid(), type: z.enum(FOLLOW_UP_TYPES), summary: z.string().trim().min(1, "required").max(1000, "tooLong"),
  /** Wall-clock time in Jakarta, as produced by <input type="datetime-local">. */
  scheduledAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "required"),
  completed: z.boolean(),
});
