import { decodeEdit, sameEdit } from "./editCodec";
import Dexie from "dexie";
import { initialEdit, render, type Edit } from "./engine";

export type Project = {
  id: string;
  version: 1;
  name: string;
  updated: number;
  edit: Edit;
  revision: number;
  // Last general revision that persisted new editing content.
  editRevision?: number;
  generation?: string;
  sample: boolean;
  thumbnail: string;
  folderId?: string | null;
  tags?: string[];
  favorite?: boolean;
  deletedAt?: number | null;
};

export type Folder = {
  id: string;
  name: string;
  created: number;
  updated: number;
};

export type ProjectVersion = {
  id: string;
  projectId: string;
  label: string;
  created: number;
  edit: Edit;
};

export type ProjectSnapshot = {
  id: string;
  projectId: string;
  name: string;
  created: number;
  edit: Edit;
};

export type Session = { project: Project; source: Blob };

export const db = new Dexie("BetiStudio");
db.version(1).stores({ projects: "id,updated", originals: "id" });
db.version(2).stores({ looks: "id", stars: "id" });
db.version(3).stores({
  projects: "id,updated,folderId,deletedAt",
  originals: "id",
  looks: "id",
  stars: "id",
  folders: "id,name,updated",
  versions: "id,projectId,created",
  snapshots: "id,projectId,created",
});

export const looks = db.table<import("./recipes").Look, string>("looks");
export const stars = db.table<{ id: string }, string>("stars");
export const projectsTable = db.table<Project, string>("projects");
export const originalsTable = db.table<{ id: string; source: Blob }, string>(
  "originals",
);
export const foldersTable = db.table<Folder, string>("folders");
export const versionsTable = db.table<ProjectVersion, string>("versions");
export const snapshotsTable = db.table<ProjectSnapshot, string>("snapshots");

export function randomId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
}

export async function importPresetLibrary(
  bundle: import("./prefs").PresetBundle,
) {
  await db.transaction("rw", looks, stars, async () => {
    if (bundle.looks.length) await looks.bulkPut(bundle.looks);
    if (bundle.favorites.length)
      await stars.bulkPut(bundle.favorites.map((id) => ({ id })));
  });
}

export async function listProjects(): Promise<Project[]> {
  const all = await projectsTable.orderBy("updated").reverse().toArray();
  return all.filter((p) => !p.deletedAt);
}

export async function listDeletedProjects(): Promise<Project[]> {
  const all = await projectsTable.orderBy("updated").reverse().toArray();
  return all
    .filter((p) => Boolean(p.deletedAt))
    .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
}

export function listFolders(): Promise<Folder[]> {
  return foldersTable.orderBy("name").toArray();
}

export async function createFolder(name: string): Promise<Folder> {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw Error("Enter a folder name.");
  const now = Date.now();
  const folder: Folder = {
    id: "fld-" + randomId().slice(0, 12),
    name: clean,
    created: now,
    updated: now,
  };
  await foldersTable.add(folder);
  return folder;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw Error("Enter a folder name.");
  await foldersTable.update(id, { name: clean, updated: Date.now() });
}

function patchMetadata(
  id: string,
  patch: Partial<Pick<Project, "favorite" | "tags" | "folderId" | "deletedAt">>,
) {
  return db.transaction("rw", projectsTable, async () => {
    const item = await projectsTable.get(id);
    if (item)
      await projectsTable.update(id, {
        ...patch,
        editRevision: item.editRevision ?? item.revision,
        revision: item.revision + 1,
        updated: Date.now(),
      });
  });
}
export async function deleteFolder(id: string): Promise<void> {
  await db.transaction("rw", foldersTable, projectsTable, async () => {
    await foldersTable.delete(id);
    const affected = await projectsTable.where("folderId").equals(id).toArray();
    for (const p of affected) {
      await patchMetadata(p.id, { folderId: null });
    }
  });
}

export async function moveProjectsToFolder(
  projectIds: string[],
  folderId: string | null,
): Promise<void> {
  if (!projectIds.length) return;
  await db.transaction("rw", projectsTable, foldersTable, async () => {
    if (folderId && !(await foldersTable.get(folderId)))
      throw Error("Folder no longer available.");
    for (const id of projectIds) {
      await patchMetadata(id, { folderId });
    }
  });
}

