# Phase 09C benchmark

Measured locally on Windows 10.0.26300, Intel Core i7-13700H, 14,760,665,088 bytes system RAM, Node 24.16.0, Playwright headless Chrome 159.0.8154.113. Same host and photo. Baseline built from PR #4 at 1902fb7 before source changes. Optimized build includes 67c72a3. [Commands](../PHASE_09C_HANDOFF.md).

## Production interaction

Vite preview, 1440 × 900, default DPR 1. New context per sample, service workers blocked to isolate critical path. Import the bundled 1600 × 2400 JPEG. Set Clarity to 35, return to Light, then drag Exposure from the middle to 72% over ten Playwright steps. One warmup followed by three measurements. Values are median / maximum in ms unless marked. Long tasks observed through 700 ms after the final draw. Blocking sums the excess over 50 ms per long task. The draw hook observes the stage canvas before the compositor. The input duration includes browser automation round trips, not human reaction time.

| Metric | 09B | 09C |
| --- | ---: | ---: |
| Navigation to Home import control | 454.6 / 484.1 | 227.3 / 249.7 |
| Import through first stage draw, including editor opening | 941.3 / 965.5 | 786.3 / 903 |
| Drag through last move | 1963.5 / 2076.4 | 271.5 / 276.3 |
| Last move through settled draw | 383 / 406.1 | 265.4 / 285.2 |
| Long task count | 13 / 13 | 0 / 0 |
| Blocking during interaction and settling | 1485 / 1610 | 0 / 0 |
| Interactive draws, count | 13 / 13 | 1 / 1 |
| Idle canvas reads over five seconds | 0 | 0 |

The optimized interaction displayed 1, 1 and 0 intermediate frames. It drops obsolete results, so fast continuous input can update the controls without immediately painting the intermediate image. A held drag returning to full preview is asserted separately. Zero measured blocking means no tasks above threshold in this sample. On an intermediate worker-only build the same run had median 10 ms blocking and 500.9 ms final latency. Machine load varies, and final rendering is not consistently faster. Without Clarity the median drag was 756.3 → 427.4 ms, blocking 61 → 0 ms, final latency 99 → 123.3 ms. The idle baseline comes from the Phase 09B review. The new check repeats neutral bypass state, Light, Light plus Color and release. Peak process memory including canvas, GPU and worker allocations was unavailable. One 24 MP RGBA plane is 96 MB by calculation, not a peak measurement.

## Isolated engine timings

Vite dev server for direct module access. Same browser and viewport. Resize the sample bitmap once per source outside timing. Run each case four times, exclude the first warmup. Table shows median / maximum ms. Preview includes geometry, readback, processing, messaging if used and canvas write, with a no-op inspection callback. Native uses the transformed full resolution. JPEG includes synchronous full render and quality 0.92 encoding. No DOM presentation or histogram in this matrix.

Widths identify 1600 × 1200, 1920 × 1080, 4000 × 3000 and 6000 × 4000. Tone uses exposure +0.45 and contrast +18. Color adds temperature +14, tint −6, shadows +30, highlights −25, vibrance +22 and saturation +8. Detail adds clarity +15, sharpening +25 and vignette −18. Stack adds denoise 20/10 with detail 50 and a synthetic 2³ LUT at 60%. Limits are long-edge pixels.

