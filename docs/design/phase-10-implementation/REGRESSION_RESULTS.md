# Local regression evidence

Windows 10.0.26300, Node 24.16.0, Chrome 159.0.8154.113, existing lockfile install. Loopback only, fresh browser contexts with generated data and bundled sample. No owner photo in these captures. Local run directory under TEMP named Beti10BG-1798375003035. Logs use script names with a phase prefix for reruns.

## Baseline 0b007a7

2026-12-27, 19:36–19:51 WIB. npm.cmd run lint, npm.cmd run typecheck, npm.cmd run test (137 tests in 28 files) and npm.cmd run build passed. Main entry 455.96 kB / 145.76 kB gzip. Ran node on every check-*.mjs in filename order, 29/29 passed. No skipped script. Native zoom included four DPR values and rotated input. Rendering passed enabled and disabled groups with solid image maxima of 0, 1 and 3 for PNG, JPEG and WebP. See [group mapping](../phase-10a/09_REGRESSION_AND_ACCEPTANCE_PLAN.md).

Reproduction from repository root in PowerShell for each phase, substituting the check names below as appropriate.

```powershell
foreach ($task in 'lint','typecheck','test','build') {
  npm.cmd run $task
  if ($LASTEXITCODE) { throw $task }
}
Get-ChildItem -File -Filter 'check-*.mjs' | Sort-Object Name | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE) { throw $_.Name }
}
```

## B

R1 editor, workflows, features, stability, offline and new shell. R2 recovery-metadata, tabs, storage, migration, integrity, backup, trash-history and workspace. Run as node check-NAME.mjs. Shell uses built preview, so build first. During development TypeScript rejected a React file input onCancel prop. Switched to the native cancel listener, with cleanup on unmount. Every new request also replaces the previous intent.

B passed all four standard checks and all 14 browser scripts. Post-review B2 failed a newly added thumbnail readiness wait assuming 180 px width. Measured four opaque 120 × 180 canvases. B3 passed using both dimensions and actual pixel alpha. B4 reran all four standard gates and all 14 browser scripts successfully after the final narrow adjustment. No tests removed or skipped. Narrow 320 px search placeholder clips visually, full accessible name and search function retained. Physical Android and native zoom pending.

## C

Run the B standard commands then node check-NAME.mjs for shell, recovery-metadata, tabs, storage, migration, integrity, backup, trash-history, workspace, feedback, rendering, worker, parity, color, native, brush, advanced, editor, detail, workflows and features.

First run passed 20/21 browser scripts. Critical reproduction at check-recovery-metadata.mjs line 154 in the pre-fix tree. Simulate quota failures, recover exposure 0.9, immediately reload after save, change to 0.25 and reload. Expected 0.25 and no banner. Observed 0.25 with a stale banner. Reproduced serially with unchanged 5 second assertion. Temporary local storage instrumentation traced a revision 2 thumbnail-only draft containing 0.9 after successful cleanup, before reload. A later edit at revision 3 exposed the old draft. Suppress creation of drafts for a clean thumbnail-only update. Keep saves, genuine pending drafts, ownership, revision and conflict rules intact. No schema changes or suppression of an existing conflicting draft. Added a separate assertion recording recovery writes through an edit and subsequent thumbnail save. Unmodified earlier assertions and new assertion passed on isolated retest.

C2 passed lint, typecheck, 137 unit tests, production build and 21/21 browser scripts. Recovery retest passed both alone and in the full phase gate. No test removed or timeout changed. C2/ contains the updated Light workspace captures.

## D

Standard gates and node check-NAME.mjs for shell advanced recipes color offline feedback rendering worker parity native brush editor detail workflows features passed initially. Post-review D2 typecheck found a missing annotation type. Reused typeof edit. D3 passed all four standard commands and 16/16 scripts including the above plus recovery-metadata. D3/ captures drawer and Masking in addition to shell. No tests skipped.

## E

Standard commands and node check-NAME.mjs for shell profiles batch batch-variants product brand visual workspace rendering workflows stability features backup passed. E2 repeated them plus brush and color, 15/15 passed. ZIP cancellation and retry yielded exactly one download. Negative controls detected wrong name and dimensions (8105 and 10194 pixels). Five Cover exports, ten Detail archive entries and two clean individual JPEGs passed. E2/ covers the Download button and whole dialog at seven viewport sizes including 853 × 480, plus multi-size and mobile rail.

## F

Standard gates and 19/19 browser scripts passed twice. Ran node check-NAME.mjs for shell editor workflows features stability offline recovery-metadata tabs storage migration integrity backup trash-history workspace brand product visual batch-variants recipes. F2 adds denied persistence, unavailable estimate, nested help reachability. Font weights 500, 600, 700 each survived close and reopen. F2/ includes narrow Settings, Help, backup and kit captures.