export async function toggleProjectFavorite(id: string): Promise<boolean> {
  return db.transaction("rw", projectsTable, async () => {
    const item = await projectsTable.get(id);
    if (!item) return false;
    const next = !item.favorite;
    await patchMetadata(id, { favorite: next });
    return next;
  });
}

export async function setProjectsFavorite(
  projectIds: string[],
  favorite: boolean,
): Promise<void> {
  if (!projectIds.length) return;
  await db.transaction("rw", projectsTable, async () => {
    for (const id of projectIds) {
      await patchMetadata(id, { favorite });
    }
  });
}

export async function updateProjectsTags(
  projectIds: string[],
  tag: string,
  mode: "add" | "remove",
): Promise<void> {
  const clean = tag.trim().slice(0, 32);
  if (!clean || !projectIds.length) return;
  await db.transaction("rw", projectsTable, async () => {
    for (const id of projectIds) {
      const item = await projectsTable.get(id);
      if (!item) continue;
      const existing = Array.isArray(item.tags) ? item.tags : [];
      const next =
        mode === "add"
          ? Array.from(new Set([...existing, clean])).slice(0, 20)
          : existing.filter((t) => t.toLowerCase() !== clean.toLowerCase());
      await patchMetadata(id, { tags: next });
    }
  });
}

export async function softDeleteProject(id: string): Promise<void> {
  await patchMetadata(id, { deletedAt: Date.now() });
}

export async function softDeleteProjects(projectIds: string[]): Promise<void> {
  if (!projectIds.length) return;
  const now = Date.now();
  await db.transaction("rw", projectsTable, async () => {
    for (const id of projectIds) {
      await patchMetadata(id, { deletedAt: now });
    }
  });
}

export async function restoreProject(id: string): Promise<void> {
  await patchMetadata(id, { deletedAt: null });
}

function matchesProject(current: Project, expected: Project) {
  return current.generation === expected.generation &&
    current.revision === expected.revision;
}

async function deleteProjectRecords(id: string) {
  await projectsTable.delete(id);
  await originalsTable.delete(id);
  await versionsTable.where("projectId").equals(id).delete();
  await snapshotsTable.where("projectId").equals(id).delete();
}

export function removeProject(expected: Project) {
  return db.transaction(
    "rw",
    projectsTable,
    originalsTable,
    versionsTable,
    snapshotsTable,
    async () => {
      if (!expected.deletedAt) return false;
      const current = await projectsTable.get(expected.id);
      if (!current?.deletedAt || !matchesProject(current, expected)) return false;
      await deleteProjectRecords(current.id);
      return true;
    },
  );
}

export async function emptyRecycleBin(expected?: readonly Project[]): Promise<number> {
  return db.transaction(
    "rw",
    projectsTable,
    originalsTable,
    versionsTable,
    snapshotsTable,
    async () => {
      const trashed = await listDeletedProjects();
      // A confirmation only covers the exact records the user saw.
      if (expected) {
        const confirmed = new Map(expected.map((item) => [item.id, item]));
        if (trashed.length !== confirmed.size || trashed.some((item) => {
          const before = confirmed.get(item.id);
          return !before?.deletedAt || !matchesProject(item, before);
        })) return 0;
      }
      for (const item of trashed) await deleteProjectRecords(item.id);
      return trashed.length;
    },
  );
}

async function requireHistoryParent(expected: Project) {
  const current = await projectsTable.get(expected.id);
  if (!current || current.deletedAt || !matchesProject(current, expected))
    throw Error("Project changed in another tab. Reopen it before saving history.");
}

