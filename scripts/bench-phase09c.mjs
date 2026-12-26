import { chromium } from "@playwright/test";
import { createServer, preview } from "vite";
import process from "node:process";
import os from "node:os";
const browser = await chromium.launch({ channel: "chrome" });
console.log(browser.version(), os.release(), os.cpus()[0].model, os.totalmem());
const server = await preview({ preview: { host: "127.0.0.1" } });
try {
  for (let i = 0; i < 4; i++) {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: "block",
    });
    await p.addInitScript(() => {
      window.marks = [];
      new PerformanceObserver((l) =>
        window.tasks.push(...l.getEntries().map((e) => e.duration)),
      ).observe({ type: "longtask" });
      window.tasks = [];
      const proto = CanvasRenderingContext2D.prototype,
        draw = proto.drawImage;
      proto.drawImage = function (...a) {
        draw.apply(this, a);
        if (this.canvas.matches(".stage canvas"))
          window.marks.push([this.canvas.width, performance.now()]);
      };
    });
    await p.goto(server.resolvedUrls.local[0]);
    const input = p.locator("input[accept^=image]").first();
    await input.waitFor({ state: "attached" });
    const stats = await p.evaluate(() => [
      performance.now(),
      performance
        .getEntriesByType("resource")
        .filter((e) => e.name.endsWith(".js"))
        .map((e) => e.transferSize),
    ]);
    await input.setInputFiles("public/sample/landscape.jpg");
    await p.waitForFunction(() => window.marks.length);
    if (process.argv.includes("--heavy")) {
      await p.getByRole("button", { name: "Color", exact: true }).click();
      await p.getByRole("button", { name: "Effects", exact: true }).click();
      await p.getByLabel("Clarity value").fill("35");
      await p.getByLabel("Clarity value").blur();
      await p.waitForTimeout(1800);
      await p.getByRole("button", { name: "Light", exact: true }).click();
    }
    const slider = p.locator(".inspector input[type=range]").first();
    await slider.scrollIntoViewIfNeeded();
    const r = await slider.boundingBox();
    await p.waitForTimeout(800);
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    const start = await p.evaluate(() => {
      window.tasks = [];
      return performance.now();
    });
    await p.mouse.down();
    await p.mouse.move(r.x + r.width * 0.72, r.y + r.height / 2, { steps: 10 });
    const end = await p.evaluate(() => performance.now());
    await p.mouse.up();
    await p.waitForFunction(
      (t) => window.marks.some(([w, v]) => w > 720 && v > t),
      end,
    );
    await p.waitForTimeout(700);
    console.log(
      "UI",
      JSON.stringify(
        await p.evaluate(
          ([stats, start, end]) => [
            ...stats,
            window.marks[0][1] - stats[0],
            end - start,
            window.marks.at(-1)[1] - end,
            window.tasks.reduce((s, v) => s + v - 50, 0),
            window.tasks.length,
            window.marks.filter(([w]) => w === 480).length,
          ],
          [stats, start, end],
        ),
      ),
    );
    await p.close();
  }
} finally {
  server.httpServer.close();
}
if (!process.argv.includes("--ui")) {
  const dev = await createServer({ server: { host: "127.0.0.1" } });
  await dev.listen();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(dev.resolvedUrls.local[0]);
    p.on("console", (m) => {
      if (m.text().startsWith("bench")) console.log(m.text());
    });
    await p.evaluate(async () => {
      const engine = await import("/src/engine.ts"),
        { parseCubeLut } = await import("/src/lut.ts");
      const client = engine.renderPreview
        ? (await import("/src/renderClient.ts")).createRenderClient()
        : null;
      const photo = await createImageBitmap(
        await (await fetch("/sample/landscape.jpg")).blob(),
      );
      const edit = engine.initialEdit(),
        a = edit.adjustments;
      const tone = { ...a, exposure: 0.45, contrast: 18 },
        color = {
          ...tone,
          temperature: 14,
          tint: -6,
          shadows: 30,
          highlights: -25,
          vibrance: 22,
          saturation: 8,
        },
        detail = { ...color, clarity: 15, sharpening: 25, vignette: -18 };
      const heavy = {
        ...edit,
        adjustments: detail,
        denoise: { luminance: 20, color: 10, detail: 50 },
        lut: {
          enabled: true,
          intensity: 60,
          lut: parseCubeLut("LUT_3D_SIZE 2\n" + "0.1 0.2 0.3\n".repeat(8)),
        },
      };
      for (const [width, height] of [
        [1600, 1200],
        [1920, 1080],
        [4000, 3000],
        [6000, 4000],
      ]) {
        const image = await createImageBitmap(photo, {
          resizeWidth: width,
          resizeHeight: height,
        });
        for (const [state, limit] of [
          [edit, 1200],
          [{ ...edit, adjustments: tone }, 720],
          [{ ...edit, adjustments: color }, 720],
          [{ ...edit, adjustments: detail }, 720],
          [heavy, 720],
          [heavy, 1200],
          [{ ...edit, adjustments: tone }, Infinity],
          [{ ...edit, adjustments: tone }, 10000],
        ]) {
          const times = [];
          for (let i = 0; i < 4; i++) {
            const t = performance.now();
            const c =
              client && limit !== 10000
                ? await engine.renderPreview(
                    client,
                    image,
                    state,
                    limit,
                    false,
                    () => {},
                    () => {},
                    -1,
                  )
                : engine.render(
                    image,
                    state,
                    limit,
                    false,
                    false,
                    limit === 10000 ? undefined : () => {},
                  );
            if (limit === 10000)
              await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
            times.push(Math.round(performance.now() - t));
            c.width = 0;
          }
          console.log("bench", width, limit, JSON.stringify(times));
        }
        image.close();
      }
      client?.dispose();
    });
  } finally {
    await dev.close();
  }
}
await browser.close();
