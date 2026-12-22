import type { BadgeTone } from "@/components/ui/badge";
import type { InquiryStatus, Role } from "@/types";

export const STATUSES = ["NEW", "ASSIGNED", "CONTACTED", "QUOTED", "WON", "LOST", "CLOSED"] as const satisfies readonly InquiryStatus[];
export const IN_PROGRESS: InquiryStatus[] = ["ASSIGNED", "CONTACTED", "QUOTED"];

export const STATUS_TONES: Record<InquiryStatus, BadgeTone> = {
  NEW: "blue", ASSIGNED: "navy", CONTACTED: "cyan", QUOTED: "amber", WON: "green", LOST: "red", CLOSED: "neutral",
};

/** Mirror of app_private.sales_can_transition; the database has the final say. */
const SALES_TRANSITIONS: Record<InquiryStatus, InquiryStatus[]> = {
  NEW: [], ASSIGNED: ["CONTACTED", "LOST"], CONTACTED: ["QUOTED", "LOST"], QUOTED: ["CONTACTED", "WON", "LOST"],
  WON: ["CLOSED"], LOST: ["CONTACTED", "CLOSED"], CLOSED: [],
};

export function allowedTransitions(from: InquiryStatus, role: Role, assigned: boolean): InquiryStatus[] {
  if (role === "SALES") return SALES_TRANSITIONS[from];
  return STATUSES.filter((s) => s !== from && (s !== "ASSIGNED" || assigned));
}
