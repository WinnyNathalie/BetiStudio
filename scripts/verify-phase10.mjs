// Production-only loopback checks. Set BETI_BASE_DIST for paired measurements.
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import process from "node:process";
import { Buffer } from "node:buffer";
const dest = process.env.BETI_CAPTURE;
const browser = await chromium.launch({ channel: "chrome" });
const roots = [process.env.BETI_BASE_DIST, "dist"].filter(Boolean);
try {
  for (const outDir of roots) {
    const baseline = outDir !== "dist";
    const server = await preview({
      build: { outDir },
      preview: { host: "127.0.0.1", port: 4984, strictPort: true },
    });
    try {
      const page = await browser.newPage({
        serviceWorkers: "block",
        viewport: { width: 1280, height: 720 },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(90000);
      const url = server.resolvedUrls.local[0];
      const button = (name) => page.getByRole("button", { name, exact: true });
      const click = (name) => button(name).click();
      const snap = async (n) => {
        if (dest)
          await page.screenshot({
            path: dest + "/" + (baseline ? "before-" : "after-") + n + ".jpg",
            quality: 78,
          });
      };
      const start = Date.now();
      await page.goto(url);
      await button("Edit photo").waitFor();
      const startup = Date.now() - start;
      const file = await page.evaluate(async () => {
        const img = await createImageBitmap(
          await (await fetch("/sample/landscape.jpg")).blob(),
        );
        const c = document.createElement("canvas");
        c.width = 6000;
        c.height = 4000;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 6000, 4000);
        img.close();
        const result = c.toDataURL("image/jpeg", 0.92).split(",")[1];
        c.width = 0;
        return result;
      });
      const before = Date.now();
      const chooser = page.waitForEvent("filechooser");
      await click("Edit photo");
      await (
        await chooser
      ).setFiles({
        name: "fixture.jpg",
        mimeType: "image/jpeg",
        buffer: Buffer.from(file, "base64"),
      });
      await page.waitForFunction(
        () => document.querySelector(".stage canvas")?.width === 1200,
      );
      const editor = Date.now() - before;
      const switchStart = Date.now();
      for (const tool of ["Color", "Light", "Crop", "Light"]) await click(tool);
      const switching = Date.now() - switchStart;
      const exportStart = Date.now();
      await click("Export photo");
      await page.locator(".export-preview-box img").waitFor();
      const previewMs = Date.now() - exportStart;
      await snap("export");
      await page
        .getByRole("combobox", { name: "Long edge", exact: true })
        .selectOption("original");
      await expect(page.locator("dialog [role=status]")).toContainText(
        "6000 × 4000",
      );
      const ready = Date.now();
      const saved = page.waitForEvent("download");
      await click("Download");
      const path = await (await saved).path();
      const elapsed = Date.now() - ready;
      const bytes = await readFile(path);
      const dimensions = await page.evaluate(async (data) => {
        const blob = new Blob(
          [Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))],
          { type: "image/jpeg" },
        );
        const bmp = await createImageBitmap(blob);
        const result = [bmp.width, bmp.height];
        bmp.close();
        return result;
      }, bytes.toString("base64"));
      expect(dimensions).toEqual([6000, 4000]);
      console.log({
        baseline,
        startup,
        editor,
        switching,
        previewMs,
        elapsed,
        bytes: bytes.length,
        dimensions,
      });
      if (!baseline) {
        await click("Product Studio");
        const studio = page.getByLabel("Product template preview");
        await expect
          .poll(() => studio.evaluate((c) => Math.max(c.width, c.height)))
          .toBe(520);
        await snap("studio-ready");
        await page.keyboard.press("Escape");
        for (const width of [1280, 375]) {
          await page.setViewportSize({ width, height: 720 });
          await click("Detail");
          for (const [label, open] of [
            ["history", () => click("History & Snapshots")],
            ["versions", () => click("Checkpoints")],
            [
              "advanced",
              () =>
                page.getByRole("button", { name: /Denoise \/ LUT/ }).click(),
            ],
            [
              "transfer",
              async () => {
                const summary = page.getByText("Selective copy and paste", {
                  exact: true,
                });
                if (!(await summary.evaluate((el) => el.parentElement.open)))
                  await summary.click();
                await page
                  .getByRole("button", { name: /Selective copy/ })
                  .click();
              },
            ],
          ]) {
            await open();
            const body = page.locator("dialog[open] .settings-body");
            await expect(body).toBeVisible();
            expect(await body.evaluate((el) => el.clientWidth)).toBeGreaterThan(
              300,
            );
            await snap(label + "-" + width);
            await body
              .locator("button:visible")
              .last()
              .scrollIntoViewIfNeeded();
            await expect(
              body.locator("button:visible").last(),
            ).toBeInViewport();
            await page.keyboard.press("Escape");
          }
        }
        await page.setViewportSize({ width: 1280, height: 720 });
      }
      await click("Back to Home");
      await click("Batch edit");
      await page
        .getByLabel("Batch files")
        .setInputFiles(["public/icon-192.png", "public/sample/landscape.jpg"]);
      if (!baseline) {
        const preset = page.getByRole("combobox", {
          name: "Preset",
          exact: true,
        });
        await preset.selectOption("built-Natural Daylight");
        await page.getByLabel("Filter looks").fill("Catalog");
        await expect(preset).toHaveValue("built-Natural Daylight");
        await page.getByLabel("Strength (%)").fill("35");
        await expect(
          page.getByRole("slider", { name: /Intensity/ }),
        ).toHaveValue("35");
        await page.getByLabel("Filter looks").fill("");
      }
      await snap("batch");
      await page.keyboard.press("Escape");
      await click("Settings");
      await snap("settings");
      await page.keyboard.press("Escape");
      if (!baseline) {
        await button("Help and shortcuts").focus();
        await page.keyboard.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Help and shortcuts" });
        await expect(dialog).toBeVisible();
        await page.keyboard.press("Shift+Tab");
        await expect(button("Restore defaults")).toBeFocused();
        for (let i = 0; i < 17; i++) {
          await page.keyboard.press("Tab");
          expect(
            await dialog.evaluate((d) => d.contains(document.activeElement)),
          ).toBe(true);
        }
        const undo = dialog
          .locator(".version-row")
          .filter({ hasText: "Undo" })
          .getByRole("button");
        await undo.click();
        await page.keyboard.press("Control+Shift+z");
        await expect(dialog.getByRole("status")).toContainText(
          "already assigned",
        );
        await undo.click();
        await page.keyboard.press("u");
        await page.keyboard.press("Escape");
        await expect(button("Help and shortcuts")).toBeFocused();
        await click("Help and shortcuts");
        await expect(undo).toHaveText(/u/i);
        await click("Restore defaults");
        await page.keyboard.press("Escape");
        for (const scale of [0.8, 1, 1.25, 1.5]) {
          await page.setViewportSize({
            width: Math.round(1280 / scale),
            height: Math.round(720 / scale),
          });
          await click("Settings");
          await click("Editor and export");
          await expect(button("Close settings")).toBeInViewport();
          await snap("settings-" + scale);
          await page.keyboard.press("Escape");
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
      }
      expect(errors).toEqual([]);
      await page.close();
    } finally {
      server.httpServer.close();
    }
  }
} finally {
  await browser.close();
}
