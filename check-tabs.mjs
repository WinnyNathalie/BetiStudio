import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5190, open: false },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const context = await browser.newContext();
    const [a, b] = await Promise.all([context.newPage(), context.newPage()]);
    for (const page of [a, b]) {
      await page.route("**/tabs", (r) =>
        r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
      );
      await page.goto(server.resolvedUrls.local[0] + "tabs");
      await page.evaluate(async () => {
        window.p = await import("/src/projects.ts");
        window.r = await import("/src/recovery.ts");
      });
    }
    const id = await a.evaluate(async () => {
      window.s = await window.p.prepare(
        await (await fetch("/icon-192.png")).blob(),
        "Tabs",
        false,
      );
      window.s.project = await window.p.save(window.s, window.s.project);
      return window.s.project.id;
    });
    for (const action of [
      "favorite",
      "tags",
      "move",
      "folderDelete",
      "delete",
      "restore",
      "permanent",
    ]) {
      await a.evaluate(async (id) => {
        window.s = await window.p.reopen(id);
        window.r.saveRecoveryDraft({
          ...window.s.project,
          projectId: id,
          sessionId: "A",
          updatedAt: Date.now(),
        });
      }, id);
      await b.evaluate(
        async ({ action, id }) => {
          window.r.saveRecoveryDraft({
            ...(await window.p.projectsTable.get(id)),
            projectId: id,
            sessionId: "B",
            updatedAt: Date.now(),
          });
          window.r.clearRecoveryDraft(id, "B");
          if (action === "favorite") await window.p.toggleProjectFavorite(id);
          if (action === "tags")
            await window.p.updateProjectsTags([id], "tag", "add");
          if (action === "move")
            await window.p.moveProjectsToFolder(
              [id],
              (await window.p.createFolder("New")).id,
            );
          if (action === "folderDelete")
            await window.p.deleteFolder((await window.p.listFolders())[0].id);
          if (action === "delete" || action === "restore")
            await window.p.softDeleteProject(id);
          if (action === "restore") await window.p.restoreProject(id);
          if (action === "permanent") {
            await window.p.softDeleteProject(id);
            if (!await window.p.removeProject(await window.p.projectsTable.get(id)))
              throw Error("Permanent deletion failed");
          }
        },
        { action, id },
      );
      const before = await b.evaluate(
        (id) => window.p.projectsTable.get(id),
        id,
      );
      await expect(
        a.evaluate(() => window.p.save(window.s, window.s.project)),
      ).rejects.toThrow(/Project changed/);
      expect(
        await b.evaluate((id) => window.p.projectsTable.get(id), id),
      ).toEqual(before);
      expect(
        await b.evaluate((id) => window.r.loadRecoveryDraft(id)?.sessionId, id),
      ).toBe("A");
      if (action === "delete")
        await b.evaluate((id) => window.p.restoreProject(id), id);
    }
    console.log(
      "Multi-tab revision, deletion, metadata and draft isolation passed",
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
