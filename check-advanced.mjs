import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  let p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(7000);
  const url = server.resolvedUrls.local[0],
    button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click(),
    more = () => p.getByText("Selective copy and paste", { exact: true }).click();
  const saved = () =>
    expect(p.locator(".editor-name span")).toHaveText("Saved locally", {
      timeout: 20000,
    });
  const down = async (name) => {
    const d = p.waitForEvent("download");
    await click(name);
    return readFile(await (await d).path());
  };
  const png = async () => {
    await click("Export photo");
    const selects = p.locator(".export-dialog select");
    await selects.first().selectOption("image/png");
    await selects.nth(1).selectOption("original");
    return down("Download");
  };
  const backup = async () => {
    await click("Export photo");
    await p.getByText("Project backup", { exact: true }).click();
    return down("Download backup");
  };
  const edit = async () => {
    const bytes = await backup();
    return JSON.parse(bytes.subarray(12, 12 + bytes.readUInt32BE(8)).toString())
      .edit;
  };
  await p.goto(url);
  const file = p.locator("input[accept^=image]");
  await file.setInputFiles("public/sample/landscape.jpg");
  const canvas = p.locator(".stage canvas");
  await expect.poll(() => canvas.evaluate((c) => c.height)).toBe(1200);
  await click("Detail");
  const advanced = () =>
    p.getByRole("button", { name: /Denoise \/ LUT/ }).click();
  await advanced();
  for (const label of [/Luminance smoothing/, /Vertical perspective/]) {
    const slider = p.getByLabel(label);
    await slider.focus();
    await p.keyboard.down("ArrowRight");
    await p.keyboard.press("ArrowRight");
    await p.keyboard.up("ArrowRight");
  }
  const lut =
    "LUT_3D_SIZE 2\n" +
    Array.from({ length: 8 }, (_, i) =>
      [i & 1, (i >> 1) & 1, i >> 2].join(" "),
    ).join("\n");
  await p
    .locator("dialog[open] input[type=file]")
    .setInputFiles({
      name: "identity.cube",
      mimeType: "text/plain",
      buffer: Buffer.from(lut),
    });
  await expect(p.getByText(/Enable identity/)).toBeVisible();
  await click("Close advanced tools");
  await click("Retouch");
  await click("Inspect color");
  const tap = async (x, y) => {
    const b = await canvas.boundingBox();
    await p.mouse.click(b.x + x * b.width, b.y + y * b.height);
  };
  await tap(0.4, 0.5);
  await expect(p.locator("output").filter({ hasText: /RGB/ })).toBeVisible();
  await click("Clone stamp");
  await tap(0.45, 0.45);
  await tap(0.55, 0.55);
  await click("Heal spot");
  await tap(0.46, 0.46);
  await tap(0.56, 0.56);
  await click("Done sampling");
  await click("Undo");
  await click("Redo");
  await click("Masking");
  await click("Pick color range");
  await tap(0.4, 0.4);
  await expect(p.getByLabel("Active mask")).toContainText("Color");
  const local = p.getByLabel("Local exposure value");
  await local.fill("1");
  await local.blur();
  await click("Luminance range");
  await local.fill("-0.4");
  await local.blur();
  await click("Invert mask");
  await click("Duplicate mask");
  await click("Move up");
  await click("Delete mask");
  await click("Color");
  await click("Tone Curve");
  await p.getByText("Custom curve points").click();
  const svg = p.getByLabel("Custom curve", { exact: true });
  await svg.scrollIntoViewIfNeeded();
  const box = await svg.boundingBox();
  await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3, {
    steps: 6,
  });
  await p.mouse.up();
  await expect(svg.locator("circle")).toHaveCount(3);
  await click("Remove point");
  await expect(svg.locator("circle")).toHaveCount(2);
  await click("Undo");
  await expect(svg.locator("circle")).toHaveCount(3);
  await click("Crop");
  await p.locator("#angle").focus();
  await p.keyboard.press("ArrowLeft");
  await click("Light");
  await expect(button("History & Snapshots")).toBeVisible();
  await click("History & Snapshots");
  await p.getByRole("tab", { name: /^Snapshots/ }).click();
  await p.getByLabel("Snapshot name").fill("Advanced");
  await click("Save snapshot");
  await click("Duplicate Advanced");
  await click("Close history and snapshots");
  await saved();
  await p.reload();
  await expect(button("Export photo")).toBeEnabled();
  const expected = await edit();
  expect(expected.denoise.luminance).toBeGreaterThan(0);
  expect(expected.perspective.vertical).toBeGreaterThan(0);
  expect(expected.retouch.map((s) => s.mode)).toEqual(["clone", "heal"]);
  expect(expected.masks.map((m) => m.range.kind)).toEqual([
    "Color",
    "Luminance",
  ]);
  expect(expected.curves.curve).toHaveLength(3);
  expect(expected.frame.angle).toBe(-0.1);
  expect(expected.lut.enabled).toBe(true);
  const original = await png(),
    buffer = await backup();
  await more();
  await p.getByRole("button", { name: /Selective copy/ }).click();
  await click("Copy selected");
  await file.setInputFiles("public/sample/landscape.jpg");
  await more();
  await p.getByRole("button", { name: /Selective paste/ }).click();
  await click("Paste selected");
  await click("Undo");
  await click("Redo");
  const copied = await edit();
  expect(copied.curves).toEqual(expected.curves);
  expect(copied.retouch).toBeUndefined();
  expect(copied.masks).toBeUndefined();
  await p.close();
  p = await browser.newPage();
  await p.goto(url);
  await p
    .getByLabel("Project backup file")
    .setInputFiles({
      name: "Advanced.beti",
      mimeType: "application/octet-stream",
      buffer,
    });
  await expect(button("Export photo")).toBeEnabled();
  expect(await edit()).toEqual(expected);
  expect((await png()).equals(original)).toBe(true);
  console.log(
    "Advanced UI, snapshot, reopen, fresh restore and full PNG parity passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
