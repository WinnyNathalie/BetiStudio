# Phase 09C — Rendering responsiveness and bundle performance

**IMPLEMENTED — AWAITING INDEPENDENT REVIEW**

Stacked on PR #4. Base `fix/phase-09b-rendering-export` at `1902fb79cdbaf567d7a4524b86643a2eadbb3230`. Review `perf/phase-09c-worker-optimization`. See [implementation and limits](reviews/PHASE_09C_WORKER_PERFORMANCE.md) and [benchmark](performance/PHASE_09C_BENCHMARK.md).

## Reproduce

Windows PowerShell, Node 24, npm, local Chrome and a full checkout containing the reviewed base commit. Run in the repository root. Use disposable Playwright profiles only. The offline test changes the simulated shell in the preview server, leaving dist and normal browser profiles alone.

```powershell
git merge-base --is-ancestor 1902fb79cdbaf567d7a4524b86643a2eadbb3230 HEAD
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
Get-ChildItem -File check-*.mjs | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE -ne 0) { throw $_.Name }
}
node scripts/bench-phase09c.mjs --heavy --ui
node scripts/bench-phase09c.mjs
node scripts/bench-chunks.mjs
```

To rerun the baseline separately, use a fresh sibling directory and copy only the measurement scripts into it. Run the following from the Phase 09C root.

```powershell
git worktree add --detach ../BetiStudio-09B-measure 1902fb79cdbaf567d7a4524b86643a2eadbb3230
Copy-Item scripts/bench-phase09c.mjs,scripts/bench-chunks.mjs ../BetiStudio-09B-measure/scripts/
Push-Location ../BetiStudio-09B-measure
npm.cmd ci
npm.cmd run build
node scripts/bench-phase09c.mjs --heavy --ui
node scripts/bench-phase09c.mjs
node scripts/bench-chunks.mjs
Pop-Location
```

## Independent checklist

- [ ] Compare with PR #4. Check that only preview processing crosses the worker boundary. Review transfer recovery, timeouts and queue disposal in src/renderClient.ts.
- [ ] Run `node check-parity.mjs` and verify all eight comparisons are exact. Run `node check-worker.mjs` for compiled worker messages, failures, delayed responses, replacement, undo/redo, bypass, interactive settling, export, snapshots, product and lazy retry.
- [ ] Run `node check-rendering.mjs` and inspect zero idle reads and decoded outputs. Use `node check-native.mjs` and `node check-editor.mjs` for physical scale, pinch, pan and Fit. Check profiles, branding, masks and batch using the full loop above.
- [ ] Run `node check-offline.mjs` after building. Inspect cache rotation, retained project, offline Batch and Editor imports, worker responses and download.
- [ ] Recheck tabs, migration, integrity, trash/history and workspace recovery. No storage format or recovery changes are intended.
- [ ] Compare blocking, total work and cold lazy opening separately. Test an integrated-graphics laptop and other browser engines if available.

Local results include 120 unit tests in 25 files and all 22 browser scripts. Chrome headless and emulated DPR only. Native inspection retains the existing 24 MP and 10,000 px limits. Large exports remain synchronous. 09A-R03 stays deferred. No independent approval, merge, deployment or Phase 09D work.
