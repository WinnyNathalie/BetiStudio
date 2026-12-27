import Dexie, { type Table } from "dexie";
import {
  db,
  decodePhoto,
  randomId,
  foldersTable,
  looks,
  originalsTable,
  projectsTable,
  snapshotsTable,
  stars,
  versionsTable,
  type Folder,
  type Project,
  type ProjectSnapshot,
  type ProjectVersion,
} from "./projects";
import type { Look } from "./recipes";

export type WorkspaceConflictMode = "preserve" | "replace";

export type WorkspaceManifest = Resources & {
  schemaVersion: 1 | 2;
  omitted?: string[];
  kind: "beti-workspace-backup";
  exportedAt: number;
  projects: (Project & {
    originalFile: string;
    originalType: string;
    originalBytes: number;
    originalCrc32: number;
  })[];
  folders: Folder[];
  versions: ProjectVersion[];
  snapshots: ProjectSnapshot[];
  looks: Look[];
  favorites: string[];
};

import {
  captureResources,
  resourcePlan,
  validateResources,
  type Resources,
} from "./workspaceResources";
import { recordBackupGenerated } from "./prefs";
import {
  assemble,
  checksum,
  readZip,
  check,
  maxArchive,
  maxManifest,
  maxPhoto,
  maxProjects,
  type Part,
  type Progress,
} from "./workspaceZip";
export { crc32Bytes } from "./workspaceZip";
import { decodeEdit, encodeEdit } from "./editCodec";
import { parseRecipe, builtins } from "./recipes";

const tables = [
  projectsTable,
  originalsTable,
  foldersTable,
  versionsTable,
  snapshotsTable,
  looks,
  stars,
];
const extensions = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);
function path(id: string, mime: string) {
  return "originals/" + id + "." + extensions.get(mime);
}
function valid(
  ok: unknown,
  message = "Invalid workspace record or reference.",
): asserts ok {
  if (!ok) throw Error(message);
}
function label(v: unknown, max = 256) {
  return typeof v === "string" && v.trim() && v.length <= max;
}
function time(v: number) {
  return Number.isSafeInteger(v) && v >= 0;
}
const recordId = /^[a-zA-Z0-9_-]{1,128}$/;
function index(rows: { id: string }[], preset = false) {
  valid(Array.isArray(rows) && rows.length <= 10000);
  const ids = new Set<string>();
  for (const { id } of rows) {
    valid(
      typeof id === "string" &&
        (preset ? label(id, 128) : recordId.test(id)) &&
        !ids.has(id),
      "Invalid or duplicate workspace ID.",
    );
    ids.add(id);
  }
  return ids;
}
function validate(m: WorkspaceManifest) {
  valid(
    m &&
      [1, 2].includes(m.schemaVersion) &&
      m.kind === "beti-workspace-backup" &&
      time(m.exportedAt),
  );
  const projects = index(m.projects),
    folders = index(m.folders),
    custom = index(m.looks, true);
  valid(projects.size <= maxProjects);
  index(m.snapshots);
  index(m.versions);
  for (const f of m.folders)
    valid(label(f.name, 60) && time(f.created) && time(f.updated));
  for (const p of m.projects) {
    valid(
      p.version === 1 &&
        label(p.name) &&
        time(p.updated) &&
        time(p.revision) &&
        p.revision > 0 &&
        typeof p.sample === "boolean" &&
        typeof p.thumbnail === "string" &&
        (!p.thumbnail ||
          /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(
            p.thumbnail,
          )) &&
        (p.folderId == null || folders.has(p.folderId)) &&
        (p.favorite === undefined || typeof p.favorite === "boolean") &&
        (p.deletedAt == null || time(p.deletedAt)) &&
        (p.tags === undefined ||
          (Array.isArray(p.tags) &&
            p.tags.length <= 20 &&
            p.tags.every((t) => label(t, 32)))) &&
        extensions.has(p.originalType) &&
        p.originalFile === path(p.id, p.originalType) &&
        time(p.originalBytes) &&
        p.originalBytes > 0 &&
        p.originalBytes <= maxPhoto &&
        time(p.originalCrc32) &&
        p.originalCrc32 <= 0xffffffff,
      "Invalid project: " + p.name,
    );
  }
  for (const v of m.versions)
    valid(projects.has(v.projectId) && label(v.label, 60) && time(v.created));
  for (const v of m.snapshots)
    valid(projects.has(v.projectId) && label(v.name, 60) && time(v.created));
  const known = new Set(builtins.map((x) => x.id));
  for (const {
    id,
    schemaVersion,
    name,
    adjustments,
    category,
    favorite,
    hint,
  } of m.looks) {
    valid(
      !known.has(id) &&
        label(category) &&
        (favorite === undefined || typeof favorite === "boolean") &&
        (hint === undefined || typeof hint === "string"),
    );
    parseRecipe(JSON.stringify({ schemaVersion, name, adjustments }));
  }
  valid(
    Array.isArray(m.favorites) &&
      new Set(m.favorites).size === m.favorites.length &&
      m.favorites.every((id) => known.has(id) || custom.has(id)),
  );
  if (m.omitted !== undefined)
    valid(
      Array.isArray(m.omitted) &&
        m.omitted.length <= maxProjects &&
        m.omitted.every((x) => label(x, 1024)),
    );
}

