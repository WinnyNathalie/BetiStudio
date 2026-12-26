# Phase 09A · Data integrity

Ready for independent review against `development/betistudio-next` at `0966cd59fd09d38e0d984b7150fb58f1fd09b091`. Implementation checkpoint `6fae330`. No merge, deployment or Phase 09B work.

## Changes and verification targets

| Review | Behavior to verify |
| --- | --- |
| REV-01 | Save, reopen, duplicate, back up and restore a project with denoise, perspective, clone and LUT. Compare typed tables, original bytes, edit values and PNG output. |
| REV-02 | Restore older presets, folders, snapshots and versions over newer data. Preserve keeps edits and imports compatible missing children. Replace needs confirmation. Check counts, wrong parents, rollback and quota failure. |
| REV-03 | Remove an original in a disposable profile. Verify named errors, explicit partial approval, excluded history, cancellation and unchanged full-backup timestamp. |
| REV-04 | With two tabs, change metadata, delete or restore a project and attempt a stale save. Verify destination records, independent draft keys, unsaved backup option and generation changes on replacement. |
| REV-11 | Restore into a new profile and inspect folders, trash, tags, stars, history, kits, logo, palette, default, template layers, shortcuts and portable preferences. |
| REV-12 | Review bounded ZIP parsing, duplicate and oversized entries, checksum and abort behavior. Verify limits before testing larger libraries. |

## Local results

- Lint, TypeScript, 112 tests in 23 files and production build passed. Vite reports a 562.22 kB JS chunk, 177.41 kB gzip. The baseline also exceeded 500 kB.
- All 15 Playwright scripts passed using isolated Chrome profiles. The baseline recipe locator matched two buttons. Its exact accessible label now identifies the primary preset, with the original assertions retained.
- Native IndexedDB versions 10 and 20 upgraded to Dexie v3 with identical 734,667-byte originals. Both Phase 08 fixtures opened. The fresh-profile test verified rendered PNG equality. Injected quota failure and cancellation rolled back the tested restore.
- One run on the implementation checkpoint used 20 projects referencing copies of the same sample JPEG. Generation took 2,752 ms and restore took 2,882 ms for 15,074,961 bytes. A previous concurrent run took 5,131 and 4,482 ms. These are local wall-clock observations. Peak memory, maximum-size workspaces, physical phones and other browser engines were not measured.

## Reproduction in PowerShell

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
Get-ChildItem -File check-*.mjs | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE -ne 0) { throw $_.Name }
}
```

Chrome must be installed. The scripts create disposable browser contexts. Keep fixtures separate from personal data.

## Review limits

The 512 MiB ZIP and 32 MiB manifest limits are guardrails. Browser quota and image decode memory may impose lower limits. Photo data uses Blob slices, while JSON and individual image decodes still require memory. Cancel is cooperative. Recovery drafts are quota-dependent. Settings rollback compensates for ordinary errors across localStorage and IndexedDB. A process crash between commits or simultaneous external settings changes can still require manual recovery. CRC32 detects corruption, not malicious authorship.

Consult `docs/reviews/PHASE_09A_EXTERNAL_REVIEW.md`, `docs/reviews/PHASE_09A_BASELINE.md`, `docs/reviews/PHASE_09A_DATA_INTEGRITY.md`, `docs/architecture/BACKUP_FORMAT.md`, `docs/architecture/DATA_MIGRATION.md` and `docs/architecture/STORAGE_ARCHITECTURE.md`.
