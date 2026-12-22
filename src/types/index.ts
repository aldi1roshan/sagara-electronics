import type { Database } from "./database";

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];

/** Postgres reports every view column as nullable; ours are not unless listed. */
type ViewRow<T extends keyof Database["public"]["Views"], Nullable extends string = never> = {
  [K in keyof Database["public"]["Views"][T]["Row"]]: K extends Nullable
    ? Database["public"]["Views"][T]["Row"][K]
    : NonNullable<Database["public"]["Views"][T]["Row"][K]>;
};
export type ProductRow = ViewRow<"product_catalog", "promo_price" | "image_path" | "published_at">;
export type CategoryRow = ViewRow<"category_overview", "image_path" | "archived_at">;
export type BrandRow = ViewRow<"brand_overview", "logo_path">;
export type InquiryRow = ViewRow<"inquiry_overview", "assigned_to">;
export type CustomerRow = ViewRow<"customer_overview", "last_inquiry_at">;
export type ActivityRow = ViewRow<"inquiry_activity", "actor_id" | "previous_status" | "new_status" | "detail">;

export type InquiryStatus = Enums<"inquiry_status">;
export type Role = Enums<"user_role">;
export type Availability = Enums<"product_availability">;
export type ProductStatus = Enums<"product_status">;
