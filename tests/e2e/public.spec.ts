import { expect, test } from "@playwright/test";
import { service } from "../support/supabase";
import { addToInquiry } from "./helpers";

test("browses published products with pagination", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/id$/);
  await page.getByRole("link", { name: "Jelajahi Produk" }).click();
  await expect(page).toHaveURL(/\/id\/products$/);
  const cards = page.locator("main article");
  await expect(cards).toHaveCount(12);
  const first = await cards.first().getByRole("heading").textContent();
  await page.getByRole("link", { name: "Berikutnya" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(cards.first().getByRole("heading")).not.toHaveText(first!);
});

test("searches, filters and sorts, and keeps the state in the URL", async ({ page }) => {
  await page.goto("/en/products");
  const search = page.getByRole("searchbox", { name: "Search products" });
  await search.fill("LEN-E14G6-U5");
  await search.press("Enter");
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator("main article")).toContainText("ThinkPad E14");

  await page.goto("/en/products");
  await page.getByRole("checkbox", { name: /TP-Link/ }).check();
  await expect(page).toHaveURL(/brand=tp-link/);
  await page.getByRole("checkbox", { name: /Networking/ }).check();
  await expect(page).toHaveURL(/category=networking/);
  await page.getByLabel("Sort by").selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  const { data } = await service.from("product_catalog").select("name_en").eq("brand_slug", "tp-link").eq("category_slug", "networking").eq("status", "PUBLISHED").order("effective_price");
  await expect(page.locator("main article").getByRole("heading")).toHaveText(data!.map((p) => p.name_en!));

  await page.reload();
  await expect(page.getByRole("checkbox", { name: /TP-Link/ })).toBeChecked();
  await page.getByLabel("Maximum price").fill("1");
  await page.getByRole("button", { name: "Apply price" }).click();
  await expect(page.getByText("No matching products")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Show all products" }).click();
  await expect(page.locator("main article")).toHaveCount(12);
});

test("shows product details from the database", async ({ page }) => {
  await page.goto("/en/products");
  await page.locator("main article").first().getByRole("link").first().click();
  await expect(page).toHaveURL(/\/en\/products\/[a-z0-9-]+$/);
  const slug = page.url().split("/").pop()!;
  const { data } = await service.from("products").select("sku, product_translations(locale, name), product_specifications(name_en, value_en), product_images(id)").eq("slug", slug).single().throwOnError();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(data.product_translations.find((t) => t.locale === "en")!.name);
  await expect(page.getByText(data.sku, { exact: true }).first()).toBeVisible();
  for (const s of data.product_specifications) await expect(page.getByRole("main")).toContainText(s.value_en);
  await page.getByRole("button", { name: "Show image 2" }).click();
  await expect(page.getByRole("button", { name: /^Show image/ })).toHaveCount(data.product_images.length);
  await page.getByRole("link", { name: "Contact Sales" }).first().click();
  await expect(page.getByRole("main")).toContainText(data.sku);
});

test("switches language and stays on the same page", async ({ page }) => {
  await page.goto("/id/products/lenovo-thinkpad-e14-gen-6-core-ultra-5?ref=a");
  if (await page.getByText("Halaman tidak ditemukan").isVisible()) await page.goto("/id/products?brand=dell");
  const before = new URL(page.url());
  await page.getByRole("link", { name: /^EN|English/ }).or(page.getByRole("button", { name: /^EN|English/ })).first().click();
  await expect(page).toHaveURL(before.pathname.replace("/id/", "/en/") + before.search);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
});

test("keeps several products in the inquiry list across reloads", async ({ page }) => {
  const { data } = await service.from("product_catalog").select("slug, name_en").eq("status", "PUBLISHED").eq("brand_slug", "dell").order("slug").limit(2);
  await addToInquiry(page, data![0].slug!, 3);
  await addToInquiry(page, data![1].slug!);
  await page.goto("/en/inquiry");
  await page.reload();
  for (const p of data!) await expect(page.getByRole("main")).toContainText(p.name_en!);
  await expect(page.getByLabel(`Quantity of ${data![0].name_en}`, { exact: true })).toHaveValue("3");
  await page.getByRole("button", { name: new RegExp(`^Remove.*${data![1].name_en}`) }).click();
  await expect(page.getByRole("main")).not.toContainText(data![1].name_en!);
});

test("answers unknown pages and products with a 404", async ({ page }) => {
  for (const path of ["/en/nothing-here", "/en/products/no-such-product"]) {
    expect((await page.goto(path))!.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});

for (const [name, width] of [["phone", 360], ["tablet", 820], ["desktop", 1440]] as const) {
  test(`fits a ${name} screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    for (const path of ["", "/products", "/inquiry", "/categories", "/brands", "/about", "/contact", "/login"]) {
      await page.goto(`/en${path}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    }
    if (width < 1024) {
      await page.goto("/en/products");
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("dialog").getByRole("link", { name: "Categories" }).click();
      await expect(page).toHaveURL(/\/en\/categories$/);
    }
  });
}
