# BetiStudio Feature Matrix

Last updated: 2026-12-27

Read the 09D, 09E, 09F and 09F.1 audits below before the earlier milestone snapshots. Verified means implemented and exercised for the named evidence. Verified core or implemented means partial verification. Unavailable covers implemented paths outside the test environment. Deferred items have no new implementation in this cycle. Limits include confirmed edge cases and intentional boundaries. See [visual acceptance and triage](PHASE_09F_REGRESSION_QA.md).

| Requirement ID | Feature Name | Phase | Status | Relevant Source Files | Automated Test Coverage | Known Limitations | Related Commit / Branch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BUG-01..06 | Stability Fixes & Follow-up Hardening | Phase 01 | VERIFIED | `src/prefs.ts`, `src/brand.ts`, `src/projects.ts`, `src/prototype/Editor.tsx` | `src/prefs.test.ts`, `src/brand.test.ts`, `src/exportPlan.test.ts`, `check-stability.mjs` | Single-kit logo still in `localStorage` for legacy compat | `647415f` / `0e6869f` (`fix/phase-01-followup`) |
| P02-1..6 | Architecture, Modularization, LUT/Worker Perf, Benchmarks, Cleanup | Phase 02 | VERIFIED | `src/engine.ts`, `src/exportPlan.ts`, `src/renderWorker.ts`, `src/renderClient.ts`, `src/prototype/editor/*` | `src/exportPlan.test.ts`, `src/renderClient.test.ts`, `scripts/bench-phase02.mjs`, `check-editor.mjs` | Preview rendering runs sync on main thread using fast LUTs; worker client available for async offload | `f0ab0fe` / `8b0ae5c` (`refactor/phase-02-performance`) |
| FR-34 | Project Folders | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/Prototype.tsx` | `check-editor.mjs`, `npm test` | Single-level folders (no nested subfolders) | `803742d` (`feature/phase-03-data-safety`) |
| FR-35 | Tags and Project Favorites | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/Prototype.tsx` | `check-editor.mjs`, `npm test` | Up to 20 tags per project | `803742d` (`feature/phase-03-data-safety`) |
| FR-36 | Recycle Bin (Soft Delete) | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/Prototype.tsx` | `check-editor.mjs`, `check-backup.mjs` | Manual empty only (no auto-purge by design) | `803742d` (`feature/phase-03-data-safety`) |
| FR-37 | Bulk Project Management | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/Prototype.tsx` | `check-editor.mjs` | Bulk `.beti` backup triggers sequential downloads | `803742d` (`feature/phase-03-data-safety`) |
| FR-38 | Complete Workspace Backup (`.betiworkspace`) | Phase 03 | VERIFIED | `src/workspaceBackup.ts`, `src/prototype/SettingsDialog.tsx` | `src/phase03.test.ts`, `check-backup.mjs` | Phase 09A uses Blob slices and bounded ZIP32. See [limits](architecture/BACKUP_FORMAT.md) | `803742d` (`feature/phase-03-data-safety`) |
| FR-39 | Storage Manager | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/SettingsDialog.tsx` | `npm test`, `check-stability.mjs` | Browser quota estimates depend on `navigator.storage.estimate()` | `803742d` (`feature/phase-03-data-safety`) |
| FR-40 | Automatic Crash Recovery | Phase 03 | VERIFIED | `src/recovery.ts`, `src/prototype/useAutosave.ts`, `src/prototype/Editor.tsx` | `src/phase03.test.ts` | Best-effort `localStorage` draft subject to browser quota | `803742d` (`feature/phase-03-data-safety`) |
| FR-41 | Backup Reminder | Phase 03 | VERIFIED | `src/prefs.ts`, `src/prototype/Prototype.tsx`, `src/prototype/SettingsDialog.tsx` | `src/phase03.test.ts` | Tracks backup file generation, cannot verify external storage | `803742d` (`feature/phase-03-data-safety`) |
| FR-42 | Project Version History | Phase 03 | VERIFIED | `src/projects.ts`, `src/prototype/editor/VersionsDialog.tsx` | `npm test` | Retention capped at 20 checkpoints per project | `803742d` (`feature/phase-03-data-safety`) |
| FR-01 | History Panel | Phase 04 | VERIFIED | `src/prototype/editor/useEditorHistory.ts`, `src/prototype/editor/HistorySnapshotsDialog.tsx` | `check-editor.mjs`, `check-color.mjs` | Session-scoped undo stack (up to 50 steps) | `427b726` (`feature/phase-04-editing-experience`) |
| FR-02 | Snapshots | Phase 04 | VERIFIED | `src/projects.ts`, `src/prototype/editor/HistorySnapshotsDialog.tsx` | `npm test` | References original without duplicating Blob | `427b726` (`feature/phase-04-editing-experience`) |
| FR-03 | Compare Versions | Phase 04 | VERIFIED | `src/prototype/Editor.tsx`, `src/prototype/editor/HistorySnapshotsDialog.tsx` | `check-stability.mjs` | Split comparison between current and original or any saved snapshot | `427b726` (`feature/phase-04-editing-experience`) |
| FR-04 | Fullscreen Editing | Phase 04 | VERIFIED | `src/prototype/Editor.tsx` | `npm test` | Falls back to panel-collapse distraction-free mode if Fullscreen API unavailable | `427b726` (`feature/phase-04-editing-experience`) |
| FR-05 | Selective Copy and Paste | Phase 04 | VERIFIED | `src/selectiveCopy.ts`, `src/prototype/editor/SelectiveCopyDialog.tsx` | `src/phase04.test.ts` | Mask coordinates copied as-is without cross-aspect remap | `427b726` (`feature/phase-04-editing-experience`) |
| FR-06 | True 100% Zoom (`1:1`) | Phase 04 | VERIFIED | `src/prototype/Editor.tsx` | `check-stability.mjs` | Capped at 4,000 px preview side for memory safety | `427b726` (`feature/phase-04-editing-experience`) |
| FR-07 | Mouse Wheel Adjustment | Phase 04 | VERIFIED | `src/prototype/Editor.tsx` | `npm test` | Active only on focused range inputs | `427b726` (`feature/phase-04-editing-experience`) |
| FR-08 | Temporary Disable Adjustment Groups | Phase 04 | VERIFIED | `src/adjustmentGroups.ts`, `src/prototype/Editor.tsx` | `src/phase04.test.ts` | Session bypass state; underlying values preserved | `427b726` (`feature/phase-04-editing-experience`) |
| FR-09 | Recent Presets | Phase 04 | VERIFIED | `src/recentPresets.ts`, `src/prototype/Looks.tsx` | `src/phase04.test.ts` | Stores up to 8 most recent preset IDs | `427b726` (`feature/phase-04-editing-experience`) |
| FR-10 | Custom Keyboard Shortcuts | Phase 04 | VERIFIED | `src/shortcuts.ts`, `src/prototype/HelpDialog.tsx`, `src/prototype/Editor.tsx` | `src/phase04.test.ts` | Browser-reserved combos blocked | `427b726` (`feature/phase-04-editing-experience`) |
| FR-26 | Batch Watermark | Phase 05 | VERIFIED | `src/batch.ts`, `src/prototype/Batch.tsx` | `check-batch.mjs` | Applies active default Brand Kit in ZIP mode | `fa5aeb5` (`feature/phase-05-batch-export`) |
| FR-27 | Batch Social Framing | Phase 05 | VERIFIED | `src/batch.ts`, `src/prototype/Batch.tsx` | `check-batch.mjs` | All 9 frame styles + matte colors in ZIP mode | `fa5aeb5` (`feature/phase-05-batch-export`) |
| FR-28 | Multi-Size Export (ZIP Profiles) | Phase 05 | VERIFIED | `src/multiExport.ts`, `src/prototype/editor/ExportDialog.tsx` | `src/phase05.test.ts` | 5 standard profiles; custom profile editor can be added later | `fa5aeb5` (`feature/phase-05-batch-export`) |
| FR-29 | Target File Size | Phase 05 | VERIFIED | `src/targetSize.ts`, `src/prototype/editor/ExportDialog.tsx` | `npm test` | JPEG/WebP only (PNG lossless limitation documented in UI) | `fa5aeb5` (`feature/phase-05-batch-export`) |
| FR-30 | Smart File Naming | Phase 05 | VERIFIED | `src/fileNaming.ts`, `src/batch.ts`, `src/prototype/Editor.tsx` | `src/phase05.test.ts` | 11 supported tokens with collision numbering | `fa5aeb5` (`feature/phase-05-batch-export`) |
| FR-23 | Product Template Builder | Phase 06 | VERIFIED | `src/productTemplates.ts`, `src/prototype/ProductStudioDialog.tsx` | `src/phase06.test.ts` | 3 reusable built-in templates + duplicate/customize | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-24 | Text Overlay | Phase 06 | VERIFIED | `src/productTemplates.ts`, `src/prototype/ProductStudioDialog.tsx` | `src/phase06.test.ts` | Slider-based positioning in Template Studio | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-25 | Multiple Brand Kits | Phase 06 | VERIFIED | `src/brandKits.ts`, `src/prototype/BrandKitDialog.tsx` | `src/phase06.test.ts`, `check-stability.mjs` | Large multi-kit logos share `localStorage` quota | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-31 | Background Cleanup | Phase 06 | VERIFIED | `src/backgroundCleanup.ts`, `src/prototype/ProductStudioDialog.tsx` | `src/phase06.test.ts` | Color-threshold + center protection (not AI segmentation) | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-32 | Product Alignment | Phase 06 | VERIFIED | `src/productTemplates.ts`, `src/prototype/ProductStudioDialog.tsx` | `npm test` | Scale, X/Y offset, center crosshairs & safe area | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-33 | Brand Color Palette | Phase 06 | VERIFIED | `src/brandKits.ts`, `src/prototype/BrandKitDialog.tsx`, `src/prototype/ProductStudioDialog.tsx` | `src/phase06.test.ts` | Named HEX/RGB swatches per Brand Kit | `eb4dbfc` (`feature/phase-06-product-branding`) |
| FR-11 | Noise Reduction | Phase 07 | VERIFIED | `src/noiseReduction.ts`, `src/engine.ts`, `src/prototype/editor/AdvancedToolsDialog.tsx` | `src/phase07.test.ts` | Edge-aware 3x3 bilateral filter | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-12 | Healing and Spot Removal | Phase 07 | PARTIALLY IMPLEMENTED | `src/retouch.ts`, `src/engine.ts` | `src/phase07.test.ts` | Non-destructive engine & tests complete; interactive canvas brush UI deferred to follow-up | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-13 | Clone Stamp | Phase 07 | PARTIALLY IMPLEMENTED | `src/retouch.ts`, `src/engine.ts` | `src/phase07.test.ts` | Non-destructive engine & tests complete; interactive canvas source-pick UI deferred to follow-up | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-14 | Perspective Correction | Phase 07 | VERIFIED | `src/perspective.ts`, `src/engine.ts`, `src/prototype/editor/AdvancedToolsDialog.tsx` | `src/phase07.test.ts` | Vertical/horizontal keystone + radial distortion | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-15 | Color Range Mask | Phase 07 | PARTIALLY IMPLEMENTED | `src/rangeMasks.ts` | `src/phase07.test.ts` | Pure pixel evaluator & tests complete; Brush panel UI picker deferred | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-16 | Luminance Range Mask | Phase 07 | PARTIALLY IMPLEMENTED | `src/rangeMasks.ts` | `src/phase07.test.ts` | Pure pixel evaluator & tests complete; Brush panel UI range slider deferred | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-17 | Advanced Mask Management | Phase 07 | PARTIALLY IMPLEMENTED | `src/rangeMasks.ts` | `src/phase07.test.ts` | `add`/`subtract`/`intersect` combiner engine tested; Brush panel UI wiring deferred | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-18 | RGB Histogram | Phase 07 | VERIFIED | `src/histogram.ts`, `src/prototype/Histogram.tsx` | `src/phase07.test.ts`, `check-editor.mjs` | Luma, RGB overlay, and R/G/B modes | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-19 | Color Picker | Phase 07 | PARTIALLY IMPLEMENTED | `src/colorInspector.ts` | `src/phase07.test.ts` | Pixel sampler (HEX/RGB/HSL/radius) tested; floating canvas HUD deferred | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-20 | LUT Import (`.cube`) | Phase 07 | VERIFIED | `src/lut.ts`, `src/engine.ts`, `src/prototype/editor/AdvancedToolsDialog.tsx` | `src/phase07.test.ts` | Standard 3D `.cube` (2..65, max 8 MB) | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-21 | Custom Tone Curve Points | Phase 07 | PARTIALLY IMPLEMENTED | `src/customCurve.ts` | `src/phase07.test.ts`, `check-color.mjs` | Monotone cubic Hermite LUT engine tested; preserves 5-point UI in `AdvancedColor.tsx` | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| FR-22 | Fine Rotation | Phase 07 | VERIFIED | `src/prototype/Editor.tsx` | `check-editor.mjs` | Reuses existing Straighten control without UI duplication | `3b7cd2c` (`feature/phase-07-advanced-editing`) |
| AI-01..06 | Optional Local AI Capabilities | Phase 08 | DEFERRED | `src/localAiCapabilities.ts`, `docs/architecture/LOCAL_AI_FEASIBILITY.md` | `src/phase08.test.ts` | Deferred pending owner approval of external model hosting & licensing; zero fake AI | `feature/phase-08-local-ai` |

## Phase 09A · fix/phase-09a-data-integrity

| Finding | Implemented behavior | Evidence |
| --- | --- | --- |
| REV-01 | Versioned advanced edits and lossless typed LUT round trips | editCodec.test.ts, check-workspace.mjs |
| REV-02 | Preserve by identity, confirmed replacement, transactional restore and counts | check-integrity.mjs, check-workspace.mjs |
| REV-03 | Original preflight, named exclusions, partial approval and reminder policy | check-workspace.mjs |
| REV-04 | Revision and generation checks, session recovery, unsaved backup | check-tabs.mjs, check-storage.mjs |
| REV-11 | Workspace v2 portable user resources and legacy migration | check-migration.mjs, check-workspace.mjs |
| REV-12 | Bounded ZIP32, progress, checksums, limits and abort | workspaceZip.test.ts, check-workspace.mjs |

[Format and resource limits](architecture/BACKUP_FORMAT.md) · [Recovery and transaction limits](architecture/DATA_MIGRATION.md)

## Phase 09D audit

These rows supersede earlier phase snapshots for the same IDs. Evidence refers to local checks.

| ID | Feature | Previous state and gap | Decision | Final state | Evidence | Limits |
|---|---|---|---|---|---|---|
| FR-01 | History | Defective step labels after jumps | Align labels and group slider changes | Implemented | worker, advanced, history hook inspection | Session only, 50 steps |
| FR-02 | Snapshots | Complete, advanced data unverified | Retain parent checks and extend codec | Verified creation and duplication | advanced, trash-history | Workspace carries history, single backup carries current edit |
| FR-03 | Compare | Defective exit | Clear snapshot on exit | Verified | worker, rendering | Alternate geometry scaled into current split |
| FR-05 | Selective paste | Partial validation | Validate stored payload, filter groups, include curves | Verified | advanced, phase04 | Masks require explicit opt-in |
| FR-09 | Recent presets | Partial deletion cleanup | Remove stale ID, use common selection | Verified | recipes, phase04 | Last eight by ID |
| FR-11 | Denoise | Complete except grouping | Group transactions | Verified | phase07, advanced, parity | CPU bilateral |
| FR-12 | Healing | Engine only | Connect source and targets | Verified | phase09d, advanced | Local mean correction |
| FR-13 | Clone | Engine only | Reusable source and individual taps | Verified | phase07, advanced | Stamps, no continuous path |
| FR-14 | Perspective | Partial reset | Add reset, group history | Verified | native, advanced, parity | Output canvas fixed |
| FR-15 | Color mask | Utility only | Sample rendered color and apply range | Verified | advanced, phase07 | One sample per layer |
| FR-16 | Luma mask | Utility only | Add bounds and feather | Verified | advanced, phase07 | Based on pixels entering layer |
| FR-17 | Mask management | Partial | Add identity, rename, duplicate, reorder and inversion | Verified core | brush, advanced, phase09d | Legacy masks without IDs remain readable |
| FR-18 | Histogram | Complete | Retain RGB and luma | Verified | phase07, editor, rendering | Preview bins |
| FR-19 | Inspector | Utility only | Sample clean preview in transformed box | Verified | advanced | Current rendered pixel, transparent pixels ignored |
| FR-20 | LUT | Partial malformed input handling | Reject unsupported declarations and oversized file before reading | Verified | phase07, advanced, rendering | 3D cube 2–65, 8 MiB |
| FR-21 | Point curves | Spline utility only | RGB and channel editor, ordered points, codec and worker | Verified | advanced, phase09d | Up to 32 points per channel |
| FR-22 | Straighten | Complete | Retain numeric and slider controls | Verified | advanced, editor | ±45 degrees |

## Phase 09E audit

These rows supersede earlier phase snapshots for the same IDs. Evidence refers to local checks.

| ID | Feature | Previous state and gap | Decision | Final state | Evidence | Limits |
|---|---|---|---|---|---|---|
| FR-23 | Product templates | Partial, no portable editor or Detail guard | Shared layout, presets, JSON, placement, fields and storage validation | Verified core | product, phase09e | Local templates autosave. Duplicate before repurposing a design |
| FR-24 | Interactive text | Partial, fixed transforms | Select layer, drag, lock, reorder, duplicate, rotate, align, fit measured text | Partial collision handling | product, visual, phase09e | Preview warns, user must fix collisions and long names. Plus Jakarta Sans |
| FR-25 | Brand Kits | Partial, legacy synchronization and palette selection | Per-export selection, template association, rename, weight, quota compensation | Verified core | product, workspace, brand, phase06, phase09e | One default, opt out with default application checkbox |
| FR-31 | Background cleanup | Partial, missing controls and persistence | Sample, target, feather, center protection, compare, reset and reuse | Verified opt-in and reset, known limitation | phase06, product, visual with real photo | Enabled threshold alters reflections and shadows |
| FR-32 | Product alignment | Partial, offsets could crop | Uniform fit, bounded drag and offsets, margins, guides and centering | Verified | product | Uses source bounding box, no object detection |
| FR-33 | Palette | Partial, first kit only | Update, remove, sample and apply active colors | Verified core | product, phase06, workspace | Preview clicks sample displayed pixels |
| Batch templates | Variant ZIP | Missing | Shared composition, kit and per-photo field overrides | Verified | product, batch | ZIP only, JPEG, cancellation between items |

## Phase 09F audit

These rows supersede earlier phase snapshots for the same IDs. Evidence refers to local checks.

| ID | Feature | Previous state and gap | Decision | Final state | Evidence | Limits |
|---|---|---|---|---|---|---|
| REV-01 | Advanced edit round trips | Typed data loss | Keep versioned codec | Verified | workspace, advanced | Older readers may reject new fields |
| REV-02 | Conflict policy | Overwrite risk | Preserve by default, confirm replacement | Verified | workspace, integrity | Local origin |
| REV-03 | Missing originals | Incomplete archives | Require partial approval | Verified | workspace | Excluded items remain excluded |
| REV-04 | Concurrent updates | Stale writes | Revision and generation guards | Verified with limitation | tabs, trash-history, storage | 09A-R03 older draft |
| REV-05 | Idle preview | Repeat bypass draws | Stable effective edit | Verified | rendering, feedback | Preview resolution varies |
| REV-06 | Effective export | Bypass divergence | Share state | Verified | rendering, worker | OS sharing verification unavailable |
| REV-07 | Native inspection | Upscaled preview | Native raster with DPR | Verified | native | Physical displays unavailable |
| REV-08 | Worker | Main thread stalls | Coalesce drag frames, keep fallback | Verified | worker, feedback | Export can block |
| REV-09 | Multi-size ZIP | Partial failures and target overrun | Report per output | Verified | profiles | Target is best effort |
| REV-10 | Recipe selectors | Duplicate names | Separate Recent and primary groups | Verified | recipes | 1280 and 375 CSS px |
| REV-11 | Workspace resources | Incomplete portability | Keep v2 restore and legacy import | Verified | migration, workspace, product | Template JSON alone references kit by ID |
| REV-12 | Archive safety | Large/corrupt archives | Maintain limits, checksum and cancellation | Verified | workspaceZip, workspace, backup | ZIP32 limits |
| REV-13 | Brand exports | Geometry and local date | Shared rendering | Verified | brand, product | Local fonts |
| REV-14 | Rendering equivalence | Regression risk | Compare with 09B reference | Verified within 09C interpretation | parity, worker | Reference shares helper modules |
| REV-15 | Initial bundle | Eager loading | Keep lazy boundaries, overlap editor load with open | Verified | offline, worker, bench-phase09c | First paint varies by host |

## Phase 09F.1 audit

This current assessment supersedes the older draft limitation in REV-04. IDs follow the [external findings and remediation report](reviews/PHASE_09F_1_FINAL_REMEDIATION.md). Tests are local to Chrome and Vitest. [Owner acceptance](UAT_CHECKLIST.md) is separate.

| ID | Capability | Decision and evidence | Boundary |
|---|---|---|---|
| 09A-R03 / REV-04 | Recover across metadata changes | Verified. Edit lineage, guarded restore, separate copy for conflicts, explicit discard. recovery.test, recovery-metadata, tabs, migration, workspace | Original and profile storage required. No recovery sync |
| 09F-R01 | Per-photo fields | Verified. Entry keys, explicit blank vs inherited fields, per-photo and confirmed bulk reset. batch-variants | Session ends with dialog or reload |
| 09F-R02 | JPEG ownership | Verified. Independent decoded RGB references, negative title and size controls, partial ZIP and retry. batch-variants | Fixed local font, browser codec and layout |
| 09E-R01–02 | Cleanup and text safety | Verified mitigations. visual, batch-variants | Manual inspection of reflections and batch legibility |
| 09E-R03–05 | Centering, kit portability and type | Frame alignment and kit fallback verified. product, batch-variants | No object detection. Use workspace for assets. Poppins decision deferred |
