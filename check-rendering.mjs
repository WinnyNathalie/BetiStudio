import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5222, open: false },
});
await server.listen();
const url = server.resolvedUrls.local[0];
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.addInitScript(() => {
      const ctx = CanvasRenderingContext2D.prototype,
        read = ctx.getImageData;
      window.reads = 0;
      ctx.getImageData = function (...args) {
        window.reads++;
        return read.apply(this, args);
      };
    });
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const canvas = page.locator(".stage canvas");
    const input = page.locator("input[accept^=image]");
    await input.setInputFiles("public/sample/landscape.jpg");
    await expect(button("Export photo")).toBeEnabled();
    const exposure = page.getByLabel("Exposure value");
    await exposure.fill("1");
    await exposure.blur();
    const idle = async (label) => {
      await page.waitForTimeout(950);
      const start = await page.evaluate(() => window.reads);
      await page.waitForTimeout(5000);
      const count = (await page.evaluate(() => window.reads)) - start;
      console.log(label, count);
      return count;
    };
    const counts = [await idle("no bypass")];
    await button("1:1").click();
    await page.waitForTimeout(700);
    console.log(
      "native",
      await canvas.evaluate((c) => [
        c.width,
        c.height,
        c.getBoundingClientRect().width,
        devicePixelRatio,
      ]),
    );
    await button("Fit photo").click();
    await button("Bypass").click();
    counts.push(await idle("Light"));
    await button("Color").click();
    await button("Bypass").click();
    counts.push(await idle("Light + Color"));
    const pixel = () =>
      canvas.evaluate((c) =>
        Array.from(
          c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1)
            .data,
        ),
      );
    const download = async (format) => {
      await button("Export photo").click();
      const dialog = page.locator(".export-dialog");
      await dialog.locator("select").first().selectOption(format);
      await dialog.locator("select").nth(1).selectOption("original");
      const pending = page.waitForEvent("download");
      await button("Download").click();
      const bytes = await readFile(await (await pending).path());
      return page.evaluate(async (data) => {
        const image = await createImageBitmap(
          new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]),
        );
        const ctx = new OffscreenCanvas(image.width, image.height).getContext(
          "2d",
        );
        ctx.drawImage(image, 0, 0);
        const stage = document.querySelector(".stage canvas");
        if (stage.width === image.width && stage.height === image.height) {
          const data = ctx.getImageData(0, 0, image.width, image.height).data;
          const ref = stage
            .getContext("2d")
            .getImageData(0, 0, image.width, image.height).data;
          let max = 0;
          for (let i = 0; i < data.length; i++)
            max = Math.max(max, Math.abs(data[i] - ref[i]));
          return { max, pixel: Array.from(data.slice(0, 4)) };
        }
        return Array.from(
          ctx.getImageData(image.width >> 1, image.height >> 1, 1, 1).data,
        );
      }, bytes.toString("base64"));
    };
    console.log(
      "resized preview",
      await pixel(),
      "PNG",
      await download("image/png"),
    );
    expect(counts).toEqual([0, 0, 0]);
    await button("Enable").click();
    await button("Light").click();
    await button("Enable").click();
    await expect(exposure).toHaveValue("1");
    const slider = page.locator(".inspector input[type=range]").first();
    await slider.scrollIntoViewIfNeeded();
    const rect = await slider.boundingBox();
    const before = await page.evaluate(() => window.reads);
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * 0.8, rect.y + rect.height / 2, {
      steps: 8,
    });
    await expect
      .poll(() => page.evaluate(() => window.reads))
      .toBeGreaterThan(before);
    await page.mouse.up();
    console.log(
      "interaction reads",
      (await page.evaluate(() => window.reads)) - before,
    );
    expect(await idle("released")).toBe(0);
    await button("Back to Home").click();
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d");
      ctx.fillStyle = "#704830";
      ctx.fillRect(0, 0, c.width, c.height);
      return c.toDataURL().split(",")[1];
    });
    await input.setInputFiles({
      name: "solid.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
    await expect.poll(pixel).toEqual([112, 72, 48, 255]);
    await exposure.fill("1");
    await exposure.blur();
    await expect.poll(pixel).not.toEqual([112, 72, 48, 255]);
    const bright = await pixel();
    await button("Bypass").click();
    await expect.poll(pixel).toEqual([112, 72, 48, 255]);
    for (const format of [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/png",
    ]) {
      const result = await download(format);
      console.log(format, result);
      expect(result.max).toBeLessThanOrEqual(format === "image/png" ? 0 : 4);
    }
    await button("Enable").click();
    await expect.poll(pixel).toEqual(bright);
    await button("Undo").click();
    await expect.poll(pixel).toEqual([112, 72, 48, 255]);
    await button("Redo").click();
    await expect.poll(pixel).toEqual(bright);
    const enabled = await download("image/png");
    expect(enabled.max).toBe(0);
    console.log("enabled", enabled);
    await button("Split comparison").click();
    await expect(
      page.getByRole("slider", { name: "Before and after split divider" }),
    ).toBeVisible();
    expect((await download("image/png")).pixel).toEqual(bright);
    await button("Split comparison").click();
    await page.getByText("More studio tools", { exact: true }).click();
    const advanced = page.getByRole("dialog", {
      name: "Advanced editing tools",
    });
    const tools = page.getByRole("button", { name: /Denoise \/ LUT/ });
    await tools.click();
    await advanced.locator("input[type=file]").setInputFiles({
      name: "Red.cube",
      mimeType: "text/plain",
      buffer: Buffer.from("LUT_3D_SIZE 2\n" + "1 0 0\n".repeat(8)),
    });
    await expect(advanced.getByRole("checkbox")).toBeChecked();
    await button("Close advanced tools").click();
    await expect.poll(pixel).toEqual([255, 0, 0, 255]);
    expect((await download("image/png")).max).toBe(0);
    await tools.click();
    await advanced.getByRole("checkbox").uncheck();
    await button("Close advanced tools").click();
    await expect.poll(pixel).toEqual(bright);
    expect((await download("image/png")).max).toBe(0);
    await button("Bypass").click();
    await button("Color").click();
    const saturation = page.getByLabel("Saturation value", { exact: true });
    await saturation.fill("-100");
    await saturation.blur();
    await button("Bypass").click();
    await button("Effects").click();
    const grain = page.getByLabel("Film grain value", { exact: true });
    await grain.fill("30");
    await grain.blur();
    await button("Bypass").click();
    await expect.poll(pixel).toEqual([112, 72, 48, 255]);
    expect((await download("image/png")).max).toBe(0);
    console.log(
      "Split, LUT on/off and simultaneous Light, Color and Effects bypass passed",
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
