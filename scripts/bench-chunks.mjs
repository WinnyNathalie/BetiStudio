import { chromium } from "@playwright/test";
import { preview } from "vite";
import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const files = (await readdir("dist/assets")).filter((n) => n.endsWith(".js"));
for (const name of files) {
  const bytes = await readFile("dist/assets/" + name);
  console.log(name, bytes.length, gzipSync(bytes).length);
}
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (let i = 0; i < 4; i++) {
    const page = await browser.newPage({ serviceWorkers: "block" });
    await page.goto(server.resolvedUrls.local[0]);
    await page
      .getByRole("button", { name: "Batch edit", exact: true })
      .waitFor();
    console.log(
      "batch",
      await page.evaluate(async () => {
        const start = performance.now();
        Array.from(document.querySelectorAll("button"))
          .find((b) => b.textContent.trim() === "Batch edit")
          .click();
        while (!document.querySelector("dialog.batch[open]"))
          await new Promise(requestAnimationFrame);
        return performance.now() - start;
      }),
    );
    const worker = files.find((n) => n.startsWith("renderWorker"));
    if (i === 0 && worker) {
      console.log(
        "worker [handler, remainder]",
        await page.evaluate(async (name) => {
          const url = new URL("/assets/" + name, location.href);
          const source = await (await fetch(url)).text();
          const wrapped = URL.createObjectURL(
            new Blob(
              [
                source,
                "\n;{const run=self.onmessage; self.onmessage=e=>{const start=performance.now();run(e);postMessage(performance.now()-start)}}",
              ],
              { type: "text/javascript" },
            ),
          );
          const w = new Worker(wrapped);
          const rows = [];
          for (let i = 0; i < 6; i++) {
            const buffer = new ArrayBuffer(720 * 540 * 4);
            new Uint8Array(buffer).fill(100);
            const plan = {
              adjustments: {
                exposure: 0.45,
                contrast: 18,
                clarity: 35,
                brightness: 0,
                temperature: 0,
                tint: 0,
                highlights: 0,
                shadows: 0,
                whites: 0,
                blacks: 0,
                vibrance: 0,
                saturation: 0,
                sharpening: 0,
              },
            };
            const start = performance.now();
            const elapsed = await new Promise((resolve, reject) => {
              w.onerror = reject;
              w.onmessage = (e) => {
                if (typeof e.data === "number") resolve(e.data);
              };
              w.postMessage({ id: i, width: 720, plan, buffer }, [buffer]);
            });
            rows.push([elapsed, performance.now() - start - elapsed]);
          }
          w.terminate();
          URL.revokeObjectURL(wrapped);
          return rows;
        }, worker),
      );
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
