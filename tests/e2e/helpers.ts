import type { Page } from "@playwright/test";

export const session = (user: "admin" | "raka" | "maya") => `test-results/.auth/${user}.json`;

export async function addToInquiry(page: Page, slug: string, quantity = 1) {
  await page.goto(`/en/products/${slug}`);
  const buy = page.locator("main").getByRole("button", { name: "Add to Inquiry" }).first();
  if (quantity > 1) await page.getByRole("spinbutton", { name: /^Quantity of/ }).fill(String(quantity));
  await buy.click();
  await page.getByText("Added to your inquiry list").waitFor();
}
export async function fillContact(page: Page, email: string, company: string) {
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Company name").fill(company);
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Phone or WhatsApp").fill("+62 21 5550 9999");
  await page.getByRole("checkbox").check();
}
