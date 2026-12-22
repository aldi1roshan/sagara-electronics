import { expect, test } from "@playwright/test";
import { service } from "../support/supabase";
import { session } from "./helpers";

test("dashboards and staff endpoints require a login", async ({ page, request }) => {
  for (const path of ["/en/admin", "/en/admin/products/create", "/en/admin/users", "/id/sales", "/en/sales/inquiries"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/(en|id)\/login/);
  }
  // A made-up session cookie does not help.
  await page.context().addCookies([{ name: "sb-127-auth-token", value: "base64-e30", url: "http://localhost:3100" }]);
  await page.goto("/en/admin");
  await expect(page).toHaveURL(/\/login/);
  expect((await request.post("/api/admin/uploads", { multipart: { folder: "products", file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } })).status()).toBe(403);
});

test("private data does not leak into public pages or the browser", async ({ page, request }) => {
  const { data } = await service.from("customers").select("email, full_name").limit(5);
  const bodies: string[] = [];
  page.on("response", async (r) => { if (r.url().startsWith("http://localhost:3100") && /html|javascript|component/.test(r.headers()["content-type"] ?? "")) bodies.push(await r.text().catch(() => "")); });
  for (const path of ["/en", "/en/products", "/en/inquiry", "/en/contact"]) await page.goto(path, { waitUntil: "networkidle" });
  const all = bodies.join("\n");
  expect(all.length).toBeGreaterThan(100_000);
  for (const c of data!) { expect(all).not.toContain(c.email); expect(all).not.toContain(c.full_name); }
  expect(all).not.toContain(process.env.SUPABASE_SECRET_KEY!);
  const headers = (await request.get("/en")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test.describe("sales", () => {
  test.use({ storageState: session("raka") });
  test("sees only their own figures and no admin pages", async ({ page, request }) => {
    await page.goto("/en/sales");
    const { data: raka } = await service.from("profiles").select("id").ilike("full_name", "Raka%").single();
    const { count } = await service.from("inquiries").select("id", { count: "exact", head: true }).eq("assigned_to", raka!.id).eq("status", "CLOSED");
    await expect(page.locator("dl > div").filter({ hasText: "Closed" })).toContainText(String(count));
    await expect(page.getByRole("navigation", { name: "Dashboard navigation" }).getByRole("link", { name: "Users" })).toHaveCount(0);
    for (const path of ["", "/products", "/products/create", "/categories", "/brands", "/customers", "/users", "/settings", "/inquiries"]) {
      await page.goto(`/en/admin${path}`);
      await expect(page, path).not.toHaveURL(/\/en\/admin/);
    }
    const cookies = (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
    expect((await request.post("/api/admin/uploads", { headers: { cookie: cookies }, multipart: { folder: "products", file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } })).status()).toBe(403);
  });
  test("logs out", async ({ browser }) => {
    // Use a separate session: logging out ends it for every test that shares the cookies.
    const { email, PASSWORD } = await import("../support/supabase");
    const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
    await page.goto("/en/login");
    await page.getByLabel("Email").fill(email("bagas"));
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/en\/sales$/);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/en\/login/);
    await page.goto("/en/sales");
    await expect(page).toHaveURL(/\/en\/login/);
  });
});
