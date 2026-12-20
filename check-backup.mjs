import { chromium, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5198, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    let page = await browser.newPage();
    const button = (name) => page.getByRole("button", { name, exact: true });
    async function download(name) {
      const pending = page.waitForEvent("download");
      await button(name).click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe("Coast.beti");
      return readFile(await file.path());
    }
    await page.goto(server.resolvedUrls.local[0]);
    await page
      .locator("input[accept^=image]")
      .setInputFiles("public/sample/landscape.jpg");
    await page.getByLabel("Project name").fill("Coast");
    await page.getByLabel("Exposure value").fill("1");
    await page.getByLabel("Exposure value").blur();
    await button("Crop").click();
    await button("4:5").click();
    await expect(page.locator(".editor-name span")).toHaveText(
      "Saved locally",
      { timeout: 15000 },
    );
    await button("Back to Home").click();
    const buffer = await download("Back up Coast");
    await page.close();
    page = await browser.newPage({ viewport: { width: 375, height: 780 } });
    await page.goto(server.resolvedUrls.local[0]);
    const restore = (buffer) =>
      page
        .getByLabel("Project backup file")
        .setInputFiles({
          name: "Coast.beti",
          mimeType: "application/octet-stream",
          buffer,
        });
    const bad = Buffer.from(buffer);
    bad[bad.length - 5] ^= 1;
    await restore(bad);
    await expect(page.getByRole("alert")).toContainText("damaged");
    await expect(page.locator(".open-project")).toHaveCount(0);
    await restore(buffer);
    await expect(button("Export photo")).toBeEnabled();
    const url = page.url();
    await page.reload();
    await expect(page.getByLabel("Project name")).toHaveValue("Coast");
    await expect(page.getByLabel("Exposure value")).toHaveValue("1");
    await expect
      .poll(() => page.locator("canvas").evaluate((c) => c.width / c.height))
      .toBeCloseTo(0.8, 2);
    await button("Export photo").click();
    await page.getByText("Project backup", { exact: true }).click();
    expect((await download("Download backup")).equals(buffer)).toBeTruthy();
    await page.reload();
    await button("Back to Home").click();
    await restore(buffer);
    await expect(button("Export photo")).toBeEnabled();
    expect(page.url()).not.toBe(url);
    await button("Back to Home").click();
    await expect(page.locator(".open-project")).toHaveCount(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    console.log(
      "Desktop backup, corruption detection, mobile restore, reload and separate copies passed",
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
