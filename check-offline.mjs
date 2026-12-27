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
    const unexpected = [];
    context.on("request", (request) => {
      const target = new URL(request.url());
      if (
        /^https?:$/.test(target.protocol) &&
        (target.origin !== new URL(url).origin || request.method() !== "GET")
      )
        unexpected.push([request.method(), target.origin]);
    });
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
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Brand Kit");
    await page.getByLabel("Signature or studio text").fill("Offline studio");
    await click("Save Brand Kit");
    await click("Close Brand Kit");
    await page.goto(saved);
    await page.reload();
    const advanced = () =>
      page.getByRole("button", { name: /Denoise \/ LUT/ }).click();
    const more = () =>
      click("Detail");
    await more();
    await advanced();
    const denoise = page.getByLabel(/Luminance smoothing/);
    await denoise.press("ArrowRight");
    const noiseValue = await denoise.inputValue();
    expect(Number(noiseValue)).toBeGreaterThan(0);
    await click("Close advanced tools");
    await click("Light");
    await click("Product Studio");
    await expect
      .poll(() =>
        page.getByLabel("Product template preview").evaluate((c) => c.width),
      )
      .toBe(520);
    await click("Close Product Template Studio");
    const slider = page.locator(".inspector input[type=range]").first();
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, {
      steps: 15,
    });
    await page.mouse.up();
    await page.getByLabel("Exposure value").fill("0.5");
    await page.getByLabel("Exposure value").blur();
    await expect
      .poll(() => page.evaluate(() => window.replies))
      .toBeGreaterThan(0);
    await expect(page.locator(".editor-name span")).toHaveText("Saved locally");
    await click("Export photo");
    const image = page.waitForEvent("download");
    await click("Download");
    const bytes = await readFile(await (await image).path());
    expect(bytes.subarray(0, 2).toString("hex")).toBe("ffd8");
    await click("Export photo");
    await page.getByText("Project backup", { exact: true }).click();
    const backup = page.waitForEvent("download");
    await click("Download backup");
    const archive = await readFile(await (await backup).path());
    expect(archive.subarray(0, 8).toString()).toBe("BETI0001");
    expect(
      JSON.parse(archive.subarray(12, 12 + archive.readUInt32BE(8)).toString())
        .edit.adjustments.exposure,
    ).toBe(0.5);
    await page.reload();
    await expect(page.getByLabel("Exposure value")).toHaveValue("0.5");
    await more();
    await advanced();
    await expect(denoise).toHaveValue(noiseValue);
    await click("Close advanced tools");
    await click("Light");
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
    await click("Back to Home");
    await click("Brand Kit");
    await expect(page.getByLabel("Signature or studio text")).toHaveValue(
      "Offline studio",
    );
    expect(unexpected).toEqual([]);
    console.log("Offline JPEG / backup bytes", bytes.length, archive.length);
    console.log(
      "Chrome installability and offline launch, edit, autosave, reload and export passed",
    );
  } finally {
    await context.close();
  }
} finally {
  server.httpServer.close();
}
