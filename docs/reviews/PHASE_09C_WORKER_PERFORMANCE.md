# Phase 09C review notes

**IMPLEMENTED — AWAITING INDEPENDENT REVIEW**

Base PR #4 at 1902fb79cdbaf567d7a4524b86643a2eadbb3230. The owner reports independent approval with one minor finding. This phase covers REV-08, REV-14, REV-15 and 09B-R01. See [measurements](../performance/PHASE_09C_BENCHMARK.md) and [reproduction](../PHASE_09C_HANDOFF.md).

## REV-08

At baseline only renderClient.test.ts imported the client. Editor.render ran the pixel loop synchronously inside requestAnimationFrame. The old singleton copied the input and resolved superseded promises but posted every job. A worker error could return null for the latest frame. Canvas readback, full image passes and the extra arrays used by detail, noise reduction and geometric resampling all contribute to cost.

One editor owns one lazily started module worker. The main thread draws the cropped, rotated bitmap and reads its RGBA bytes. The worker receives only active pixel settings and the transferred readback. The same ordered function serves synchronous rendering and the worker. Final canvas writes, mask rasterization and blending, histogram, split, overlay and clipping remain on the main thread. Neutral and original previews skip worker messaging. Existing 720 px drag, 1200 px settled, native inspection and export policies are unchanged.

A single running request and one replaceable pending job bound CPU backlog. Cancelling resolves consumers with null immediately. Small cancelled jobs may finish in the background. Superseded frames above 2 million pixels terminate the worker to avoid blocking a drag behind native processing. The next adjusted frame recreates it. IDs and channel identity reject obsolete replies. Layout-effect cleanup invalidates callbacks before replacement, including project switches. The editor publishes the matrix with the valid frame and waits for its matching preview before thumbnail generation. Original decoding retains its existing close lifecycle. Temporary comparison, overlay, unused mask and cancelled preview canvases release their backing stores.

Construction, post, runtime, message errors and malformed responses fall back for the editor session. A watchdog covers silent exits at 15 seconds or 120 seconds above 2 million pixels. The source canvas still holds the unprocessed geometry, so a detached transfer is recovered by reading it again. A synchronous failure flows to the existing render error UI. No permanent recovery pixel copy is kept.

Export dialog, downloads, share, product templates, batch and multi-size rendering still use synchronous render. This keeps source lifetimes, encoding and cancellation independent of preview scheduling. These paths can block, as can very large masks and snapshot comparisons. There is no promise of uninterrupted 60 fps. Rapid continuous edits can suppress intermediate frames until input pauses.

## REV-14

No separate REV-14 definition was found in the checked-in review files. check-parity.mjs loads the reviewed engine directly from Git. It compares every RGBA byte against current synchronous and async drawing on a synthetic ramp with edges, alternating detail, dark and bright blocks and transparency, and the bundled photo. Four stacks cover light and color, HSL, curve, sharpening, clarity, texture, dehaze, deterministic grain and vignette, combined adjustments, and a rotated crop with perspective, clone, denoise and LUT. The reference shares unchanged helper modules. This is a regression comparison, not a separate color science model.

check-worker.mjs observes real compiled messages, holds responses across edits, checks final pixels, exercises undo, redo, bypass, export while a reply is held, snapshot comparison, product output, replacement and unmount. It injects a throwing worker after transfer, blocked construction and an absent API. Unit tests also cover 100 submissions, delivery failure, timeout and independent clients. check-rendering.mjs retains the idle, split, LUT, effective state and decoded export checks. Brush, native zoom, profiles, branding, offline and storage suites remain separate.

## REV-15

Home imported Editor and Batch statically. Editor reaches brush, advanced controls, Product Studio, history, comparison and export tools. Batch brings its queue and dialog. These two boundaries defer substantial code and associated CSS. Vite factors shared export utilities automatically. Home still needs the core engine for sample looks, local project access, backup restore and settings. Splitting every dialog or isolating ZIP alone would complicate loading for limited additional benefit. Suspense reuses opening feedback. Import failure offers retry and reload. A test blocks Batch requests and then retries after restoring access.

build-offline.mjs already hashes and lists every generated asset. offline-worker.js installs the complete shell before activation, serves only entries in the active cache and removes superseded shell caches. No change to that mechanism was needed. The production test simulates a previous shell with an obsolete chunk, exercises the Update ready action and checks cache contents, IndexedDB persistence, offline cold imports, worker responses and downloads with HTTP cache disabled.

## 09B-R01

The old label showed the viewport multiplier. Fit and transformed views now measure displayed CSS width times DPR divided by native transformed width. Native inspection uses its exact scale multiplier. Temporary drag resolution is excluded. Crop controls still test the original viewport multiplier. The mobile pinch test now independently verifies doubled and restored geometry plus the corresponding native-relative text. Native tests additionally check the label at Fit, plus, minus, inspection and return to Fit.
