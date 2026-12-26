import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { execFileSync } from "node:child_process";

// Load the reviewed engine alongside this checkout without changing either.
const reference = execFileSync(
  "git",
  ["show", "1902fb79cdbaf567d7a4524b86643a2eadbb3230:src/engine.ts"],
  { encoding: "utf8" },
);
const server = await createServer({
  server: { host: "127.0.0.1" },
  plugins: [
    {
      name: "reference-engine",
      resolveId(id) {
        if (id === "/src/reference.ts")
          return this.environment.config.root + "/src/reference.ts";
      },
      load(id) {
        if (id.endsWith("/src/reference.ts")) return reference;
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const results = await page.evaluate(async () => {
    const old = await import("/src/reference.ts"),
      engine = await import("/src/engine.ts");
    const { createRenderClient } = await import("/src/renderClient.ts");
    const { curveKeys, hslKeys } = await import("/src/color.ts");
    const { parseCubeLut } = await import("/src/lut.ts");
    const client = createRenderClient();
    const ctx = new OffscreenCanvas(360, 240).getContext("2d"),
      data = ctx.createImageData(360, 240);
    for (let i = 0; i < data.data.length; i += 4) {
      const x = (i / 4) % 360,
        y = Math.floor(i / 1440);
      data.data.set(
        y < 80
          ? [x, 255 - x, 190, x % 7 ? 255 : 0]
          : y < 160
            ? [(x % 2) * 255, 0, 255, 128]
            : x < 180
              ? [8, 10, 6, 255]
              : [250, 245, 238, 255],
        i,
      );
    }
    ctx.putImageData(data, 0, 0);
    const images = [
      await createImageBitmap(ctx.canvas),
      await createImageBitmap(
        await (await fetch("/sample/landscape.jpg")).blob(),
        { resizeWidth: 360, resizeHeight: 240 },
      ),
    ];
    const edit = old.initialEdit();
    const basic = {
      exposure: 0.4,
      contrast: 15,
      highlights: -20,
      shadows: 25,
      temperature: 12,
      tint: -6,
      saturation: 9,
      vibrance: 18,
    };
    const advanced = {
      [curveKeys[2]]: 10,
      [hslKeys[0]]: 25,
      sharpening: 32,
      clarity: 20,
      texture: 15,
      dehaze: 8,
      grain: 24,
      vignette: 15,
    };
    const full = {
      ...edit,
      adjustments: { ...edit.adjustments, ...basic, ...advanced },
      perspective: { vertical: 4, horizontal: 2, distortion: 3 },
      rotation: 90,
      frame: { ...edit.frame, width: 85 },
      retouch: [
        {
          mode: "clone",
          id: "1",
          targetX: 0.4,
          targetY: 0.4,
          sourceX: 0.6,
          sourceY: 0.6,
          radiusPct: 12,
          feather: 30,
          opacity: 75,
        },
      ],
      denoise: { luminance: 30, color: 10, detail: 50 },
      lut: {
        enabled: true,
        intensity: 55,
        lut: parseCubeLut("LUT_3D_SIZE 2\n" + "0.2 0.3 0.5\n".repeat(8)),
      },
    };
    const results = [];
    const read = (c) =>
      c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (const image of images) {
      for (const state of [basic, advanced, { ...basic, ...advanced }, full]) {
        const e = state.frame
          ? state
          : { ...edit, adjustments: { ...edit.adjustments, ...state } };
        const expected = read(old.render(image, e, 360));
        const actual = read(
          await engine.renderPreview(
            client,
            image,
            e,
            360,
            false,
            () => {},
            () => {},
            -1,
          ),
        );
        const sync = read(engine.render(image, e, 360));
        results.push(
          actual.length === expected.length &&
            sync.length === expected.length &&
            expected.every((v, i) => v === actual[i] && v === sync[i]),
        );
      }
      image.close();
    }
    client.dispose();
    return results;
  });
  expect(results).toEqual(Array(8).fill(true));
  console.log("8 exact RGBA comparisons with Phase 09B");
} finally {
  await browser.close();
  await server.close();
}
