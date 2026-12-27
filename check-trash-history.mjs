import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5210, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const context = await browser.newContext();
    const [a, b] = await Promise.all([context.newPage(), context.newPage()]);
    for (const page of [a, b]) {
      await page.route("**/trash-test", (route) =>
        route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
      );
      await page.goto(server.resolvedUrls.local[0] + "trash-test");
      await page.evaluate(async () => {
        window.store = await import("/src/projects.ts");
        window.workspace = await import("/src/workspaceBackup.ts");
      });
    }
    const parent = await a.evaluate(async () => {
      const p = window.store;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 12;
      canvas.getContext("2d").fillRect(0, 0, 6, 6);
      const source = await new Promise((resolve) => canvas.toBlob(resolve));
      const s = await p.prepare(source, "Test", false);
      s.project.edit.adjustments.exposure = 0.5;
      const row = await p.save(s, s.project);
      await p.saveProjectSnapshot(row, "One", row.edit);
      await p.saveProjectVersion(row, row.edit, "Before restore");
      return row;
    });
    const id = parent.id;
    const history = () =>
      a.evaluate(async (id) => {
        const p = window.store;
        const photo = await p.originalsTable.get(id);
        return {
          row: await p.projectsTable.get(id),
          bytes: photo
            ? Array.from(new Uint8Array(await photo.source.arrayBuffer()))
            : [],
          snapshots: await p.listProjectSnapshots(id),
          versions: await p.listProjectVersions(id),
        };
      }, id);
    async function rejectHistory(expected) {
      const before = await history();
      await expect(
        a.evaluate(
          (row) => window.store.saveProjectSnapshot(row, "Stale", row.edit),
          expected,
        ),
      ).rejects.toThrow(/Project changed/);
      await expect(
        a.evaluate(
          (row) => window.store.saveProjectVersion(row, row.edit, "Stale", 1),
          expected,
        ),
      ).rejects.toThrow(/Project changed/);
      expect(await history()).toEqual(before);
    }
    const trash = () =>
      a.evaluate(async (id) => {
        const p = window.store;
        await p.softDeleteProject(id);
        return p.projectsTable.get(id);
      }, id);
    const remove = (row) =>
      a.evaluate((row) => window.store.removeProject(row), row);
    const original = await history();
    expect(original.snapshots).toHaveLength(1);
    expect(original.versions).toHaveLength(1);
    expect(original.bytes.length).toBeGreaterThan(0);
    const stale = await trash();
    await rejectHistory(stale);
    await b.evaluate((id) => window.store.restoreProject(id), id);
    const restored = await history();
    expect(await remove(stale)).toBe(false);
    expect(await history()).toEqual(restored);
    await rejectHistory(parent);
    await b.evaluate(async (id) => {
      const p = window.store;
      const other = await p.duplicateProject(id);
      await p.softDeleteProject(other.id);
    }, id);
    const emptyConfirmed = (row) =>
      a.evaluate((row) => window.store.emptyRecycleBin([row]), row);
    expect(await emptyConfirmed(stale)).toBe(0);
    expect(await a.evaluate(() => window.store.emptyRecycleBin())).toBe(1);
    expect(await history()).toEqual(restored);
    const current = await trash();
    expect(await emptyConfirmed(stale)).toBe(0);
    expect(await emptyConfirmed({ ...current, generation: "stale" })).toBe(0);
    expect(await remove(stale)).toBe(false);
    expect(await remove({ ...current, generation: "stale" })).toBe(false);
    expect((await history()).snapshots).toEqual(original.snapshots);
    await a.evaluate(async () => {
      window.archive = (await window.workspace.buildWorkspaceArchive()).blob;
    });
    expect(await remove(current)).toBe(true);
    expect(await remove(current)).toBe(false);
    expect(await history()).toEqual({
      row: undefined,
      bytes: [],
      snapshots: [],
      versions: [],
    });
    await rejectHistory(restored.row);

    await a.evaluate(async () =>
      window.workspace.restoreWorkspaceArchive(window.archive),
    );
    const recreated = await history();
    expect(recreated.row.revision).toBe(current.revision);
    expect(recreated.row.generation).not.toBe(current.generation);
    expect(await remove(current)).toBe(false);
    expect(await history()).toEqual(recreated);
    await b.evaluate((id) => window.store.restoreProject(id), id);
    const active = await history();
    await rejectHistory({ ...restored.row, revision: active.row.revision });
    console.log(
      "Trash, empty bin, stale revision, generation reuse, cascade and stale history passed",
    );

    const result = await a.evaluate(async (id) => {
      const p = window.store,
        w = window.workspace;
      const [snapshot] = await p.listProjectSnapshots(id);
      const [version] = await p.listProjectVersions(id);
      await p.snapshotsTable.add({
        ...snapshot,
        id: "old-snapshot",
        projectId: "gone",
      });
      const first = await w.buildWorkspaceArchive();
      await p.versionsTable.add({
        ...version,
        id: "old-version",
        projectId: "gone",
      });
      const second = await w.buildWorkspaceArchive();
      const local = [
        await p.snapshotsTable.count(),
        await p.versionsTable.count(),
      ];
      const { manifest } = await w.parseWorkspaceArchive(second.blob);
      await p.softDeleteProject(id);
      await p.removeProject(await p.projectsTable.get(id));
      await w.restoreWorkspaceArchive(second.blob);
      return {
        first: first.warning,
        second: second.warning,
        local,
        counts: [manifest.snapshots.length, manifest.versions.length],
        remaining: [
          await p.snapshotsTable.count(),
          await p.versionsTable.count(),
        ],
      };
    }, id);
    expect(result.first).toContain("1 snapshots, 0 versions");
    expect(result.second).toContain("1 snapshots, 1 versions");
    expect(result.local).toEqual([2, 2]);
    expect(result.counts).toEqual([1, 1]);
    expect(result.remaining).toEqual([2, 2]);
    const roundtrip = await history();
    expect(roundtrip.row.edit).toEqual(parent.edit);
    expect(roundtrip.bytes).toEqual(original.bytes);
    expect(roundtrip.snapshots).toEqual(original.snapshots);
    expect(roundtrip.versions).toEqual(original.versions);
    await a.evaluate(() =>
      window.store.snapshotsTable.update("old-snapshot", { projectId: "" }),
    );
    await expect(
      a.evaluate(() => window.workspace.buildWorkspaceArchive()),
    ).rejects.toThrow(/Invalid workspace/);
    console.log(
      "Orphan warnings, local retention, backup round trip and malformed reference rejection passed",
    );
    // The editor must use its latest autosave revision for all four history actions.
    const editor = await context.newPage();
    await editor.goto(server.resolvedUrls.local[0] + "#project=" + id);
    const button = (name) => editor.getByRole("button", { name, exact: true });
    await editor.getByLabel("Project name").fill("Edited");
    await editor.getByText("More studio tools", { exact: true }).click();
    await button("History & Snapshots").click();
    await editor.getByRole("tab", { name: /^Snapshots/ }).click();
    await button("Save snapshot").click();
    await button("Duplicate Snapshot 2").click();
    await expect(
      editor.getByRole("tab", { name: "Snapshots (3)" }),
    ).toBeVisible();
    await button("Close history and snapshots").click();
    await button("Checkpoints").click();
    await editor.getByLabel("Checkpoint name").fill("Manual");
    await button("Save checkpoint").click();
    await expect(
      editor.getByRole("status").filter({ hasText: "Manual" }),
    ).toBeVisible();
    await button("Restore").first().click();
    await expect.poll(async () => (await history()).versions.length).toBe(3);
    expect((await history()).versions[0].label).toBe("Before restore");
    console.log(
      "Editor snapshot, duplicate, checkpoint and automatic safety checkpoint passed",
    );

    await a.evaluate(async (id) => {
      const p = window.store;
      for (let n = 0; n < 50; n++) {
        const row = await p.duplicateProject(id);
        await p.projectsTable.update(row.id, { name: "Fixture-" + n });
      }
    }, id);
    const library = await context.newPage({
      viewport: { width: 375, height: 812 },
    });
    await library.goto(server.resolvedUrls.local[0]);
    await expect(library.locator("article.project-card")).toHaveCount(6);
    await expect(library.getByAltText("Sample landscape")).toBeVisible();
    await library.getByRole("button", { name: "Select", exact: true }).click();
    await library
      .getByRole("button", { name: "Select all", exact: true })
      .click();
    await expect(
      library.getByText("6 selected", { exact: true }),
    ).toBeVisible();
    await library
      .getByRole("button", { name: "Projects", exact: true })
      .click();
    const search = library.getByLabel("Search projects");
    await search.fill("Fixture-");
    await expect(library.locator("article.project-card")).toHaveCount(50);
    await search.fill("Fixture-49");
    await expect(library.locator("article.project-card")).toHaveCount(1);
    library.once("dialog", (d) => d.accept());
    await library
      .getByRole("button", { name: "Delete Fixture-49", exact: true })
      .click();
    await expect(library.locator("article.project-card")).toHaveCount(0);
    await library.getByRole("button", { name: /^Trash/ }).click();
    await expect(search).toHaveValue("");
    library.once("dialog", (d) => d.dismiss());
    await library
      .getByRole("button", { name: "Permanently delete Fixture-49" })
      .click();
    await library.getByRole("button", { name: "Restore Fixture-49" }).click();
    await expect(library.getByText(/Trash is empty/)).toBeVisible();
    await library
      .getByRole("button", { name: "Projects", exact: true })
      .click();
    await search.fill("Fixture-");
    await expect(library.locator("article.project-card")).toHaveCount(50);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