| Width | Case | 09B | 09C |
| ---: | --- | ---: | ---: |
| 1600 | Neutral 1200 | 23/25 | 14/14 |
| 1600 | Tone 720 | 32/33 | 22/23 |
| 1600 | Color 720 | 54/55 | 36/36 |
| 1600 | Detail 720 | 256/273 | 128/130 |
| 1600 | Stack 720 | 559/615 | 377/396 |
| 1600 | Stack 1200 | 1105/1165 | 1010/1265 |
| 1600 | Native tone | 96/97 | 89/100 |
| 1600 | JPEG tone | 141/168 | 149/160 |
| 1920 | Neutral 1200 | 13/13 | 13/13 |
| 1920 | Tone 720 | 16/19 | 23/25 |
| 1920 | Color 720 | 24/27 | 26/28 |
| 1920 | Detail 720 | 96/99 | 96/106 |
| 1920 | Stack 720 | 313/318 | 280/295 |
| 1920 | Stack 1200 | 791/832 | 1159/1508 |
| 1920 | Native tone | 99/114 | 106/135 |
| 1920 | JPEG tone | 166/166 | 131/132 |
| 4000 | Neutral 1200 | 22/23 | 16/19 |
| 4000 | Tone 720 | 25/29 | 23/24 |
| 4000 | Color 720 | 39/39 | 33/33 |
| 4000 | Detail 720 | 140/142 | 127/177 |
| 4000 | Stack 720 | 583/594 | 376/380 |
| 4000 | Stack 1200 | 1111/1230 | 1066/2074 |
| 4000 | Native tone | 568/692 | 549/620 |
| 4000 | JPEG tone | 757/787 | 832/836 |
| 6000 | Neutral 1200 | 14/15 | 13/13 |
| 6000 | Tone 720 | 23/23 | 20/21 |
| 6000 | Color 720 | 29/30 | 30/30 |
| 6000 | Detail 720 | 121/138 | 107/107 |
| 6000 | Stack 720 | 313/324 | 335/338 |
| 6000 | Stack 1200 | 864/886 | 847/868 |
| 6000 | Native tone | 1063/1233 | 1018/1020 |
| 6000 | JPEG tone | 1464/1847 | 1452/1474 |

The 1080p stack and some export samples took longer. The export algorithm is unchanged. With only three measured samples, power state, scheduling and GC can dominate individual timings. No p95 or cross-device speedup is inferred.

## Bundles and worker timing

| Production JS | 09B | 09C |
| --- | ---: | ---: |
| Entry, Vite kB | 566.59 | 448.64 |
| Entry, Vite gzip kB | 179.18 | 143.44 |
| Home JS transferSize, bytes | 177935 | 142295 |
| Initial page JS requests | 1 | 1 |
| All JS under dist/assets, kB | 566.59 | 582.32 |
| Worker, raw / Node gzip kB | absent | 9.36 / 4.35 |
| Deferred modules, Vite raw / gzip kB | none | Editor 103.55 / 32.81, Batch 13.01 / 4.96, targetSize 7.75 / 3.59 |

Decimal kB. The sum excludes the separately generated service worker. Resource Timing includes transfer overhead and preview-server compression, which differs from the Vite gzip report. Offline installation still downloads all assets. Total JS increased about 2.8%, while initial uncompressed JS decreased about 20.8%. No warning threshold change.

Batch first open from DOM click to open dialog at default Playwright viewport took 54.4 / 54.6 ms immediately before splitting (worker-only build, not a historical 09B measurement) and 214.9 / 217.9 ms afterward. One warmup, three new contexts. This cold-open cost is the tradeoff for deferring that path.

A local benchmark-only wrapper around the generated worker timed a 720 × 540 constant RGBA input with exposure +0.45, contrast +18 and clarity +35. One cold run then five timed transfers. Median / maximum handler 66.5 / 71.7 ms. Remaining round trip 0.4 / 0.6 ms warm and 17.3 ms cold. This residual includes dispatch, scheduling and a second timing message. It does not isolate transport alone. All instrumentation lives in test scripts. No app telemetry.

## Phase 09F regression on the integrated build

Windows 10.0.26300, i7-13700H, 14760665088 bytes RAM, Chrome 159.0.8154.113. [Commands](../PHASE_09F_HANDOFF.md). Same 09C harness and sample, one warmup then three measurements. Below are medians, with the 09F maximum in the last column. Times in ms. The owner's independent 09B → 09C measurements (798 → 396 drag, 183 → 0 blocking, 359 → 596 first display) are a separate dataset.

| Metric | 09C | 09F | 09F max |
|---|---:|---:|---:|
| Entry JS, Vite kB | 448.64 | 455.08 | — |
| Vite gzip kB | 143.44 | 145.56 | — |
| Home JS transfer bytes, one request | 142295 | 144388 | — |
| Home | 227.3 | 244.7 | 252.3 |
| Import through first canvas draw | 786.3 | 802.3 | 812.3 |
| Clarity 35, ten Exposure moves | 271.5 | 247.5 | 287.5 |
| Interactive draws | 1 | 3 | 3 |
| Last move to settled draw | 265.4 | 269.1 | 283.6 |
| Blocking during interaction | 0 | 0 | 0 |
| Idle canvas reads in five seconds | 0 | 0 | 0 |
| Batch first open | 214.9 | 214.6 | 220 |
| Worker handler | 66.5 | 68.3 | 70.6 |

