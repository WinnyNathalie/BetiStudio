import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5191, open: false },
});
await server.listen();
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
      const button = (name) => page.getByRole("button", { name, exact: true });
      await page.goto(server.resolvedUrls.local[0]);
      const png = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 400;
        c.height = 400;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, 400, 400);
        return c.toDataURL().split(",")[1];
      });
      await page.locator("input[accept^=image]").setInputFiles({
        name: "Gray.png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      });
      const canvas = page.locator(".stage canvas");
      const pixel = (x = 100, y = 200) =>
        canvas.evaluate(
          (c, [x, y]) =>
            Array.from(c.getContext("2d").getImageData(x, y, 1, 1).data),
          [x, y],
        );
      const base = [128, 128, 128, 255];
      await expect.poll(() => pixel()).toEqual(base);
      await button("Masking").click();
      const box = await canvas.boundingBox();
      const x = box.x + box.width / 4,
        y = box.y + box.height / 2;
      if (width < 500) await page.touchscreen.tap(x, y);
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 40, y, { steps: 6 });
        await page.mouse.up();
      }
      const edited = [150, 150, 150, 255];
      await expect.poll(() => pixel()).toEqual(edited);
      expect(await pixel(300)).toEqual(base);
      await button("Erase").click();
      await page.touchscreen.tap(x, y);
      await expect.poll(() => pixel()).toEqual(base);
      await button("Undo").click();
      await expect.poll(() => pixel()).toEqual(edited);
      await button("Crop").click();
      await button("4:5").click();
      await expect.poll(() => pixel(60, 200)).toEqual(edited);
      await button("Original").click();
      await expect.poll(() => pixel()).toEqual(edited);
      await button("Right").click();
      await expect.poll(() => pixel(200, 100)).toEqual(edited);
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await page.reload();
      await expect.poll(() => pixel(200, 100)).toEqual(edited);
      await button("Masking").click();
      await page.getByLabel("Show mask").check();
      await expect.poll(() => pixel(200, 100)).not.toEqual(edited);
      await button("Export photo").click();
      await page
        .getByRole("dialog")
        .locator("select")
        .first()
        .selectOption("image/png");
      const pending = page.waitForEvent("download");
      await button("Download").click();
      const out = await readFile(await (await pending).path());
      expect(
        await page.evaluate(async (bytes) => {
          const img = await createImageBitmap(
            new Blob([Uint8Array.from(atob(bytes), (ch) => ch.charCodeAt(0))]),
          );
          const ctx = new OffscreenCanvas(img.width, img.height).getContext(
            "2d",
          );
          ctx.drawImage(img, 0, 0);
          return Array.from(ctx.getImageData(200, 100, 1, 1).data);
        }, out.toString("base64")),
      ).toEqual(edited);
      await button("Clear mask").click();
      await expect.poll(() => pixel(200, 100)).toEqual(base);
      await page.getByLabel("Show mask").uncheck();
      const drag = async (from, to) => {
        const rect = await canvas.boundingBox();
        await page.mouse.move(
          rect.x + rect.width * from,
          rect.y + rect.height / 2,
        );
        await page.mouse.down();
        await page.mouse.move(
          rect.x + rect.width * to,
          rect.y + rect.height / 2,
          { steps: 5 },
        );
        await page.mouse.up();
      };
      await button("Add linear mask").click();
      await drag(0.25, 0.75);
      await expect.poll(() => pixel(40)).toEqual(edited);
      expect(await pixel(360)).toEqual(base);
      await page.getByLabel("Invert gradient").check();
      await expect.poll(() => pixel(360)).toEqual(edited);
      await button("Add radial mask").click();
      const exposure = page.getByLabel("Local exposure value");
      await exposure.fill("-1");
      await exposure.blur();
      await drag(0.5, 0.7);
      await expect.poll(async () => (await pixel(200))[0]).toBeLessThan(110);
      expect(await pixel(360)).toEqual(edited);
      await button("Disable mask").click();
      await expect.poll(async () => (await pixel(200))[0]).toBeGreaterThan(130);
      await button("Enable mask").click();
      await page.getByLabel("Active mask").selectOption("1");
      await expect(exposure).toHaveValue("0.5");
      await button("Delete mask").click();
      await expect.poll(() => pixel(360)).toEqual(base);
      await button("Undo").click();
      await expect.poll(() => pixel(360)).toEqual(edited);
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await page.reload();
      await expect.poll(() => pixel(360)).toEqual(edited);
      expect((await pixel(200))[0]).toBeLessThan(110);
      expect(errors).toEqual([]);
      console.log(
        "Brush, erase, undo, rotation, reload, overlay, PNG, multiple masks and gradients passed",
        width,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
