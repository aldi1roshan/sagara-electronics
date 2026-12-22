import type { ZodError } from "zod";

/** Codes are translated by the client through the `errors` message namespace. */
export const ERROR_CODES = [
  "UNKNOWN", "VALIDATION", "FORBIDDEN", "NOT_FOUND", "CONFLICT", "IN_USE", "RATE_LIMITED", "INVALID_CREDENTIALS",
  "ACCOUNT_INACTIVE", "WEAK_PASSWORD", "SESSION_EXPIRED", "EMAIL_EXISTS", "LAST_ADMIN", "SELF_CHANGE",
  "PRODUCT_UNAVAILABLE", "INVALID_ITEMS", "DUPLICATE_INQUIRY", "STATUS_UNCHANGED", "ASSIGNEE_REQUIRED",
  "TRANSITION_NOT_ALLOWED", "INVALID_ASSIGNEE", "ASSIGNEE_UNCHANGED", "PUBLISH_TRANSLATIONS_INCOMPLETE",
  "PUBLISH_IMAGE_REQUIRED", "PUBLISH_SPECS_REQUIRED", "UPLOAD_TYPE", "UPLOAD_SIZE",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export type ActionFailure = { ok: false; error: ErrorCode; fieldErrors?: Record<string, string> };
export type ActionResult<T = undefined> = { ok: true; data: T } | ActionFailure;

export const fail = (error: ErrorCode, fieldErrors?: Record<string, string>): ActionFailure => ({ ok: false, error, fieldErrors });
export const done = <T = undefined>(data?: T): { ok: true; data: T } => ({ ok: true, data: data as T });

export function invalid(error: ZodError): ActionFailure {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return fail("VALIDATION", fieldErrors);
}

const UNIQUE_FIELDS: Record<string, string> = {
  products_sku_key: "sku", products_slug_key: "slug", categories_slug_key: "slug",
  brands_slug_key: "slug", brands_name_key: "name",
};

/** Turn a PostgREST error into a safe, translatable result. Unexpected errors are logged, not shown. */
export function dbFailure(error: { code?: string; message: string }): ActionFailure {
  const known = ERROR_CODES.find((code) => code === error.message);
  if (known) return fail(known);
  if (error.code === "23505") {
    const field = Object.entries(UNIQUE_FIELDS).find(([name]) => error.message.includes(name))?.[1];
    return fail("CONFLICT", field ? { [field]: "taken" } : undefined);
  }
  if (error.code === "23503") return fail("IN_USE");
  if (error.code === "42501") return fail("FORBIDDEN");
  if (error.code === "PGRST116") return fail("NOT_FOUND");
  console.error("Database error", error.code, error.message);
  return fail("UNKNOWN");
}
