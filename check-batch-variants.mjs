import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
const server = await createServer({ server: { host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(server.resolvedUrls.local[0]);
  const btn = (name, root = p) =>
    root.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const dl = async (name) => {
    const d = p.waitForEvent("download");
    await click(name);
    return readFile(await (await d).path());
  };
  const brand = "Toko Kaleng Sumatera",
    size = "Diameter 15 cm | Tinggi 5 cm";
  const [gold, red, orange, champagne, burgundy, green] = [
    ["#d39b1c", "GOLD-TIN-015", size, 400, 400],
    ["#b6231c", "RED-TIN-015", size, 400, 200],
    ["#ec781c", "ORANGE-TIN-010", "Diameter 10 cm | Tinggi 5 cm", 200, 400],
    ["#dac0a7", "CHAMPAGNE-TIN-009", "Diameter 15 cm | Tinggi 9 cm", 400, 400],
    ["#671939", "BURGUNDY-TIN-015", size, 400, 200],
    [
      "#168345",
      "GREEN-TIN-007 " + "EXTRA LONG ".repeat(9),
      "Diameter 7 cm | Tinggi 5 cm",
      200,
      400,
    ],
  ].map(([color, product, dimensions, w, h]) => ({
    color,
    product,
    dimensions,
    w,
    h,
    brand,
  }));
  const initial = [gold, red, orange, champagne, burgundy];
  const file = async (item) => ({
    name: "Tin.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      await p.evaluate(({ w, h, color }) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, h);
        // A physical black mark must survive clean Detail.
        ctx.fillStyle = "black";
        ctx.fillRect(w / 2 - 28, h / 2 - 12, 56, 24);
        return c.toDataURL().split(",")[1];
      }, item),
      "base64",
    ),
  });
  const settings = () =>
    p.evaluate(() =>
      ["beti:product-templates", "beti:brand-kits", "beti:brand-kit"].map((k) =>
        localStorage.getItem(k),
      ),
    );
  await p.evaluate(async () => {
    const t = await import("/src/productTemplates.ts"),
      k = await import("/src/brandKits.ts");
    const logo = document.createElement("canvas");
    logo.width = logo.height = 96;
    const ctx = logo.getContext("2d");
    ctx.fillStyle = "#ff0088";
    ctx.fillRect(12, 12, 72, 72);
    const studio = {
      ...k.createBrandKitProfile("Studio"),
      id: "studio",
      isDefault: true,
      text: "Store mark",
      enabledByDefault: true,
      showDateStamp: true,
      logoDataUrl: logo.toDataURL(),
      tone: "dark",
    };
    k.saveBrandKits([
      studio,
      {
        ...studio,
        id: "other",
        isDefault: false,
        name: "Other",
        text: "Other mark",
      },
    ]);
    const [cover, detail] = t.BUILTIN_PRODUCT_TEMPLATES;
    const layers = ["brand", "product", "dimensions"].map((key, i) => ({
      ...cover.textLayers[0],
      id: key,
      text: "{" + key + "}",
      yPct: [10, 82, 92][i],
      fontSizePct: [3, 4, 3][i],
      color: "#142940",
    }));
    const base = {
      ...cover,
      width: 800,
      height: 800,
      borderWidthPx: 0,
      marginPct: 0,
      safeAreaPct: 5,
      productScalePct: 50,
      offsetYPct: 0,
      includeBrandWatermark: false,
      textLayers: layers,
      kitId: "studio",
    };
    const make = (id) => ({
      ...base,
      id,
      name: id,
      fields: {
        brand: id + " brand",
        product: id + " product",
        dimensions: id + " dimensions",
      },
    });
    t.saveProductTemplates([
      make("Cover A"),
      { ...make("Cover B"), kitId: "other" },
      { ...make("Portrait"), height: 1000 },
      { ...make("Detail"), id: detail.id, cleanDetail: true, textLayers: [] },
      {
        ...make("Stale detail"),
        cleanDetail: true,
        includeBrandWatermark: true,
      },
      { ...make("Missing kit"), kitId: "gone" },
    ]);
  });
  const original = await settings();
  const dialog = p.getByRole("dialog");
  const output = dialog.getByRole("combobox", { name: "Output", exact: true });
  const template = p.getByLabel("Batch product template");
  const kit = dialog.getByRole("combobox", { name: "Brand Kit", exact: true });
  const preset = dialog.getByRole("combobox", { name: "Preset", exact: true });
  const upload = async (items) =>
    p
      .getByLabel("Batch files")
      .setInputFiles(await Promise.all(items.map(file)));
  const select = (id) => template.selectOption(id);
  const row = (i) =>
    dialog
      .locator("details")
      .filter({ has: p.locator("summary").filter({ hasText: i + ". Tin" }) });
  const field = (i, k) => row(i).getByLabel(k, { exact: true });
  const keys = ["brand", "product", "dimensions"];
  const fill = async (i, values) => {
    if (!(await row(i).evaluate((el) => el.open)))
      await row(i).locator("summary").click();
    for (const k of keys) if (k in values) await field(i, k).fill(values[k]);
  };
  const verify = async (expected) => {
    const actual = await dialog
      .locator("details input[maxlength='256']")
      .evaluateAll((nodes) => nodes.map((n) => n.value));
    expect(actual).toEqual(expected.flatMap((v) => keys.map((k) => v[k])));
  };
  const defaults = (id) => ({
    brand: id + " brand",
    product: id + " product",
    dimensions: id + " dimensions",
  });
  async function begin() {
    await click("Batch edit");
    await upload(initial);
    await output.selectOption("zip");
    await select("Cover A");
    await verify(initial.map(() => defaults("Cover A")));
    for (const [i, item] of initial.entries()) await fill(i + 1, item);
    await verify(initial);
  }
  const detail = "tpl-product-detail";
  const zip = async (count) => {
    await click("Create ZIP (" + count + ")");
    return unzipSync(await dl("Download ZIP"));
  };
  // Independent reference. Construct pixels from the fixture's color, dimensions
  // and literal captions, without reading app templates, queue IDs or file names.
  // Integer placement is fixed by the 800px test design. Encode and decode the
  // reference in this same browser to remove cross-platform JPEG tolerances.
  async function inspect(
    bytes,
    expected,
    clean = false,
    quality = 0.92,
    wrong,
  ) {
    expect(bytes[0]).toBe(255);
    expect(bytes[1]).toBe(216);
    const result = await p.evaluate(
      async ({ data, item, clean, quality, wrong }) => {
        const bitmap = await createImageBitmap(
          await (await fetch("data:image/jpeg;base64," + data)).blob(),
        );
        const c = document.createElement("canvas");
        c.width = c.height = 800;
        const ctx = c.getContext("2d");
        const reader = new OffscreenCanvas(800, 800).getContext("2d", {
          willReadFrequently: true,
        });
        const read = (img) => {
          reader.drawImage(img, 0, 0);
          return reader.getImageData(0, 0, 800, 800).data;
        };
        const actual = read(bitmap);
        const diff = async (ref) => {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, 800, 800);
          ctx.fillStyle = item.color;
          ctx.fillRect(400 - item.w / 2, 400 - item.h / 2, item.w, item.h);
          ctx.fillStyle = "black";
          ctx.fillRect(372, 388, 56, 24);
          if (!clean)
            for (const [text, y, size] of [
              [ref.brand, 80, 24],
              [ref.product, 656, 32],
              [ref.dimensions, 736, 24],
            ]) {
              if (text === "") continue;
              ctx.save();
              ctx.font =
                "700 " +
                size +
                'px "Plus Jakarta Sans Variable",system-ui,sans-serif';
              ctx.fillStyle = "#142940";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.letterSpacing = "0px";
              ctx.translate(400, y);
              const scale = Math.min(
                1,
                720 / (ctx.measureText(text).width + 0.15 * size),
              );
              ctx.scale(scale, scale);
              ctx.fillText(text, 0, 0);
              ctx.restore();
            }
          const refImage = await createImageBitmap(
            await new Promise((r) => c.toBlob(r, "image/jpeg", quality)),
          );
          const expected = read(refImage);
          refImage.close();
          const bands = [0, 0, 0, 0];
          for (let i = 0; i < actual.length; i += 4)
            if (
              actual[i] !== expected[i] ||
              actual[i + 1] !== expected[i + 1] ||
              actual[i + 2] !== expected[i + 2]
            ) {
              const y = Math.floor(i / 3200);
              bands[y < 160 ? 0 : y < 624 ? 1 : y < 704 ? 2 : 3]++;
            }
          return bands;
        };
        return {
          size: [bitmap.width, bitmap.height],
          diff: await diff(item),
          wrong: wrong && (await diff({ ...item, ...wrong })),
        };
      },
      {
        data: Buffer.from(bytes).toString("base64"),
        item: expected,
        clean,
        quality,
        wrong,
      },
    );
    expect(result.size).toEqual([800, 800]);
    expect(
      result.diff,
      "brand / photo / title / dimensions for " + expected.product,
    ).toEqual([0, 0, 0, 0]);
    if (wrong) {
      const index = "product" in wrong ? 2 : 3;
      expect(result.wrong[index]).toBeGreaterThan(100);
      console.log("Rejected wrong reference", result.wrong);
    }
  }
  const checkZip = async (files, expected, clean = false) => {
    expect(Object.keys(files)).toHaveLength(expected.length);
    for (const [i, item] of expected.entries()) {
      const wrong = clean
        ? undefined
        : item === gold
          ? { product: red.product }
          : item === orange
            ? { dimensions: size }
            : undefined;
      await inspect(Object.values(files)[i], item, clean, 0.92, wrong);
    }
  };

  await begin();
  for (const id of [
    "Cover B",
    "Portrait",
    detail,
    "Cover A",
    "",
    "Cover A",
    "Missing kit",
  ]) {
    await select(id);
    if (id === detail || !id)
      await expect(dialog.getByLabel("product", { exact: true })).toHaveCount(
        0,
      );
    else await verify(initial);
    if (id === "Missing kit") await expect(kit).toHaveValue("studio");
  }
  await select("Cover A");
  await output.selectOption("projects");
  await output.selectOption("zip");
  await kit.selectOption("other");
  await preset.selectOption("built-Natural Daylight");
  await p.getByPlaceholder("{index}-{original}-{preset}").fill("{original}");
  await verify(initial);
  await preset.selectOption("");
  await fill(2, {});
  await btn("Reset photo fields", row(2)).click();
  await fill(2, { product: red.product, dimensions: "" });
  await select("Cover B");
  await verify([
    gold,
    { ...red, brand: "Cover B brand", dimensions: "" },
    orange,
    champagne,
    burgundy,
  ]);
  await select("Cover A");
  await fill(2, red);
  p.once("dialog", (d) => d.dismiss());
  await click("Reset all batch fields");
  await verify(initial);
  p.once("dialog", (d) => d.accept());
  await click("Reset all batch fields");
  await verify(initial.map(() => defaults("Cover A")));
  for (const [i, item] of initial.entries()) await fill(i + 1, item);
  await select(detail);
  await select("Cover A");
  await kit.selectOption("other");
  await verify(initial);
  const normal = await zip(5);
  expect(Object.keys(normal)).toEqual([
    "Tin.jpg",
    "Tin-2.jpg",
    "Tin-3.jpg",
    "Tin-4.jpg",
    "Tin-5.jpg",
  ]);
  await checkZip(normal, initial);
  await click("Close batch");
  console.log(
    "Five cover exports, switches, inherited fields, both resets and cancellation passed",
  );
  await begin();
  await btn("3. Tin").locator("..").getByLabel("Remove Tin").click();
  await upload([green]);
  await verify([gold, red, champagne, burgundy, defaults("Cover A")]);
  await fill(5, green);
  await fill(1, { product: "" });
  const blank = { ...gold, product: "" };
  await select("Portrait");
  await select("Cover A");
  await kit.selectOption("other");
  await verify([blank, red, champagne, burgundy, green]);
  // Deterministic transient failures for two non-adjacent inputs, then real retry.
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    let i = 0;
    HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
      if (this.width === 800 && args[0] === "image/jpeg" && args[1] === 0.92) {
        ++i;
        if (i === 5) HTMLCanvasElement.prototype.toBlob = original;
        if (i === 2 || i === 5) {
          cb(null);
          return;
        }
      }
      return original.call(this, cb, ...args);
    };
  });
  const partial = await zip(5);
  await expect(dialog.getByRole("status")).toContainText(
    "3 encoded · 2 failed",
  );
  await checkZip(partial, [blank, champagne, burgundy]);
  await click("Review remaining photos");
  await verify([red, green]);
  await checkZip(await zip(2), [red, green]);
  await click("Close batch");
  console.log(
    "Removed middle, added same name, blank override, long fitted title and 2 retries passed",
  );
  for (const id of [detail, "Stale detail"]) {
    await begin();
    await select(id);
    await expect(dialog.getByLabel("product", { exact: true })).toHaveCount(0);
    await checkZip(await zip(5), initial, true);
    await click("Close batch");
  }
  expect(await settings()).toEqual(original);
  await p.locator("input[accept^=image]").setInputFiles(await file(gold));
  await p.getByText("More studio tools", { exact: true }).click();
  await click("Product Studio");
  const single = p.getByLabel("Product template", { exact: true });
  for (const id of [detail, "Stale detail"]) {
    await single.selectOption(id);
    await expect(
      p.getByRole("combobox", { name: "Product Brand Kit", exact: true }),
    ).toHaveValue("studio");
    await inspect(await dl("Export template JPG"), gold, true, 0.94);
  }
  await single.selectOption("Cover B");
  const json = await dl("Export JSON");
  expect(JSON.parse(json).kitId).toBe("other");
  for (const [id, expected] of [
    ["other", "other"],
    ["missing", "studio"],
  ]) {
    const before = await single.inputValue();
    await p
      .getByLabel("Import template file")
      .setInputFiles({
        name: "cover.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ ...JSON.parse(json), kitId: id })),
      });
    await expect(single).not.toHaveValue(before);
    await expect(p.getByLabel("Product Brand Kit")).toHaveValue(expected);
  }
  console.log(
    "10 Detail ZIP entries and 2 single Detail JPEGs matched clean references, kit portability passed",
  );
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await server.close();
}
