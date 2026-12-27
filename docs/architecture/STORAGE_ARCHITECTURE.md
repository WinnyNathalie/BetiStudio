# BetiStudio Storage & Backup Architecture

Last updated: 2026-12-27

## IndexedDB Schema (Dexie `BetiStudio`)

- **v1:** `projects: "id,updated"`, `originals: "id"`
- **v2:** `looks: "id"`, `stars: "id"`
- **v3 (Phase 03, non-destructive migration):**
  - `projects: "id,updated,folderId,deletedAt"` (adds optional `folderId`, `tags`, `favorite`, `deletedAt`)
  - `originals: "id"` (immutable original `Blob`s, never duplicated by snapshots or version checkpoints)
  - `looks: "id"` (custom presets)
  - `stars: "id"` (preset favorites, separate from `project.favorite`)
  - `folders: "id,name,updated"`
  - `versions: "id,projectId,created"` (lightweight edit checkpoints, max 20/project)
  - `snapshots: "id,projectId,created"` (named edit snapshots)

## LocalStorage Keys

- `beti:prefs`: Editor stage backdrop, default export format/quality, backup reminder interval & last generated timestamp.
- `beti:brand-kit`: Synchronized default Brand Kit for full backward compatibility.
- `beti:brand-kits`: Multiple Brand Kits + per-kit Brand Color Palettes (migrates `beti:brand-kit` automatically).
- `beti:product-templates`: Reusable Product Template Studio layouts.
- `beti:copied-adjustments` / `beti:selective-clipboard`: Quick & selective edit clipboards (with in-memory fallback on quota error).
- `beti:recent-presets`: Deduplicated list of up to 8 recently applied preset IDs.
- `beti:shortcuts`: User-customized keyboard shortcuts with browser-reserved key protection.
- `beti:recovery:<projectId>:<sessionId>` (legacy unsuffixed drafts remain readable): Ephemeral crash-recovery draft written while autosave is dirty and cleared on IndexedDB commit.

## Backup Formats

1. **Single Project (`.beti`):** Binary `BETI0001` header + JSON edit payload + original photo Blob + CRC32 checksum. Backward compatibility preserved.
2. **Complete Workspace (`.betiworkspace`):** ZIP archive containing versioned `manifest.json` (projects, folders, versions, snapshots, custom presets, favorites, Brand Kit, prefs) + `originals/<id>.<ext>` with per-file byte length and CRC32 integrity checks. Default restore mode (`preserve`) keeps existing records by ID. See [archive formats](BACKUP_FORMAT.md) and [migration](DATA_MIGRATION.md).
3. **Preset Library (`.json`):** Versioned `beti-preset-library` JSON with 8 MB UTF-8 byte limit, duplicate ID deduplication, `built-` ID protection, and transactional Dexie import.

## Phase 09A portability audit

All seven Dexie stores are portable, including original blobs, project folder, tags, favorites, deletion status, thumbnail, edit, history and snapshot data. Embedded LUTs travel with their edits. Custom preset favorites reference a known built-in or an included preset. Project generation is regenerated on import. A thumbnail is derived but carried for immediate display.

Portable local settings include both kit keys with embedded logos, palettes and default selection, saved template layouts and text layers, shortcut map, stage tone, export type, quality and reminder interval. Built-in templates remain application data. Last generation and dismissal timestamps belong to the destination. Recovery drafts, selection and clipboard state, recent preset IDs, installation state, cached assets, storage persistence and runtime capability probes stay on the device. No network upload is involved.

## Phase 09F.1 · Draft lifecycle

1. Project creation writes the original Blob and project together at revision 1. A draft cannot recreate a missing original. A normal reopen validates the edit and fills older adjustment defaults.
2. Every guarded project update advances the general revision. The optional unindexed `editRevision` stores the last general revision that changed edit content. Renaming and thumbnail saves compare edit values to the persisted record, including typed LUT entries. Favorites, tags, folders, soft delete and restore go through metadata patches. Those writes preserve the previous edit boundary. An old record seeds it from the preceding general revision. A later metadata timestamp cannot acknowledge another tab's unsaved edit.
3. Each dirty editor writes its own local draft with project ID, session, generation, base revision, name, optional last saved `baseName`, timestamp and encoded edit. On success the save loop rebases any pending changes, or clears its session key once drained. Failed writes leave the dirty warning and available draft. Revision and generation checks still apply to every editor save. Reopen after a cross-tab conflict.
4. Scan matching keys and generations only. Exclude deleted parents, invalid records and effective duplicates. Prefer directly recoverable candidates over version conflicts, then compare draft times within that class. A positive timestamp is required, but equality with or age relative to the project clock does not determine persistence. Only one candidate is shown at a time.
5. For an unchanged open editor, direct restore requires `(editRevision ?? revision) <= draft.revision <= revision`. Preserve the latest project name unless the revision is identical or the committed name still matches the draft base name. Keep other metadata from the current project. A competing edit or ambiguous older lineage permits a separate .beti download. No automatic overwrite or cross-session merge occurs.
6. Restore commits to undo history and flushes autosave. Only successful persistence or confirmed discard requests removal of the displayed draft, with a raw value reread before removal. Dismiss only hides the prompt. A concurrent write between reread and removal cannot be excluded with localStorage. Do not use recovery as an archive.
7. Trash blocks reopen until restore. Permanent deletion removes the project and its original. Separate local draft keys can outlive the parent and cannot restore a missing source. Workspace Preserve leaves existing projects intact. An imported or replaced record has a new generation and edit boundary. Device drafts and the local edit boundary are not portable. See [migration](DATA_MIGRATION.md).
