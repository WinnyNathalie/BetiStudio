import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5194, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0]);
    await page
      .locator("input[accept^=image]")
      .setInputFiles("public/sample/landscape.jpg");
    await expect(page.locator(".editor-name span")).toHaveText(
      "Saved locally",
      { timeout: 15000 },
    );
    const stale = await context.newPage();
    await stale.goto(page.url());
    await expect(stale.getByLabel("Project name")).toBeVisible();
    await page.getByLabel("Project name").fill("Updated");
    await expect(page.locator(".editor-name span")).toHaveText("Saved locally");
    await stale.getByLabel("Project name").fill("Old tab");
    await expect(stale.getByRole("alert")).toContainText("another tab");
    await page.reload();
    await expect(page.getByLabel("Project name")).toHaveValue("Updated");
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === "projects")
          throw new DOMException("No space", "QuotaExceededError");
        return put.apply(this, args);
      };
      window.restorePut = () => {
        IDBObjectStore.prototype.put = put;
      };
    });
    await page.getByLabel("Project name").fill("Retry check");
    await expect(page.locator(".storage-warning")).toContainText(
      "Storage full",
    );
    await page.evaluate(() => window.restorePut());
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(page.locator(".editor-name span")).toHaveText("Saved locally");
    await page.reload();
    await expect(page.getByLabel("Project name")).toHaveValue("Retry check");
    console.log("Stale tab, simulated quota failure and retry passed");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
