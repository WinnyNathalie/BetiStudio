import { Buffer } from "node:buffer";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5222, open: false },
});
await server.listen();
const url = server.resolvedUrls.local[0];
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const data = await page.evaluate(async () => {
      const { exportMultiSizeZip, DEFAULT_EXPORT_PROFILES } =
        await import("/src/multiExport.ts");
      const { initialEdit } = await import("/src/engine.ts");
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 200;
      c.getContext("2d").fillRect(0, 0, 320, 200);
      const source = {
        id: "original",
        width: 320,
        height: 200,
        label: "Original",
        fit: "source",
        matte: "white",
      };
      const custom = {
        ...source,
        id: "custom",
        width: 640,
        height: 400,
        label: "Custom",
      };
      const bad = { ...source, label: "Invalid", width: 0 };
      const options = {
        bitmap: await createImageBitmap(c),
        edit: initialEdit(),
        projectName: "Multi",
        profiles: [source, custom],
        format: "image/jpeg",
        quality: 90,
        targetBytes: 1,
        namingTemplate: "same",
      };
      const run = (patch) => exportMultiSizeZip({ ...options, ...patch });
      const failures = [];
      for (const stage of ["before", "during", "finish"]) {
        const ctrl = new AbortController();
        if (stage === "before") ctrl.abort();
        const original = HTMLCanvasElement.prototype.toBlob;
        if (stage === "during")
          HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
            original.call(
              this,
              (b) => {
                ctrl.abort();
                cb(b);
              },
              ...args,
            );
          };
        const result = await run({
          signal: ctrl.signal,
          onProgress: (s) => {
            if (stage === "finish" && s.startsWith("Finishing")) ctrl.abort();
          },
        });
        HTMLCanvasElement.prototype.toBlob = original;
        if (!result.cancelled || result.blob || result.results.length !== 2)
          throw Error(stage);
        failures.push(result.results.map((r) => r.status));
      }
      const all = await run({ profiles: [bad, bad] });
      if (all.blob || all.failed.length !== 2) throw Error("Empty ZIP");
      const partial = await run({ profiles: [source, bad] });
      if (
        !partial.blob ||
        partial.failed.length !== 1 ||
        partial.exported !== 1 ||
        !partial.failed[0].includes("Invalid")
      )
        throw Error("Partial");
      const success = await run({
        profiles: [...DEFAULT_EXPORT_PROFILES, source, custom],
      });
      const bytes = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(success.blob);
      });
      return { bytes, results: success.results, failures };
    });
    expect(data.failures).toEqual([
      ["cancelled", "skipped"],
      ["cancelled", "skipped"],
      ["success", "success"],
    ]);
    const files = unzipSync(Buffer.from(data.bytes, "base64"));
    const dims = [];
    for (const [i, r] of data.results.entries()) {
      expect(r.status).toBe("success");
      expect(r.filename).toBe(i ? "same-" + (i + 1) + ".jpg" : "same.jpg");
      expect(files[r.filename].length).toBe(r.actualBytes);
      expect(r.exceedsTarget).toBe(true);
      dims.push(
        await page.evaluate(
          async (bytes) => {
            const img = await createImageBitmap(
              new Blob([new Uint8Array(bytes)]),
            );
            return [img.width, img.height];
          },
          [...files[r.filename]],
        ),
      );
    }
    expect(dims).toEqual([
      [1200, 1200],
      [1080, 1080],
      [1080, 1350],
      [1080, 1920],
      [1200, 630],
      [320, 200],
      [640, 400],
    ]);
    console.log(
      "ZIP sizes",
      dims,
      "actual bytes",
      data.results.map((r) => r.actualBytes),
    );

    const button = (name) => page.getByRole("button", { name, exact: true });
    await page
      .locator("input[accept^=image]")
      .setInputFiles("public/icon-192.png");
    await button("Export photo").click();
    await button("Multi-size ZIP").click();
    await expect(button("Download")).toHaveCount(0);
    await button("Single photo").click();
    await expect(button("Download")).toBeVisible();
    await button("Multi-size ZIP").click();
    const zip = button("Export 3 sizes as ZIP");
    let downloads = 0;
    page.on("download", () => downloads++);
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
        if (this.width !== 1200) return original.call(this, cb, ...args);
        HTMLCanvasElement.prototype.toBlob = original;
        window.resume = () => original.call(this, cb, ...args);
      };
    });
    await zip.click();
    await page.waitForFunction(() => !!window.resume);
    await button("Cancel export").click();
    await page.evaluate(() => window.resume());
    await expect(zip).toBeEnabled();
    const pending = page.waitForEvent("download");
    await zip.click();
    const contents = unzipSync(await readFile(await (await pending).path()));
    expect(Object.keys(contents)).toHaveLength(3);
    expect(downloads).toBe(1);
    console.log("Dialog cancellation and retry passed");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
