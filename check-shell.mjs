import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { mkdir } from "node:fs/promises";
import process from "node:process";
const dest = process.env.BETI_CAPTURE;

const server = await preview({
  preview: { host: "127.0.0.1", port: 4983, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(spill, name + " horizontal overflow").toBe(0);
    if (dest)
      await page.screenshot({ path: dest + "/" + name + ".jpg", quality: 76 });
  };
  if (dest) await mkdir(dest, { recursive: true });
  await page.goto(server.resolvedUrls.local[0]);
  await button("Edit photo").waitFor();
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
    [320, 720],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(button("Edit photo")).toBeVisible();
    await expect(button("Batch edit")).toBeVisible();
    await expect(button("Projects")).toBeVisible();
    if (width <= 375) {
      const clipped = await page
        .locator(".mobile-nav button")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (node) =>
                node.scrollWidth > node.clientWidth ||
                node.scrollHeight > node.clientHeight,
            )
            .map((node) => node.textContent),
        );
      expect(clipped).toEqual([]);
    }
    await page.waitForFunction(() => {
      const thumbs = [...document.querySelectorAll(".look-thumb")];
      return (
        thumbs.length === 4 &&
        thumbs.every(
          (c) =>
            c.width === 120 &&
            c.height === 180 &&
            c.getContext("2d").getImageData(5, 5, 1, 1).data[3] === 255,
        )
      );
    });
    await snap("home-" + width);
  }
  await click("Projects");
  await snap("projects-empty");
  await button("Trash").focus();
  await page.keyboard.press("Enter");
  await expect(button("Trash")).toHaveAttribute("aria-current", "page");
  await expect(button("Edit photo")).toHaveCount(0);
  await snap("trash-empty");
  await click("Home");
  await page.setViewportSize({ width: 1280, height: 720 });
  const file = "public/sample/landscape.jpg";
  const pick = async (name, path) => {
    const chosen = page.waitForEvent("filechooser");
    await click(name);
    await (await chosen).setFiles(path);
  };
  {
    await pick("Product Studio", []);
    await expect(button("Edit photo")).toBeVisible();
  }
  await pick("Edit photo", file);
  await page.getByLabel("Exposure value").waitFor();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.locator(".stage canvas").first().waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await snap("mobile-tools");
  expect(
    await page
      .locator(".mobile-tools button")
      .evaluateAll((els) => els.every((el) => el.clientWidth >= 64)),
  ).toBeTruthy();
  await page.setViewportSize({ width: 1280, height: 720 });
  await snap("light");
  const sample = () =>
    page
      .locator(".stage canvas")
      .first()
      .evaluate((c) => c.toDataURL());
  await expect.poll(async () => (await sample()).length).toBeGreaterThan(10000);
  const original = await sample();
  await click("Presets");
  const choices = page
    .getByRole("group", { name: "Preset list" })
    .getByRole("button");
  await choices.nth(0).click();
  await choices.nth(1).click();
  await choices.nth(2).click();
  await expect.poll(async () => (await sample()) !== original).toBe(true);
  await snap("drawer");
  await click("Revert preview");
  await expect.poll(async () => (await sample()) === original).toBe(true);
  await choices.nth(1).click();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await sample()) === original).toBe(true);
  await expect(button("Undo")).toBeDisabled();
  await click("Show original photo");
  await click("Edit Recipe");
  const raw = page.getByLabel("Edit recipe text");
  await raw.fill("Exposure: +1");
  await expect.poll(async () => (await sample()) !== original).toBe(true);
  await click("Revert preview");
  await expect(raw).toHaveValue("Exposure: +1");
  await click("Resume preview");
  await page.keyboard.press("Escape");
  await expect(button("Show edited photo")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click("Show edited photo");
  await expect(button("Undo")).toBeDisabled();
  await click("Masking");
  await click("Add radial mask");
  await expect(button("Erase")).toHaveCount(0);
  await snap("masking");
  await click("Undo");
  await click("Light");
  const stage = await page.locator(".stage canvas").first().elementHandle();
  const exposure = page.getByLabel("Exposure value");
  await exposure.fill("0.55");
  await exposure.blur();
  await exposure.fill("");
  await expect(page.locator("#exposure")).toHaveValue("0.55");
  await exposure.fill("8");
  await expect(exposure).toHaveAttribute("aria-invalid", "true");
  await click("Detail");
  await page.getByLabel("Sharpening value").fill("24");
  await click("Light");
  await expect(exposure).toHaveValue("0.55");
  await click("Undo");
  await click("Detail");
  await expect(page.getByLabel("Sharpening value")).toHaveValue("0");
  await click("Redo");
  const sharp = page.getByLabel("Sharpening value");
  await expect(sharp).toHaveValue("24");
  await sharp.fill("");
  await sharp.pressSequentially("123");
  await expect(sharp).toHaveAttribute("aria-invalid", "true");
  await sharp.blur();
  await expect(sharp).toHaveValue("24");
  await sharp.fill("1.2");
  await expect(sharp).toHaveAttribute("aria-invalid", "true");
  await sharp.blur();
  await expect(sharp).toHaveValue("24");
  expect(await stage.evaluate((node) => node.isConnected)).toBeTruthy();
  await button("Product Studio").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Product template preview")).toBeVisible();
  await button("Close Product Template Studio").focus();
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Escape");
  await expect(button("Product Studio")).toBeFocused();
  await expect(sharp).toHaveValue("24");
  await click("Light");
  await click("Export photo");
  await page.locator("dialog[open] img").first().waitFor();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "Downscaled",
  );
  for (const [width, height] of [
    [1280, 720],
    [853, 480],
    [375, 812],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(button("Download")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".delivery")).toBeInViewport({ ratio: 1 });
    await snap("export-" + width);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await click("Multi-size ZIP");
  await expect(button("Export 3 sizes as ZIP")).toBeInViewport({ ratio: 1 });
  await snap("multi-size");
  await click("Single photo");
  await snap("export");
  await page.keyboard.press("Escape");
  await click("Back to Home");
  await click("Projects");
  await expect(page.locator("article.project-card")).toHaveCount(1);
  await snap("projects");
  {
    await page.getByLabel("Search projects").fill("unmatched");
    await expect(button("Clear search")).toBeVisible();
    await click("Clear search");
    await click("Favorites");
    await expect(button("Clear filters")).toBeVisible();
    await click("Clear filters");
    await click("Home");
    await pick("Product Studio", file);
    await expect(page.getByLabel("Product template preview")).toBeVisible();
    await snap("studio");
    await page.keyboard.press("Escape");
    await expect(button("Back to Home")).toBeFocused();
    await click("Back to Home");
    await click("Projects");
    await expect(page.locator("article.project-card")).toHaveCount(2);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => {
      Object.defineProperty(navigator, "storage", {
        configurable: true,
        value: {
          estimate: async () => {
            throw new Error("unavailable");
          },
          persisted: async () => false,
          persist: async () => false,
        },
      });
    });
    await click("Settings");
    await expect(
      page.getByText(/Storage usage estimate unavailable/),
    ).toBeVisible();
    await click("Keep storage persistent");
    await expect(page.getByText(/Browser kept standard/)).toBeVisible();
    await expect(button("Storage")).toHaveAttribute("aria-pressed", "true");
    await snap("storage");
    await click("Backup and restore");
    await snap("backups");
    await click("Shortcuts");
    await click("Open shortcuts");
    await page.getByRole("dialog", { name: "Help and shortcuts" }).waitFor();
    await page
      .locator(".help-dialog .settings-card")
      .last()
      .scrollIntoViewIfNeeded();
    await expect(
      page.locator(".help-dialog .settings-card").last(),
    ).toBeInViewport();
    await snap("help");
    await page.keyboard.press("Escape");
    await expect(button("Open shortcuts")).toBeFocused();
    await page.locator("dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await expect(button("Settings")).toBeFocused();
    for (const weight of ["500", "600", "700"]) {
      await click("Brand Kit");
      await page.getByLabel("Watermark weight").selectOption(weight);
      if (weight === "600") await snap("brand");
      await click("Save Brand Kit");
      await click("Close Brand Kit");
      await click("Brand Kit");
      await expect(page.getByLabel("Watermark weight")).toHaveValue(weight);
      await click("Close Brand Kit");
    }
  }
  console.log("Shell checks passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
