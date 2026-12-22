import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonymous, email, removeTestCustomers, service, signedIn, TEST_DOMAIN } from "../support/supabase";

type Client = Awaited<ReturnType<typeof signedIn>>;
let admin: Client, raka: Client, maya: Client;
let published: { id: string; sku: string }[];
const guest = anonymous();
const run = randomUUID().slice(0, 8);
const address = (name: string) => `db-${name}-${run}@${TEST_DOMAIN}`;

const submit = (name: string, items: { product_id: string; quantity: number }[], key = randomUUID()) => service.rpc("submit_inquiry", {
  p_submission_key: key, p_full_name: "Test Buyer", p_company_name: `Test ${name}`, p_email: address(name), p_phone: "+62 21 5550 9999",
  p_country: "ID", p_message: "", p_locale: "id", p_items: items,
}).single();
const item = (i = 0, quantity = 1) => ({ product_id: published[i].id, quantity });

const draft = (sku: string, patch: object = {}) => ({
  sku, model: "T", slug: sku.toLowerCase().replaceAll("_", "-"), regular_price: 1000, promo_price: null, availability: "IN_STOCK", status: "DRAFT", is_featured: false,
  translations: [{ locale: "id", name: "Uji", description: "Uji", highlights: [] }, { locale: "en", name: "Test", description: "Test", highlights: [] }],
  specifications: [{ name_id: "a", name_en: "a", value_id: "b", value_en: "b" }], images: [{ storage_path: `products/test-${sku}.webp`, alt_id: "", alt_en: "" }], ...patch,
});
let refs: { brand_id: string; category_id: string };
const create = (client: Client, sku: string, patch: object = {}) => client.rpc("save_product", { p_id: null as unknown as string, p: { ...draft(sku), ...refs, ...patch } });

beforeAll(async () => {
  [admin, raka, maya] = await Promise.all(["admin", "raka", "maya"].map((u) => signedIn(u)));
  const { data } = await service.from("products").select("id, sku, brand_id, category_id").eq("status", "PUBLISHED").order("sku").limit(3).throwOnError();
  published = data;
  refs = { brand_id: data[0].brand_id, category_id: data[0].category_id };
});
afterAll(async () => {
  await removeTestCustomers("db-");
  await service.from("products").delete().like("sku", `TEST-DB-%-${run.toUpperCase()}`).throwOnError();
});
const sku = (name: string) => `TEST-DB-${name}-${run.toUpperCase()}`;

describe("visitors", () => {
  it("see published products only", async () => {
    const { data: id, error } = await create(admin, sku("HIDDEN"));
    expect(error).toBeNull();
    expect((await guest.from("product_catalog").select("id").eq("id", id!)).data).toEqual([]);
    expect((await guest.from("product_translations").select("name").eq("product_id", id!)).data).toEqual([]);
    expect((await guest.from("product_catalog").select("id").limit(100)).data!.length).toBeGreaterThanOrEqual(40);
  });
  it.each(["customers", "inquiries", "inquiry_items", "inquiry_status_history", "inquiry_internal_notes", "inquiry_follow_ups", "notifications", "profiles", "rate_limit_events", "inquiry_overview", "customer_overview", "inquiry_activity"] as const)("cannot read %s", async (table) => {
    const { data, error } = await guest.from(table as "customers").select("*").limit(1);
    expect(error?.code === "42501" || data?.length === 0).toBe(true);
  });
  it("cannot write or call staff functions", async () => {
    expect((await guest.from("products").update({ regular_price: 1 }).eq("id", published[0].id)).error?.code).toBe("42501");
    expect((await guest.from("customers").insert({ full_name: "x", company_name: "x", email: address("guest"), phone: "12345678", country: "ID" })).error?.code).toBe("42501");
    expect((await guest.rpc("inquiry_analytics", { p_from: "2026-01-01", p_to: "2026-01-02" })).error?.code).toBe("42501");
    expect((await guest.rpc("submit_inquiry", { p_submission_key: randomUUID(), p_full_name: "x", p_company_name: "x", p_email: address("guest"), p_phone: "1", p_country: "ID", p_message: "", p_locale: "id", p_items: [item()] })).error?.code).toBe("42501");
    expect((await guest.storage.from("catalog").upload(`products/${run}.webp`, new Blob(["x"], { type: "image/webp" }))).error).not.toBeNull();
  });
  it("cannot sign up", async () => expect((await guest.auth.signUp({ email: address("signup"), password: "long-enough-password" })).error).not.toBeNull());
});

