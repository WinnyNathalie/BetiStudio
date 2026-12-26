import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
const server = await createServer({ server: { host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const url = server.resolvedUrls.local[0];
  let p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => p.getByRole("button", { name, exact: true }),
    click = (name) => button(name).click();
  const dl = async (name) => {
    const d = p.waitForEvent("download");
    await click(name);
    return readFile(await (await d).path());
  };
  await p.goto(url);
  const fixture = async (color, logo = false) => ({
    name: logo ? "Logo.png" : "Tin.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      await p.evaluate(
        ([color, logo]) => {
          const c = document.createElement("canvas");
          c.width = logo ? 120 : 800;
          c.height = logo ? 24 : 600;
          const x = c.getContext("2d");
          if (!logo) {
            x.fillStyle = "#f0f0f0";
            x.fillRect(0, 0, 800, 600);
          }
          x.fillStyle = color;
          x.beginPath();
          x.arc(c.width / 2, c.height / 2, logo ? 10 : 160, 0, Math.PI * 2);
          x.fill();
          if (!logo) {
            x.lineWidth = 4;
            x.strokeStyle = "#555555";
            x.stroke();
          }
          return c.toDataURL().split(",")[1];
        },
        [color, logo],
      ),
      "base64",
    ),
  });
  const gold = await fixture("#cb921c"),
    silver = await fixture("#efefef");
  const inspect = async (bytes) =>
    p.evaluate(async (data) => {
      const b = await createImageBitmap(
        new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]),
      );
      const ctx = new OffscreenCanvas(b.width, b.height).getContext("2d");
      ctx.drawImage(b, 0, 0);
      const { width: w, height: h } = b;
      const px = ctx.getImageData(0, 0, w, h).data;
      let left = w,
        right = 0,
        top = h,
        bottom = 0,
        caption = 0,
        external = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (y > h * 0.84 && px[i] < 150) caption++;
          if (
            Math.hypot(x - w / 2, y - h / 2) > w * 0.2 &&
            Math.min(px[i], px[i + 1], px[i + 2]) < 220
          )
            external++;
          if (px[i] > 170 && px[i + 1] < 180 && px[i + 2] < 75) {
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      const i = (Math.floor(h / 2) * w + Math.floor(w / 2)) * 4;
      return {
        w,
        h,
        diameter: right - left,
        roundness: Math.abs(right - left - bottom + top),
        caption,
        external,
        center: [...px.slice(i, i + 3)],
      };
    }, Buffer.from(bytes).toString("base64"));
  await click("Brand Kit");
  p.once("dialog", (d) => d.accept("Toko Kaleng"));
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "New", exact: true })
    .click();
  await click("Set default");
  await p.getByLabel("Signature or studio text").fill("Sumatera");
  await p
    .locator(".brand-logo-row input")
    .setInputFiles(await fixture("#ff00aa", true));
  await expect(button("Remove logo")).toBeVisible();
  await p.getByLabel(/Apply Brand Kit by default/).check();
  await p.getByText(/Brand color palette/).click();
  await p.getByLabel("Color name").fill("Tin");
  await p.getByLabel("Palette HEX").fill("#203050");
  await click("Add color");
  await click("Save Brand Kit");
  await click("Close Brand Kit");
  await p.locator("input[accept^=image]").setInputFiles(gold);
  const studio = async () => {
    await p.getByText("More studio tools", { exact: true }).click();
    await click("Product Studio");
  };
  await studio();
  const select = () => p.getByLabel("Product template", { exact: true });
  const jpg = () => dl("Export template JPG");
  await click("New template");
  const id = await select().inputValue();
  await p.getByText("Canvas and placement").click();
  await click("2400 × 2400");
  await p.getByText("Product fields", { exact: true }).click();
  for (const [k, v] of [
    ["Brand name", "Toko Kaleng Sumatera"],
    ["Product name", "Kaleng Bulat Gold ".repeat(6)],
    ["Dimensions", "Diameter 15 cm | Tinggi 5 cm"],
  ])
    await p.getByLabel(k, { exact: true }).fill(v);
  await p.getByText(/Background cleanup \(/).click();
  await expect(p.getByLabel(/Clean near-white/)).not.toBeChecked();
  await p.getByLabel(/Clean near-white/).check();
  await click("Center X");
  await click("Center Y");
  const preview = p.getByLabel("Product template preview");
  await preview.scrollIntoViewIfNeeded();
  const rect = await preview.boundingBox();
  await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await p.mouse.down();
  await p.mouse.move(rect.x + rect.width * 0.55, rect.y + rect.height / 2, {
    steps: 4,
  });
  await p.mouse.up();
  const persisted = () =>
    p.evaluate(
      (id) =>
        JSON.parse(localStorage["beti:product-templates"]).find(
          (t) => t.id === id,
        ),
      id,
    );
  expect((await persisted()).offsetXPct).toBeGreaterThan(1);
  await click("Center X");
  await click("Drag text 1");
  const row=p.locator(".version-row").filter({has:button("Drag text 1")});
  await row.getByText("Text position and typography").click();
  await row.getByRole("button",{name:"Tin",exact:true}).click();
  await row.getByLabel("Rotation").fill("4");
  await row.getByLabel("Rotation").blur();
  const dragText=async()=>{
    await preview.scrollIntoViewIfNeeded();
    const box=await preview.boundingBox();
    await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
    await p.mouse.down();
    await p.mouse.move(box.x+box.width*.55,box.y+box.height*.5,{steps:4});
    await p.mouse.up();
  };
  await dragText();
  const pos=(await persisted()).textLayers[0].xPct;
  expect(pos).toBeGreaterThan(52);
  await row.getByRole("button",{name:"Lock",exact:true}).click();
  await dragText();
  expect((await persisted()).textLayers[0].xPct).toBe(pos);
  await click("Save template");
  const json = await dl("Export JSON");
  expect(JSON.parse(json).textLayers).toHaveLength(3);
  expect(JSON.parse(json).textLayers[0]).toMatchObject({locked:true,rotation:4,color:"#203050"});
  await p
    .getByLabel("Import template file")
    .setInputFiles({
      name: "Copy.json",
      mimeType: "application/json",
      buffer: json,
    });
  await expect(select()).not.toHaveValue(id);
  await select().selectOption(id);
  const cover = await jpg(),
    stats = await inspect(cover);
  expect(stats.w).toBe(2400);
  expect(stats.h).toBe(2400);
  expect(stats.diameter).toBeGreaterThan(500);
  expect(stats.roundness).toBeLessThan(5);
  expect(stats.caption).toBeGreaterThan(100);
  await select().selectOption("tpl-product-detail");
  await expect(p.getByLabel("Overlay text")).toHaveCount(0);
  const offset = p.getByLabel(/Horizontal offset/);
  await offset.fill("6");
  await click("Center X");
  await expect(offset).toHaveValue("0");
  const detail = await inspect(await jpg());
  expect(detail.w).toBe(1200);
  expect(detail.external).toBe(0);
  expect(detail.roundness).toBeLessThan(5);
  await p.reload();
  await studio();
  await select().selectOption(id);
  expect((await jpg()).equals(cover)).toBe(true);
  const backup = await p.evaluate(async () => {
    const w = await import("/src/workspaceBackup.ts");
    const { blob } = await w.buildWorkspaceArchive();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  });
  await p.close();
  p = await browser.newPage();
  p.setDefaultTimeout(12000);
  await p.goto(url);
  await p.evaluate(async (data) => {
    const w = await import("/src/workspaceBackup.ts");
    await w.restoreWorkspaceArchive(await (await fetch(data)).blob());
  }, backup);
  await p.reload();
  await p.locator(".open-project").click();
  await studio();
  await select().selectOption(id);
  expect((await jpg()).equals(cover)).toBe(true);
  await click("Close Product Template Studio");
  await click("Back to Home");
  for (const template of [id, "tpl-product-detail"]) {
    await click("Batch edit");
    await p.getByLabel("Batch files").setInputFiles([gold, silver]);
    await p.getByRole("dialog").getByLabel("Output").selectOption("zip");
    await p.getByLabel("Batch product template").selectOption(template);
    await p.getByPlaceholder("{index}-{original}-{preset}").fill("{original}");
    if (template === id) {
      await p
        .locator("details")
        .filter({ hasText: "2. Tin" })
        .locator("summary")
        .click();
      await p
        .getByLabel("product", { exact: true })
        .filter({ visible: true })
        .fill("Silver");
    }
    await click("Create ZIP (2)");
    const files = unzipSync(await dl("Download ZIP"));
    expect(Object.keys(files)).toHaveLength(2);
    expect(Object.keys(files)).toEqual(["Tin.jpg", "Tin-2.jpg"]);
    const [a, b] = await Promise.all(Object.values(files).map(inspect));
    expect(a.w).toBe(template === id ? 2400 : 1200);
    expect(a.w).toBe(b.w);
    expect(a.h).toBe(a.w);
    expect(b.h).toBe(b.w);
    expect(a.roundness).toBeLessThan(6);
    expect(Math.abs(b.center[0] - 239)).toBeLessThan(4);
    if (template !== id) {
      expect(a.external).toBe(0);
      expect(b.external).toBe(0);
    } else expect(b.caption).toBeGreaterThan(100);
    console.log("Batch", Object.keys(files), a, b);
    await click("Close batch");
  }
  expect(errors).toEqual([]);
  console.log(
    "Product cover, clean detail, transparent logo, workspace restore and ZIP passed",
    stats,
    detail,
  );
} finally {
  await browser.close();
  await server.close();
}
