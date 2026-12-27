// Exercise the storage operations used by autosave, excluding UI and rendering.
// --parent compares the same workload against the three changed persistence
// modules from PR #8 without switching branches or touching working files.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import process from "node:process";
import { createServer } from "vite";

const base = "de990d0a65acdbc0ebfa6599a9352dc3009f2c3e";
const parent = process.argv.includes("--parent");
const server = await createServer({
  server: { host: "127.0.0.1" },
  plugins: parent
    ? [
        {
          name: "review-baseline",
          enforce: "pre",
          load(id) {
            const path = id.match(
              /src\/(projects|editCodec|recovery)\.ts$/,
            )?.[0];
            if (path)
              return execFileSync("git", ["show", base + ":" + path], {
                encoding: "utf8",
              });
          },
        },
      ]
    : [],
});
try {
  await server.listen();
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.route("**/fixture", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(server.resolvedUrls.local[0] + "fixture");
    for (const size of [0, 33]) {
      const result = await page.evaluate(
        async ({ size, parent }) => {
          const p = await import("/src/projects.ts");
          const r = await import("/src/recovery.ts");
          const s = await p.prepare(
            await (await fetch("/icon-192.png")).blob(),
            "Bench",
            false,
          );
          if (size)
            s.project.edit.lut = {
              enabled: true,
              intensity: 100,
              lut: {
                title: "Synthetic",
                size,
                domainMin: [0, 0, 0],
                domainMax: [1, 1, 1],
                table: new Float32Array(3 * size ** 3),
              },
            };
          let saved = await p.save(s, s.project);
          if ("editRevision" in saved === parent)
            throw Error("Unexpected persistence version");
          const run = async (mode) => {
            const times = [];
            for (let i = 0; i < 24; i++) {
              const edit = structuredClone(saved.edit);
              if (mode !== "rename")
                edit.adjustments.exposure =
                  mode === "lookup" ? 0.5 : (i % 2) + 0.1;
              const name = mode === "rename" ? "Bench " + i : saved.name;
              const draft = {
                projectId: saved.id,
                sessionId: "measure",
                revision: saved.revision,
                generation: saved.generation,
                updatedAt: saved.updated + 1,
                name,
                edit,
                ...(parent ? {} : { baseName: saved.name }),
              };
              if (mode === "lookup") r.saveRecoveryDraft(draft);
              const start = performance.now();
              if (mode === "lookup") {
                if (!r.loadRecoveryDraft(saved.id, saved))
                  throw Error("Missing draft");
              } else {
                r.saveRecoveryDraft(draft);
                saved = await p.save(s, { ...saved, name, edit });
                if (
                  !localStorage.getItem(
                    "beti:recovery:" + saved.id + ":measure",
                  )
                )
                  throw Error("Draft write failed");
              }
              r.clearRecoveryDraft(saved.id, "measure");
              if (i >= 3) times.push(performance.now() - start);
            }
            return +times.sort((a, b) => a - b)[10].toFixed(2);
          };
          return {
            edit: await run("edit"),
            rename: await run("rename"),
            lookup: await run("lookup"),
          };
        },
        { size, parent },
      );
      console.log(parent ? "09F" : "current", "LUT", size, "median ms", result);
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
