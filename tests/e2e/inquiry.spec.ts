import { expect, test } from "@playwright/test";
import { removeTestCustomers, service, TEST_DOMAIN } from "../support/supabase";
import { addToInquiry, fillContact, session } from "./helpers";

const run = Date.now().toString(36) + (process.env.TEST_WORKER_INDEX ?? "");
test.afterAll(async () => removeTestCustomers(`e2e-%-${run}`));

test("an inquiry travels from visitor to admin to one sales representative", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const email = `e2e-flow-${run}@${TEST_DOMAIN}`, company = `PT Uji ${run}`;
  const { data: products } = await service.from("product_catalog").select("slug, sku, effective_price").eq("status", "PUBLISHED").eq("brand_slug", "logitech").order("slug").limit(2);

  await test.step("the form rejects incomplete details", async () => {
    await addToInquiry(page, products![0].slug!, 4);
    await addToInquiry(page, products![1].slug!);
    await page.goto("/en/inquiry");
    await page.getByRole("button", { name: "Send Inquiry" }).click();
    await expect(page.getByText("This field is required.").first()).toBeVisible();
    await expect(page.getByText("Your consent is required")).toBeVisible();
  });
  const number = await test.step("the visitor submits and receives a reference number", async () => {
    await fillContact(page, email, company);
    await page.getByLabel("Message or special requirements").fill("Please quote for delivery in Bandung.");
    await page.getByRole("button", { name: "Send Inquiry" }).click();
    await expect(page.getByRole("heading", { name: "Inquiry sent" })).toBeVisible();
    return (await page.getByText(/^INQ-\d{6}-\d{5}$/).textContent())!;
  });
  const id = await test.step("it is stored in PostgreSQL and the list is cleared", async () => {
    const { data } = await service.from("inquiries").select("id, status, message, customers(email, company_name), inquiry_items(sku_snapshot, quantity, unit_price_snapshot)").eq("inquiry_number", number).single().throwOnError();
    expect(data).toMatchObject({ status: "NEW", message: "Please quote for delivery in Bandung.", customers: { email, company_name: company } });
    expect(Object.fromEntries(data.inquiry_items.map((i) => [i.sku_snapshot, [i.quantity, i.unit_price_snapshot]]))).toEqual({ [products![0].sku!]: [4, products![0].effective_price], [products![1].sku!]: [1, products![1].effective_price] });
    await page.goto("/en/inquiry");
    await expect(page.getByText("Your inquiry list is empty")).toBeVisible();
    return data.id;
  });

  const as = async (user: "admin" | "raka" | "maya") => (await browser.newContext({ storageState: session(user) })).newPage();
  const [admin, raka, maya] = await Promise.all([as("admin"), as("raka"), as("maya")]);

  await test.step("the admin finds and assigns it", async () => {
    await raka.goto(`/en/sales/inquiries/${id}`);
    await expect(raka.getByText("Page not found")).toBeVisible();
    await admin.goto(`/en/admin/inquiries?q=${run}`);
    await admin.getByRole("link", { name: number }).click();
    await admin.getByLabel("Sales representative").selectOption({ label: "Raka Pratama" });
    await admin.getByRole("button", { name: "Assign", exact: true }).click();
    await expect(admin.getByText("Sales representative assigned")).toBeVisible();
  });
  await test.step("the assigned representative works on it", async () => {
    await raka.goto("/en/sales/inquiries");
    await raka.getByRole("link", { name: number }).click();
    await expect(raka.getByRole("main")).toContainText(company);
    await raka.getByLabel("New status").selectOption("CONTACTED");
    await raka.getByLabel("Note (optional)").fill("Called the buyer");
    await raka.getByRole("button", { name: "Update status" }).click();
    await expect(raka.getByText("Status updated")).toBeVisible();
    await raka.getByLabel("Add a note").fill("Needs delivery before Friday");
    await raka.getByRole("button", { name: "Save note" }).click();
    await expect(raka.getByText("Note saved")).toBeVisible();
    await raka.getByLabel("Summary").fill("Send the quotation");
    await raka.getByRole("button", { name: "Save follow-up" }).click();
    await expect(raka.getByText("Follow-up saved")).toBeVisible();
  });
  await test.step("another representative cannot open or find it", async () => {
    await maya.goto(`/en/sales/inquiries/${id}`);
    await expect(maya.getByText("Page not found")).toBeVisible();
    await expect(maya.getByText(company)).toHaveCount(0);
    await maya.goto(`/en/sales/inquiries?q=${run}`);
    await expect(maya.getByText("No inquiries")).toBeVisible();
  });
  await test.step("the history survives a reload", async () => {
    await admin.goto(`/en/admin/inquiries/${id}`);
    const main = admin.getByRole("main");
    await expect(main).toContainText("Assigned → Contacted");
    await expect(main).toContainText("Called the buyer");
    await expect(main).toContainText("Needs delivery before Friday");
    await expect(main).toContainText("Send the quotation");
    const { data } = await service.from("inquiry_status_history").select("new_status").eq("inquiry_id", id).order("created_at").order("id");
    expect(data!.map((h) => h.new_status)).toEqual(["NEW", "ASSIGNED", "CONTACTED"]);
  });
  await Promise.all([admin, raka, maya].map((p) => p.context().close()));
});

test("sending the same list twice does not create a second inquiry", async ({ page }) => {
  const email = `e2e-twice-${run}@${TEST_DOMAIN}`;
  const { data } = await service.from("product_catalog").select("slug").eq("status", "PUBLISHED").eq("brand_slug", "epson").order("slug").limit(1);
  const send = async () => {
    await addToInquiry(page, data![0].slug!);
    await page.goto("/en/inquiry");
    await fillContact(page, email, "PT Uji Ganda");
    await page.getByRole("button", { name: "Send Inquiry" }).dblclick();
  };
  await send();
  await expect(page.getByRole("heading", { name: "Inquiry sent" })).toBeVisible();
  await send();
  await expect(page.getByText("The same inquiry was just sent.").first()).toBeVisible();
  const { count } = await service.from("inquiries").select("id", { count: "exact", head: true }).eq("contact_email", email);
  expect(count).toBe(1);
});
