import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { tmpdir } from "node:os";
import { join } from "node:path";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5193, open: false },
});
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 850 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = (name) => page.getByRole("button", { name, exact: true });
      const canvas = page.locator(".stage canvas");
      const sample = () =>
        canvas.evaluate((c) =>
          c
            .getContext("2d")
            .getImageData(c.width >> 1, c.height >> 1, 80, 80)
            .data.reduce((n, v) => n + v, 0),
        );
      await page.goto(server.resolvedUrls.local[0]);
      await page
        .locator("input[accept^=image]")
        .setInputFiles("public/sample/landscape.jpg");
      await expect.poll(sample).toBeGreaterThan(0);
      const start = await sample();
      await button("Color").click();
      await button("Effects").click();
      if (width === 1280)
        await canvas.screenshot({
          path: join(tmpdir(), "beti-detail-before.png"),
        });
      for (const [name, value] of [
        ["Clarity", "35"],
        ["Texture", "30"],
        ["Dehaze", "18"],
      ]) {
        const previous = await sample();
        const input = page.getByLabel(name + " value");
        await input.fill(value);
        await input.blur();
        await expect.poll(sample).not.toBe(previous);
      }
      const result = await sample();
      if (width === 1280)
        await canvas.screenshot({
          path: join(tmpdir(), "beti-detail-after.png"),
        });
      await button("Reset").click();
      await expect.poll(sample).toBe(start);
      await button("Undo").click();
      await expect.poll(sample).toBe(result);
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
        { timeout: 15000 },
      );
      await page.reload();
      await expect.poll(sample).toBe(result);
      expect(errors).toEqual([]);
      console.log("Effects, reset, undo and reload passed at", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
