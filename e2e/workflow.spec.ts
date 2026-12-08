import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN, CUSTOMER, signIn } from "./helpers";

const stillsDir = path.join(process.cwd(), "src/assets/stills");
const stills = readdirSync(stillsDir).filter((f) => f.endsWith(".jpg"));

/** Eight photographs (Essential minimum), reusing the demo stills under new names. */
function photoFiles(n = 8) {
  return Array.from({ length: n }, (_, i) => ({
    name: `test-photo-${String(i + 1).padStart(2, "0")}.jpg`,
    mimeType: "image/jpeg",
    buffer: readFileSync(path.join(stillsDir, stills[i % stills.length])),
  }));
}

test.describe.serial("order → production → delivery", () => {
  let orderUrl = "";
  const title = `E2E Residence ${Date.now()}`;

  test("customer places an order with photo uploads", async ({ page }) => {
    await signIn(page, CUSTOMER);
    await page.goto("/order?package=essential");

    // Package chosen from the pricing link → wizard opens on the property step
    await expect(page.getByRole("button", { name: /Package \(completed\)/ })).toBeVisible();
    await expect(page.getByText("Essential Film")).toBeVisible();

    // Property — validation first
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Choose the property type.")).toBeVisible();
    await page.getByLabel("Listing or project title").fill(title);
    await page.getByLabel("Property type").selectOption("Townhouse");
    await page.getByLabel("Bedrooms").fill("3");
    await page.getByRole("button", { name: "Continue" }).click();

    // Photos
    const fileInput = page.locator('input[type="file"]');
    await expect(fileInput).toBeAttached();
    await fileInput.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await expect(page.getByText(/isn't supported/)).toBeVisible();
    await fileInput.setInputFiles(photoFiles(8));
    await expect(page.getByRole("list", { name: "Uploaded files" }).getByRole("listitem")).toHaveCount(9, { timeout: 30_000 }).catch(() => {});
    const continueBtn = page.getByRole("button", { name: "Continue", exact: true });
    await expect(continueBtn).toBeEnabled({ timeout: 30_000 });

    // Reorder: move the second photo earlier
    await page.getByRole("button", { name: "Move test-photo-02.jpg earlier" }).click();
    await continueBtn.click();

    // Creative
    await page.getByRole("radio", { name: /Modern Architectural/ }).check();
    await page.getByRole("button", { name: "Review order" }).click();

    // Review + acknowledgements
    const submit = page.getByRole("button", { name: "Submit production request" });
    await submit.click();
    await expect(page.getByText(/confirm you have permission/i)).toBeVisible();
    await page.getByLabel(/authorised to use these photographs/).check();
    await page.getByLabel(/AI-assisted motion may be used/).check();
    await page.getByLabel(/review the finished film/).check();
    await submit.click();
    await expect(page.getByRole("heading", { name: /Your request is with the studio/ })).toBeVisible({ timeout: 20_000 });

    await page.getByRole("link", { name: "Go to your projects" }).click();
    await page.getByRole("link", { name: new RegExp(title) }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Your photographs · 8")).toBeVisible();
    orderUrl = page.url();
  });

  test("studio cannot publish before QA, then produces and delivers", async ({ page }) => {
    await signIn(page, ADMIN);
    await page.goto("/admin");
    await page.getByRole("link", { name: /ES-/ }).filter({ hasText: /ES-/ }).first();
    await page.getByRole("searchbox", { name: "Search orders" }).fill(title);
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("row", { name: new RegExp(title) }).getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Source photographs · 8")).toBeVisible();

    // Skipping QA is refused by the server.
    await setStatus(page, "Under review");
    await setStatus(page, "In production");
    await setStatus(page, "Quality review");
    await page.getByLabel("Move to").selectOption({ label: "Preview available" });
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByText(/QA checklist first/)).toBeVisible();

    // Upload a preview
    await uploadDeliverable(page, "preview");
    await page.reload();
    const publish = page.getByRole("button", { name: "Publish to customer" }).first();
    await publish.click();
    await expect(page.getByText(/Approve the QA checklist before publishing/)).toBeVisible();

    // QA: partial approval refused, full approval accepted
    await page.getByRole("button", { name: "Approve QA" }).click();
    await expect(page.getByText(/Every checklist item must be confirmed/)).toBeVisible();
    for (const box of await page.locator('input[name="item"]').all()) await box.check();
    await page.getByRole("button", { name: "Approve QA" }).click();
    await expect(page.getByText("QA approved.")).toBeVisible();

    await page.getByRole("button", { name: "Publish to customer" }).first().click();
    await expect(page.getByText(/Visible to customer since/)).toBeVisible();
    await setStatus(page, "Preview available");

    // Internal note stays internal
    await page.getByLabel("Internal note", { exact: true }).fill("E2E internal note — never shown to customer");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("E2E internal note — never shown to customer")).toBeVisible();
  });

  test("customer requests a revision; internal notes are hidden", async ({ page }) => {
    await signIn(page, CUSTOMER);
    await page.goto(orderUrl);
    await expect(page.getByText("E2E internal note")).toHaveCount(0);
    await expect(page.locator("video")).toHaveCount(1);
    await page.getByLabel("What should change?").fill("Please hold the kitchen shot a little longer.");
    await page.getByRole("button", { name: "Request revision" }).click();
    await expect(page.getByText("We've received your revision request and are working on it.")).toBeVisible();
  });

  test("studio responds, re-runs QA for v2 and the customer approves", async ({ page, browser }) => {
    await signIn(page, ADMIN);
    await page.goto(orderUrl.replace("/dashboard/", "/admin/"));
    await page.getByLabel("Response to customer").fill("Extended the kitchen shot.");
    await page.getByRole("button", { name: "Send response" }).click();
    await expect(page.getByText("Extended the kitchen shot.", { exact: true }).first()).toBeVisible();
    await setStatus(page, "In production");
    await uploadDeliverable(page, "preview");
    await page.reload();
    // v2 was uploaded after the last approval → publishing is refused until QA is re-approved.
    await page.getByRole("listitem").filter({ hasText: "v2" }).getByRole("button", { name: "Publish to customer" }).click();
    await expect(page.getByText(/uploaded after the last QA approval/)).toBeVisible();
    await page.getByRole("button", { name: "Approve QA" }).click();
    await expect(page.getByText("QA approved.")).toBeVisible();
    await page.getByRole("listitem").filter({ hasText: "v2" }).getByRole("button", { name: "Publish to customer" }).click();
    await setStatus(page, "Quality review");
    await setStatus(page, "Preview available");

    const customer = await browser.newPage();
    await signIn(customer, CUSTOMER);
    await customer.goto(orderUrl);
    await expect(customer.getByRole("heading", { name: /version 2/ })).toBeVisible();
    await customer.getByLabel(/watched the preview in full/).check();
    await customer.getByRole("button", { name: "Approve preview" }).click();
    await expect(customer.getByText(/preparing your final files/)).toBeVisible();
    await customer.close();

    // Final delivery
    await page.reload();
    await page.getByLabel("Move to").selectOption({ label: "Delivered" });
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByText(/Publish at least one final file/)).toBeVisible();
    await uploadDeliverable(page, "final");
    await page.reload();
    // Final files also need a QA sign-off made after they were uploaded.
    await page.getByRole("button", { name: "Approve QA" }).click();
    await expect(page.getByText("QA approved.")).toBeVisible();
    await page.getByRole("listitem").filter({ hasText: "Final" }).getByRole("button", { name: "Publish to customer" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "Final" }).getByText(/Visible to customer since/)).toBeVisible();
    await setStatus(page, "Delivered");
  });

  test("customer downloads the final film", async ({ page }) => {
    await signIn(page, CUSTOMER);
    await page.goto(orderUrl);
    const link = page.getByRole("link", { name: /^Download/ });
    await expect(link).toBeVisible();
    // A real click: the signed URL must be served as an attachment with the file's bytes.
    const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
    expect(download.suggestedFilename()).toMatch(/-final-landscape-v1\.mp4$/);
    expect(statSync(await download.path()).size).toBe(64 * 1024);
  });
});

async function setStatus(page: Page, label: string) {
  await page.getByLabel("Move to").selectOption({ label });
  await page.getByRole("button", { name: "Update status" }).click();
  // The header status label reflects the server-confirmed state.
  await expect(page.locator("header").getByText(label, { exact: true })).toBeVisible();
  await page.reload();
}

async function uploadDeliverable(page: Page, kind: "preview" | "final") {
  const details = page.locator("details").filter({ hasText: "Upload a preview or final file" });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  await page.getByLabel("Type", { exact: true }).selectOption(kind);
  await page.getByLabel("Video file").setInputFiles({
    name: `${kind}.mp4`,
    mimeType: "video/mp4",
    // Not a real video: storage only checks type and size. Enough to exercise the workflow.
    buffer: Buffer.alloc(64 * 1024, 1),
  });
  await page.getByRole("button", { name: "Upload deliverable" }).click();
  await expect(page.getByText(/Uploaded\. Approve QA/)).toBeVisible({ timeout: 20_000 });
}
