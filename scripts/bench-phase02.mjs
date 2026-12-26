import { chromium } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5320, open: false },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.goto(server.resolvedUrls.local[0]);

  const results = await page.evaluate(async () => {
    const { initialEdit, render } = await import("/src/engine.ts");
    const edit = initialEdit();
    edit.adjustments = {
      ...edit.adjustments,
      exposure: 0.45,
      contrast: 18,
      highlights: -25,
      shadows: 30,
      whites: 10,
      blacks: -12,
      temperature: 14,
      tint: -6,
      vibrance: 22,
      saturation: 8,
      sharpening: 25,
      clarity: 15,
      vignette: -18,
    };

    const maskedEdit = {
      ...edit,
      masks: [
        {
          id: "bench-mask",
          name: "Center radial",
          inverted: false,
          hidden: false,
          feather: 50,
          strokes: [
            {
              mode: "paint",
              size: 20,
              feather: 60,
              opacity: 100,
              points: [
                { x: 0.3, y: 0.3 },
                { x: 0.5, y: 0.5 },
                { x: 0.7, y: 0.7 },
              ],
            },
          ],
          adjustments: { ...edit.adjustments, exposure: 0.8, warmth: 0 },
        },
      ],
    };

    async function makeBitmap(w, h) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#3a5a7c");
      grad.addColorStop(0.5, "#d8c3a5");
      grad.addColorStop(1, "#2a2d34");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      return await createImageBitmap(c);
    }

    const sizes = [
      { label: "1080p", w: 1920, h: 1080 },
      { label: "4K", w: 3840, h: 2160 },
      { label: "12 MP", w: 4000, h: 3000 },
      { label: "24 MP", w: 6000, h: 4000 },
    ];

    const rows = [];
    for (const s of sizes) {
      const bmp = await makeBitmap(s.w, s.h);
      // Warmup
      render(bmp, edit, 720);

      const tPreview720Start = performance.now();
      render(bmp, edit, 720);
      const preview720Ms = performance.now() - tPreview720Start;

      const tPreview1400Start = performance.now();
      render(bmp, edit, 1400);
      const preview1400Ms = performance.now() - tPreview1400Start;

      const tFullStart = performance.now();
      const fullCanvas = render(bmp, edit, 10000);
      const fullRenderMs = performance.now() - tFullStart;

      const tEncodeStart = performance.now();
      const blob = await new Promise((r) =>
        fullCanvas.toBlob(r, "image/jpeg", 0.92),
      );
      const encodeMs = performance.now() - tEncodeStart;

      const tMaskStart = performance.now();
      render(bmp, maskedEdit, 1400);
      const mask1400Ms = performance.now() - tMaskStart;

      bmp.close();
      rows.push({
        label: s.label,
        dimensions: `${s.w}x${s.h}`,
        preview720Ms: Number(preview720Ms.toFixed(1)),
        preview1400Ms: Number(preview1400Ms.toFixed(1)),
        fullRenderMs: Number(fullRenderMs.toFixed(1)),
        encodeMs: Number(encodeMs.toFixed(1)),
        mask1400Ms: Number(mask1400Ms.toFixed(1)),
        exportKB: blob ? Math.round(blob.size / 1024) : 0,
      });
    }

    // 10-step slider burst at 12 MP source
    const burstBmp = await makeBitmap(4000, 3000);
    const tBurst1400 = performance.now();
    for (let i = 0; i < 10; i++) {
      render(
        burstBmp,
        { ...edit, adjustments: { ...edit.adjustments, exposure: i * 0.1 } },
        1400,
      );
    }
    const burst1400Ms = performance.now() - tBurst1400;

    const tBurst720 = performance.now();
    for (let i = 0; i < 10; i++) {
      render(
        burstBmp,
        { ...edit, adjustments: { ...edit.adjustments, exposure: i * 0.1 } },
        720,
      );
    }
    const burst720Ms = performance.now() - tBurst720;
    burstBmp.close();

    return {
      userAgent: navigator.userAgent,
      rows,
      burst1400Ms: Number(burst1400Ms.toFixed(1)),
      burst720Ms: Number(burst720Ms.toFixed(1)),
    };
  });

  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  await server.close();
}