export async function saveProjectVersion(
  expected: Project,
  edit: Edit,
  label: string,
  maxKeep = 20,
): Promise<ProjectVersion> {
  const projectId = expected.id;
  const entry: ProjectVersion = {
    id: "ver-" + randomId().slice(0, 12),
    projectId,
    label: label.trim().slice(0, 60) || "Checkpoint",
    created: Date.now(),
    edit: structuredClone(edit),
  };
  await db.transaction("rw", projectsTable, versionsTable, async () => {
    await requireHistoryParent(expected);
    await versionsTable.add(entry);
    const existing = await versionsTable
      .where("projectId")
      .equals(projectId)
      .sortBy("created");
    if (existing.length > maxKeep) {
      const toRemove = existing.slice(0, existing.length - maxKeep);
      await versionsTable.bulkDelete(toRemove.map((v) => v.id));
    }
  });
  return entry;
}

export async function listProjectVersions(
  projectId: string,
): Promise<ProjectVersion[]> {
  const list = await versionsTable
    .where("projectId")
    .equals(projectId)
    .sortBy("created");
  return list
    .reverse()
    .map((item) => ({ ...item, edit: decodeEdit(item.edit) }));
}

export async function deleteProjectVersion(versionId: string): Promise<void> {
  await versionsTable.delete(versionId);
}

export async function listProjectSnapshots(
  projectId: string,
): Promise<ProjectSnapshot[]> {
  const list = await snapshotsTable
    .where("projectId")
    .equals(projectId)
    .sortBy("created");
  return list
    .reverse()
    .map((item) => ({ ...item, edit: decodeEdit(item.edit) }));
}

export async function saveProjectSnapshot(
  expected: Project,
  name: string,
  edit: Edit,
): Promise<ProjectSnapshot> {
  const projectId = expected.id;
  const entry: ProjectSnapshot = {
    id: "snap-" + randomId().slice(0, 12),
    projectId,
    name: name.trim().slice(0, 60) || "Snapshot",
    created: Date.now(),
    edit: structuredClone(edit),
  };
  await db.transaction("rw", projectsTable, snapshotsTable, async () => {
    await requireHistoryParent(expected);
    await snapshotsTable.add(entry);
  });
  return entry;
}

export async function renameProjectSnapshot(
  id: string,
  name: string,
): Promise<void> {
  const clean = name.trim().slice(0, 60);
  if (!clean) return;
  await snapshotsTable.update(id, { name: clean });
}

export async function deleteProjectSnapshot(id: string): Promise<void> {
  await snapshotsTable.delete(id);
}

export type StorageBreakdown = {
  activeProjectCount: number;
  trashedProjectCount: number;
  activeOriginalBytes: number;
  activeThumbnailBytes: number;
  trashedBytes: number;
  presetAndVersionBytes: number;
  perProject: { id: string; name: string; bytes: number; deleted: boolean }[];
};

export async function getStorageBreakdown(): Promise<StorageBreakdown> {
  const [allProjects, allOriginals, allLooks, allVersions, allSnapshots] =
    await Promise.all([
      projectsTable.toArray(),
      originalsTable.toArray(),
      looks.toArray(),
      versionsTable.toArray(),
      snapshotsTable.toArray(),
    ]);

  const origSizeById = new Map<string, number>();
  for (const orig of allOriginals) {
    origSizeById.set(orig.id, orig.source?.size ?? 0);
  }

  let activeProjectCount = 0;
  let trashedProjectCount = 0;
  let activeOriginalBytes = 0;
  let activeThumbnailBytes = 0;
  let trashedBytes = 0;
  const perProject: StorageBreakdown["perProject"] = [];

  for (const p of allProjects) {
    const origBytes = origSizeById.get(p.id) ?? 0;
    const thumbBytes = p.thumbnail ? p.thumbnail.length : 0;
    const total = origBytes + thumbBytes;
    const deleted = Boolean(p.deletedAt);
    if (deleted) {
      trashedProjectCount += 1;
      trashedBytes += total;
    } else {
      activeProjectCount += 1;
      activeOriginalBytes += origBytes;
      activeThumbnailBytes += thumbBytes;
    }
    perProject.push({ id: p.id, name: p.name, bytes: total, deleted });
  }

  perProject.sort((a, b) => b.bytes - a.bytes);
  const presetAndVersionBytes =
    JSON.stringify(allLooks).length +
    JSON.stringify(allVersions).length +
    JSON.stringify(allSnapshots).length;

  return {
    activeProjectCount,
    trashedProjectCount,
    activeOriginalBytes,
    activeThumbnailBytes,
    trashedBytes,
    presetAndVersionBytes,
    perProject,
  };
}

