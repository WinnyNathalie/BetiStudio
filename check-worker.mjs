import { chromium, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const retryPage = await browser.newPage({ serviceWorkers: "block" });
  await retryPage.route(/Batch-.*\.js$/, (route) => route.abort());
  await retryPage.goto(server.resolvedUrls.local[0]);
  await retryPage
    .getByRole("button", { name: "Batch edit", exact: true })
    .click();
  await expect(
    retryPage.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible();
  await retryPage.unrouteAll();
  await retryPage.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(retryPage.locator("dialog.batch")).toBeVisible();
  await retryPage.close();
  let bright;
  for (const mode of ["real", "runtime", "blocked", "missing"]) {
    const page = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript((mode) => {
      window.jobs = {
        sent: 0,
        replies: 0,
        closed: 0,
        detached: 0,
        held: [],
        hold: false,
      };
      if (mode === "missing") {
        window.Worker = undefined;
        return;
      }
      window.Worker = class extends Worker {
        constructor(url, options) {
          if (mode === "blocked")
            throw new DOMException("Blocked", "SecurityError");
          if (mode === "runtime")
            url = URL.createObjectURL(
              new Blob(
                ["onmessage=()=>{throw Error('test runtime failure')}"],
                { type: "text/javascript" },
              ),
            );
          super(url, options);
          window.jobs.url = String(url);
        }
        set onmessage(fn) {
          super.onmessage = (e) => {
            window.jobs.replies++;
            if (window.jobs.hold) window.jobs.held.push(() => fn(e));
            else fn(e);
          };
        }
        postMessage(req, transfer) {
          window.jobs.sent++;
          super.postMessage(req, transfer);
          if (!req.buffer.byteLength) window.jobs.detached++;
        }
        terminate() {
          window.jobs.closed++;
          super.terminate();
        }
      };
    }, mode);
    await page.goto(server.resolvedUrls.local[0]);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const input = page.locator("input[accept^=image]");
    const photo = async (color) => {
      const png = await page.evaluate((color) => {
        const c = document.createElement("canvas");
        c.width = 1600;
        c.height = 1200;
        const ctx = c.getContext("2d");
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1600, 1200);
        return c.toDataURL().split(",")[1];
      }, color);
      await input.setInputFiles({
        name: "solid.png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      });
    };
    const canvas = page.locator(".stage canvas");
    const sample = () =>
      canvas.evaluate((c) => [
        c.width,
        ...c.getContext("2d").getImageData(40, 40, 1, 1).data,
      ]);
    const set = async (value) => {
      const input = page.getByLabel("Exposure value");
      await input.fill(String(value));
      await input.blur();
    };
    const neutral = [1200, 112, 72, 48, 255];
    await photo("#704830");
    await expect.poll(sample).toEqual(neutral);
    await set(1);
    await expect
      .poll(async () => {
        const [w, r] = await sample();
        return w === 1200 && r > 112;
      })
      .toBe(true);
    await expect.poll(sample).not.toEqual(neutral);
    if (mode === "real") {
      bright = await sample();
      expect(bright[1]).toBeGreaterThan(112);
      expect(await page.evaluate(() => window.jobs.url)).toMatch(
        /renderWorker-.*\.js$/,
      );
      expect(await page.evaluate(() => window.jobs.replies)).toBeGreaterThan(0);
      const hold = async (value) => {
        await page.evaluate(() => (window.jobs.hold = true));
        await set(value);
        await page.waitForFunction(() => window.jobs.held.length);
      };
      const release = () =>
        page.evaluate(() => {
          window.jobs.hold = false;
          window.jobs.held.splice(0).forEach((fn) => fn());
        });
      await hold(-1);
      const before = await page.evaluate(() => window.jobs.sent);
      for (const n of [-2, 0.5, 0.7, 1.2, 1]) await set(n);
      expect(await page.evaluate(() => window.jobs.sent)).toBe(before);
      await release();
      await page.waitForFunction((n) => window.jobs.replies > n, before);
      await expect.poll(sample).toEqual(bright);
      await hold(-1);
      await button("Undo").click();
      await release();
      await expect.poll(sample).toEqual(bright);
      await button("Redo").click();
      await expect.poll(async () => (await sample())[1]).toBeLessThan(112);
      await hold(1);
      await button("Bypass").click();
      await expect.poll(sample).toEqual(neutral);
      await release();
      await expect.poll(sample).toEqual(neutral);
      await button("Enable").click();
      await expect.poll(sample).toEqual(bright);
      const slider = page.locator(".inspector input[type=range]").first();
      await slider.scrollIntoViewIfNeeded();
      const r = await slider.boundingBox(),
        zoom = page.locator(".zoom span"),
        scale = await zoom.innerText();
      await page.mouse.move(r.x + r.width * 0.4, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(r.x + r.width * 0.58, r.y + r.height / 2, {
        steps: 10,
      });
      await expect.poll(async () => (await sample())[0]).toBe(720);
      await expect(zoom).toHaveText(scale);
      await page.mouse.up();
      await expect.poll(async () => (await sample())[0]).toBe(1200);
      await hold(1);
      await button("Export photo").click();
      await page
        .locator(".export-dialog select")
        .first()
        .selectOption("image/png");
      const download = page.waitForEvent("download");
      await button("Download").click();
      const bytes = await readFile(await (await download).path());
      expect(
        await page.evaluate(async (png) => {
          const bitmap = await createImageBitmap(
            new Blob([Uint8Array.from(atob(png), (v) => v.charCodeAt(0))]),
          );
          const ctx = new OffscreenCanvas(1, 1).getContext("2d");
          ctx.drawImage(bitmap, 0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data];
        }, bytes.toString("base64")),
      ).toEqual(bright.slice(1));
      await release();
      await expect.poll(sample).toEqual(bright);
      await page.getByText("More studio tools", { exact: true }).click();
      await button("History & Snapshots").click();
      await page.getByRole("tab", { name: /^Snapshots/ }).click();
      await button("Save snapshot").click();
      await expect(
        page
          .locator("dialog")
          .getByRole("button", { name: "Compare", exact: true }),
      ).toBeVisible();
      await button("Close history and snapshots").click();
      await set(-1);
      await expect.poll(async () => (await sample())[1]).toBeLessThan(112);
      await button("History & Snapshots").click();
      await page.getByRole("tab", { name: /^Snapshots/ }).click();
      await page
        .locator("dialog")
        .getByRole("button", { name: "Compare", exact: true })
        .click();
      await expect.poll(sample).toEqual(bright);
      await expect
        .poll(() =>
          canvas.evaluate(
            (c) =>
              c.getContext("2d").getImageData(c.width - 40, 40, 1, 1).data[0],
          ),
        )
        .toBeLessThan(112);
      await button("Split comparison").click();
      await button("Product Studio").click();
      const product = page.getByLabel("Product template preview");
      await expect
        .poll(() => product.evaluate((c) => Math.max(c.width, c.height)))
        .toBe(520);
      const jpg = page.waitForEvent("download");
      await button("Export template JPG").click();
      expect(
        (await readFile(await (await jpg).path()))
          .subarray(0, 2)
          .toString("hex"),
      ).toBe("ffd8");
      await button("Close Product Template Studio").click();
      await hold(1);
      await photo("#304870");
      await expect.poll(sample).toEqual([1200, 48, 72, 112, 255]);
      await release();
      await expect.poll(sample).toEqual([1200, 48, 72, 112, 255]);
      await hold(0.5);
      await button("Back to Home").click();
      await release();
      await expect(canvas).toHaveCount(0);
      expect(
        await page.evaluate(() => window.jobs.closed),
      ).toBeGreaterThanOrEqual(2);
    } else {
      expect(await sample()).toEqual(bright);
      if (mode === "runtime") {
        expect(await page.evaluate(() => window.jobs.detached)).toBe(1);
        expect(await page.evaluate(() => window.jobs.closed)).toBe(1);
      }
    }
    expect(errors).toEqual([]);
    console.log("Production worker", mode, "passed");
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
