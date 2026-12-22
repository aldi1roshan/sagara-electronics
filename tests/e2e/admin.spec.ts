import { expect, test } from "@playwright/test";
import { email as address, service, TEST_DOMAIN } from "../support/supabase";
import { session } from "./helpers";

// Evaluated once per worker, so parallel workers never touch each other's records.
const run = Date.now().toString(36) + (process.env.TEST_WORKER_INDEX ?? "");
const SKU = `E2E-${run.toUpperCase()}`;
const image = "supabase/seed/images";
test.use({ storageState: session("admin") });
test.afterAll(async () => {
  const { data } = await service.from("products").select("id, product_images(storage_path)").eq("sku", SKU);
  const paths = (data ?? []).flatMap((p) => p.product_images.map((i) => i.storage_path));
  if (paths.length) await service.storage.from("catalog").remove(paths);
  await service.from("products").delete().eq("sku", SKU);
  await service.from("categories").delete().eq("slug", `e2e-${run}`);
  await service.from("brands").delete().eq("slug", `e2e-${run}`);
});

test("creates, edits, publishes, unpublishes and archives a product", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const guest = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  const name = `Test Switch ${run}`, url = `/en/products/test-switch-${run}`;
  const { readdirSync } = await import("node:fs");
  const files = readdirSync(image).slice(0, 2).map((f) => `${image}/${f}`);
  const row = page.locator("tbody tr").filter({ hasText: SKU });
  const act = async (item: string, toast: string) => {
    await page.goto(`/en/admin/products?q=${SKU}${item === "Restore as draft" ? "&status=ARCHIVED" : ""}`);
    await row.getByRole("button", { name: /^Actions for/ }).click();
    await page.getByRole("menuitem", { name: item }).click();
    if (item === "Archive") await page.getByRole("alertdialog").getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText(toast)).toBeVisible();
  };

  await test.step("publishing incomplete content is refused", async () => {
    await page.goto("/en/admin/products/create");
    await page.getByLabel("Name (English)").first().fill(name);
    await page.getByLabel("Name (Indonesian)").first().fill(`Switch Uji ${run}`);
    await expect(page.getByLabel("URL slug")).toHaveValue(`test-switch-${run}`);
    await page.getByLabel("SKU").fill(SKU);
    await page.getByLabel("Model").fill("TS-1");
    await page.getByLabel("Category").selectOption({ label: "Networking Equipment" });
    await page.getByLabel("Brand").selectOption({ label: "TP-Link" });
    await page.getByLabel("Regular price").fill("2500000");
    await page.getByLabel("Promotional price").fill("2600000");
    await page.getByLabel("Status").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("The promotional price cannot exceed the regular price.")).toBeVisible();
    await page.getByLabel("Promotional price").fill("");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Add at least one image to publish the product.")).toBeVisible();
    await expect(page.getByText("Add at least one specification to publish the product.")).toBeVisible();
  });
  await test.step("a complete product is saved with images and specifications", async () => {
    await page.getByLabel("Description (Indonesian)").first().fill("Deskripsi uji.");
    await page.getByLabel("Description (English)").first().fill("Test description.");
    await page.getByTestId("product-image-input").setInputFiles(files);
    await expect(page.getByTestId("product-image")).toHaveCount(2);
    await page.getByRole("button", { name: "Add row" }).click();
    for (const [label, value] of [["Name (Indonesian) 1", "Porta"], ["Name (English) 1", "Ports"], ["Value (Indonesian) 1", "24 porta"], ["Value (English) 1", "24 ports"]]) await page.getByLabel(label).fill(value);
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Product added")).toBeVisible();
    await expect(page).toHaveURL(/\/en\/admin\/products$/);
    await guest.goto(url);
    await expect(guest.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(guest.getByRole("main")).toContainText("24 ports");
    await expect(guest.getByRole("main")).toContainText(/Rp\s2\.500\.000/);
  });
  await test.step("an edit reaches the public page at once", async () => {
    await page.goto(`/en/admin/products?q=${SKU}`);
    await row.getByRole("link", { name }).click();
    await page.getByLabel("Promotional price").fill("2000000");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Changes saved")).toBeVisible();
    await guest.goto(url);
    await expect(guest.getByRole("main")).toContainText(/Rp\s2\.000\.000/);
  });
  await test.step("unpublish, publish and archive control public visibility", async () => {
    const status = async () => (await guest.goto(url))!.status();
    await act("Unpublish", "Product moved to draft");
    expect(await status()).toBe(404);
    await act("Publish", "Product published");
    expect(await status()).toBe(200);
    await act("Archive", "Product archived");
    expect(await status()).toBe(404);
    await act("Restore as draft", "Product restored as draft");
    expect((await service.from("products").select("status").eq("sku", SKU).single()).data?.status).toBe("DRAFT");
  });
  await test.step("a repeated SKU is reported on its field", async () => {
    await page.goto("/en/admin/products/create");
    await page.getByLabel("Name (Indonesian)").first().fill("Lain");
    await page.getByLabel("SKU").fill(SKU.toLowerCase());
    await page.getByLabel("Model").fill("X");
    await page.getByLabel("URL slug").fill(`e2e-other-${run}`);
    await page.getByLabel("Category").selectOption({ index: 1 });
    await page.getByLabel("Brand").selectOption({ index: 1 });
    await page.getByLabel("Regular price").fill("1000");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Already in use. Choose another.")).toBeVisible();
  });
  await guest.context().close();
});

test("rejects files that only pretend to be images", async ({ page }) => {
  await page.goto("/en/admin/products/create");
  await page.getByTestId("product-image-input").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
  await expect(page.getByText(/Use a JPG, PNG or WebP image/)).toBeVisible();
  await expect(page.getByTestId("product-image")).toHaveCount(0);
});