export function thumbnail(image: ImageBitmap | HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 360 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Preview unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.78);
}

export async function decodePhoto(source: Blob) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(source.type))
    throw Error("Choose a JPEG, PNG or WebP photo.");
  const bitmap = await createImageBitmap(source, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw Error("Cannot read this photo. Try a different file.");
  });
  if (bitmap.width * bitmap.height > 80000000) {
    bitmap.close();
    throw Error("Choose a photo under 80 megapixels.");
  }
  return bitmap;
}

export async function prepare(
  source: Blob,
  name: string,
  sample: boolean,
  restored?: Edit,
): Promise<Session> {
  const bitmap = await decodePhoto(source);
  try {
    const id = randomId();
    return {
      source,
      project: {
        id,
        name,
        version: 1,
        updated: Date.now(),
        revision: 0,
        generation: randomId(),
        edit: restored ?? initialEdit(),
        sample,
        thumbnail: thumbnail(restored ? render(bitmap, restored, 360) : bitmap),
        folderId: null,
        tags: [],
        favorite: false,
        deletedAt: null,
      },
    };
  } finally {
    bitmap.close();
  }
}

function storedEdit(edit: Edit) {
  return decodeEdit({
    ...edit,
    adjustments: { ...initialEdit().adjustments, ...edit.adjustments },
  });
}

export async function reopen(id: string): Promise<Session> {
  return db.transaction("r", projectsTable, originalsTable, async () => {
    const project = await projectsTable.get(id);
    const original = await originalsTable.get(id);
    if (!project || project.deletedAt || !original || project.version !== 1)
      throw Error("This project is unavailable in this browser.");
    project.edit = storedEdit(project.edit);
    return { project, source: original.source };
  });
}

export async function save(session: Session, next: Project) {
  const { id, revision } = next;
  if (id !== session.project.id) throw Error("Project changed. Reopen it.");
  return db.transaction("rw", projectsTable, originalsTable, async () => {
    if (revision === 0 && session.project.revision === 0) {
      const saved = {
        ...next,
        revision: 1,
        editRevision: 1,
        updated: Date.now(),
        generation: next.generation ?? randomId(),
      };
      await originalsTable.add({ id, source: session.source });
      await projectsTable.add(saved);
      return saved;
    } else {
      const previous = await projectsTable.get(id);
      if (
        !previous ||
        previous.deletedAt ||
        previous.revision !== revision ||
        previous.generation !== next.generation ||
        previous.generation !== session.project.generation
      )
        throw Error(
          "Project changed in another tab. Export this edit before reopening.",
        );
      const saved = {
        ...previous,
        edit: next.edit,
        name: next.name,
        thumbnail: next.thumbnail,
        // The persisted record is authoritative, even for a cloned or
        // in-place modified session. Older projects can lack newer controls.
        editRevision: sameEdit(
          Object.keys(previous.edit.adjustments).length < Object.keys(next.edit.adjustments).length
            ? storedEdit(previous.edit)
            : previous.edit,
          next.edit,
        ) ? previous.editRevision ?? previous.revision : revision + 1,
        revision: revision + 1,
        updated: Date.now(),
      };
      await projectsTable.put(saved);
      return saved;
    }
  });
}

export function storageError(e: unknown) {
  if (e instanceof Error && e.name === "QuotaExceededError")
    return "Storage full. Free space and retry or export your photo.";
  if (e instanceof Error && e.message.startsWith("Project changed"))
    return e.message;
  return "Local storage unavailable. Retry or export before leaving.";
}

export async function duplicateProject(id: string) {
  const { source, project } = await reopen(id);
  const copyEdit: Edit = structuredClone(project.edit);
  const copyName = (project.name.trim().slice(0, 94) || "Project") + " copy";
  const next = await prepare(source, copyName, false, copyEdit);
  next.project.folderId = project.folderId ?? null;
  next.project.tags = Array.isArray(project.tags) ? [...project.tags] : [];
  next.project = await save(next, next.project);
  return next.project;
}
