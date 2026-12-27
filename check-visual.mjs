import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Buffer } from "node:buffer";
import { env } from "node:process";

// Optional private acceptance photo. Neither images nor paths belong in Git.
const source = env.BETI_QA_PHOTO;
const server = await createServer({
  server: { host: "127.0.0.1", open: false },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const url = server.resolvedUrls.local[0];
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(10000);
  await p.route("**/*", (route) =>
    route.request().url().startsWith(url) ? route.continue() : route.abort(),
  );
  await p.goto(url);
  const file = p.locator("input[accept^=image]");
  // A landscape need not contain any near-white pixels outside the protected center.
  const bytes = source
    ? await readFile(source)
    : Buffer.from(
        await p.evaluate(() => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 800;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#f0f0f0";
          ctx.fillRect(0, 0, 800, 800);
          ctx.fillStyle = "#bc967c";
          ctx.beginPath();
          ctx.arc(400, 400, 260, 0, 2 * Math.PI);
          ctx.fill();
          return canvas.toDataURL("image/jpeg").split(",")[1];
        }),
        "base64",
      );
  await file.setInputFiles({
    name: "Product.jpg",
    mimeType: "image/jpeg",
    buffer: bytes,
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.getByText("More studio tools", { exact: true }).click();
  await click("Product Studio");
  await click("New template");
  await p.getByText("Product fields", { exact: true }).click();
  const title = p.getByLabel("Product name", { exact: true });
  await title.fill("Kaleng Bulat Champagne");
  await p
    .getByLabel("Brand name", { exact: true })
    .fill("Toko Kaleng Sumatera");
  await p
    .getByLabel("Dimensions", { exact: true })
    .fill("Diameter 15 cm | Tinggi 5 cm");
  await p.getByText(/Background cleanup \(/).click();
  const toggle = p.getByLabel(/Clean near-white/);
  await expect(toggle).not.toBeChecked();
  const jpg = async () => {
    const d = p.waitForEvent("download");
    await click("Export template JPG");
    return readFile(await (await d).path());
  };
  await expect(
    p.getByText(/Check metallic reflections, edges and shadows/),
  ).toBeVisible();
  const select = p.getByLabel("Product template", { exact: true });
  const template = await select.inputValue();
  const preview = p.getByLabel("Product template preview");
  const pixels = () => preview.evaluate((c) => c.toDataURL());
  const baseline = await jpg();
  await expect.poll(() => preview.evaluate((c) => c.width)).toBe(520);
  const originalPreview = await pixels();
  await toggle.check();
  const after = await jpg();
  expect(baseline.equals(after)).toBe(false);
  await expect
    .poll(async () => (await pixels()) !== originalPreview)
    .toBe(true);
  await click("Show before cleanup");
  await expect
    .poll(async () => (await pixels()) === originalPreview)
    .toBe(true);
  await click("Show after cleanup");
  await expect
    .poll(async () => (await pixels()) !== originalPreview)
    .toBe(true);
  await select.selectOption("tpl-product-detail");
  await expect(toggle).not.toBeChecked();
  await select.selectOption(template);
  await expect(toggle).toBeChecked();
  expect((await jpg()).equals(after)).toBe(true);
  await click("Reset cleanup");
  await expect(toggle).not.toBeChecked();
  expect((await jpg()).equals(baseline)).toBe(true);
  await expect
    .poll(async () => (await pixels()) === originalPreview)
    .toBe(true);
  const counts = await p.evaluate(async (data) => {
    const { defaultBackgroundCleanup, applyBackgroundCleanup } =
      await import("/src/backgroundCleanup.ts");
    const bitmap = await createImageBitmap(
      await (await fetch("data:image/jpeg;base64," + data)).blob(),
    );
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    const original = ctx.getImageData(0, 0, width, height).data;
    const pixels = original.slice();
    const stats = (x, y, w, h) => {
      let changed = 0,
        peak = 0;
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) {
          const k = 4 * (j * width + i);
          const d = Math.max(
            ...[0, 1, 2].map((c) => Math.abs(pixels[k + c] - original[k + c])),
          );
          if (d) changed++;
          peak = Math.max(peak, d);
        }
      return [changed, w * h, peak];
    };
    applyBackgroundCleanup(pixels, width, defaultBackgroundCleanup);
    const off = stats(0, 0, width, height);
    const run = (protectCenterPct) => {
      pixels.set(original);
      applyBackgroundCleanup(pixels, width, {
        ...defaultBackgroundCleanup,
        enabled: true,
        protectCenterPct,
      });
      const full = stats(0, 0, width, height);
      if (width !== 1254 || height !== 1254) return { full };
      return {
        full,
        silver: stats(195, 445, 45, 70),
        lid: stats(485, 640, 40, 75),
        finish: stats(690, 620, 120, 120),
        shadow: stats(215, 920, 170, 70),
        white: stats(60, 60, 170, 170),
      };
    };
    return { width, height, off, standard: run(45), extended: run(85) };
  }, bytes.toString("base64"));
  expect(counts.off[0]).toBe(0);
  console.log(JSON.stringify(counts));
  const warning = p
    .getByRole("alert")
    .filter({ hasText: /Text layers|Text may/ });
  if (!(await title.isVisible()))
    await p.getByText("Product fields", { exact: true }).click();
  await title.fill("Kaleng Champagne ".repeat(14));
  await expect(warning).toContainText("Text may");
  const small = await jpg();
  await title.fill("Kaleng Bulat Champagne");
  await expect(warning).toHaveCount(0);
  const layer = p.locator(".version-row").filter({
    has: p.getByRole("button", { name: "Drag text 1", exact: true }),
  });
  await layer.getByText("Text position and typography").click();
  const y = layer.getByLabel("Y %", { exact: true });
  const place = async (v) => {
    await y.fill(v);
    await y.blur();
  };
  await place("93");
  await expect(warning).toContainText("Text layers");
  const clash = await jpg();
  const changeTypography = async (key, value) => {
    const input = layer.getByLabel(key, { exact: true });
    await input.fill(value);
    await input.blur();
  };
  await changeTypography("Opacity", "0");
  await expect(warning).toHaveCount(0);
  await changeTypography("Rotation", "12");
  await changeTypography("Opacity", "100");
  await expect(warning).toContainText("Text layers");
  await changeTypography("Rotation", "0");
  await place("88");
  await expect(warning).toHaveCount(0);
  expect((await jpg()).equals(baseline)).toBe(true);
  const dimensions = p.getByLabel("Dimensions", { exact: true });
  await dimensions.fill("Diameter 15 cm | Tinggi 5 cm ".repeat(8));
  await expect(warning).toContainText("Text may");
  await select.selectOption("tpl-product-detail");
  await expect(warning).toHaveCount(0);
  await select.selectOption(template);
  await expect(warning).toContainText("Text may");
  if (!(await title.isVisible()))
    await p.getByText("Product fields", { exact: true }).click();
  await dimensions.fill("Diameter 15 cm | Tinggi 5 cm");
  await expect(warning).toHaveCount(0);
  if (env.BETI_QA_PREVIEWS === "1") {
    const dir = await mkdtemp(join(tmpdir(), "beti-qa-"));
    for (const [k, bytes] of Object.entries({ baseline, after, small, clash }))
      await writeFile(join(dir, k + ".jpg"), bytes);
    console.log("Local inspection", dir);
  }
  console.log(
    "Cleanup opt-in, reset, small text, overlap warning and manual correction passed",
  );
} finally {
  await browser.close();
  await server.close();
}
