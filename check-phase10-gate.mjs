import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

const server = await preview({ preview: { host: "127.0.0.1", port: 5198 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const canvas = page.locator(".stage canvas");
  const tap = async (x, y) => {
    const b = await canvas.boundingBox();
    await page.mouse.click(b.x + b.width * x, b.y + b.height * y);
  };
  const fill = async (name, value) => {
    const field = page.getByLabel(name + " value", { exact: true });
    await field.fill(String(value));
    await field.blur();
  };
  const saved = () =>
    expect(page.locator(".editor-name span")).toHaveText("Saved locally", {
      timeout: 20000,
    });
  await page.goto(server.resolvedUrls.local[0]);
  const png = await page.evaluate(() => {
    const c = new OffscreenCanvas(360, 240);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 360, 240);
    for (let i = 0; i < 360; i += 6) {
      ctx.fillStyle = i % 12 ? "#3c4562" : "#e58031";
      ctx.fillRect(i, 40, 3, 120);
    }
    return c
      .convertToBlob()
      .then((blob) => blob.arrayBuffer())
      .then((bytes) => Array.from(new Uint8Array(bytes)));
  });
  await page.locator("input[accept^=image]").setInputFiles({
    name: "gate.png",
    mimeType: "image/png",
    buffer: Buffer.from(png),
  });
  await expect.poll(() => canvas.evaluate((c) => c.width)).toBe(360);
  const source = () =>
    expect(
      page.getByText("Tap a source on the photo.", { exact: true }),
    ).toBeVisible({ timeout: 2500 });
  const target = () =>
    expect(
      page.getByText("Tap targets or drag to pan.", { exact: true }),
    ).toBeVisible();

  const state = () =>
    page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const r = indexedDB.open("BetiStudio");
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      try {
        const rows = await new Promise((resolve, reject) => {
          const r = db.transaction("projects").objectStore("projects").getAll();
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
        });
        if (rows.length !== 1) throw Error("Expected exactly one project");
        const { edit, thumbnail, revision } = rows[0];
        return {
          edit,
          thumbnail,
          revision,
          drafts: Object.keys(localStorage).filter((k) =>
            k.startsWith("beti:recovery:"),
          ),
        };
      } finally {
        db.close();
      }
    });
  const pixels = () => canvas.evaluate((c) => c.toDataURL());
  const exported = async () => {
    await click("Export photo");
    const selects = page.locator(".export-dialog select");
    await selects.first().selectOption("image/png");
    await selects.nth(1).selectOption("original");
    const pending = page.waitForEvent("download");
    await click("Download");
    const result = await readFile(await (await pending).path());
    return page.evaluate(async (data) => {
      const img = await createImageBitmap(
        new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))]),
      );
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      img.close();
      return c.toDataURL();
    }, result.toString("base64"));
  };
  const match = async (expected) =>
    expect
      .poll(async () => (await pixels()) === expected, { timeout: 12000 })
      .toBe(true);
  const different = async (expected) =>
    expect
      .poll(async () => (await pixels()) !== expected, { timeout: 12000 })
      .toBe(true);
  await saved();
  const original = await exported();
  await match(original);

  const dot = async (name, count) =>
    expect(button(name).locator(".edit-dot")).toHaveCount(count);
  await click("Tone Curve");
  await fill("Output", 180);
  await dot("Light", 1);
  await dot("Color", 0);
  await dot("Tone Curve", 1);
  await different(original);
  const curve = await pixels();
  await click("Reset Output");
  await match(original);
  await dot("Light", 0);
  await click("Undo");
  await match(curve);
  await click("Redo");
  await match(original);
  await click("Undo");
  await match(curve);
  await click("Bypass");
  await match(original);
  await dot("Light", 1);
  expect((await exported()) === original).toBe(true);
  await click("Enable");
  await match(curve);
  await saved();
  await page.reload();
  await match(curve);
  expect((await exported()) === curve).toBe(true);
  await click("Color");
  await click("Tone Curve");
  await dot("Light", 1);
  await click("Blue");
  await fill("Output", 155);
  await different(curve);
  await click("Reset");
  await match(original);
  await dot("Light", 0);
  console.log(
    "REV10-04 curve resets, undo/redo, bypass, indicators, reload and PNG passed",
  );

  await click("Detail");
  await fill("Sharpening", 75);
  await different(original);
  const sharp = await pixels();
  await dot("Detail", 1);
  await dot("Color", 0);
  await click("Color");
  await click("Bypass");
  await match(original);
  await click("Detail");
  await expect(page.getByLabel("Sharpening value")).toHaveValue("75");
  await dot("Detail", 1);
  expect((await exported()) === original).toBe(true);
  await click("Color");
  await click("Enable");
  await match(sharp);
  expect((await exported()) === sharp).toBe(true);
  await fill("Temperature", 10);
  await click("Reset");
  await match(sharp);
  await click("Detail");
  await click("Reset");
  await match(original);
  await dot("Detail", 0);
  console.log(
    "REV10-01 Detail, Color, reset, stored versus effective PNG passed",
  );

  // Start with an existing committed project and no session undo entries.
  await saved();
  await page.reload();
  await match(original);
  await saved();
  await expect(button("Undo")).toBeDisabled();
  const stable = await state();
  expect(stable.drafts).toEqual([]);
  await page.evaluate(() => {
    window.draftWrites = [];
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.startsWith("beti:recovery:")) window.draftWrites.push(k);
      return set.call(this, k, v);
    };
  });
  const choices = page
    .getByRole("group", { name: "Preset list" })
    .getByRole("button");
  for (const dismiss of ["escape", "close"]) {
    await click("Presets");
    for (const i of [1, 2, 0, 1, 2]) await choices.nth(i).click();
    await different(original);
    // Cross the delayed thumbnail timer with a proposal on screen.
    await page.waitForTimeout(750);
    expect(await state()).toEqual(stable);
    if (dismiss === "escape") await page.keyboard.press("Escape");
    else await click("Close looks");
    await match(original);
    await expect(button("Undo")).toBeDisabled();
    expect((await exported()) === original).toBe(true);
    expect(await state()).toEqual(stable);
  }
  expect(await page.evaluate(() => window.draftWrites)).toEqual([]);
  await page.reload();
  await match(original);
  await click("Presets");
  await choices.nth(1).click();
  await different(original);
  const proposal = await pixels();
  await click("Apply preset");
  await saved();
  await expect
    .poll(async () => (await state()).thumbnail !== stable.thumbnail)
    .toBe(true);
  const applied = await state();
  expect(applied.edit.adjustments).not.toEqual(stable.edit.adjustments);
  await click("Undo");
  await match(original);
  await expect(button("Undo")).toBeDisabled();
  await click("Redo");
  await match(proposal);
  await saved();
  await page.reload();
  await match(proposal);
  expect((await exported()) === proposal).toBe(true);
  expect((await state()).edit.adjustments).toEqual(applied.edit.adjustments);
  console.log(
    "REV10-03 temporary previews, thumbnail, recovery writes, cancellation and apply passed",
  );

  for (const mode of ["Clone stamp", "Heal spot"]) {
    await click("Retouch");
    await click(mode);
    await source();
    await tap(0.42, 0.47);
    await target();
    await click("Light");
    await click("Retouch");
    await target();
    await click("Zoom in");
    await target();
    await click("Reselect source");
    await source();
    await tap(0.43, 0.48);
    await target();
    await tap(0.56, 0.54);
    await saved();
    const spots = (await state()).edit.retouch;
    const last = spots.at(-1);
    expect(last.mode).toBe(mode === "Heal spot" ? "heal" : "clone");
    for (const [key, v] of Object.entries({
      sourceX: 0.43,
      sourceY: 0.48,
      targetX: 0.56,
      targetY: 0.54,
    }))
      expect(last[key]).toBeCloseTo(v, 2);
    await click("Undo");
    await saved();
    expect((await state()).edit.retouch ?? []).toEqual(spots.slice(0, -1));
    await click("Redo");
    await saved();
    expect((await state()).edit.retouch).toEqual(spots);
    await click("Fit photo");
    for (const action of [
      mode === "Heal spot" ? "4:3" : "4:5",
      "Right",
      "Horizontal",
      "Vertical",
    ]) {
      await click("Crop");
      await click(action);
      await click("Retouch");
      await source();
      await tap(0.42, 0.45);
      await target();
      await click("Undo");
      await source();
      await tap(0.44, 0.41);
      await target();
      await click("Redo");
      await source();
      await tap(0.45, 0.49);
      await target();
      await saved();
      expect((await state()).edit.retouch).toEqual(spots);
    }
    // The last fresh source must be used in the transformed output.
    await tap(0.57, 0.55);
    await saved();
    const transformed = (await state()).edit.retouch;
    expect(transformed).toHaveLength(spots.length + 1);
    const spot = transformed.at(-1);
    expect(spot.mode).toBe(last.mode);
    expect(spot.sourceX).toBeCloseTo(0.45, 2);
    expect(spot.sourceY).toBeCloseTo(0.49, 2);
    expect(spot.targetX).toBeCloseTo(0.57, 2);
    expect(spot.targetY).toBeCloseTo(0.55, 2);
    await click("Done sampling");
    console.log(
      "REV10-02",
      mode,
      "source selection, tool switch, zoom, transforms and history passed",
    );
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  server.httpServer.close();
}