test("manages categories and brands", async ({ page }) => {
  await page.goto("/en/admin/categories");
  await page.getByRole("button", { name: "Add category" }).click();
  await page.getByLabel("Name (Indonesian)").fill(`Uji ${run}`);
  await page.getByLabel("Name (English)").fill(`E2E ${run}`);
  await page.keyboard.press("Tab"); // leaving the field suggests a slug
  await page.getByLabel("URL slug").fill(`e2e-${run}`);
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByText("Category saved")).toBeVisible();
  await page.getByRole("button", { name: `Archive E2E ${run}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Archive" }).click();
  await expect(page.locator("tr").filter({ hasText: `E2E ${run}` })).toContainText("Archived");

  await page.goto("/en/admin/brands");
  await page.getByRole("button", { name: "Add brand" }).click();
  await page.getByLabel("Name", { exact: false }).first().fill(`E2E Brand ${run}`);
  await page.keyboard.press("Tab");
  await page.getByLabel("URL slug").fill(`e2e-${run}`);
  await page.getByRole("button", { name: "Save brand" }).click();
  await expect(page.getByText("Brand saved")).toBeVisible();
  await page.getByRole("switch", { name: `E2E Brand ${run} active` }).click();
  await expect(page.getByText("Brand deactivated")).toBeVisible();
  expect((await service.from("brands").select("is_active").eq("slug", `e2e-${run}`).single()).data?.is_active).toBe(false);
});

test("creates a sales account that works until it is deactivated, and resets its password by email", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const email = `e2e-staff-${run}@${TEST_DOMAIN}`;
  const other = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  const login = async (password: string) => {
    await other.goto("/en/login");
    await other.getByLabel("Email").fill(email);
    await other.getByLabel("Password", { exact: true }).fill(password);
    await other.getByRole("button", { name: "Log in" }).click();
  };
  try {
    await page.goto("/en/admin/users");
    await page.getByRole("button", { name: "Add user" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full name").fill("Temp Sales");
    await dialog.getByLabel("Email").fill(email);
    await dialog.getByLabel("Initial password").fill("first-password-1");
    await dialog.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Account created")).toBeVisible();
    await login("first-password-1");
    await expect(other).toHaveURL(/\/en\/sales$/);
    await other.context().clearCookies();

    await other.goto("/en/forgot-password");
    await other.getByLabel("Email").fill(email);
    await other.getByRole("button", { name: "Send link" }).click();
    await expect(other.getByText("Check your email")).toBeVisible();
    let link = "";
    await expect.poll(async () => {
      const list = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=to:${encodeURIComponent(email)}`)).json();
      if (!list.messages?.length) return false;
      const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json();
      link = mail.HTML.match(/href="([^"]*auth\/callback[^"]*)"/)?.[1].replaceAll("&amp;", "&") ?? "";
      return Boolean(link);
    }).toBe(true);
    const target = new URL(link);
    await other.goto(target.pathname + target.search);
    await expect(other).toHaveURL(/\/en\/reset-password/);
    await other.getByLabel("New password", { exact: true }).fill("second-password-2");
    await other.getByLabel("Repeat new password").fill("second-password-2");
    await other.getByRole("button", { name: "Save password" }).click();
    await expect(other).toHaveURL(/\/en\/sales$/);

    await page.getByRole("link", { name: "Temp Sales" }).click();
    await page.getByRole("switch").click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved")).toBeVisible();
    await other.goto("/en/sales");
    await expect(other).toHaveURL(/\/login/);
    await login("second-password-2");
    await expect(other.getByText("This account is not active.").first()).toBeVisible();
  } finally {
    const { data } = await service.from("profiles").select("id").eq("email", email).maybeSingle();
    if (data) await service.auth.admin.deleteUser(data.id);
    await other.context().close();
  }
});

test("applies settings to the public site", async ({ page }) => {
  const { data: original } = await service.from("website_settings").select("whatsapp_number").single();
  try {
    await page.goto("/en/admin/settings");
    await page.getByLabel("WhatsApp number").fill("0812");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Enter the number with country code")).toBeVisible();
    await page.getByLabel("WhatsApp number").fill("+62 812 3456 7890");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();
    await page.goto("/en/contact");
    await expect(page.getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/6281234567890/);
  } finally {
    await page.goto("/en/admin/settings");
    await page.getByLabel("WhatsApp number").fill(original?.whatsapp_number ?? "");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();
  }
});

test("shows overview figures that match the database for the chosen range", async ({ page }) => {
  await page.goto("/en/admin");
  const { count } = await service.from("products").select("id", { count: "exact", head: true }).eq("status", "PUBLISHED").not("sku", "like", "E2E-%");
  await expect(page.locator("dl > div").filter({ hasText: "Published products" })).toContainText(new RegExp(`${count}|${count! + 1}`));
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page.getByRole("button", { name: "7 days" }).click();
  await expect(page).toHaveURL(/days=7/);
  await expect(page.getByText(/received, by day/)).toBeVisible();
  await page.getByLabel("From date").fill("2020-01-01");
  await page.getByLabel("To date").fill("2020-01-31");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("No data in this range.").first()).toBeVisible();
  await expect(page.getByText(address("admin"))).toHaveCount(0);
});

test("fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { data } = await service.from("inquiries").select("id, customer_id").limit(1).single();
  for (const path of ["", "/inquiries", `/inquiries/${data!.id}`, `/customers/${data!.customer_id}`, "/products", "/products/create", "/categories", "/brands", "/customers", "/users", "/settings"]) {
    await page.goto(`/en/admin${path}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});
