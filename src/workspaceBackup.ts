import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { loadBrandKit, saveBrandKit, type BrandKitConfig } from "./brand";
import { loadPrefs, recordBackupGenerated, savePrefs, type BetiPrefs } from "./prefs";
import {
  db,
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

export type WorkspaceManifest = {
  schemaVersion: 1;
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
  brandKit: BrandKitConfig;
  prefs: BetiPrefs;
};

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});

export function crc32Bytes(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  }
  return ~crc >>> 0;
}

function extForMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export async function buildWorkspaceArchive(options?: {
  onProgress?: (stage: string, done: number, total: number) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; projectCount: number; filename: string }> {
  const { onProgress, signal } = options ?? {};
  const checkAbort = () => {
    if (signal?.aborted) throw Error("Workspace backup cancelled.");
  };

  checkAbort();
  onProgress?.("Reading workspace records…", 0, 1);

  const [allProjects, allFolders, allVersions, allSnapshots, allLooks, allStars] =
    await Promise.all([
      projectsTable.toArray(),
      foldersTable.toArray(),
      versionsTable.toArray(),
      snapshotsTable.toArray(),
      looks.toArray(),
      stars.toArray(),
    ]);

  const files: Record<string, Uint8Array> = {};
  const manifestProjects: WorkspaceManifest["projects"] = [];
  const total = Math.max(1, allProjects.length);

  for (let i = 0; i < allProjects.length; i++) {
    checkAbort();
    const proj = allProjects[i];
    onProgress?.(`Packing ${proj.name}…`, i, total);
    const orig = await originalsTable.get(proj.id);
    if (!orig?.source) continue;
    const bytes = new Uint8Array(await orig.source.arrayBuffer());
    const mime = orig.source.type || "image/jpeg";
    const originalFile = `originals/${proj.id}.${extForMime(mime)}`;
    files[originalFile] = bytes;
    manifestProjects.push({
      ...proj,
      originalFile,
      originalType: mime,
      originalBytes: bytes.byteLength,
      originalCrc32: crc32Bytes(bytes),
    });
  }

  checkAbort();
  onProgress?.("Writing workspace manifest…", total, total);

  const manifest: WorkspaceManifest = {
    schemaVersion: 1,
    kind: "beti-workspace-backup",
    exportedAt: Date.now(),
    projects: manifestProjects,
    folders: allFolders,
    versions: allVersions,
    snapshots: allSnapshots,
    looks: allLooks,
    favorites: allStars.map((s) => s.id),
    brandKit: loadBrandKit(),
    prefs: loadPrefs(),
  };

  files["manifest.json"] = strToU8(JSON.stringify(manifest, null, 2));
  const zipped = zipSync(files, { level: 0 });
  const copy = new Uint8Array(zipped.byteLength);
  copy.set(zipped);
  const blob = new Blob([copy], { type: "application/octet-stream" });
  const dateStamp = new Date().toISOString().slice(0, 10);
  recordBackupGenerated();
  return {
    blob,
    projectCount: manifestProjects.length,
    filename: `betistudio-workspace-${dateStamp}.betiworkspace`,
  };
}

export function parseWorkspaceArchive(bytes: Uint8Array): {
  manifest: WorkspaceManifest;
  entries: Record<string, Uint8Array>;
} {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    throw Error("Invalid or damaged .betiworkspace archive.");
  }
  const rawManifest = entries["manifest.json"];
  if (!rawManifest) {
    throw Error("Workspace backup is missing manifest.json.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(rawManifest));
  } catch {
    throw Error("Workspace manifest is corrupted.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw Error("Invalid workspace manifest format.");
  }
  const m = parsed as Partial<WorkspaceManifest>;
  if (m.schemaVersion !== 1 || m.kind !== "beti-workspace-backup") {
    throw Error("Unsupported BetiStudio workspace backup version.");
  }
  if (!Array.isArray(m.projects)) {
    throw Error("Workspace manifest is missing projects.");
  }

  for (const p of m.projects) {
    const origBytes = entries[p.originalFile];
    if (!origBytes) {
      throw Error(`Workspace backup is missing photo data for "${p.name}".`);
    }
    if (origBytes.byteLength !== p.originalBytes) {
      throw Error(`Photo data size mismatch for "${p.name}".`);
    }
    if (crc32Bytes(origBytes) !== p.originalCrc32) {
      throw Error(`Photo data checksum failed for "${p.name}".`);
    }
  }

  return { manifest: m as WorkspaceManifest, entries };
}

export async function restoreWorkspaceArchive(
  file: Blob,
  options?: {
    conflictMode?: WorkspaceConflictMode;
    onProgress?: (stage: string, done: number, total: number) => void;
    signal?: AbortSignal;
  },
): Promise<{
  importedProjects: number;
  skippedProjects: number;
  importedFolders: number;
  importedLooks: number;
}> {
  const { conflictMode = "preserve", onProgress, signal } = options ?? {};
  const checkAbort = () => {
    if (signal?.aborted) throw Error("Workspace restore cancelled.");
  };

  checkAbort();
  onProgress?.("Validating workspace archive…", 0, 1);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { manifest, entries } = parseWorkspaceArchive(bytes);

  let importedProjects = 0;
  let skippedProjects = 0;
  const total = Math.max(1, manifest.projects.length);

  await db.transaction(
    "rw",
    [
      projectsTable,
      originalsTable,
      foldersTable,
      versionsTable,
      snapshotsTable,
      looks,
      stars,
    ],
    async () => {
      if (Array.isArray(manifest.folders) && manifest.folders.length) {
        for (const folder of manifest.folders) {
          const exists = await foldersTable.get(folder.id);
          if (!exists || conflictMode === "replace") {
            await foldersTable.put(folder);
          }
        }
      }

      for (let i = 0; i < manifest.projects.length; i++) {
        checkAbort();
        const entry = manifest.projects[i];
        onProgress?.(`Restoring ${entry.name}…`, i + 1, total);
        const existing = await projectsTable.get(entry.id);
        if (existing && conflictMode === "preserve") {
          skippedProjects += 1;
          continue;
        }
        const origData = entries[entry.originalFile];
        const copy = new Uint8Array(origData.byteLength);
        copy.set(origData);
        const source = new Blob([copy], { type: entry.originalType });
        const cleanProject: Project = {
          id: entry.id,
          version: 1,
          name: entry.name,
          updated: entry.updated,
          edit: entry.edit,
          revision: Math.max(1, entry.revision || 1),
          sample: Boolean(entry.sample),
          thumbnail: entry.thumbnail,
          folderId: entry.folderId ?? null,
          tags: Array.isArray(entry.tags) ? entry.tags : [],
          favorite: Boolean(entry.favorite),
          deletedAt: entry.deletedAt ?? null,
        };
        await originalsTable.put({ id: cleanProject.id, source });
        await projectsTable.put(cleanProject);
        importedProjects += 1;
      }

      if (Array.isArray(manifest.versions) && manifest.versions.length) {
        await versionsTable.bulkPut(manifest.versions);
      }
      if (Array.isArray(manifest.snapshots) && manifest.snapshots.length) {
        await snapshotsTable.bulkPut(manifest.snapshots);
      }
      if (Array.isArray(manifest.looks) && manifest.looks.length) {
        await looks.bulkPut(manifest.looks);
      }
      if (Array.isArray(manifest.favorites) && manifest.favorites.length) {
        await stars.bulkPut(manifest.favorites.map((id) => ({ id })));
      }
    },
  );

  if (manifest.brandKit && conflictMode === "replace") {
    try {
      saveBrandKit(manifest.brandKit);
    } catch {
      // Ignore storage quota if logo is oversized.
    }
  }
  if (manifest.prefs && conflictMode === "replace") {
    savePrefs(manifest.prefs);
  }

  return {
    importedProjects,
    skippedProjects,
    importedFolders: manifest.folders?.length ?? 0,
    importedLooks: manifest.looks?.length ?? 0,
  };
}
