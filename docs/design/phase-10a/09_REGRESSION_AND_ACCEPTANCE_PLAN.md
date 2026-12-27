# Technical risk and acceptance plan

## Ownership and tests

Use existing controllers as the single source of truth. Render labels and layout from established state. No new persistence, worker pool or rendering engine. Each row maps backlog IDs to affected files, state, isolation, failure case, existing checks and a new acceptance test. Check names below refer to root check-*.mjs scripts.

| Group / work | Components and boundary | Failure to guard | Existing checks | Add before implementation acceptance |
|---|---|---|---|---|
|R1 W1–5,20|Prototype owns session, file chooser, library filters and project selection. Isolate shell CSS. Keep lazy Editor and library opening callbacks stable|Losing hash reopen, selection across filters or focus after modal. Bulk action on wrong ID|editor, workflows, features, stability, offline|Keyboard from Home to Trash and back. Test empty, filtered and 50-item states. Escape returns to trigger, missing trigger to heading. Warm cache offline import|
|R2 W4–7,10|Editor, useAutosave, projects, recovery, workspaceBackup, history and versions. Isolate view only|Remount starts new session. Flushing on every focus change can hide unsaved data. Metadata revision, edit boundary and generation must stay distinct|recovery-metadata, tabs, storage, migration, integrity, backup, trash-history, workspace|Switch tools while dirty, then quota failure and other-tab rename. Preserve draft, source bytes and unrelated metadata. Confirmed discard only. Check transaction rollback, archive CRC and typed LUT round trip|
|R3 W8–13|Editor owns effective edits, disabled groups, comparison, useEditorHistory, preview effects and renderClient. Keep effects and worker outside tool panels|Unmounting group drops drag end or creates multiple undo entries. UI rerender can starve preview or export wrong bypass state|feedback, rendering, worker, parity, color|Collapse mid-drag, select linked curve, undo once. Settle and compare decoded pixels to reload with same active groups. Test worker blocked and fallback, zero extra idle reads|
|R4 W9,12,13|useViewport, stage canvas, CompareOverlay, Brush, crop handles and Editor pick state. Shared coordinate path required|CSS size changes invalidate bounding rect, DPR and inverse image transform. Stroke, crop or clone lands off target|native, brush, advanced, editor, detail|Use fiducial grid at Fit and 1:1, DPR 1/1.25/1.5/2, rotated crop and panel collapse. Match known source points, inspect stroke edge, split and clone placement. Pan must produce no edit|
|R5 W3,11,18|Looks, recipes, preset stores, Editor and Batch use different commit callbacks. Can share picker view only|Hover saves preview, duplicate decode or Replace clears unseen values|recipes, workflows, advanced|Rapid selection then Escape preserves edit, history and save count. Apply once. Reject unsupported text and invalid JSON, verify merge vs replace and recent favorites|
|R6 W6,8,19|BrandKitDialog, ProductStudioDialog, TemplateControls, brandKits, productTemplates, shared compositor. Isolate launcher, keep active template ID and persisted kit|Missing logo, accidental cleanup, generated Detail branding, changed caption geometry or numeric weights|brand, product, visual, batch-variants, workspace|Open from keyboard, return focus. JSON with missing kit falls back. Restore logo through workspace. Rotate long titles, restore warning state. Compare Cover and duplicated clean Detail pixels|
|R7 W14–17|ExportDialog, useExportPreview, Editor, exportPlan, multiExport. Preserve effective edit snapshot, settings, token, AbortController and URL lifetime|Old estimate replaces new selection, canceled ZIP downloads, stale URL or mixed file modes|profiles, rendering, brand, workflows|Switch mode while preview pending. Revoke stale URLs after use, suppress stale replies, preserve settings and retry partial selection. Decode full files, compare profiles, collision names, valid dimensions, target warnings, MIME and bypass|
|R8 W18–19|Batch owns monotonically keyed entries and sparse overrides. batch.ts processes ordered snapshot, signals cancellation between photos. Keep instance mounted|Rekeyed rows shift labels. Early URL revoke loses ZIP. Template switch discards intentional blanks|batch, batch-variants, product|Change output, filters and responsive layout without clearing queue. Cover → Detail → none → Cover, canceled bulk reset, duplicate files and failed middle items. Verify every downloaded JPEG and both negative controls|
|R9 W2,6,7,20|SettingsDialog, HelpDialog, Offline, prefs, shortcuts and workspaceResources. Keep preference keys, storage scopes, offline registration and serializers|Resets defaults on tab switch, library restore confused with workspace, status hidden by scroll|offline, recipes, storage, stability, workspace|Quota unavailable and denied persistence. Remap shortcut conflicts, save preferences, close and reopen. Simulate shell update with editor open. No additional network origin|

