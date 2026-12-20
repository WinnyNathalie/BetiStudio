import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { stat } from "node:fs/promises";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5199, open: false },
});
try {
  const context = await chromium.launchPersistentContext("", { channel: "chrome" });
  try {
    const url = server.resolvedUrls.local[0];
    const first = await context.newPage();
    await first.goto(url);
    await expect(first.getByText("Ready offline")).toBeVisible({
      timeout: 15000,
    });
    const cdp = await context.newCDPSession(first);
    const manifest = await cdp.send("Page.getAppManifest");
    expect(manifest.errors).toEqual([]);
    expect(JSON.parse(manifest.data).display).toBe("standalone");
    const errors = await cdp.send("Page.getInstallabilityErrors");
    expect(errors.installabilityErrors).toEqual([]);
    await first.close();
    await context.setOffline(true);
    const page = await context.newPage();
    expect((await page.goto(url)).fromServiceWorker()).toBe(true);
    await expect(page.getByText("Ready offline")).toBeVisible();
    await expect
      .poll(() => page.locator(".logo img").evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await page.evaluate(
        async () => (await fetch("/sample/landscape.jpg")).ok,
      ),
    ).toBeTruthy();
    await page
      .locator("input[accept^=image]")
      .setInputFiles("public/sample/landscape.jpg");
    await page.getByLabel("Exposure value").fill("1");
    await page.getByLabel("Exposure value").blur();
    await expect(page.locator(".editor-name span")).toHaveText(
      "Saved locally",
      { timeout: 15000 },
    );
    await page.reload();
    await expect(page.getByLabel("Exposure value")).toHaveValue("1");
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Export photo").click();
    const download = page.waitForEvent("download");
    await button("Download").click();
    expect((await stat(await (await download).path())).size).toBeGreaterThan(
      1000,
    );
    console.log(
      "Chrome installability and offline launch, edit, autosave, reload and export passed",
    );
  } finally {
    await context.close();
  }
} finally {
  server.httpServer.close();
}
