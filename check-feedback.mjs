import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    serviceWorkers: "block",
  });
  await p.addInitScript(() => {
    window.paints = [];
    const proto = CanvasRenderingContext2D.prototype,
      draw = proto.drawImage;
    proto.drawImage = function (...args) {
      draw.apply(this, args);
      if (this.canvas.matches(".stage canvas"))
        window.paints.push([this.canvas.height, performance.now()]);
    };
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p
    .locator("input[accept^=image]")
    .setInputFiles("public/sample/landscape.jpg");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Color");
  await click("Effects");
  await p.getByLabel("Clarity value").fill("35");
  await p.getByLabel("Clarity value").blur();
  await click("Light");
  const slider = p.locator(".inspector input[type=range]").first();
  await slider.scrollIntoViewIfNeeded();
  const r = await slider.boundingBox();
  const move = (v) => p.mouse.move(r.x + r.width * v, r.y + r.height / 2);
  await p.waitForTimeout(1300);
  const results = {};
  for (const [name, steps, delay] of [
    ["slow", 7, 250],
    ["normal", 12, 60],
    ["rapid", 12, 0],
    ["continuous", 115, 10],
  ]) {
    await move(0.25);
    await p.mouse.down();
    const t = await p.evaluate(() => {
      window.paints = [];
      return performance.now();
    });
    for (let i = 0; i < steps; i++) {
      await move(0.25 + ((i + 1) * 0.5) / steps);
      if (delay) await p.waitForTimeout(delay);
    }
    const mid = await p.evaluate(() => [
      performance.now(),
      window.paints.length,
    ]);
    await p.waitForFunction(() => window.paints.at(-1)?.[0] === 720);
    await p.waitForTimeout(500);
    const hold = await p.evaluate(() => [
      performance.now(),
      window.paints.length,
    ]);
    await p.mouse.up();
    await p.waitForFunction(() => window.paints.at(-1)?.[0] === 1200);
    const settled = await p.evaluate(() => [
      performance.now(),
      window.paints.length,
    ]);
    await p.waitForTimeout(700);
    expect(await p.evaluate(() => window.paints.length)).toBe(settled[1]);
    results[name] = mid[1];
    console.log(
      name,
      "ms",
      Math.round(mid[0] - t),
      "during",
      mid[1],
      "through hold",
      hold[1],
      "settled ms",
      Math.round(settled[0] - hold[0]),
    );
  }
  const exposure = await p.getByLabel("Exposure value").inputValue();
  await p.evaluate(() => {
    window.paints = [];
  });
  await p.getByLabel("Contrast value").fill("18");
  await p.getByLabel("Contrast value").blur();
  await expect(p.getByLabel("Exposure value")).toHaveValue(exposure);
  await expect(p.getByLabel("Contrast value")).toHaveValue("18");
  expect(results.continuous).toBeGreaterThan(1);
  await expect(p.locator(".editor-name span")).toHaveText("Saved locally");
  const pixels = () =>
    p.locator(".stage canvas").evaluate((c) => c.toDataURL());
  await p.waitForFunction(() => window.paints.at(-1)?.[0] === 1200);
  const finalFrame = await pixels();
  await p.reload();
  await expect(p.getByLabel("Exposure value")).toHaveValue(exposure);
  await expect(p.getByLabel("Contrast value")).toHaveValue("18");
  await p.waitForFunction(() => window.paints.at(-1)?.[0] === 1200);
  expect((await pixels()) === finalFrame).toBe(true);
  console.log("Settled pixels match reload", exposure, 18);
} finally {
  await browser.close();
  server.httpServer.close();
}
