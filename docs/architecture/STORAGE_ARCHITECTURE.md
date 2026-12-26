# BetiStudio Storage & Backup Architecture

Last updated: 2026-12-26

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
- `beti:recovery:<projectId>`: Ephemeral crash-recovery draft written while autosave is dirty and cleared on IndexedDB commit.

## Backup Formats

1. **Single Project (`.beti`):** Binary `BETI0001` header + JSON edit payload + original photo Blob + CRC32 checksum. Backward compatibility preserved.
2. **Complete Workspace (`.betiworkspace`):** ZIP archive containing versioned `manifest.json` (projects, folders, versions, snapshots, custom presets, favorites, Brand Kit, prefs) + `originals/<id>.<ext>` with per-file byte length and CRC32 integrity checks. Default restore mode (`preserve`) never overwrites existing projects.
3. **Preset Library (`.json`):** Versioned `beti-preset-library` JSON with 8 MB UTF-8 byte limit, duplicate ID deduplication, `built-` ID protection, and transactional Dexie import.
