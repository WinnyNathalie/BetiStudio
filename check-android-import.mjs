import { chromium, devices, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { env } from "node:process";
import { preview } from "vite";
// Exercise the native file chooser handoff. The device owns the subsequent UI.
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    ...devices["Pixel 5"],
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const choose = async (locator, mode, multiple = false) => {
    const [picker] = await Promise.all([
      page.waitForEvent("filechooser"),
      locator.click(),
    ]);
    expect(await picker.element().getAttribute("accept")).toBe(
      mode === "files" ? null : "image/*",
    );
    expect(await picker.element().getAttribute("capture")).toBe(
      mode === "camera" ? "environment" : null,
    );
    expect(picker.isMultiple()).toBe(multiple);
    return picker;
  };
  const jpg = "public/sample/landscape.jpg",
    png = "public/icon-192.png";
  const bad = {
    name: "wrong.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Not an image"),
  };
  const fits = async (container = page) => {
    const sources = container.getByRole("group", { name: "Import photo from" });
    await expect(sources).toBeVisible();
    expect(
      await sources.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          Array.from(el.querySelectorAll("button")).every(
            (b) => b.scrollWidth <= b.clientWidth + 1 && b.clientHeight >= 44,
          ),
      ),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize().width);
  };
  for (const width of [320, 360, 412, 800, 412]) {
    await page.setViewportSize({ width, height: 840 });
    await fits();
  }
  if (env.BETI_ANDROID_SCREEN)
    await page.screenshot({ path: env.BETI_ANDROID_SCREEN });
  await (await choose(button("Camera"), "camera")).setFiles([]);
  await (await choose(button("Browse Files"), "files")).setFiles(bad);
  await expect(page.getByRole("alert")).toContainText(
    "Choose a JPEG, PNG or WebP photo",
  );
  await button("Dismiss").click();
  await (await choose(page.locator(".new-project"), "gallery")).setFiles(jpg);
  const project = page.getByLabel("Project name");
  await expect(project).toHaveValue("landscape");
  await page.getByLabel("Exposure value").fill("0.4");
  await page.getByLabel("Exposure value").blur();
  await page.getByText("Import photo", { exact: true }).click();
  await fits();
  await (await choose(button("Camera"), "camera")).setFiles([]);
  await expect(page.getByLabel("Exposure value")).toHaveValue("0.4");
  await (await choose(button("Browse Files"), "files")).setFiles(png);
  await expect(project).toHaveValue("icon-192");
  await button("Back to Home").click();
  await page.locator(".open-project").filter({ hasText: "landscape" }).click();
  await expect(page.getByLabel("Exposure value")).toHaveValue("0.4");
  await button("Back to Home").click();
  await (await choose(button("Gallery"), "gallery")).setFiles(jpg);
  await expect(project).toHaveValue("landscape");
  await button("Back to Home").click();
  await (await choose(button("Camera"), "camera")).setFiles(jpg);
  await expect(project).toHaveValue("landscape");
  await button("Back to Home").click();
  await button("Batch edit").click();
  const batch = page.getByRole("dialog");
  await expect(
    batch.getByRole("group", { name: "Import photo from" }),
  ).toBeVisible();
  const batchButton = (name) =>
    batch.getByRole("button", { name, exact: true });
  await fits(batch);
  await (
    await choose(batchButton("Gallery"), "gallery", true)
  ).setFiles([jpg, png]);
  await expect(page.getByRole("heading", { name: "1. Photos (2)" })).toBeVisible();
  await (await choose(batchButton("Camera"), "camera")).setFiles(jpg);
  await expect(page.getByRole("heading", { name: "1. Photos (3)" })).toBeVisible();
  await (
    await choose(batchButton("Browse Files"), "files", true)
  ).setFiles(bad);
  await expect(page.getByRole("alert")).toContainText(
    "Unsupported files skipped",
  );
  await (await choose(batchButton("Gallery"), "gallery", true)).setFiles(png);
  await expect(page.getByRole("heading", { name: "1. Photos (4)" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(errors).toEqual([]);
  console.log(
    "Android emulation: gallery, files, rear capture request, cancel, saved edits, batch and unsupported files passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
