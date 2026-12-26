# Original external review and scope

Phase 09A is a NEW development phase based on an external independent
code review conducted by ChatGPT after Antigravity completed Phase 08.

There is no existing Phase 09A checkpoint in the repository.

You are responsible for creating the initial Phase 09A documentation,
implementing the fixes, and maintaining the development checkpoint.

Use the following independent review findings as the authoritative
requirements for Phase 09A.

Repository:
WinnyNathalie/BetiStudio

Reviewed integration branch:
development/betistudio-next

Reviewed commit:
0966cd59fd09d38e0d984b7150fb58f1fd09b091

Working branch:
fix/phase-09a-data-integrity

Verify the latest integration branch before implementation.

============================================================
EXTERNAL INDEPENDENT REVIEW — PHASE 09A
============================================================

REV-01 — Advanced .beti Backup Compatibility
Severity: CRITICAL
Status: Independently reproduced

Affected files:
- src/engine.ts
- src/backup.ts
- src/lut.ts
- src/projects.ts
- src/workspaceBackup.ts
- src/recovery.ts

Problem:

The Edit interface supports additional optional properties:

- denoise
- perspective
- retouch
- lut

The existing backup validator derives allowed properties from
Object.keys(initialEdit()) and manually adds legacy mask properties.

Valid advanced editing configurations are rejected during backup.

Independently reproduced configurations:

Denoise:
{ luminance: 10, color: 5, detail: 50 }

Perspective:
{ vertical: 10, horizontal: 0, distortion: 0 }

LUT:
A valid parsed 2x2x2 .cube LUT with enabled: true and intensity: 100.

Observed error:

"Invalid or damaged BetiStudio backup."

Required fix:

- Implement explicit versioned Edit serialization and validation.
- Support all legitimate current Edit properties.
- Preserve backward compatibility with existing .beti files.
- Correctly serialize and reconstruct Float32Array LUT tables.
- Audit unsafe JSON cloning throughout project duplication,
  snapshots, version history, recovery, and workspace backup.
- Preserve original image bytes.
- Reject invalid and corrupted data appropriately.

Acceptance criteria:

A valid advanced project must complete:

Edit -> Save -> Reopen -> Backup -> Restore -> Export

Verify edit equivalence, typed-array integrity, original image
bytes, and equivalent rendered output.

============================================================

REV-02 — Workspace Preserve Mode Overwrites Existing Data
Severity: CRITICAL
Status: Independently reproduced

Affected file:
- src/workspaceBackup.ts

Reproduction:

1. Create a custom preset with ID "one" and name "old".
2. Generate a workspace backup.
3. Rename the existing preset to "new".
4. Restore the previous archive using default Preserve mode.
5. Inspect the existing preset.

Expected:
Preset name remains "new".

Actual:
Preset name becomes "old".

Root cause:

Preserve mode performs conflict checks for selected project
and folder records, but other records are written through
bulkPut() without equivalent conflict protection.

Affected categories include:

- Custom presets.
- Snapshots.
- Version history.
- Other persistent resources requiring consistent conflict handling.

Required fix:

- Implement consistent Preserve and Replace policies.
- Preserve must never silently overwrite existing user records.
- Replace must require explicit confirmation.
- Maintain referential integrity.
- Validate incoming records before database mutation.
- Handle conflicting parent and child records.
- Prevent partial writes after failure.
- Return accurate imported, preserved, replaced, skipped,
  and failed counts.

Acceptance criteria:

Restoring an older archive in Preserve mode must leave all
existing destination records unchanged while importing valid
missing resources.

Test actual persisted IndexedDB data.

============================================================

REV-03 — Workspace Backup Silently Skips Missing Originals
Severity: CRITICAL
Status: Independently reproduced

Affected file:
- src/workspaceBackup.ts

Relevant existing logic:

if (!orig?.source) continue;

Reproduction:

1. Create a valid project.
2. Remove its corresponding original image record inside an
   isolated testing database.