describe("inquiry submission", () => {
  it("stores customer, items with price snapshots, first history entry and admin notification", async () => {
    const { data, error } = await submit("full", [item(0, 3), item(1, 2)]);
    expect(error).toBeNull();
    expect(data!.inquiry_number).toMatch(/^INQ-\d{6}-\d{5}$/);
    const { data: stored } = await service.from("inquiries").select("status, customers(email_normalized), inquiry_items(sku_snapshot, quantity, unit_price_snapshot), inquiry_status_history(previous_status, new_status), notifications(type)").eq("id", data!.inquiry_id).single().throwOnError();
    expect(stored).toMatchObject({ status: "NEW", customers: { email_normalized: address("full") }, inquiry_status_history: [{ previous_status: null, new_status: "NEW" }] });
    expect(stored.inquiry_items.map((i) => i.quantity).sort()).toEqual([2, 3]);
    expect(stored.inquiry_items.every((i) => i.unit_price_snapshot > 0)).toBe(true);
    expect(stored.notifications.every((n) => n.type === "INQUIRY_CREATED") && stored.notifications.length > 0).toBe(true);
  });
  it("returns the same inquiry for a retried request, also when both arrive together", async () => {
    const key = randomUUID();
    const results = await Promise.all([submit("retry", [item()], key), submit("retry", [item()], key)]);
    expect(results[0].data).toEqual(results[1].data);
    expect(results[0].data).not.toBeNull();
  });
  it("rejects the same list sent again shortly after", async () => {
    await submit("twice", [item()]).throwOnError();
    expect((await submit("twice", [item()])).error?.message).toBe("DUPLICATE_INQUIRY");
    expect((await submit("twice", [item(0, 2)])).error).toBeNull();
  });
  it("saves nothing when one product is unavailable", async () => {
    expect((await submit("rollback", [item(), { product_id: randomUUID(), quantity: 1 }])).error?.message).toBe("PRODUCT_UNAVAILABLE");
    expect((await service.from("customers").select("id").eq("email_normalized", address("rollback"))).data).toEqual([]);
  });
});

describe("assignment and status", () => {
  let id: string;
  beforeAll(async () => { id = (await submit("flow", [item(2)]).throwOnError()).data!.inquiry_id; });

  it("is hidden from sales until assigned", async () => expect((await raka.from("inquiries").select("id").eq("id", id)).data).toEqual([]));
  it("can only be assigned by an admin", async () => {
    expect((await raka.rpc("assign_inquiry", { p_inquiry_id: id, p_sales_id: raka.userId })).error).not.toBeNull();
    expect((await admin.rpc("assign_inquiry", { p_inquiry_id: id, p_sales_id: admin.userId })).error?.message).toBe("INVALID_ASSIGNEE");
    expect((await admin.rpc("assign_inquiry", { p_inquiry_id: id, p_sales_id: raka.userId })).error).toBeNull();
  });
  it("is visible to the assigned representative, with its customer and items", async () => {
    const { data } = await raka.from("inquiries").select("status, customers(id), inquiry_items(id)").eq("id", id).single();
    expect(data).toMatchObject({ status: "ASSIGNED", customers: { id: expect.any(String) } });
    expect(data!.inquiry_items).toHaveLength(1);
  });
  it("stays hidden from another representative in every related table", async () => {
    await raka.from("inquiry_internal_notes").insert({ inquiry_id: id, author_id: raka.userId, body: "private" }).throwOnError();
    for (const table of ["inquiry_items", "inquiry_status_history", "inquiry_internal_notes", "inquiry_follow_ups", "inquiry_activity"] as const)
      expect((await maya.from(table as "inquiry_items").select("*").eq("inquiry_id", id)).data, table).toEqual([]);
    expect((await maya.from("inquiry_overview").select("id").eq("id", id)).data).toEqual([]);
    expect((await maya.from("customers").select("id").eq("email_normalized", address("flow"))).data).toEqual([]);
    expect((await maya.rpc("change_inquiry_status", { p_inquiry_id: id, p_status: "CONTACTED", p_description: "" })).error).not.toBeNull();
    expect((await maya.from("inquiry_internal_notes").insert({ inquiry_id: id, author_id: maya.userId, body: "x" })).error?.code).toBe("42501");
  });
  it("cannot be forged or edited around the workflow", async () => {
    expect((await raka.from("inquiry_internal_notes").insert({ inquiry_id: id, author_id: maya.userId, body: "x" })).error?.code).toBe("42501");
    const direct = await raka.from("inquiries").update({ status: "WON" }).eq("id", id).select("id");
    expect(direct.error !== null || direct.data.length === 0).toBe(true);
    expect((await raka.rpc("change_inquiry_status", { p_inquiry_id: id, p_status: "WON", p_description: "" })).error?.message).toBe("TRANSITION_NOT_ALLOWED");
  });
  it("records every change in a history nobody can alter", async () => {
    await raka.rpc("change_inquiry_status", { p_inquiry_id: id, p_status: "CONTACTED", p_description: "Called" }).throwOnError();
    await raka.rpc("change_inquiry_status", { p_inquiry_id: id, p_status: "QUOTED", p_description: "" }).throwOnError();
    const history = () => service.from("inquiry_status_history").select("previous_status, new_status").eq("inquiry_id", id).order("created_at").order("id");
    const { data } = await history();
    expect(data!.map((h) => h.new_status)).toEqual(["NEW", "ASSIGNED", "CONTACTED", "QUOTED"]);
    const edit = await admin.from("inquiry_status_history").update({ new_status: "WON" }).eq("inquiry_id", id).select("id");
    expect(edit.error !== null || edit.data.length === 0).toBe(true);
    expect((await history()).data).toEqual(data);
  });
  it("moves access when reassigned", async () => {
    await admin.rpc("assign_inquiry", { p_inquiry_id: id, p_sales_id: maya.userId }).throwOnError();
    expect((await raka.from("inquiries").select("id").eq("id", id)).data).toEqual([]);
    expect((await maya.from("inquiries").select("id").eq("id", id)).data).toHaveLength(1);
  });
});