export async function parseWorkspaceArchive(file: Blob, o: Progress = {}) {
  const entries = await readZip(file, o);
  const raw = entries.get("manifest.json")!.blob;
  check(o, "Reading manifest");
  const manifest: WorkspaceManifest = JSON.parse(
    new TextDecoder("utf8", { fatal: true }).decode(await raw.arrayBuffer()),
  );
  validate(manifest);
  valid(entries.size === manifest.projects.length + 1);
  for (const p of manifest.projects) {
    const part = entries.get(p.originalFile);
    valid(
      part &&
        part.blob.size === p.originalBytes &&
        part.crc === p.originalCrc32,
      "Missing original or checksum mismatch: " + p.name,
    );
  }
  for (const row of [
    ...manifest.projects,
    ...manifest.snapshots,
    ...manifest.versions,
  ]) {
    check(o);
    row.edit = decodeEdit(row.edit);
  }
  return { manifest, entries };
}

async function verifyPhoto(source: Blob) {
  valid(
    source instanceof Blob &&
      source.size > 0 &&
      source.size <= maxPhoto &&
      extensions.has(source.type),
    "Missing, empty, unsupported or oversized photo.",
  );
  const bytes = new Uint8Array(await source.slice(0, 12).arrayBuffer());
  const magic = String.fromCharCode(...bytes);
  valid(
    source.type === "image/jpeg"
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : source.type === "image/png"
        ? magic.startsWith("\x89PNG\r\n\x1a\n")
        : magic.startsWith("RIFF") && magic.endsWith("WEBP"),
    "Photo format mismatch.",
  );
  const bitmap = await decodePhoto(source);
  bitmap.close();
}
export async function buildWorkspaceArchive(
  o: Progress & { approvePartial?: (issues: string[]) => boolean } = {},
) {
  check(o, "Reading workspace");
  const exportedAt = Date.now();
  const [
    projects,
    originals,
    folders,
    versions,
    snapshots,
    presets,
    favorites,
  ] = await db.transaction("r", tables, async () => {
    for (const t of tables)
      valid(
        (await t.count()) <=
          (t === projectsTable || t === originalsTable ? maxProjects : 10000),
        "Too many workspace records.",
      );
    // Stop oversized histories before materializing every LUT in the workspace.
    let metadataBytes = 0;
    async function collect<T>(table: Table<T, string>) {
      const rows: T[] = [];
      await table.each((row) => {
        check(o);
        const text = JSON.stringify(row, (_, value) => {
          if (value instanceof Float32Array) {
            metadataBytes += (value.byteLength * 4) / 3;
            return "";
          }
          return value;
        });
        metadataBytes += new TextEncoder().encode(text).length;
        valid(
          metadataBytes <= maxManifest,
          "Workspace metadata exceeds 32 MiB.",
        );
        rows.push(row);
      });
      return rows;
    }
    return Promise.all([
      collect(projectsTable),
      originalsTable.toArray(),
      collect(foldersTable),
      collect(versionsTable),
      collect(snapshotsTable),
      collect(looks),
      collect(stars),
    ]);
  });
  // Only filter local history against the complete project set, including Trash.
  // Imported manifests still go through strict reference validation.
  const projectIds = index(projects);
  function hasParent(row: ProjectVersion | ProjectSnapshot) {
    if (projectIds.has(row.projectId)) return true;
    valid(typeof row.projectId === "string" && recordId.test(row.projectId));
    index([row]);
    valid(time(row.created) && label("label" in row ? row.label : row.name, 60));
    decodeEdit(row.edit);
    return false;
  }
  const linkedVersions = versions.filter(hasParent);
  const linkedSnapshots = snapshots.filter(hasParent);
  const orphanVersions = versions.length - linkedVersions.length;
  const orphanSnapshots = snapshots.length - linkedSnapshots.length;
  const warning = orphanSnapshots || orphanVersions
    ? `Excluded history with missing projects (${orphanSnapshots} snapshots, ${orphanVersions} versions). These records remain in this browser.`
    : "";
  const sources = new Map(originals.map((r) => [r.id, r.source]));
  const omitted: string[] = [],
    excluded = new Set<string>(),
    parts: Part[] = [];
  const manifest: WorkspaceManifest = {
    kind: "beti-workspace-backup",
    schemaVersion: 2,
    exportedAt,
    projects: [],
    folders,
    versions: linkedVersions,
    snapshots: linkedSnapshots,
    looks: presets,
    favorites: favorites.map((x) => x.id),
    ...captureResources(),
    omitted,
  };
  let bytes = 0;
  for (const [i, p] of projects.entries()) {
    check(o, "Checking " + p.name, i, projects.length);
    const blob = sources.get(p.id);
    sources.delete(p.id);
    try {
      valid(blob, "Missing original.");
      await verifyPhoto(blob);
      const name = path(p.id, blob.type),
        crc = await checksum(blob, o, "Reading " + p.name);
      parts.push({ name, blob, crc });
      bytes += blob.size;
      manifest.projects.push({
        ...p,
        editRevision: undefined, // Recovery lineage is local to the destination.
        originalType: blob.type,
        originalFile: name,
        originalBytes: blob.size,
        originalCrc32: crc,
      });
    } catch (e) {
      check(o);
      excluded.add(p.id);
      omitted.push(
        p.name +
          " (" +
          p.id +
          "): " +
          (e instanceof Error ? e.message : "Unreadable photo"),
      );
    }
    valid(bytes <= maxArchive, "Workspace exceeds 512 MiB.");
  }
  valid(!sources.size, "Orphaned workspace originals. Full backup stopped.");
  if (omitted.length) {
    if (!o.approvePartial)
      throw Error("Workspace backup failed. " + omitted.join("\n"));
    if (o.approvePartial([...omitted]) !== true)
      throw new DOMException("Partial backup cancelled.", "AbortError");
    manifest.versions = linkedVersions.filter((v) => !excluded.has(v.projectId));
    manifest.snapshots = linkedSnapshots.filter((v) => !excluded.has(v.projectId));
  }
  validate(manifest);
  await validateResources(manifest, 2);
  check(o, "Writing manifest");
  let used = 0;
  function encode(row: Project | ProjectSnapshot | ProjectVersion) {
    check(o);
    const record = { ...row, edit: encodeEdit(row.edit) };
    used += JSON.stringify(record).length;
    valid(used <= maxManifest, "Workspace manifest exceeds 32 MiB.");
    return record;
  }
  const meta = new Blob([
    JSON.stringify({
      ...manifest,
      projects: manifest.projects.map(encode),
      versions: manifest.versions.map(encode),
      snapshots: manifest.snapshots.map(encode),
    }),
  ]);
  valid(meta.size <= maxManifest, "Workspace manifest exceeds 32 MiB.");
  parts.push({
    name: "manifest.json",
    blob: meta,
    crc: await checksum(meta, o, "Checking manifest"),
  });
  const blob = assemble(parts);
  check(o, "Archive ready", 1, 1);
  if (!omitted.length) recordBackupGenerated(exportedAt);
  return {
    blob,
    projectCount: manifest.projects.length,
    warning,
    omitted,
    status: omitted.length ? "partial" : "complete",
    filename:
      "betistudio-workspace-" +
      (omitted.length ? "partial-" : "") +
      new Date(exportedAt).toISOString().slice(0, 10) +
      ".betiworkspace",
  };
}
export function counts() {
  return { imported: 0, preserved: 0, replaced: 0, skipped: 0, failed: 0 };
}
export type Counts = ReturnType<typeof counts>;
type RestoreOptions = Progress & {
  conflictMode?: WorkspaceConflictMode;
  confirmedReplace?: boolean;
};
export async function restoreWorkspaceArchive(
  file: Blob,
  o: RestoreOptions = {},
) {
  try {
    return await restore(file, o);
  } catch (error) {
    const cancelled =
      o.signal?.aborted ||
      (error instanceof DOMException && error.name === "AbortError");
    const cause = cancelled
      ? new DOMException("Workspace restore cancelled.", "AbortError")
      : error instanceof Error
        ? error
        : Error("Workspace restore failed.");
    throw Object.assign(cause, {
      counts: { ...counts(), failed: cancelled ? 0 : 1 },
    });
  }
}
async function restore(file: Blob, o: RestoreOptions) {
  const replace = o.conflictMode === "replace";
  valid(
    o.conflictMode === undefined || o.conflictMode === "preserve" || replace,
    "Unknown conflict policy.",
  );
  valid(
    !replace || o.confirmedReplace === true,
    "Confirm replacement before restoring.",
  );
  check(o, "Validating archive");
  const { manifest: m, entries } = await parseWorkspaceArchive(file, o);
  await validateResources(m, m.schemaVersion);
  const sources = new Map<string, Blob>();
  for (const [i, p] of m.projects.entries()) {
    check(o, "Checking " + p.name, i, m.projects.length);
    const source = entries
      .get(p.originalFile)!
      .blob.slice(0, p.originalBytes, p.originalType);
    await verifyPhoto(source);
    sources.set(p.id, source);
  }
  const details = {
    projects: counts(),
    folders: counts(),
    versions: counts(),
    snapshots: counts(),
    looks: counts(),
    favorites: counts(),
    brandKit: counts(),
    brandKits: counts(),
    shortcuts: counts(),
    templates: counts(),
    prefs: counts(),
  };
  const incompatible = new Set<string>();
  const plan = resourcePlan(m, replace, details);
  try {
    await db.transaction("rw", tables, async (tx) => {
      const abort = () => tx.abort();
      o.signal?.addEventListener("abort", abort, { once: true });
      try {
        check(o);
        async function merge<T extends { id: string; projectId?: string }>(
          table: Table<T, string>,
          rows: T[],
          stats: Counts,
        ) {
          for (const [i, row] of rows.entries()) {
            check(o, "Restoring " + table.name, i, rows.length);
            const existing = await table.get(row.id);
            if (existing && existing.projectId !== row.projectId)
              throw Error("Conflicting parent: " + row.id);
            if (row.projectId && incompatible.has(row.projectId)) {
              stats.skipped++;
              continue;
            }
            if (existing && !replace) {
              stats.preserved++;
              continue;
            }
            await table.put(row);
            stats[existing ? "replaced" : "imported"]++;
          }
        }
        await merge(foldersTable, m.folders, details.folders);
        for (const [i, entry] of m.projects.entries()) {
          check(o, "Restoring " + entry.name, i, m.projects.length);
          const {
            id,
            originalBytes,
            originalType,
            originalCrc32,
            originalFile,
            ...data
          } = entry;
          const old = await projectsTable.get(id),
            photo = await originalsTable.get(id);
          valid(!photo || old, "Original ID collision: " + originalFile);
          if (old) {
            const same =
              photo?.source?.size === originalBytes &&
              photo.source.type === originalType &&
              (await Dexie.waitFor(
                checksum(photo.source, o, "Comparing " + entry.name),
                120000,
              )) === originalCrc32;
            if (!same) {
              incompatible.add(id);
              if (replace)
                valid(
                  !(await snapshotsTable
                    .where("projectId")
                    .equals(id)
                    .count()) &&
                    !(await versionsTable
                      .where("projectId")
                      .equals(id)
                      .count()),
                  "Cannot reassign history to a different original.",
                );
            }
            if (!replace) {
              details.projects.preserved++;
              continue;
            }
          }
          await originalsTable.put({ id, source: sources.get(id)! });
          await projectsTable.put({
            ...data,
            id,
            generation: randomId(),
            revision: old ? old.revision + 1 : data.revision,
            editRevision: old ? old.revision + 1 : data.revision,
          });
          details.projects[old ? "replaced" : "imported"]++;
        }
        if (replace) incompatible.clear();
        await merge(versionsTable, m.versions, details.versions);
        await merge(snapshotsTable, m.snapshots, details.snapshots);
        await merge(looks, m.looks, details.looks);
        await merge(
          stars,
          m.favorites.map((id) => ({ id })),
          details.favorites,
        );
        check(o, "Finishing restore", 1, 1);
        plan.apply();
        check(o);
      } finally {
        o.signal?.removeEventListener("abort", abort);
      }
    });
  } catch (e) {
    plan.rollback();
    throw e;
  }
  const totals = counts();
  for (const c of Object.values(details))
    for (const k of Object.keys(totals) as (keyof Counts)[]) totals[k] += c[k];
  return {
    ...totals,
    details,
    omitted: m.omitted ?? [],
    importedProjects: details.projects.imported,
    skippedProjects: details.projects.preserved,
    importedFolders: details.folders.imported,
    importedLooks: details.looks.imported,
  };
}
