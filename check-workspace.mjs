import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5190, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    async function profile() {
      const page = await browser.newPage();
      await page.route("**/probe", (route) =>
        route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
      );
      await page.goto(server.resolvedUrls.local[0] + "probe");
      await page.evaluate(async () => {
        const p = await import("/src/projects.ts"),
          w = await import("/src/workspaceBackup.ts"),
          b = await import("/src/backup.ts"),
          e = await import("/src/engine.ts");
        const check = (x, msg) => {
          if (!x) throw Error(msg);
        };
        const url = (blob) =>
          new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.readAsDataURL(blob);
          });
        async function render(source, edit) {
          const image = await createImageBitmap(source);
          const png = e.render(image, edit, 192).toDataURL();
          image.close();
          return png;
        }
        window.test = { p, w, b, e, url, render, check };
      });
      return page;
    }
    const a = await profile(),
      fresh = await profile();
    const archive = await a.evaluate(async () => {
      const { p, w, b, e, url, render, check } = window.test;
      const { parseCubeLut } = await import("/src/lut.ts");
      const recovery = await import("/src/recovery.ts");
      const source = await (await fetch("/icon-192.png")).blob();
      const edit = {
        ...e.initialEdit(),
        denoise: { luminance: 10, color: 5, detail: 50 },
        perspective: { vertical: 10, horizontal: 0, distortion: 0 },
        lut: {
          lut: parseCubeLut("LUT_3D_SIZE 2\n" + "0.2 0.5 0.4\n".repeat(8)),
          intensity: 70,
          enabled: true,
        },
        retouch: [
          {
            id: "r",
            mode: "clone",
            targetX: 0.2,
            targetY: 0.4,
            sourceX: 0.3,
            sourceY: 0.1,
            radiusPct: 5,
            opacity: 80,
            feather: 30,
          },
        ],
      };
      const png = await render(source, edit);
      const s = await p.prepare(source, "Cafe", false, edit);
      const folder = await p.createFolder("Food");
      Object.assign(s.project, {
        folderId: folder.id,
        tags: ["warm"],
        favorite: true,
      });
      const { id } = await p.save(s, s.project);
      const saved = await p.reopen(id);
      const backup = await b.unpack(
        await b.pack(saved.source, "Cafe", saved.project.edit),
      );
      check(
        (await url(backup.source)) === (await url(source)) &&
          (await render(backup.source, backup.edit)) === png,
        "Single backup bytes or pixels",
      );
      const copy = await p.duplicateProject(id);
      await p.softDeleteProject(copy.id);
      const snapshot = await p.saveProjectSnapshot(saved.project, "Snapshot", edit),
        version = await p.saveProjectVersion(saved.project, edit, "Version");
      recovery.saveRecoveryDraft({
        ...saved.project,
        projectId: id,
        sessionId: "one",
        updatedAt: Date.now(),
      });
      for (const v of [
        saved.project,
        backup,
        copy,
        snapshot,
        version,
        recovery.loadRecoveryDraft(id),
      ]) {
        check(
          v.edit.lut.lut.table instanceof Float32Array &&
            JSON.stringify(v.edit.lut.lut.table) ===
              JSON.stringify(edit.lut.lut.table),
          "LUT mismatch",
        );
      }
      await p.looks.put({
        id: "one",
        schemaVersion: 1,
        name: "Old",
        category: "Custom",
        favorite: false,
        adjustments: { contrast: 1 },
      });
      await p.stars.put({ id: "one" });
      const kits = await import("/src/brandKits.ts"),
        tpl = await import("/src/productTemplates.ts"),
        short = await import("/src/shortcuts.ts"),
        prefs = await import("/src/prefs.ts");
      kits.saveBrandKits([
        kits.createBrandKitProfile("First"),
        {
          ...kits.createBrandKitProfile("Second"),
          isDefault: true,
          logoDataUrl: await url(source),
          palette: [{ id: "red", name: "Red", hex: "#FF0000" }],
        },
      ]);
      tpl.saveProductTemplates([
        { ...tpl.BUILTIN_PRODUCT_TEMPLATES[0], id: "custom", name: "Catalog" },
      ]);
      short.saveShortcuts({ ...short.DEFAULT_SHORTCUTS, help: "h" });
      prefs.savePrefs({
        ...prefs.defaultPrefs,
        stageTone: "dark",
        lastBackupGeneratedAt: 123,
      });
      const result = await w.buildWorkspaceArchive();
      check(
        result.status === "complete" && result.projectCount === 2,
        "Complete backup",
      );
      window.test.blob = result.blob;
      return {
        data: await url(result.blob),
        png,
        id,
        folder: folder.id,
        snapshot: snapshot.id,
        version: version.id,
        edit: JSON.parse(JSON.stringify(edit)),
        resources: Object.fromEntries(
          ["brand-kits", "brand-kit", "shortcuts", "product-templates"].map(
            (k) => [k, localStorage.getItem("beti:" + k)],
          ),
        ),
      };
    });
    const restored = await fresh.evaluate(
      async ({ data, id, png, folder, resources }) => {
        const { p, w, url, render, check } = window.test;
        const file = await (await fetch(data)).blob();
        const result = await w.restoreWorkspaceArchive(file);
        const { project, source } = await p.reopen(id);
        check(
          result.importedProjects === 2 &&
            project.folderId === folder &&
            project.favorite &&
            project.tags[0] === "warm" &&
            (await p.listDeletedProjects()).length === 1,
          "Metadata",
        );
        check(
          (await p.stars.get("one")) &&
            (await p.looks.get("one")).name === "Old",
          "Presets",
        );
        check(
          (await url(source)) ===
            (await url(await (await fetch("/icon-192.png")).blob())) &&
            (await render(source, project.edit)) === png,
          "Workspace pixels",
        );
        for (const row of [
          project,
          ...(await p.listProjectSnapshots(id)),
          ...(await p.listProjectVersions(id)),
        ])
          check(
            row.edit.lut.lut.table instanceof Float32Array,
            "Workspace LUT",
          );
        for (const [k, v] of Object.entries(resources))
          check(localStorage.getItem("beti:" + k) === v, k);
        const prefs = JSON.parse(localStorage.getItem("beti:prefs"));
        check(
          prefs.stageTone === "dark" && prefs.lastBackupGeneratedAt === null,
          "Device preference leaked",
        );
        return JSON.parse(JSON.stringify(project.edit));
      },
      archive,
    );
    expect(restored).toEqual(archive.edit);
    console.log(
      "Advanced backup, recovery, duplication, original bytes, rendered pixels and fresh-profile resources passed",
    );
    await a.evaluate(async ({ id, snapshot, version, folder }) => {
      const { p, w, blob, check } = window.test;
      const reject = async (fn) => {
        try {
          await fn();
        } catch (e) {
          return e;
        }
        throw Error("Expected rejection: " + fn);
      };
      await p.looks.update("one", { name: "New" });
      await p.snapshotsTable.update(snapshot, { name: "New" });
      await p.versionsTable.update(version, { label: "New" });
      await p.renameFolder(folder, "New");
      await p.stars.delete("one");
      const kits = JSON.parse(localStorage.getItem("beti:brand-kits"));
      kits[0].name = "New";
      kits.pop();
      kits[0].isDefault = true;
      localStorage.setItem("beti:brand-kits", JSON.stringify(kits));
      const kept = await w.restoreWorkspaceArchive(blob);
      check(
        kept.details.favorites.imported === 1 &&
          kept.details.snapshots.preserved === 1 &&
          kept.details.versions.preserved === 1 &&
          kept.details.brandKits.imported === 1 &&
          kept.details.brandKits.preserved === 1,
        "Counts",
      );
      const after = JSON.parse(localStorage.getItem("beti:brand-kits"));
      check(
        after[0].name === "New" &&
          after[0].isDefault &&
          !after[1].isDefault &&
          (await p.looks.get("one")).name === "New" &&
          (await p.snapshotsTable.get(snapshot)).name === "New" &&
          (await p.versionsTable.get(version)).label === "New" &&
          (await p.foldersTable.get(folder)).name === "New",
        "Preserve overwrote records",
      );
      const stale = await p.reopen(id);
      const options = { conflictMode: "replace", confirmedReplace: true };
      await reject(() =>
        w.restoreWorkspaceArchive(blob, { conflictMode: "replace" }),
      );
      const ctrl = new AbortController();
      await reject(() =>
        w.restoreWorkspaceArchive(blob, {
          ...options,
          signal: ctrl.signal,
          onProgress: (stage) => {
            if (stage === "Finishing restore") ctrl.abort();
          },
        }),
      );
      check(
        (await p.looks.get("one")).name === "New",
        "Cancelled transaction committed",
      );
      const orig = Storage.prototype.setItem;
      localStorage.removeItem("beti:shortcuts");
      Storage.prototype.setItem = function (k, v) {
        if (k === "beti:shortcuts")
          throw new DOMException("Injected quota", "QuotaExceededError");
        orig.call(this, k, v);
      };
      try {
        const failure = await reject(() =>
          w.restoreWorkspaceArchive(blob, options),
        );
        check(
          failure.name === "QuotaExceededError",
          "Wrong failure " + failure,
        );
      } finally {
        Storage.prototype.setItem = orig;
      }
      check(
        (await p.looks.get("one")).name === "New" &&
          JSON.parse(localStorage.getItem("beti:brand-kits"))[0].name === "New",
        "Quota rollback",
      );
      const replaced = await w.restoreWorkspaceArchive(blob, options);
      check(
        replaced.details.projects.replaced === 2 &&
          (await p.looks.get("one")).name === "Old",
        "Replace",
      );
      await reject(() => p.save(stale, stale.project));
      const timestamp = () =>
        JSON.parse(localStorage.getItem("beti:prefs")).lastBackupGeneratedAt;
      const before = timestamp();
      const original = await p.originalsTable.get(id);
      await p.originalsTable.put({
        id,
        source: await (await fetch("/sample/landscape.jpg")).blob(),
      });
      await p.snapshotsTable.delete(snapshot);
      const incompatible = await w.restoreWorkspaceArchive(blob);
      check(
        incompatible.details.snapshots.skipped === 1 &&
          !(await p.snapshotsTable.get(snapshot)),
        "History moved to a different original",
      );
      await reject(() => w.restoreWorkspaceArchive(blob, options));
      await p.originalsTable.put(original);
      const restoredChild = await w.restoreWorkspaceArchive(blob);
      check(
        restoredChild.details.snapshots.imported === 1,
        "Missing child not restored",
      );
      const other = (await p.listDeletedProjects())[0].id;
      await p.snapshotsTable.update(snapshot, { projectId: other });
      await reject(() => w.restoreWorkspaceArchive(blob, options));
      check(
        (await p.snapshotsTable.get(snapshot)).projectId === other,
        "Conflicting parent overwritten",
      );
      await p.snapshotsTable.update(snapshot, { projectId: id });
      const { assemble, readZip, checksum } =
        await import("/src/workspaceZip.ts");
      const files = await readZip(blob, {});
      const entry = files.get("manifest.json");
      const manifest = JSON.parse(await entry.blob.text());
      manifest.versions[0].projectId = "missing";
      entry.blob = new Blob([JSON.stringify(manifest)]);
      entry.crc = await checksum(entry.blob, {}, "manifest");
      await reject(() =>
        w.restoreWorkspaceArchive(assemble([...files.values()]), options),
      );
      check(
        (await p.versionsTable.get(version)).projectId === id,
        "Orphan version imported",
      );
      const current = await p.reopen(id);
      await p.softDeleteProject(id);
      check(await p.removeProject(await p.projectsTable.get(id)), "Trash deletion failed");
      await w.restoreWorkspaceArchive(blob);
      const reused = await p.reopen(id);
      await reject(() =>
        p.save(current, {
          ...current.project,
          revision: reused.project.revision,
        }),
      );

      for (const source of [
        new Blob([], { type: "image/png" }),
        new Blob(["bad"], { type: "image/png" }),
        null,
      ]) {
        if (source) await p.originalsTable.put({ id, source });
        else await p.originalsTable.delete(id);
        check(
          (await reject(() => w.buildWorkspaceArchive())).message.includes(
            "Cafe",
          ),
          "No project name",
        );
      }
      await reject(() =>
        w.buildWorkspaceArchive({ approvePartial: () => false }),
      );
      const partial = await w.buildWorkspaceArchive({
        approvePartial: () => true,
      });
      check(
        partial.status === "partial" &&
          partial.projectCount === 1 &&
          (await w.parseWorkspaceArchive(partial.blob)).manifest.versions
            .length === 0,
        "Partial backup",
      );
      const stop = new AbortController();
      await reject(() =>
        w.buildWorkspaceArchive({
          signal: stop.signal,
          approvePartial: () => true,
          onProgress: (s) => {
            if (s.startsWith("Reading Cafe")) stop.abort();
          },
        }),
      );
      check(timestamp() === before, "Reminder changed");
    }, archive);
    console.log(
      "Preserve, replace, quota compensation, cancellation, partial backup and reminder passed",
    );
    const legacy = await profile();
    await legacy.evaluate(async () => {
      const { w, p, b, url, check } = window.test;
      const fixture = async (ext) =>
        (await fetch("/scripts/fixtures/phase08." + ext)).blob();
      const photo = await b.unpack(await fixture("beti"));
      const result = await w.restoreWorkspaceArchive(
        await fixture("betiworkspace"),
      );
      check(
        result.importedProjects === 1 &&
          (await url(photo.source)) ===
            (await url((await p.originalsTable.toArray())[0].source)),
        "Historical photos",
      );
    });
    console.log("Phase 08 binary and workspace archives passed");
    const bench = await profile();
    console.log(
      await bench.evaluate(async () => {
        const { p, w, check } = window.test;
        const source = await (await fetch("/sample/landscape.jpg")).blob();
        const { project } = await p.prepare(source, "Bench", false);
        const rows = Array.from({ length: 20 }, (_, i) => ({
          ...project,
          id: "bench" + i,
          revision: 1,
        }));
        await p.projectsTable.bulkAdd(rows);
        await p.originalsTable.bulkAdd(rows.map(({ id }) => ({ id, source })));
        const start = performance.now();
        const { blob } = await w.buildWorkspaceArchive();
        const built = performance.now();
        await p.projectsTable.clear();
        await p.originalsTable.clear();
        const read = performance.now();
        const restored = await w.restoreWorkspaceArchive(blob);
        const end = performance.now();
        check(restored.importedProjects === rows.length, "Benchmark count");
        return {
          projects: rows.length,
          archiveBytes: blob.size,
          buildMs: built - start,
          restoreMs: end - read,
        };
      }),
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
