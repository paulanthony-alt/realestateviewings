import type { Page } from "@playwright/test";

export const PASSWORD = "studio-demo-password";
export const CUSTOMER = "agent@example.test";
export const ADMIN = "studio@example.test";

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/sign-in?next=/dashboard");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname === "/dashboard");
}
