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
      const s = await p.prepare(
        await (await fetch("/icon-192.png")).blob(),
        "Tabs",
        false,
      );
      s.project = await p.save(s, s.project);
      return s.project.id;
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
        window.s = await p.reopen(id);
        r.saveRecoveryDraft({
          ...s.project,
          projectId: id,
          sessionId: "A",
          updatedAt: Date.now(),
        });
      }, id);
      await b.evaluate(
        async ({ action, id }) => {
          r.saveRecoveryDraft({
            ...(await p.projectsTable.get(id)),
            projectId: id,
            sessionId: "B",
            updatedAt: Date.now(),
          });
          r.clearRecoveryDraft(id, "B");
          if (action === "favorite") await p.toggleProjectFavorite(id);
          if (action === "tags") await p.updateProjectsTags([id], "tag", "add");
          if (action === "move")
            await p.moveProjectsToFolder(
              [id],
              (await p.createFolder("New")).id,
            );
          if (action === "folderDelete")
            await p.deleteFolder((await p.listFolders())[0].id);
          if (action === "delete" || action === "restore")
            await p.softDeleteProject(id);
          if (action === "restore") await p.restoreProject(id);
          if (action === "permanent") await p.removeProject(id);
        },
        { action, id },
      );
      const before = await b.evaluate((id) => p.projectsTable.get(id), id);
      await expect(a.evaluate(() => p.save(s, s.project))).rejects.toThrow(
        /Project changed/,
      );
      expect(await b.evaluate((id) => p.projectsTable.get(id), id)).toEqual(
        before,
      );
      expect(
        await b.evaluate((id) => r.loadRecoveryDraft(id)?.sessionId, id),
      ).toBe("A");
      if (action === "delete")
        await b.evaluate((id) => p.restoreProject(id), id);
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
