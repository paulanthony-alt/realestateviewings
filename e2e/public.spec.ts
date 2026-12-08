import { expect, test } from "@playwright/test";

const pages = ["/", "/work", "/process", "/pricing", "/faq", "/about", "/contact", "/privacy", "/terms", "/sign-in", "/sign-up"];

test.describe("public site", () => {
  for (const path of pages) {
    test(`${path} renders without console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1:visible").first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test("demonstration work is labelled as such", async ({ page }) => {
    await page.goto("/work");
    await expect(page.getByText(/demonstration/i).first()).toBeVisible();
  });

  test("legal pages are marked as provisional drafts", async ({ page }) => {
    for (const p of ["/privacy", "/terms"]) {
      await page.goto(p);
      await expect(page.getByText(/not.*(attorney|lawyer)|provisional/i).first()).toBeVisible();
    }
  });

  test("private routes are excluded from indexing", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /dashboard");
    expect(robots).toContain("Disallow: /admin");
    const res = await request.get("/sign-in");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
  });

  test("navigation works from the menu", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) {
      await page.getByRole("button", { name: /menu/i }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("link", { name: "Pricing" }).click();
      await page.waitForURL("**/pricing");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    } else {
      await page.getByRole("navigation").first().getByRole("link", { name: "Pricing" }).click();
      await page.waitForURL("**/pricing");
    }
    await expect(page.locator("h1:visible")).toHaveText(/clear price/);
  });

  test("mobile menu closes on Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    await page.getByRole("button", { name: /menu/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