Explicit open starts the editor module in parallel with photo preparation. Initialization still needs module evaluation, decoding, local storage, geometry and first draw. No startup speedup is established. Editor stays lazy at 117.39 kB / 37.11 gzip. Batch is 14.91 / 5.63, targetSize 14.10 / 6.27. Worker is 10602 bytes raw, 4850 Node gzip. Warm worker residual median 0.5 ms. Production worker reply, missing API, blocked construction and runtime failure all passed. No pool or quality change.

Without Clarity, median drag 354.1 ms, settling 90 ms, blocking 0 ms. One of three light runs had a 783.2 ms settlement and 18 ms blocking in one task. Treat this tail as an observation to monitor. These samples cannot establish a guarantee across devices.

### Continuous feedback

The earlier effect invalidated every pending draw on input. The first feedback run at bb5963a failed after zero intermediate paints in a 3641 ms continuous drag. The fix lets a sample finish and coalesces subsequent values. Final render still invalidates outstanding interactive work.

| Gesture | Before draws | After draws | After duration ms | Total through hold | Release to observed settle ms |
|---|---:|---:|---:|---:|---:|
| Slow | 7 | 8 | 2041 | 8 | 428 |
| Normal | 3 | 7 | 1161 | 8 | 421 |
| Rapid | 0 | 1 | 377 | 3 | 462 |
| Continuous | 0 | 27 | 4696 | 29 | 428 |

Single gestures with fixed input counts, distinct durations and automation overhead. Hold includes 500 ms after an interactive frame is available. Release here uses polling, unlike the instrumented draw timestamps in the first table. No extra draws over 700 ms after each settle. After consecutive edits (Exposure 1.6, Contrast 18) the settled canvas encoded identically on reload. Short gestures can still finish before a preview returns.

### Engine regression

Development harness medians in ms after warmup. Native tone uses the preview client, JPEG includes direct rendering and browser encoding. The latter can still occupy the main thread. Peak process memory and physical device responsiveness were unavailable.

| Source | Neutral 1200 | Tone 720 | Color 720 | Detail 720 | Stack 720 | Stack 1200 | Native tone | JPEG tone |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1600 × 1200 | 15 | 22 | 38 | 130 | 372 | 984 | 86 | 140 |
| 1920 × 1080 | 14 | 17 | 26 | 96 | 280 | 743 | 93 | 131 |
| 4000 × 3000 | 16 | 22 | 32 | 124 | 375 | 994 | 502 | 729 |
| 6000 × 4000 | 14 | 20 | 29 | 109 | 332 | 847 | 997 | 1431 |

At 24 MP, native tone and JPEG medians were 997 and 1431 ms against the previous 1018 and 1452 ms. The short series does not support a general speed claim.

## Phase 09F.1 · Final remediation

Same Windows 10.0.26300 host, Core i7-13700H, 14,760,665,088 bytes RAM, Node 24.16.0, Playwright headless Chrome 159.0.8154.113, local production preview. See [commands](../PHASE_09F_1_HANDOFF.md). Comparison column uses the retained 09F measurements above. Median of three measured runs after a warmup, milliseconds except where noted. Worker handler uses five after warmup. These are diagnostic samples without a pass threshold.

| Production UI | 09F | 09F.1 | 09F.1 observed range |
|---|---:|---:|---:|
| Home JS transfer bytes | 144388 | 144651 | one script |
| Home | 244.7 | 228.6 | 228.4–292.1 |
| Import to first canvas draw | 802.3 | 783.8 | 751.9–797.5 |
| Clarity 35, ten Exposure moves | 247.5 | 231.6 | 218.1–241.7 |
| Interactive draws | 3 | 3 | 2–3 |
| Last move to settled draw | 269.1 | 275.1 | 265.7–293.7 |
| Blocking during interaction | 0 | 0 | 0 |
| Idle canvas reads in five seconds | 0 | 0 | 0 |
| Batch dialog first open | 214.6 | 189.0 | 186.3–198.9 |
| Worker handler | 68.3 | 67.1 | 66.4–72.3 |

