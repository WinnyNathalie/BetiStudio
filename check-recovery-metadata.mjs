import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";

const server = await createServer({ server: { host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const ctx = await browser.newContext();
  const a = await ctx.newPage(),
    b = await ctx.newPage();
  const url = server.resolvedUrls.local[0];
  const errors = [];
  for (const page of [a, b]) {
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
  }
  // Tab B uses the real persistence APIs, without mounting an editor.
  await b.route("**/fixture", (r) =>
    r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await b.goto(url + "fixture");
  await b.evaluate(async () => {
    window.p = await import("/src/projects.ts");
    window.r = await import("/src/recovery.ts");
    window.w = await import("/src/workspaceBackup.ts");
    window.create = async (name) => {
      const session = await window.p.prepare(
        await (await fetch("/icon-192.png")).blob(),
        name,
        false,
      );
      return (await window.p.save(session, session.project)).id;
    };
    window.stage = async (id, exposure, sessionId = "failed") => {
      const { project } = await window.p.reopen(id);
      project.edit.adjustments.exposure = exposure;
      window.r.saveRecoveryDraft({
        projectId: id,
        sessionId,
        generation: project.generation,
        revision: project.revision,
        updatedAt: project.updated,
        name: project.name,
        edit: project.edit,
      });
    };
  });
  const create = (name) => b.evaluate((n) => window.create(n), name);
  const stage = (id, value) =>
    b.evaluate(([i, v]) => window.stage(i, v), [id, value]);
  const record = (id) => b.evaluate((i) => window.p.projectsTable.get(i), id);
  const banner = a.locator(".recovery-banner");
  const button = (name) => a.getByRole("button", { name, exact: true });
  const exposure = a.getByLabel("Exposure value");
  const open = async (id) => {
    await a.goto(url + "#project=" + id);
    await a.reload();
    await expect(exposure).toBeVisible();
  };
  const saved = () =>
    expect(a.locator(".editor-name span")).toHaveText("Saved locally");
  const restore = async (id, value) => {
    await expect(banner).toBeVisible();
    await button("Restore edits").click();
    await expect(exposure).toHaveValue(String(value));
    await saved();
    await expect
      .poll(async () => (await record(id)).edit.adjustments.exposure)
      .toBe(value);
    await a.reload();
    await expect(exposure).toHaveValue(String(value));
    await expect(banner).toHaveCount(0);
  };
  const id = await create("Metal");
  await stage(id, 0.6);
  await b.evaluate(async (id) => {
    const s = await window.p.reopen(id);
    await window.p.save(s, { ...s.project, name: "Renamed" });
  }, id);
  await open(id);
  console.log(
    "R03-01 draft present / shown",
    await b.evaluate((i) => !!window.r.loadRecoveryDraft(i), id),
    await banner.count(),
  );
  await restore(id, 0.6);
  await expect(a.getByLabel("Project name")).toHaveValue("Renamed");

  const favorite = await create("Favorite");
  await stage(favorite, 0.7);
  await b.evaluate((id) => window.p.toggleProjectFavorite(id), favorite);
  await open(favorite);
  await restore(favorite, 0.7);
  expect((await record(favorite)).favorite).toBe(true);
  const tagged = await create("Tagged");
  await stage(tagged, 0.8);
  const folder = await b.evaluate(async (id) => {
    const folder = await window.p.createFolder("Tins");
    await window.p.updateProjectsTags([id], "catalog", "add");
    await window.p.moveProjectsToFolder([id], folder.id);
    return folder.id;
  }, tagged);
  await open(tagged);
  await restore(tagged, 0.8);
  expect(await record(tagged)).toMatchObject({
    tags: ["catalog"],
    folderId: folder,
  });
  console.log(
    "R03-01/02/03/06/18 rename, favorite, folder and tags survived restore, equal clock accepted",
  );
  const failWrites = () =>
    a.evaluate(() => {
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === "projects")
          throw new DOMException("No space", "QuotaExceededError");
        return original.apply(this, args);
      };
    });
  const adjust = async (value) => {
    await exposure.fill(String(value));
    await exposure.blur();
  };
  for (const change of [true, false]) {
    const key = await create("Quota");
    await open(key);
    await failWrites();
    await adjust(0.1);
    await adjust(0.3);
    await adjust(0.9);
    await expect(a.locator(".storage-warning")).toContainText("Storage full");
    if (change)
      await b.evaluate(async (id) => {
        await window.p.toggleProjectFavorite(id);
        await window.p.updateProjectsTags([id], "other tab", "add");
      }, key);
    expect((await record(key)).edit.adjustments.exposure).toBe(0);
    await a.reload();
    await restore(key, 0.9);
    if (change)
      expect(await record(key)).toMatchObject({
        favorite: true,
        tags: ["other tab"],
      });
    await adjust(0.25);
    await saved();
    await a.reload();
    await expect(exposure).toHaveValue("0.25");
    await expect(banner).toHaveCount(0);
  }
  console.log(
    "R03-04/05/07/10/11/17 IDB quota, rapid edits, other tab metadata, saved reload",
  );
  // A delayed thumbnail write must not recreate a recovered, already saved draft.
  const thumbnailKey = await create("Thumbnail only");
  await open(thumbnailKey);
  await a.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.recoveryWrites = [];
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("beti:recovery:")) window.recoveryWrites.push(JSON.parse(value).revision);
      return original.apply(this, arguments);
    };
  });
  await adjust(0.55);
  await saved();
  await expect.poll(async () => (await record(thumbnailKey)).revision).toBeGreaterThanOrEqual(3);
  await saved();
  expect(await a.evaluate(() => window.recoveryWrites)).toEqual([1]);
  console.log("Thumbnail refresh does not resurrect a clean recovery draft");
  const one = await create("First"),
    two = await create("Second");
  await stage(one, 0.2);
  await stage(two, 0.4);
  await open(one);
  a.once("dialog", (d) => d.dismiss());
  await button("Discard draft").click();
  await expect(banner).toBeVisible();
  a.once("dialog", (d) => d.accept());
  await button("Discard draft").click();
  await a.reload();
  await expect(exposure).toHaveValue("0");
  await expect(banner).toHaveCount(0);
  expect(
    await b.evaluate((id) => window.r.loadRecoveryDraft(id), one),
  ).toBeNull();
  await open(two);
  await restore(two, 0.4);
  console.log("R03-08/09 explicit discard, cancellation and two projects");
  const conflict = await create("Concurrent");
  await stage(conflict, 0.5);
  await b.evaluate(async (id) => {
    const s = await window.p.reopen(id);
    const edit = s.project.edit;
    edit.adjustments.exposure = 1.1;
    await window.p.save(s, { ...s.project, edit });
    await window.p.toggleProjectFavorite(id);
  }, conflict);
  await open(conflict);
  await expect(exposure).toHaveValue("1.1");
  await expect(button("Restore edits")).toHaveCount(0);
  const download = a.waitForEvent("download");
  await button("Download draft .beti").click();
  const data = await readFile(await (await download).path());
  expect(
    JSON.parse(data.subarray(12, 12 + data.readUInt32BE(8)).toString()).edit
      .adjustments.exposure,
  ).toBe(0.5);
  await button("Dismiss").click();
  await a.reload();
  await expect(banner).toBeVisible();
  expect((await record(conflict)).edit.adjustments.exposure).toBe(1.1);
  console.log(
    "R03-12 preserved newer edit and downloaded conflicting draft separately",
  );
  const old = await create("Legacy");
  await b.evaluate(async (id) => {
    const project = await window.p.projectsTable.get(id);
    delete project.generation;
    delete project.editRevision;
    await window.p.projectsTable.put(project);
    project.edit.adjustments.exposure = -0.2;
    localStorage.setItem(
      "beti:recovery:" + id,
      JSON.stringify({
        projectId: id,
        name: project.name,
        revision: project.revision,
        updatedAt: project.updated,
        edit: project.edit,
      }),
    );
    await window.p.toggleProjectFavorite(id);
  }, old);
  await open(old);
  await restore(old, -0.2);
  expect((await record(old)).favorite).toBe(true);
  const trash = await create("Trash");
  await stage(trash, 0.3);
  await b.evaluate(async (id) => {
    await window.p.softDeleteProject(id);
    if (window.r.loadRecoveryDraft(id, await window.p.projectsTable.get(id)))
      throw Error("Offered a trashed draft");
    await window.p.restoreProject(id);
  }, trash);
  await open(trash);
  await restore(trash, 0.3);
  const replacement = await create("Workspace");
  await stage(replacement, 0.4);
  await b.evaluate(async (id) => {
    const { blob } = await window.w.buildWorkspaceArchive();
    const before = (await window.p.projectsTable.get(id)).generation;
    await window.w.restoreWorkspaceArchive(blob);
    if (!window.r.loadRecoveryDraft(id, await window.p.projectsTable.get(id)))
      throw Error("Preserve lost draft");
    await window.w.restoreWorkspaceArchive(blob, {
      conflictMode: "replace",
      confirmedReplace: true,
    });
    const replaced = await window.p.projectsTable.get(id);
    if (
      before === replaced.generation ||
      !window.r.loadRecoveryDraft(id) ||
      window.r.loadRecoveryDraft(id, replaced)
    )
      throw Error("Generation not isolated");
  }, replacement);
  await open(replacement);
  await expect(exposure).toHaveValue("0");
  await expect(banner).toHaveCount(0);
  console.log(
    "R03-13/14/15/16 legacy record, raw draft, trash/restore and workspace generations",
  );
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await server.close();
}
