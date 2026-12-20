import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import { unzipSync } from "fflate";

const server = await preview({
  preview: { host: "127.0.0.1", port: 5197, open: false },
});
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(15000);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("dialog");
    const files = page.getByLabel("Batch files");
    const jpg = "public/sample/landscape.jpg";
    const png = "public/icon-192.png";
    await page.goto(server.resolvedUrls.local[0]);
    await expect(page.getByText("Ready offline")).toBeVisible({
      timeout: 15000,
    });
    await page.context().setOffline(true);
    await page.reload();
    await button("Batch edit").click();
    await files.setInputFiles([jpg, png]);
    await dialog.getByRole("button", { name: "Edit Recipe" }).click();
    await page.getByLabel("Batch recipe").fill("Exposure: 8");
    await expect(button("Save projects (2)")).toBeDisabled();
    await page.getByLabel("Batch recipe").fill("Exposure: +0.50\nContrast: +8");
    await button("2. icon-192").click();
    const pixels = () =>
      dialog.locator("canvas").evaluate((c) => c.toDataURL().length);
    await expect.poll(pixels).toBeGreaterThan(2000);
    const after = await pixels();
    await button("Show before").click();
    await expect.poll(pixels).not.toBe(after);
    await button("Save projects (2)").click();
    await expect(dialog.getByRole("status")).toContainText("2 saved", {
      timeout: 30000,
    });
    await button("View projects").click();
    await expect(page.locator(".open-project")).toHaveCount(2);
    await page.reload();
    for (const name of ["icon-192", "landscape"]) {
      await page.locator(".open-project").filter({ hasText: name }).click();
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.5");
      await expect(page.getByLabel("Contrast value")).toHaveValue("8");
      await button("Back to Home").click();
    }
    await page.setViewportSize({ width: 375, height: 740 });
    await button("Batch edit").click();
    await dialog.getByText("Choose saved projects").click();
    await dialog.getByLabel("landscape - Edit").check();
    await files.setInputFiles([
      {
        name: "broken.jpg",
        mimeType: "image/jpeg",
        buffer: Buffer.from("invalid"),
      },
      { name: "icon.png", mimeType: "image/png", buffer: await readFile(png) },
    ]);
    await dialog
      .getByRole("combobox", { name: "Preset" })
      .selectOption("built-Natural Daylight");
    await dialog.getByLabel("Intensity", { exact: false }).fill("50");
    await dialog.getByLabel("Output").selectOption("zip");
    await dialog.getByLabel("Maximum long edge").selectOption("1080");
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
    await button("Create ZIP (3)").click();
    await expect(dialog.getByRole("status")).toContainText(
      "2 encoded · 1 failed",
      { timeout: 30000 },
    );
    const pending = page.waitForEvent("download");
    await button("Download ZIP").click();
    const output = unzipSync(await readFile(await (await pending).path()));
    expect(Object.keys(output)).toEqual([
      "001-landscape - Edit.jpg",
      "003-icon.jpg",
    ]);
    for (const [i, data] of Object.values(output).entries()) {
      const edge = await page.evaluate(async (bytes) => {
        const image = await createImageBitmap(
          new Blob([Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))]),
        );
        return Math.max(image.width, image.height);
      }, Buffer.from(data).toString("base64"));
      expect(edge).toBe(i === 0 ? 1080 : 192);
    }
    await button("Review remaining photos").click();
    await expect(button("Create ZIP (1)")).toBeVisible();
    await button("Close batch").click();
    await expect(page.locator(".open-project")).toHaveCount(2);
    expect(errors).toEqual([]);
    console.log(
      "Offline batch recipe, preview, project copies, preset ZIP, mobile layout and recovery passed",
    );
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
