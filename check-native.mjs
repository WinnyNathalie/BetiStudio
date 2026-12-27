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
    for (const dpr of [1, 1.25, 1.5, 2]) {
      const page = await browser.newPage({
        viewport: { width: 1366, height: 800 },
        deviceScaleFactor: dpr,
      });
      await page.goto(url);
      const canvas = page.locator(".stage canvas");
      const button = (name) => page.getByRole("button", { name, exact: true });
      const measure = () =>
        canvas.evaluate((c) => {
          const box = c.getBoundingClientRect();
          return [
            c.width,
            c.height,
            box.width,
            box.height,
            devicePixelRatio,
            box.x,
            box.y,
          ];
        });
      for (const [width, height, rotation = 0, percent = 100] of [
        [800, 600],
        [1600, 1200],
        [1920, 1080],
        [4000, 3000],
        [6000, 4000],
        [600, 800],
        [1600, 1200, 90, 75],
      ]) {
        const id = await page.evaluate(
          async ({ width, height, rotation, percent }) => {
            const p = await import("/src/projects.ts");
            const c = document.createElement("canvas");
            c.width = width;
            c.height = height;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#507080";
            ctx.fillRect(0, 0, width, height);
            const s = await p.prepare(
              await new Promise((resolve) => c.toBlob(resolve)),
              "zoom",
              false,
            );
            c.width = 0;
            s.project.edit.rotation = rotation;
            s.project.edit.frame.width = percent;
            if (rotation)
              s.project.edit.perspective = {
                vertical: 8,
                horizontal: 0,
                distortion: 0,
              };
            return (await p.save(s, s.project)).id;
          },
          { width, height, rotation, percent },
        );
        await page.goto(url + "?case=" + id + "#project=" + id);
        await expect(button("Export photo")).toBeEnabled({ timeout: 30000 });
        const target = [
          rotation ? height : width,
          rotation ? width : height,
        ].map((n) => (n * percent) / 100);
        const fit = async () =>
          canvas.evaluate((c) => {
            const s = c.parentElement.getBoundingClientRect(),
              box = c.getBoundingClientRect();
            return (
              box.width <= s.width &&
              box.height <= s.height &&
              c.width <= 1200 &&
              c.width !== 300
            );
          });
        await expect.poll(fit).toBeTruthy();
        const indicator = page.locator(".zoom span");
        const checkScale = async () => {
          const m = await measure();
          await expect(indicator).toHaveText(Math.round(m[2] * dpr * 100 / target[0]) + "%");
        };
        await checkScale();
        await button("Zoom in").click();
        await checkScale();
        await button("Zoom out").click();
        await checkScale();
        await button("1:1").click();
        const verify = async () => {
          await expect
            .poll(async () => (await measure()).slice(0, 2), { timeout: 40000 })
            .toEqual(target);
          const m = await measure();
          await expect(indicator).toHaveText("100%");
          expect(m[4]).toBe(dpr);
          for (const i of [0, 1])
            expect(Math.abs(m[i + 2] * m[4] - target[i])).toBeLessThan(0.05);
          return m;
        };
        const m = await verify();
        console.log(
          width,
          height,
          rotation,
          dpr,
          m.slice(0, 4).join("x"),
          (m[2] * dpr) / m[0],
          (m[3] * dpr) / m[1],
        );
        if (width === 4000) {
          await page.setViewportSize({ width: 1024, height: 720 });
          await verify();
          const stage = await page.locator(".stage").boundingBox();
          const x = stage.x + stage.width / 2,
            y = stage.y + stage.height / 2;
          const before = await measure();
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + 55, y + 40, { steps: 4 });
          await page.mouse.up();
          await expect
            .poll(async () => (await measure())[5])
            .toBeGreaterThan(before[5] + 40);
          await verify();
          await page.setViewportSize({ width: 1366, height: 800 });
        }
        await button("Fit photo").click();
        await expect.poll(fit, { timeout: 20000 }).toBeTruthy();
        await checkScale();
        expect(
          await page.evaluate(
            async (id) =>
              (await (await import("/src/projects.ts")).projectsTable.get(id))
                .revision,
            id,
          ),
        ).toBe(1);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
