import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5192, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [width, height] of [
      [1440, 900],
      [375, 667],
      [768, 1024],
      [320, 568],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(server.resolvedUrls.local[0]);
      const fits = () =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      expect(await fits()).toBeTruthy();
      const button = (name) => page.getByRole("button", { name, exact: true });
      await page
        .locator("input[accept^=image]")
        .setInputFiles("public/sample/landscape.jpg");
      await expect(button("Export photo")).toBeEnabled();
      const pixel = () =>
        page
          .locator("canvas")
          .evaluate((c) =>
            Array.from(
              c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1)
                .data,
            ),
          );
      await expect.poll(async () => (await pixel())[3]).toBe(255);
      const before = await pixel();
      const chart = page.locator(".tone-chart");
      if (!(await chart.evaluate((el) => el.open)))
        await chart.locator("summary").click();
      const curve = () => chart.locator("path").last().getAttribute("d");
      const baseline = await curve();
      if (width === 375) {
        const client = await page.context().newCDPSession(page);
        const rect = await page.locator(".stage").boundingBox();
        const x = rect.x + rect.width / 2,
          y = rect.y + rect.height / 2;
        const touch = (type, ...xs) =>
          client.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: xs.map((offset, id) => ({ x: x + offset, y, id })),
          });
        const fitWidth = (await page.locator(".stage canvas").boundingBox()).width;
        const checkZoom = async (scale) => {
          const width = (await page.locator(".stage canvas").boundingBox()).width;
          expect(width).toBeCloseTo(fitWidth * scale, 1);
          await expect(page.locator(".zoom span")).toHaveText(Math.round(width * await page.evaluate(() => devicePixelRatio) / 1600 * 100) + "%");
        };
        await touch("touchStart", -30, 30);
        await touch("touchMove", -60, 60);
        await touch("touchEnd");
        await checkZoom(2);
        const position = async () =>
          (await page.locator("canvas").boundingBox()).x;
        const start = await position();
        await touch("touchStart", 0);
        await touch("touchMove", 25);
        await touch("touchEnd");
        await expect.poll(position).toBeGreaterThan(start + 10);
        expect(await curve()).toEqual(baseline);
        await button("Fit photo").click();
        await checkZoom(1);
      }

      await page.getByLabel("Exposure value").fill("1");
      await page.getByLabel("Exposure value").blur();
      await expect.poll(pixel).not.toEqual(before);
      await expect.poll(curve).not.toEqual(baseline);
      await button("Undo").click();
      await expect.poll(curve).toEqual(baseline);
      await expect.poll(pixel).toEqual(before);
      await button("Redo").click();
      await expect.poll(pixel).not.toEqual(before);
      await button("Show original photo").click();
      await expect.poll(pixel).toEqual(before);
      await button("Show edited photo").click();
      await button("Crop").click();
      await button("Free").click();
      await page.getByLabel("Width (%) value").fill("70");
      await page.getByLabel("Width (%) value").blur();
      await expect(page.getByLabel("Horizontal position value")).toBeVisible();
      await button("4:5").click();
      await page.getByLabel("Straighten (deg) value").fill("10");
      await page.getByLabel("Straighten (deg) value").blur();
      await expect
        .poll(() => page.locator("canvas").evaluate((c) => c.width / c.height))
        .toBeCloseTo(0.8, 2);
      expect(await fits()).toBeTruthy();
      await button("Export photo").click();
      await page.locator("select").nth(1).selectOption("custom");
      await expect(page.getByRole("status")).toContainText("1080 × 1350");
      const pending = page.waitForEvent("download");
      await button("Download").click();
      const bytes = await readFile(await (await pending).path());
      const result = await page.evaluate(async (data) => {
        const image = await createImageBitmap(
          new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))]),
        );
        const c = new OffscreenCanvas(image.width, image.height).getContext(
          "2d",
        );
        c.drawImage(image, 0, 0);
        return [
          image.width,
          image.height,
          ...c.getImageData(image.width >> 1, image.height >> 1, 1, 1).data,
        ];
      }, bytes.toString("base64"));
      expect(result.slice(0, 2)).toEqual([1080, 1350]);
      const preview = await pixel();
      expect(
        Math.max(...preview.map((v, i) => Math.abs(v - result[i + 2]))),
      ).toBeLessThan(45);

      await page.getByLabel("Project name").fill("Coast " + width);
      await page.getByLabel("Project name").blur();
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await page.reload();
      await expect(page.getByLabel("Project name")).toHaveValue(
        "Coast " + width,
      );
      await expect(page.getByLabel("Exposure value")).toHaveValue("1");
      await expect.poll(pixel).toEqual(preview);
      await button("Crop").click();
      await expect(page.getByLabel("Straighten (deg) value")).toHaveValue("10");
      await button("Back to Home").click();
      await page.getByLabel("Search projects").fill("Coast");
      await page.locator(".open-project").click();
      await expect.poll(pixel).toEqual(preview);
      await button("Back to Home").click();
      page.once("dialog", (dialog) => dialog.accept());
      await button("Delete Coast " + width).click();
      await expect(page.locator(".open-project")).toHaveCount(0);
      await page.reload();
      await expect(button("Edit photo")).toBeVisible();
      await expect(page.locator(".open-project")).toHaveCount(0);
      expect(errors).toEqual([]);
      console.log(width, height, result, preview);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
