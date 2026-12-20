import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

const server = await preview({
  preview: { host: "127.0.0.1", port: 5195, open: false },
});
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 375]) {
      const page = await browser.newPage({
        viewport: { width, height: 820 },
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(12000);
      const button = (name) => page.getByRole("button", { name, exact: true });
      const pixel = () =>
        page
          .locator(".stage canvas")
          .evaluate((c) =>
            Array.from(c.getContext("2d").getImageData(4, 4, 1, 1).data),
          );
      const fill = async (label, value) => {
        const input = page.getByLabel(label + " value");
        await input.fill(value);
        await input.blur();
      };
      await page.goto(server.resolvedUrls.local[0]);
      const png = await page.evaluate(() => {
        const c = document.createElement("canvas"),
          ctx = c.getContext("2d");
        ctx.fillStyle = "#ff8000";
        ctx.fillRect(0, 0, 300, 150);
        return c.toDataURL().split(",")[1];
      });
      await page
        .locator("input[accept^=image]")
        .setInputFiles({
          name: "orange.png",
          mimeType: "image/png",
          buffer: Buffer.from(png, "base64"),
        });
      await expect.poll(pixel).toEqual([255, 128, 0, 255]);
      await button("Color").click();
      await button("HSL").click();
      await button("Orange").click();
      await fill("Saturation", "-100");
      await expect.poll(pixel).toEqual([128, 128, 128, 255]);
      await button("Tone Curve").click();
      const graph = page.locator(".curve-box svg");
      await graph.scrollIntoViewIfNeeded();
      const box = await graph.boundingBox();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - box.height / 6, { steps: 6 });
      await page.mouse.up();
      await expect.poll(async () => (await pixel())[0]).toBeGreaterThan(150);
      await button("Undo").click();
      await expect.poll(pixel).toEqual([128, 128, 128, 255]);
      await button("Redo").click();
      await fill("Output", "192");
      await button("Blue").click();
      await page.getByLabel("Curve point").selectOption("Highlights");
      await fill("Output", "180");
      const expected = [192, 192, 180, 255];
      await expect.poll(pixel).toEqual(expected);
      expect(
        await page
          .locator(".inspector-body")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await page.reload();
      await expect.poll(pixel).toEqual(expected);
      await button("Export photo").click();
      await page.locator("select").first().selectOption("image/png");
      const download = page.waitForEvent("download");
      await button("Download").click();
      const out = await readFile(await (await download).path());
      expect(
        await page.evaluate(async (data) => {
          const img = await createImageBitmap(
            new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))]),
          );
          const ctx = new OffscreenCanvas(img.width, img.height).getContext(
            "2d",
          );
          ctx.drawImage(img, 0, 0);
          return Array.from(ctx.getImageData(4, 4, 1, 1).data);
        }, out.toString("base64")),
      ).toEqual(expected);
      await button("Presets").click();
      await page.getByLabel("Preset name").fill("Orange test");
      await button("Save as preset").click();
      await button("Orange test").click();
      await button("Close looks").click();
      await button("Reset all edits").click();
      await expect.poll(pixel).toEqual([255, 128, 0, 255]);
      await button("Presets").click();
      await button("Orange test").click();
      await button("Apply preset").click();
      await expect.poll(pixel).toEqual(expected);
      expect(errors).toEqual([]);
      console.log(
        "HSL, curve drag, undo/redo, autosave, PNG and preset passed at",
        width,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