describe("catalog rules", () => {
  it("lets only admins manage the catalog, users and settings", async () => {
    expect((await create(raka, sku("SALES"))).error).not.toBeNull();
    for (const attempt of [raka.from("products").update({ regular_price: 1 }).eq("id", published[0].id).select("id"), raka.from("brands").update({ name: "x" }).eq("id", refs.brand_id).select("id"), raka.from("website_settings").update({ company_name: "x" }).eq("singleton", true).select("id")]) {
      const { data, error } = await attempt;
      expect(error !== null || data.length === 0).toBe(true);
    }
    expect((await raka.from("profiles").update({ role: "ADMIN" }).eq("id", raka.userId).select("id")).error?.code).toBe("42501");
  });
  it("rejects a repeated SKU and a promotional price above the regular price", async () => {
    await create(admin, sku("DUP")).throwOnError();
    expect((await create(admin, sku("DUP"), { slug: "other-slug" })).error?.code).toBe("23505");
    expect((await create(admin, sku("PROMO"), { promo_price: 2000 })).error?.code).toBe("23514");
  });
  it.each([["PUBLISH_IMAGE_REQUIRED", { images: [] }], ["PUBLISH_SPECS_REQUIRED", { specifications: [] }],
    ["PUBLISH_TRANSLATIONS_INCOMPLETE", { translations: [{ locale: "id", name: "Uji", description: "Uji", highlights: [] }, { locale: "en", name: "", description: "", highlights: [] }] }]])("refuses to publish: %s", async (code, patch) => {
    expect((await create(admin, sku(code), { status: "PUBLISHED", ...patch })).error?.message).toBe(code);
    expect((await service.from("products").select("id").eq("sku", sku(code))).data).toEqual([]);
  });
});

describe("staff accounts", () => {
  it("keeps at least one active admin", async () => {
    const { count } = await service.from("profiles").select("id", { count: "exact", head: true }).eq("role", "ADMIN").eq("is_active", true);
    expect(count).toBe(1);
    expect((await service.from("profiles").update({ is_active: false }).eq("id", admin.userId)).error?.message).toBe("LAST_ADMIN");
  });
  it("blocks a deactivated account immediately, even with a valid session", async () => {
    const { data } = await service.auth.admin.createUser({ email: address("staff"), password: "temporary-pass-1", email_confirm: true, app_metadata: { role: "ADMIN" }, user_metadata: { full_name: "Temp" } });
    const temp = await signedIn(address("staff"), "temporary-pass-1");
    try {
      expect((await temp.from("customers").select("id").limit(1)).data).toHaveLength(1);
      await service.from("profiles").update({ is_active: false }).eq("id", temp.userId).throwOnError();
      expect((await temp.from("customers").select("id").limit(1)).data ?? []).toEqual([]);
    } finally { await service.auth.admin.deleteUser(data.user!.id); }
  });
  it("ignores a role a user gives themselves", async () => {
    const { error } = await raka.auth.updateUser({ data: { role: "ADMIN" } });
    expect(error).toBeNull();
    expect((await service.from("profiles").select("role").eq("email", email("raka")).single()).data?.role).toBe("SALES");
    await raka.auth.updateUser({ data: { role: null } });
  });
});
