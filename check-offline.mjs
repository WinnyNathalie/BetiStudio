import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile, readdir, stat } from "node:fs/promises";
// Simulate an installed previous build on the same origin, without writing to dist.
let prior = true;
const source = await readFile("dist/sw.js", "utf8");
const server = await preview({
  plugins: [
    {
      name: "old-shell",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!prior || req.url !== "/sw.js") return next();
          res.setHeader("Content-Type", "text/javascript");
          res.end(
            source.replace(
              /betistudio-shell-[a-f0-9]+/,
              "betistudio-shell-old",
            ),
          );
        });
      },
    },
  ],
  preview: { host: "127.0.0.1", port: 5199, open: false },
});
try {
  const context = await chromium.launchPersistentContext("", {
    channel: "chrome",
  });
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
    await first
      .locator("input[accept^=image]")
      .setInputFiles("public/sample/landscape.jpg");
    await expect(first.getByLabel("Exposure value")).toBeVisible();
    const saved = first.url();
    expect(saved).toContain("#project=");
    await first.evaluate(async () => {
      const cache = await caches.open("betistudio-shell-old");
      await cache.put("/assets/stale.js", new Response("obsolete"));
    });
    prior = false;
    await first.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
    });
    await expect
      .poll(
        () =>
          first.evaluate(async () =>
            Boolean((await navigator.serviceWorker.ready).waiting),
          ),
        { timeout: 20000 },
      )
      .toBe(true);
    await first.getByRole("button", { name: "Back to Home" }).click();
    await Promise.all([
      first.waitForEvent("load"),
      first.getByRole("button", { name: /Update ready/ }).click(),
    ]);
    await first.close();
    const online = await context.newPage();
    await online.goto(url);
    await expect
      .poll(() => online.evaluate(() => caches.keys()), { timeout: 20000 })
      .toEqual([source.match(/betistudio-shell-[a-f0-9]+/)[0]]);
    const files = await readdir("dist/assets");
    const cached = await online.evaluate(async () => {
      const cache = await caches.open(
        (await caches.keys()).find((k) => k.startsWith("betistudio-shell-")),
      );
      return (await cache.keys()).map((r) => new URL(r.url).pathname);
    });
    for (const file of files) expect(cached).toContain("/assets/" + file);
    expect(cached).not.toContain("/assets/stale.js");
    expect(
      await online.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((e) => /Batch-|Editor-/.test(e.name)),
      ),
    ).toBe(false);
    await online.close();
    await context.setOffline(true);
    const page = await context.newPage();
    const offlineCDP = await context.newCDPSession(page);
    await offlineCDP.send("Network.enable");
    await offlineCDP.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.addInitScript(() => {
      window.replies = 0;
      window.Worker = class extends Worker {
        constructor(...args) {
          super(...args);
          this.addEventListener("message", (e) => {
            if (e.data.buffer?.byteLength) window.replies++;
          });
        }
      };
    });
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
    await page.reload();
    await page.getByRole("button", { name: "Batch edit", exact: true }).click();
    await expect(page.locator("dialog.batch")).toBeVisible();
    await page.getByLabel("Close batch").click();
    await page.goto(saved);
    await page.reload();
    await page.getByLabel("Exposure value").fill("0.5");
    await page.getByLabel("Exposure value").blur();
    await expect
      .poll(() => page.evaluate(() => window.replies))
      .toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByLabel("Exposure value")).toHaveValue("0.5");
    await page.getByRole("button", { name: "Back to Home" }).click();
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
    await expect
      .poll(() => page.evaluate(() => window.replies))
      .toBeGreaterThan(0);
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
