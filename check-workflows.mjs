import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [1024, 768],
    [375, 812],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const dialog = p.getByRole("dialog");
    const fits = async () => {
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (await dialog.count()) {
        const rect = await dialog.boundingBox();
        expect(rect.x).toBeGreaterThanOrEqual(-1);
        expect(rect.x + rect.width).toBeLessThanOrEqual(width + 1);
        expect(rect.y).toBeGreaterThanOrEqual(-1);
        expect(rect.y + rect.height).toBeLessThanOrEqual(height + 1);
      }
    };
    const escape = async () => {
      await p.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    };
    await p.goto(server.resolvedUrls.local[0]);
    await expect(button("Edit photo")).toBeVisible();
    await fits();
    await p.keyboard.press("Tab");
    await expect(p.locator(":focus-visible")).toBeInViewport();
    await p
      .locator("input[accept^=image]")
      .setInputFiles("public/sample/landscape.jpg");
    const canvas = p.locator(".stage canvas");
    await expect.poll(() => canvas.evaluate((c) => c.height)).toBe(1200);
    await fits();
    await expect(button("Undo")).toBeDisabled();
    for (const [key, value] of [
      ["Exposure", "0.4"],
      ["Contrast", "12"],
    ]) {
      const input = p.getByLabel(key + " value");
      await input.fill(value);
      await input.blur();
      await expect(input).toHaveValue(value);
    }
    await click("Presets");
    await fits();
    await dialog
      .getByRole("group", { name: "Preset list" })
      .getByRole("button", { name: "Natural Daylight", exact: true })
      .click();
    await click("Apply preset");
    await expect(p.getByLabel("Exposure value")).toHaveValue("0.2");
    await click("Crop");
    await click("4:5");
    const ratio = () => canvas.evaluate((c) => c.width / c.height);
    await expect.poll(ratio).toBeCloseTo(0.8, 2);
    await p.keyboard.press("Control+z");
    await expect.poll(ratio).toBeCloseTo(2 / 3, 2);
    await p.keyboard.press("Control+Shift+z");
    await expect.poll(ratio).toBeCloseTo(0.8, 2);
    await expect(p.locator(".editor-name span")).toHaveText("Saved locally");
    const sample = () =>
      canvas.evaluate((c) => [
        ...c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1)
          .data,
      ]);
    const center = await sample();
    await click("Back to Home");
    await p.locator(".open-project").click();
    await expect.poll(ratio).toBeCloseTo(0.8, 2);
    await expect.poll(sample).toEqual(center);
    await p.getByText("More studio tools", { exact: true }).click();
    await click("Product Studio");
    await expect(p.getByLabel("Product template preview")).toBeVisible();
    await fits();
    await button("Export template JPG").scrollIntoViewIfNeeded();
    await expect(button("Export template JPG")).toBeInViewport();
    await escape();
    await click("Export photo");
    await fits();
    await p.keyboard.press("Tab");
    await expect(dialog.locator(":focus-visible")).toBeInViewport();
    await escape();
    if (width === 1440) {
      for (const mime of ["image/jpeg", "image/png"]) {
        await click("Export photo");
        const selects = p.locator(".export-dialog select");
        await selects.first().selectOption(mime);
        await selects.nth(1).selectOption("original");
        const pending = p.waitForEvent("download");
        await click("Download");
        const bytes = await readFile(await (await pending).path());
        const result = await p.evaluate(async (encoded) => {
          const blob = await (
            await fetch("data:application/octet-stream;base64," + encoded)
          ).blob();
          const image = await createImageBitmap(blob);
          const ctx = new OffscreenCanvas(image.width, image.height).getContext(
            "2d",
          );
          ctx.drawImage(image, 0, 0);
          return [
            image.width,
            image.height,
            ...ctx.getImageData(image.width >> 1, image.height >> 1, 1, 1).data,
          ];
        }, bytes.toString("base64"));
        expect(bytes.subarray(0, 2).toString("hex")).toBe(
          mime === "image/jpeg" ? "ffd8" : "8950",
        );
        expect(result.slice(0, 2)).toEqual([1600, 2000]);
        expect(
          Math.max(...center.map((v, i) => Math.abs(v - result[i + 2]))),
        ).toBeLessThan(45);
        console.log(mime, bytes.length, result, center);
      }
    }
    expect(errors).toEqual([]);
    console.log("Standard editing, dialogs and shortcuts", width, height);
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
