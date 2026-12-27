import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5190, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const version of [1, 2]) {
      const page = await browser.newPage();
      const url = server.resolvedUrls.local[0];
      await page.route("**/migration-test", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: "<!doctype html><title>Migration</title>",
        }),
      );
      await page.goto(url + "migration-test");
      const id = "a".repeat(32);
      const before = await page.evaluate(
        async ({ version, id }) => {
          const source = await (await fetch("/sample/landscape.jpg")).blob();
          const { initialEdit } = await import("/src/engine.ts");
          const edit = initialEdit();
          edit.adjustments.exposure = 0.5;
          const db = await new Promise((resolve, reject) => {
            const open = indexedDB.open("BetiStudio", version * 10);
            open.onupgradeneeded = () => {
              const db = open.result;
              db.createObjectStore("projects", { keyPath: "id" }).createIndex(
                "updated",
                "updated",
              );
              db.createObjectStore("originals", { keyPath: "id" });
              if (version === 2)
                for (const k of ["looks", "stars"])
                  db.createObjectStore(k, { keyPath: "id" });
            };
            open.onsuccess = () => resolve(open.result);
            open.onerror = () => reject(open.error);
          });
          const tx = db.transaction(
            Array.from(db.objectStoreNames),
            "readwrite",
          );
          tx.objectStore("projects").put({
            id,
            version: 1,
            name: "Migration sample",
            edit,
            revision: 4,
            updated: 100,
            sample: false,
            thumbnail: "",
          });
          tx.objectStore("originals").put({ id, source });
          if (version === 2) {
            tx.objectStore("looks").put({
              id: "legacy",
              name: "Legacy",
              category: "Custom",
              schemaVersion: 1,
              adjustments: { contrast: 7 },
            });
            tx.objectStore("stars").put({ id: "legacy" });
          }
          await new Promise((resolve, reject) => {
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
          });
          db.close();
          return source.size;
        },
        { version, id },
      );
      await page.goto(url + "#project=" + id);
      await expect(page.getByLabel("Project name")).toHaveValue(
        "Migration sample",
        { timeout: 20000 },
      );
      await expect(page.getByLabel("Exposure value")).toHaveValue("0.5");
      const after = await page.evaluate(async (id) => {
        const { db, reopen, looks, stars } = await import("/src/projects.ts");
        const { source, project } = await reopen(id);
        const original = new Uint8Array(
          await (await fetch("/sample/landscape.jpg")).arrayBuffer(),
        );
        const saved = new Uint8Array(await source.arrayBuffer());
        return [
          db.verno,
          source.size,
          original.every((v, i) => v === saved[i]),
          project.revision,
          (await looks.get("legacy"))?.adjustments.contrast ?? 0,
          await stars.count(),
        ];
      }, id);
      expect(after).toEqual([
        3,
        before,
        true,
        4,
        version === 2 ? 7 : 0,
        version === 2 ? 1 : 0,
      ]);
      console.log("IndexedDB v" + version + " to v3 passed", after);
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
