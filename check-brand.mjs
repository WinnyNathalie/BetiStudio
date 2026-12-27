import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5222, open: false },
});
await server.listen();
const url = server.resolvedUrls.local[0];
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ timezoneId: "Asia/Jakarta" });
    await page.goto(url);
    await page.clock.setFixedTime(new Date("2026-12-25T17:05:00Z"));
    const results = await page.evaluate(async () => {
      const brand = await import("/src/brand.ts");
      const { processBatch } = await import("/src/batch.ts");
      const { initialEdit, render } = await import("/src/engine.ts");
      const { formatFilename } = await import("/src/fileNaming.ts");
      const { unzipSync } = await import("/node_modules/fflate/esm/browser.js");
      function check(ok, msg) {
        if (!ok) throw Error(msg);
      }
      function make(w, h) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      }
      const logoCanvas = make(120, 30),
        ctx = logoCanvas.getContext("2d");
      ctx.fillStyle = "red";
      ctx.fillRect(0, 0, 60, 30);
      const kit = {
        ...brand.defaultBrandKit,
        opacity: 60,
        logoDataUrl: logoCanvas.toDataURL(),
        position: "top-left",
      };
      const logo = await brand.exportLogo(kit, null);
      const sample = make(800, 800),
        test = sample.getContext("2d");
      brand.drawBrandWatermark(
        test,
        { x: 0, y: 0, width: 800, height: 800 },
        kit,
        logo,
      );
      const alpha = (x) => test.getImageData(x, 40, 1, 1).data[3];
      check(Math.abs(alpha(40) - 153) <= 1 && alpha(105) === 0, "Alpha");
      const tall = await brand.exportLogo(
        { ...kit, logoDataUrl: make(30, 120).toDataURL() },
        logo,
      );
      let cases = 0;
      for (const [width, height] of [
        [30, 20],
        [200, 300],
        [400, 400],
        [4000, 3000],
      ]) {
        for (const position of [
          "bottom-left",
          "bottom-center",
          "bottom-right",
          "top-left",
          "top-right",
          "margin-bottom",
        ]) {
          for (const image of [logo, tall]) {
            const caption = position === "margin-bottom",
              bottom = caption ? 18 : 0;
            const target = make(2, 2),
              context = target.getContext("2d");
            const min = caption ? height : 0,
              max = height + bottom;
            context.drawImage = (_, x, y, w, h) => {
              check(
                Math.abs(w / h - image.width / image.height) < 0.0001,
                "Logo aspect",
              );
              check(
                x >= 0 && x + w <= width && y >= min && y + h <= max,
                "Logo overflow",
              );
            };
            context.fillText = (text, x, y, w) => {
              check(text.endsWith("2026-12-26"), "Local midnight");
              check(
                x >= 0 && x + w <= width + 0.001 && y >= min && y <= max,
                "Caption overflow",
              );
              cases++;
            };
            brand.drawBrandWatermark(
              context,
              { x: 0, y: 0, width, height },
              {
                ...kit,
                text: "Long ".repeat(12),
                position,
                showDateStamp: true,
              },
              image,
              { width, height: height + bottom },
              "linen",
            );
          }
        }
      }
      check(
        formatFilename("{date}", { project: "", original: "" }, "jpg") ===
          "2026-12-26.jpg",
        "File date",
      );
      const c = make(800, 600),
        paint = c.getContext("2d");
      paint.fillStyle = "#338855";
      paint.fillRect(0, 0, 800, 600);
      const file = new File(
        [await new Promise((resolve) => c.toBlob(resolve))],
        "test.png",
        { type: "image/png" },
      );
      const settings = {
        recipe: {
          name: "Identity",
          schemaVersion: 1,
          adjustments: { exposure: 0 },
        },
        intensity: 100,
        merge: true,
      };
      const run = async (options, report) =>
        processBatch(
          [{ name: "test", file }],
          settings,
          Infinity,
          new AbortController().signal,
          report,
          options,
        );
      const errors = [];
      const bad = await run(
        { brand: { ...kit, logoDataUrl: "data:image/png;base64,AAAA" } },
        (r) => errors.push(r.error),
      );
      check(!bad && errors[0].includes("logo"), "Invalid logo feedback");
      const bitmap = await createImageBitmap(file);
      const full = render(bitmap, initialEdit(), Infinity),
        thumb = render(bitmap, initialEdit(), 200);
      const styles = [
        "none",
        "border-4",
        "border-8",
        "polaroid-4x5",
        "marketplace-1x1",
        "social-4x5",
        "social-1x1",
        "social-9x16",
        "story-blur-9x16",
      ];
      for (const frameStyle of styles) {
        const options = {
          frameStyle,
          matteColor: "linen",
          brand: {
            ...kit,
            text: "Beti",
            position: "margin-bottom",
            showDateStamp: true,
          },
        };
        const archive = await run(options, (r) => check(!r.error, r.error));
        const [bytes] = Object.values(
          unzipSync(new Uint8Array(await archive.arrayBuffer())),
        );
        const out = brand.composeExportCanvas(full, {
          ...options,
          logoImage: logo,
        });
        const jpeg = await new Promise((resolve) =>
          out.toBlob(resolve, "image/jpeg", 0.92),
        );
        const expected = new Uint8Array(await jpeg.arrayBuffer());
        check(
          bytes.length === expected.length &&
            bytes.every((n, i) => n === expected[i]),
          "Batch mismatch " + frameStyle,
        );
        const small = brand.composeExportCanvas(thumb, {
          ...options,
          logoImage: logo,
          targetSize: { width: 800, height: 600 },
        });
        check(
          Math.abs(out.width / 4 - small.width) <= 0.5 &&
            Math.abs(out.height / 4 - small.height) <= 0.5,
          "Preview aspect",
        );
        const layout = brand.computeFramedDimensions(800, 600, frameStyle);
        for (const canvas of [small, out]) {
          const ctx = canvas.getContext("2d");
          const center = ctx.getImageData(
            canvas.width >> 1,
            canvas.height >> 1,
            1,
            1,
          ).data;
          check(center[1] === 136, "Source alignment");
          if (frameStyle.startsWith("border")) {
            check(ctx.getImageData(0, 0, 1, 1).data[0] === 244, "Matte");
            const row = ctx.getImageData(
              0,
              canvas.height >> 1,
              canvas.width,
              1,
            ).data;
            const start = row.findIndex((v, i) => i % 4 === 0 && v < 140) / 4;
            check(
              Math.abs(start - (layout.drawX * canvas.width) / out.width) <= 1,
              "Border thickness",
            );
          }
        }
      }
      return {
        cases,
        styles: styles.length,
        date: brand.localDate(),
        alpha: alpha(40),
      };
    });
    console.log("Watermark layout and identical single/batch JPEGs", results);
    expect(results.cases).toBe(48);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
