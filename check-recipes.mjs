import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5196, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 780 } });
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = (name) => page.getByRole("button", { name, exact: true });
      const dialog = page.getByRole("dialog");
      const open = () =>
        page
          .locator('input[accept^="image"]')
          .setInputFiles("public/sample/landscape.jpg");
      await page.goto(server.resolvedUrls.local[0]);
      await open();
      await button("Edit Recipe").click();
      const input = page.getByLabel("Edit recipe text");
      await input.fill("Exposure: 5");
      await expect(dialog.getByRole("alert")).toBeVisible();
      await expect(button("Apply recipe")).toHaveCount(0);
      await input.fill("Exposure: +0.30\nHighlights: -25\nSharpening: 15");
      await page.getByLabel("Preset name").fill("My warm look");
      await button("Save as preset").click();
      await expect(button("My warm look")).toBeVisible();
      await button("Apply preset").click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.3");
      await button("Undo").click();
      await expect(page.getByLabel("Highlights value")).toHaveValue("0");
      await button("Back to Home").click();
      await page.reload();
      await button("Edit photo").waitFor();
      await open();
      await button("Presets").click();
      const warm = (name) =>
        dialog
          .getByRole("group", { name, exact: true })
          .getByRole("button", { name: "My warm look", exact: true });
      const primary = warm("Preset list");
      const recent = warm("Recent presets");
      await expect(primary).toBeVisible();
      await recent.click();
      await expect(primary).toHaveAttribute("aria-pressed", "true");
      await primary.click();
      await expect(recent).toHaveAttribute("aria-pressed", "true");
      const download = page.waitForEvent("download");
      await button("Export preset").click();
      const path = await (await download).path();
      expect(
        JSON.parse(await readFile(path, "utf8")).adjustments.sharpening,
      ).toBe(15);
      await dialog.locator("input[type=range]").fill("50");
      await button("Apply preset").click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.15");
      await button("Edit Recipe").click();
      await dialog.locator("input[type=file]").setInputFiles(path);
      await button("Apply recipe").click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.3");
      await button("Edit Recipe").click();
      await input.fill("Contrast: +8");
      await button("Apply recipe").click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.3");
      await expect(page.locator(".editor-name span")).toHaveText(
        "Saved locally",
      );
      await page.reload();
      await expect(page.getByLabel("Contrast value")).toHaveValue("8");
      await button("Edit Recipe").click();
      await input.fill("Contrast: +10");
      await page.getByLabel("Apply mode").selectOption("replace");
      await button("Apply recipe").click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0");
      expect(errors).toEqual([]);
      console.log("Recipes and presets passed at", width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
