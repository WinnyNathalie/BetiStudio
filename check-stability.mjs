import { Buffer } from "node:buffer";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5310, open: false },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 900 },
    timezoneId: "Asia/Jakarta",
  });
  p.setDefaultTimeout(8000);
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(server.resolvedUrls.local[0]);
  await button("Settings").waitFor();
  await button("Settings").click();
  await button("Backup and restore").click();
  const input = p.locator('input[accept^=".json"]');
  for (const n of [200, 1]) {
    const looks = Array.from({ length: n }, (_, i) => ({
      id: "custom" + n + "-" + i,
      name: "Preset " + i,
      adjustments: { exposure: 0.1 },
    }));
    await input.setInputFiles({
      name: "presets.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          schemaVersion: 1,
          kind: "beti-preset-library",
          looks,
          favorites: [],
        }),
      ),
    });
    await p.getByText("Imported " + n + " custom").waitFor();
  }
  const pending = p.waitForEvent("download");
  await button("Export presets").click();
  const buffer = await readFile(await (await pending).path());
  console.log(
    "exported presets",
    JSON.parse(buffer).looks.length,
    buffer.length,
  );
  await input.setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer,
  });
  await p.getByText("Imported 201 custom").waitFor();
  await button("Close settings").click();
  await button("Brand Kit").click();
  const png = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 320;
    const ctx = c.getContext("2d"),
      im = ctx.createImageData(320, 320);
    for (let i = 0; i < im.data.length; i++)
      im.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
    ctx.putImageData(im, 0, 0);
    return c.toDataURL().split(",")[1];
  });
  await p
    .locator(".brand-logo-row input")
    .setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await button("Remove logo").waitFor();
  await button("Save Brand Kit").click();
  console.log(
    "saved logo",
    await p.locator("dialog [role=status]").innerText(),
    await p.evaluate(
      () => JSON.parse(localStorage["beti:brand-kit"]).logoDataUrl.length,
    ),
  );
  await button("Close Brand Kit").click();
  await button("Brand Kit").click();
  await expect(button("Remove logo")).toBeVisible();
  await button("Close Brand Kit").click();
  await p.evaluate(async () => {
    const { saveBrandKit, defaultBrandKit } = await import("/src/brand.ts");
    saveBrandKit({
      ...defaultBrandKit,
      enabledByDefault: true,
      position: "margin-bottom",
      text: "Toko Kaleng Sumatera",
    });
  });
  const square = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 1080;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#555";
    ctx.fillRect(0, 0, 1080, 1080);
    return c.toDataURL().split(",")[1];
  });
  await p
    .locator("input[accept^=image]")
    .first()
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(square, "base64"),
    });
  await button("Export photo").click();
  await p.getByLabel("Social frame & border").selectOption("marketplace-1x1");
  await p.locator("dialog select").first().selectOption("image/png");
  await p.waitForTimeout(600);
  const preview = await p
    .locator(".export-preview-box img")
    .getAttribute("src");
  const exportPending = p.waitForEvent("download");
  await button("Download").click();
  const actual =
    "data:image/png;base64," +
    (await readFile(await (await exportPending).path())).toString("base64");
  for (const url of [preview, actual])
    expect(
      await p.evaluate(async (url) => {
        const im = new Image();
        im.src = url;
        await im.decode();
        const c = document.createElement("canvas");
        c.width = c.height = im.width;
        const ctx = c.getContext("2d");
        ctx.drawImage(im, 0, 0);
        const data = ctx.getImageData(0, 0, im.width, im.height).data;
        let dark = 0,
          light = 0;
        for (let y = Math.floor(im.height * 0.8); y < im.height; y++)
          for (let x = Math.floor(0.25 * im.width); x < 0.75 * im.width; x++) {
            const r = data[(im.width * y + x) * 4];
            if (y > im.height * 0.95 && r < 130) dark++;
            if (y < im.height * 0.94 && r > 190) light++;
          }
        return {
          size: im.width,
          whiteInsideImage: light,
          darkInMargin: dark > 0,
        };
      }, url),
    ).toMatchObject({ whiteInsideImage: 0, darkInMargin: true });
  await button("Back to Home").click();
  const second = p.locator("input[accept^=image]").first();
  const base64 = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 900;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#686868";
    ctx.fillRect(0, 0, c.width, c.height);
    return c.toDataURL().split(",")[1];
  });
  await second.setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(base64, "base64"),
  });
  await button("Export photo").waitFor();
  await button("Split comparison").click();
  await p.locator(".split-divider").waitFor();
  await button("Zoom in").click();
  await expect(p.locator(".split-divider")).toBeVisible();
  console.log(
    "split",
    await button("Split comparison").getAttribute("aria-pressed"),
    await p.locator(".split-divider").count(),
    await p.locator(".zoom").innerText(),
    (await p.locator("body").innerText()).includes("Drag divider"),
  );
  await button("Fit photo").click();
  await button("Split comparison").click();
  const exp = p.getByLabel("Exposure value");
  await exp.fill("1");
  await exp.blur();
  await button("Copy edits").click();
  await p.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "beti:copied-adjustments")
        throw new DOMException("Full", "QuotaExceededError");
      return save.call(this, k, v);
    };
  });
  await exp.fill("2");
  await exp.blur();
  await button("Copy edits").click();
  console.log(
    "copy success toast",
    (await p.locator("body").innerText()).includes("Edits copied"),
  );
  await button("Reset all edits").click();
  await button("Paste edits").click();
  await expect(exp).toHaveValue("2");
  await button("Export photo").click();
  const d = p.locator(".export-dialog");
  await d.locator("select").nth(1).selectOption("custom");
  await d.getByLabel("Long edge (px)").fill("6000");
  await d.getByLabel("Social frame & border").selectOption("border-4");
  console.log(
    "6000x4500",
    await d.getByRole("status").innerText(),
    await button("Download").isEnabled(),
  );
  await expect(button("Download")).toBeDisabled();
} finally {
  await browser.close();
  await server.close();
}