3. Generate a complete workspace backup.

Observed result:

- Existing project records: 1.
- Available originals: 0.
- Exported projects: 0.
- Archive generation succeeds.
- No appropriate error is raised.

The backup generation timestamp may still be updated.

Required fix:

- Add workspace integrity preflight validation.
- Detect missing, empty, invalid, or unreadable originals.
- Detect missing required project resources.
- Report affected projects explicitly.
- Do not silently exclude missing project data.
- Distinguish complete, partial, cancelled, and failed backups.
- Require explicit user approval for partial backup.
- Do not update complete backup reminders after incomplete,
  cancelled, or failed operations.

Acceptance criteria:

A workspace missing a required original must never be reported
as a successfully completed full backup.

============================================================

REV-04 — Stale Autosave Reverses Soft Deletion
Severity: HIGH
Status: Independently reproduced

Affected files:

- src/projects.ts
- src/prototype/useAutosave.ts
- src/recovery.ts
- src/prototype/Editor.tsx
- src/prototype/Prototype.tsx

Reproduction:

1. Create and save a project.
2. Retain the original editor session and project revision.
3. Execute softDeleteProject(projectId).
4. Verify listDeletedProjects() returns one deleted project.
5. Save the stale editor session using save().
6. Inspect listDeletedProjects() again.

Expected:
The project remains deleted and the stale save is rejected.

Actual:
The deleted project count changes from 1 to 0.

Root cause:

Soft deletion updates deletedAt without consistently changing
the project revision.

Autosave subsequently writes an outdated complete project object.

Similar risks exist for:

- Folder assignment.
- Favorite changes.
- Tags.
- Metadata updates.
- Project restoration.
- Workspace replacement.

Required fix:

- Implement consistent optimistic concurrency control.
- Perform revision validation and writes in the same transaction.
- Use appropriate field-level updates.
- Prevent stale writes from resurrecting deleted projects.
- Preserve newer metadata during editor saves.
- Handle replacement and permanent deletion conflicts.
- Isolate recovery drafts across multiple editing sessions.
- Prevent one browser tab from clearing another tab's
  unsaved recovery draft.
- Provide safe conflict recovery options.

Acceptance criteria:

No stale editor may silently overwrite newer project state,
remove newer metadata, or resurrect deleted projects.

Use actual multi-tab browser integration tests.

============================================================

REV-11 — Incomplete Workspace Backup Coverage
Severity: HIGH
Status: Confirmed through source code review

Affected files:

- src/workspaceBackup.ts
- src/brand.ts
- src/brandKits.ts
- src/productTemplates.ts
- src/prefs.ts
- src/shortcuts.ts
- src/projects.ts

Problem:

The current workspace backup uses the legacy single Brand Kit
configuration through loadBrandKit().

Later phases introduced additional persistent resources that
are not fully represented in the workspace manifest.

Required fix:

Audit all persistent user-created resources and ensure complete
portable workspace coverage, including:

- Original photographs.
- Projects.
- Advanced editing states.
- Folders.
- Tags.
- Favorites.
- Recycle Bin status.
- Snapshots.
- Version history.
- Custom presets.
- Preset favorites.
- Multiple Brand Kits.
- Brand logos.
- Brand palettes.
- Default Brand Kit selection.
- Product templates.
- Template text layers.
- Custom keyboard shortcuts.
- Portable application preferences.
- LUT resources.
- Other legitimate persistent user-created resources.

Explicitly distinguish portable user data from transient,
device-specific, and derived application data.

Preserve compatibility with existing .betiworkspace files.

Acceptance criteria:

Export a populated workspace and restore it into a completely
fresh browser profile.

Verify all supported portable user data, relationships, original
image bytes, editable states, and rendered output.

============================================================

REV-12 — Workspace Memory and Archive Resource Handling
Severity: HIGH
Status: Architecture risk confirmed through source code review.
Large-workspace failure has not yet been independently benchmarked.