## Cross-cutting gates

- Capture before/after Home, populated Projects, Trash, Light, Masking, Product, Export, Batch, Settings and alerts at all [measured sizes](01_CURRENT_STATE_AUDIT.md). Test real 80/100/125/150% zoom and installed PWA on target hardware. Inspect last field reachability, fixed action overlap, clipped text, focus visibility, scroll containment and rotation.
- Keyboard-only full journeys A–J, Escape and confirmation cancellation, logical tab order, screen reader names and polite progress, reduced motion and high contrast. Test pointer alternatives for crop, source picking, layer moves and masks. Record unresolved freehand access separately. Target WCAG 2.2 AA. No certification.
- Measure first open, UI drag feedback, settled latency, idle reads, worker fallback, storage and bundle changes using [09F.1 methodology](../../performance/PHASE_09C_BENCHMARK.md). Same source, host and warmup. Run node scripts/bench-phase09c.mjs --heavy --ui, node scripts/bench-chunks.mjs, node scripts/bench-phase09c.mjs and node scripts/bench-recovery.mjs. Investigate repeatable regressions, repeated image decode, retained bitmaps and URL leaks. No invented speed gate.
- For each failure record commit, environment, viewport, steps, expected vs observed, artifact kept locally, severity, owner and retest. A broken safety check blocks promotion. New assertions may extend current checks, never weaken them. Repeat [owner UAT](../../UAT_CHECKLIST.md) separately.

## Commands for this audit

Existing installed lockfile environment, Node 24.16.0 and Google Chrome 159 on Windows. From repository root in PowerShell, use npm.cmd ci first for a fresh checkout only. This run reused installed dependencies.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
$failed = @()
$checks = @(Get-ChildItem -File -Filter 'check-*.mjs' | Sort-Object Name)
foreach ($file in $checks) {
  node $file.FullName
  if ($LASTEXITCODE) { $failed += $file.Name }
}
if ($failed.Count) { throw ($failed -join ', ') }
$checks.Count
```

New browser audit protocol in addition to the scripts: use a fresh profile on local preview, disable service workers for geometry, import public/sample/landscape.jpg, open Light, expand More studio tools, launch Studio, Escape, then Export. For each window record getBoundingClientRect and scrollHeight minus clientHeight on .inspector-body, dialog[open], preview img and .export-actions. Inspect the screenshot and document.activeElement. See [measurement table](01_CURRENT_STATE_AUDIT.md).

## Newly run baseline · 2026-12-27

Windows 10.0.26300, Node 24.16.0, Chrome 159.0.8154.113. Lint and typecheck exited 0. Vitest 137 tests / 28 files passed. Vite production build and offline generation succeeded, main JS 455.96 kB / 145.76 gzip. 29 root scripts found, all 29 passed sequentially. No skipped browser script, no unresolved gate failure or lint warning. Vite logged dependency reoptimization during harness changes. These runs used local fixtures. No new owner product photo run.

- Feedback recorded 31 intermediate paints during 5136 ms of continuous dragging and settled canvas equality on reload. Eight exact RGBA comparisons with Phase 09B. Solid PNG/JPEG/WebP max differences 0/1/3.
- Recovery tests included competition, quota and legacy. Phase 08 archives and 20-project workspace passed. Wrong product name and size rejected with 8105 and 10194 differing pixels. Clean Detail passed 10 ZIP entries and two single JPEGs. Offline launch, edit and export passed.
- Prior benchmark timings remain historical. No fresh benchmark suite, physical Android, native browser zoom, installed standalone window, OS share, Safari or screen reader sign-off. The separate local HTML atlas loaded with 16 valid index anchors and no horizontal document or panel overflow at 375, 853, 1280, 1920, 2560 px widths. Diagram controls are illustrative.
