import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5190, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [width, height] of [
      [1280, 840],
      [375, 812],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      const button = (name) => page.getByRole("button", { name, exact: true });
      const fits = () =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

      await page.goto(server.resolvedUrls.local[0]);
      expect(await fits()).toBeTruthy();

      // 1. Help dialog (?) opens and closes
      await button("Help and shortcuts").click();
      const helpDialog = page.getByRole("dialog", {
        name: "Help and shortcuts",
      });
      await expect(helpDialog).toBeVisible();
      await helpDialog.getByRole("button", { name: "Close help" }).click();
      await expect(helpDialog).toHaveCount(0);

      // 2. Settings dialog: stage backdrop, preset export/import
      await button("Settings").click();
      const settingsDialog = page.getByRole("dialog", { name: "Settings" });
      await expect(settingsDialog).toBeVisible();
      await button("Editor and export").click();
      await settingsDialog.getByRole("button", { name: "Studio dark" }).click();
      await expect(
        settingsDialog.getByRole("button", { name: "Studio dark" }),
      ).toHaveAttribute("aria-pressed", "true");
      await button("Backup and restore").click();
      const presetDownload = page.waitForEvent("download");
      await settingsDialog
        .getByRole("button", { name: "Export presets" })
        .click();
      const presetPath = await (await presetDownload).path();
      const presetJson = JSON.parse(await readFile(presetPath, "utf8"));
      expect(presetJson.kind).toBe("beti-preset-library");
      await settingsDialog
        .getByRole("button", { name: "Close settings" })
        .click();
      await expect(settingsDialog).toHaveCount(0);

      // 2. Brand Kit dialog: watermark signature & default toggle
      await button("Brand Kit").click();
      const brandDialog = page.getByRole("dialog", { name: "Brand Kit" });
      await expect(brandDialog).toBeVisible();
      await brandDialog
        .getByLabel("Signature or studio text")
        .fill("Beti Made");
      await brandDialog
        .getByLabel("Apply Brand Kit by default when exporting photos")
        .check();
      await brandDialog.getByRole("button", { name: "Save Brand Kit" }).click();
      await expect(brandDialog.getByRole("status")).toContainText(
        "Brand Kit saved locally.",
      );
      await brandDialog
        .getByRole("button", { name: "Close Brand Kit" })
        .click();
      await expect(brandDialog).toHaveCount(0);

      // 3. Import warm-tinted image and verify Studio dark stage backdrop
      const warmPng = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 320;
        c.height = 240;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "rgb(196, 174, 152)";
        ctx.fillRect(0, 0, 320, 240);
        return c.toDataURL().split(",")[1];
      });
      await page.locator("input[accept^=image]").setInputFiles({
        name: "WarmTable.png",
        mimeType: "image/png",
        buffer: Buffer.from(warmPng, "base64"),
      });
      await expect(button("Export photo")).toBeEnabled();
      expect(await fits()).toBeTruthy();
      expect(
        await page
          .locator(".stage")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      ).toBe("rgb(37, 40, 44)");

      // 4. Auto tone + Histogram clipping toggle
      await button("Auto tone").click();
      await expect(page.getByLabel("Contrast value")).not.toHaveValue("0");
      await button("Undo").click();
      await expect(page.getByLabel("Contrast value")).toHaveValue("0");

      const chart = page.locator(".tone-chart");
      if (!(await chart.evaluate((el) => el.open)))
        await chart.locator("summary").click();
      const clipBtn = page.getByRole("button", {
        name: "Toggle shadow and highlight clipping warning",
      });
      await clipBtn.click();
      await expect(clipBtn).toHaveAttribute("aria-pressed", "true");
      await clipBtn.click();
      await expect(clipBtn).toHaveAttribute("aria-pressed", "false");

      // 5. White Balance Eyedropper neutralizes warm cast
      await button("Color").click();
      await button("Pick neutral white balance").click();
      const canvas = page.locator(".stage canvas");
      const box = await canvas.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator(".wb-notice")).toContainText("Neutralized:");
      const pixel = () =>
        canvas.evaluate((c) =>
          Array.from(
            c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1)
              .data,
          ),
        );
      await expect
        .poll(async () => {
          const [r, g, b] = await pixel();
          return Math.max(Math.abs(r - g), Math.abs(g - b));
        })
        .toBeLessThanOrEqual(3);

      // 6. Split comparison mode + keyboard divider control
      await button("Split comparison").click();
      const divider = page.getByRole("slider", {
        name: "Before and after split divider",
      });
      await expect(divider).toBeVisible();
      await divider.focus();
      await page.keyboard.press("ArrowRight");
      await expect(divider).toHaveAttribute("aria-valuenow", "52");
      await button("Split comparison").click();
      await expect(divider).toHaveCount(0);

      // 6b. Crop corner handle drag resizes frame directly
      await button("Crop").click();
      const seHandle = page.locator(".crop-handle.se");
      await expect(seHandle).toBeVisible();
      const hBox = await seHandle.boundingBox();
      await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(hBox.x - 35, hBox.y - 35, { steps: 5 });
      await page.mouse.up();
      await expect(page.getByLabel("Frame size (%) value")).not.toHaveValue(
        "100",
      );
      await button("Undo").click();
      await expect(page.getByLabel("Frame size (%) value")).toHaveValue("100");

      // 7. Copy edits -> Reset all edits -> Paste edits
      await button("Copy edits").click();
      await button("Reset all edits").click();
      await expect.poll(pixel).toEqual([196, 174, 152, 255]);
      await button("Paste edits").click();
      await expect
        .poll(async () => {
          const [r, g, b] = await pixel();
          return Math.max(Math.abs(r - g), Math.abs(g - b));
        })
        .toBeLessThanOrEqual(3);

      // 8. Presets Catalog category + Copy AI prompt + Export live preview & Polaroid/Blur frames
      await button("Presets").click();
      const looksDialog = page.getByRole("dialog", {
        name: "Presets and Edit Recipe",
      });
      await looksDialog.getByLabel("Preset category").selectOption("Catalog");
      await looksDialog
        .getByRole("button", { name: "Clean White Catalog" })
        .click();
      await expect(looksDialog.locator(".preset-hint")).toContainText(
        "online shop",
      );
      await looksDialog.getByRole("button", { name: "Edit Recipe" }).click();
      await expect(
        looksDialog.getByRole("button", { name: "Copy AI prompt" }),
      ).toBeVisible();
      await looksDialog.getByRole("button", { name: "Close looks" }).click();

      await button("Export photo").click();
      const exportDialog = page.getByRole("dialog", { name: "Export photo" });
      await expect(
        exportDialog.getByLabel("Include Brand Kit watermark (Beti Made)"),
      ).toBeChecked();
      await expect
        .poll(() =>
          exportDialog
            .locator(".export-preview-box img")
            .evaluate((img) => img.naturalWidth),
        )
        .toBeGreaterThan(50);
      await exportDialog
        .getByLabel("Social frame & border")
        .selectOption("story-blur-9x16");
      await expect(exportDialog.getByRole("status")).toContainText("180 × 320 px");
      await exportDialog
        .getByLabel("Social frame & border")
        .selectOption("polaroid-4x5");
      await exportDialog.getByRole("button", { name: "White" }).click();
      await expect(exportDialog.getByRole("status")).toContainText("256 × 320 px");
      const expDownload = page.waitForEvent("download");
      await button("Download").click();
      const expBytes = await readFile(await (await expDownload).path());
      const outDims = await page.evaluate(async (b64) => {
        const img = await createImageBitmap(
          new Blob([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))]),
        );
        return [img.width, img.height];
      }, expBytes.toString("base64"));
      expect(outDims).toEqual([256, 320]);

      // 9. Back to Home -> Duplicate project
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await button("Back to Home").click();
      await expect(button("Restore .beti")).toBeVisible();
      await button("Duplicate WarmTable").click();
      await expect(
        page.locator(".open-project").filter({ hasText: "WarmTable copy" }),
      ).toBeVisible();
      expect(await fits()).toBeTruthy();
      expect(errors).toEqual([]);
      console.log("All new UI/UX features passed at", width, "x", height);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