The heavy settlement median moved up 6 ms, within the spread here. First cold import including warmup took 1,082.3 ms. The worker bundle remained 10,602 bytes (4,850 Node gzip) and median residual 0.4 ms. Vite raw / gzip kB for main JS went from 455.08 / 145.56 to 455.96 / 145.76, lazy Editor 117.39 / 37.11 to 118.64 / 37.54 and Batch 14.91 / 5.63 to 15.55 / 5.84. Target size remained 14.10 / 6.27.

| Gesture | 09F draws | 09F.1 draws | Duration ms | Through hold | Release to observed settlement ms |
|---|---:|---:|---:|---:|---:|
| Slow | 8 | 8 | 1915 | 8 | 239 |
| Normal | 7 | 11 | 1074 | 12 | 244 |
| Rapid | 1 | 2 | 243 | 4 | 240 |
| Continuous | 27 | 38 | 3701 | 40 | 239 |

One gesture per speed in `check-feedback.mjs`. Continuous movement still paints intermediate results. The settled canvas after Exposure 1.6 and Contrast 18 matched reload. Gesture lengths and polling differ from the UI benchmark. No scheduler changes or general speedup claim.

Without Clarity, median drag was 364.5 ms versus 354.1, settlement 89 ms versus 90, blocking 0 ms in all three measured runs. The development engine harness retained the existing resolution limits and four-run method.

| Source | Neutral 1200 | Tone 720 | Color 720 | Detail 720 | Stack 720 | Stack 1200 | Native tone | JPEG tone |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1600 × 1200 | 14 | 21 | 36 | 132 | 383 | 988 | 87 | 135 |
| 1920 × 1080 | 11 | 16 | 25 | 94 | 277 | 743 | 94 | 133 |
| 4000 × 3000 | 16 | 22 | 32 | 126 | 368 | 995 | 499 | 716 |
| 6000 × 4000 | 13 | 20 | 29 | 109 | 339 | 855 | 981 | 1384 |

Native and JPEG medians at 24 MP moved from 997 and 1,431 ms to 981 and 1,384 ms. The 720 stack at this size rose from 332 to 339 ms. These samples do not establish a systematic rendering regression. JPEG and some transformations can still block the UI.

### Storage operations

`scripts/bench-recovery.mjs` compares the actual draft and save functions under Vite on a disposable Chrome origin, using the bundled icon and identical changes with and without a synthetic 33³ Float32 LUT. Each cell below is the median of 21 operations after three warmups. Edit and rename include draft creation, IndexedDB save, a draft-presence read and cleanup. Lookup times loading one staged changed draft and clearing the key. Cloning the input and React rendering are excluded. Run A measured parent first. Run B reversed order to investigate a larger initial light-save difference.

| Median ms | 09F A | 09F.1 A | 09F B | 09F.1 B |
|---|---:|---:|---:|---:|
| Exposure save | 2.2 | 4.7 | 2.3 | 2.2 |
| Rename | 2.0 | 2.7 | 1.9 | 2.0 |
| Draft lookup | 0.2 | 0.2 | 0.2 | 0.2 |
| Exposure save with LUT | 39.2 | 39.4 | 39.3 | 39.3 |
| Rename with LUT | 38.4 | 38.2 | 37.7 | 38.8 |
| Draft lookup with LUT | 71.5 | 72.6 | 71.6 | 71.7 |

The first light-save increase did not repeat. Large draft decoding remains expensive in both versions, especially on reopen. The new edit comparison walks the stored structure, stops at a difference and avoids serializing an extra LUT. Metadata patches do not copy editing data into a new table. Removed and completed batch entries are pruned when leaving the queue. No browser-wide peak memory measurement was available. Large batches, very large LUTs and multiple abandoned drafts can still use significant memory or storage.

### Local and hosted use

The offline list contains 18 static files totaling 1,885,823 raw bytes, counting each once. This is an asset sum, not a network charge estimate. A one-off Vite production preview on loopback with request-counting middleware and fresh Chrome storage saw 27 server requests for 20 distinct paths on first load including cache preparation. Once Ready offline and controlled by the service worker, an immediate reload hit the server zero times. Importing the bundled landscape as a file, changing Exposure to 0.6, waiting for Saved locally and exporting a 252,226-byte JPEG also caused zero server requests. No unexpected origin or non-GET HTTP request was observed. The automated offline check independently tests update, disconnected usage and traffic restrictions. Initial downloads, version checks, app updates, cache eviction and returning from a different device can still use hosted bandwidth. No provider billing or production measurements were taken.