Affected file:
- src/workspaceBackup.ts

Current implementation includes:

- Whole-file arrayBuffer().
- zipSync().
- unzipSync().
- Accumulation of original images in memory.
- Additional archive byte-array copies.
- Synchronous archive processing.

Potential consequences:

- Excessive memory consumption.
- Main thread blocking.
- Browser freezing.
- Failed backup of large workspaces.
- Incomplete cancellation.
- Excessive resource allocation during archive import.

Required fix:

- Evaluate incremental or asynchronous archive processing.
- Use existing fflate streaming capabilities where appropriate.
- Avoid unnecessary complete workspace copies.
- Process resources incrementally.
- Apply appropriate resource limits.
- Validate archive structure and resource declarations.
- Handle duplicate entries and invalid references.
- Implement meaningful progress reporting.
- Implement effective cancellation.
- Preserve existing data after failure.
- Provide safe fallback behavior for unsupported browsers.
- Document realistic workspace size limitations.

Acceptance criteria:

Workspace backup and restore must handle representative workloads
safely and predictably.

Benchmark where environment resources permit.

Do not fabricate performance or memory measurements.

============================================================
BASELINE TEST RESULTS FROM THE INDEPENDENT REVIEW
============================================================

ESLint: PASS
TypeScript: PASS
Unit tests: 107/107 PASS
Production build: PASS

Browser automation:

check-editor.mjs: PASS
check-backup.mjs: PASS
check-batch.mjs: PASS
check-brush.mjs: PASS
check-color.mjs: PASS
check-detail.mjs: PASS
check-features.mjs: PASS
check-offline.mjs: PASS
check-stability.mjs: PASS
check-recipes.mjs: FAIL

Known unrelated baseline failure:

check-recipes.mjs uses an ambiguous selector for "My warm look".

The same preset appears in Recent Presets and the primary
preset list.

The recipe workflow passed when independently retested using
a semantically scoped selector.

Record this as a pre-existing regression if reproduced.

Do not expand Phase 09A into unrelated editing or UI work.

============================================================
MANDATORY INITIAL DOCUMENTATION
============================================================

Create the following document before or alongside implementation:

docs/reviews/PHASE_09A_EXTERNAL_REVIEW.md

Record all six findings above, their severity, reproduction
steps, expected results, actual results, and acceptance criteria.

This document becomes the original external review reference
for subsequent development sessions.

Also create or update:

docs/reviews/PHASE_09A_BASELINE.md
docs/reviews/PHASE_09A_DATA_INTEGRITY.md
docs/architecture/BACKUP_FORMAT.md
docs/architecture/DATA_MIGRATION.md
docs/architecture/STORAGE_ARCHITECTURE.md
docs/DEVELOPMENT_STATUS.md
docs/FEATURE_MATRIX.md
docs/PHASE_09A_HANDOFF.md

Maintain a persistent checkpoint after each completed finding.

============================================================
EXECUTION INSTRUCTIONS
============================================================

You now have the original external review findings.

There is no previous Phase 09A implementation checkpoint to find.

Start Phase 09A from the verified integration branch.

Proceed with:

1. Repository audit.
2. Baseline validation.
3. Reproduction of confirmed defects.
4. Regression tests demonstrating the failures.
5. Implementation of all six findings.
6. Database migration testing.
7. Historical backup compatibility testing.
8. Multi-tab browser integration testing.
9. Fresh-profile workspace round-trip testing.
10. Full regression validation.
11. Documentation.
12. Focused Git commits.
13. Push the development branch.
14. Create a pull request against development/betistudio-next.
15. Prepare an independent review handoff.

Preserve all existing project features, visual identity,
local-first architecture, and offline functionality.

Do not delete existing user data.

Use isolated testing databases and browser profiles.

Do not stop after planning or documentation.

Continue implementation autonomously.

Do not proceed to Phase 09B.

Do not merge into main.

Do not deploy to production.

Report final results in Bahasa Indonesia.

Begin implementation now.