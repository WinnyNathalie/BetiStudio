# Phase 03 Progress: Storage, Backup and Data Safety

- **Branch:** `feature/phase-03-data-safety`
- **Status:** Complete
- **Date:** 2026-12-26

## Completed Items

- **Dexie v3 Migration (`src/projects.ts`):** Preserves v1 (`projects`, `originals`) and v2 (`looks`, `stars`) stores without destructive resets; adds `folders`, `versions`, and `snapshots` tables plus indexed `folderId` and `deletedAt` fields on `projects`.
- **FR-34 Project Folders:** Create, rename, and delete folders (unassigning projects safely without deleting them), filter by folder or unassigned, show project counts per folder.
- **FR-35 Tags and Favorites:** Separate project favorites (`project.favorite`) from preset favorites (`stars`), multi-tag support, tag filter chips, favorites toggle, combined search.
- **FR-36 Recycle Bin:** Soft delete (`deletedAt`) preserving originals, dedicated Trash view with badge count, deleted date, restore, permanent delete, and Empty Recycle Bin with explicit confirmation.
- **FR-37 Bulk Project Management:** Multi-select mode with Select all, Clear, Move to folder, Add tag, Favorite, Bulk `.beti` backup, and Bulk move to Trash.
- **FR-38 Complete Workspace Backup (`.betiworkspace`):** Versioned ZIP archive (`src/workspaceBackup.ts`) with `manifest.json`, CRC32 checksum validation per original, conflict modes (`preserve` default vs `replace`), progress reporting, cancellation, and drag-and-drop restore.
- **FR-39 Storage Manager:** Byte breakdown in Settings across active originals, thumbnails, Recycle Bin, and presets/versions, plus persistent storage request and Empty Recycle Bin cleanup.
- **FR-40 Automatic Recovery:** Local crash-recovery drafts (`src/recovery.ts`, `useAutosave.ts`) cleared on successful IndexedDB commit, with an in-editor Restore/Discard recovery banner on reopen.
- **FR-41 Backup Reminder:** Configurable reminder interval (`Off`, `7`, `14`, `30` days), dismissible banner, and explicit distinction between generating a backup file and external storage.
- **FR-42 Project Version History:** Lightweight edit checkpoints (`VersionsDialog.tsx`) without duplicating originals, auto-saving `"Before restore"` when restoring a previous checkpoint, retention cap (20 checkpoints/project).
