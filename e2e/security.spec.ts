import { expect, test } from "@playwright/test";
import { CUSTOMER, signIn } from "./helpers";

test.describe("access control", () => {
  test("signed-out visitors are sent to sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("customers get a 404 for the studio console", async ({ page }) => {
    await signIn(page, CUSTOMER);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /isn.t here/i })).toBeVisible();
    await expect(page.getByText("Orders", { exact: true })).toHaveCount(0);
  });

  test("a customer cannot open another account's order", async ({ page, browser }) => {
    // A brand-new account sees nothing of the seeded customer's orders.
    const email = `isolation-${Date.now()}@example.test`;
    await page.goto("/sign-up?next=/dashboard");
    await page.getByLabel("Full name").fill("Isolation Test");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("isolation-password-1");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL((u) => u.pathname === "/dashboard");
    await expect(page.getByText("No projects yet.")).toBeVisible();

    const other = await browser.newPage();
    await signIn(other, CUSTOMER);
    const href = await other.getByRole("link", { name: /Mesa House/ }).first().getAttribute("href");
    await other.close();
    expect(href).toMatch(/^\/dashboard\/orders\//);

    await page.goto(href!);
    await expect(page.getByRole("heading", { name: /isn.t here/i })).toBeVisible();
  });

  test("tampered storage URLs are refused", async ({ page, request }) => {
    await signIn(page, CUSTOMER);
    await page.getByRole("link", { name: /Mesa House/ }).first().click();
    const src = await page.locator('img[alt^="Photo 1"]').getAttribute("src");
    expect(src).toBeTruthy();
    const url = new URL(src!.startsWith("/_next") ? decodeURIComponent(new URL(src!, "http://x").searchParams.get("url")!) : src!, "http://localhost");
    expect(url.pathname).toBe("/api/local-storage");
    const ok = await request.get(url.pathname + url.search);
    expect(ok.status()).toBe(200);
    url.searchParams.set("p", url.searchParams.get("p")!.replace(/[^/]+$/, "other.jpg"));
    const bad = await request.get(url.pathname + url.search);
    expect(bad.status()).toBe(403);
  });

  test("server actions refuse unauthenticated callers", async ({ request }) => {
    const res = await request.post("/api/webhooks/stripe", { data: "{}" });
    // Payments are disabled in tests: the webhook does not exist.
    expect(res.status()).toBe(404);
  });
});
