import { expect, test as setup } from "@playwright/test";
import { email, PASSWORD, service } from "../support/supabase";

// Repeated runs from one machine would otherwise hit the login and submission limits.
setup.beforeAll(async () => { await service.from("rate_limit_events").delete().gte("created_at", "2000-01-01").throwOnError(); });

for (const [user, area] of [["admin", "admin"], ["raka", "sales"], ["maya", "sales"]]) {
  setup(`log in as ${user}`, async ({ page }) => {
    await page.goto("/en/login");
    await page.getByLabel("Email").fill(email(user));
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(new RegExp(`/en/${area}$`));
    await page.context().storageState({ path: `test-results/.auth/${user}.json` });
  });
}
