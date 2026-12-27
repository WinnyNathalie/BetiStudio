# Phase 02 Performance Benchmark

- **Environment:** Windows x64, Headless Chrome 159.0.0.0 via Playwright + Vite dev server (`scripts/bench-phase02.mjs`)
- **Workload:** Non-trivial photo adjustment stack (exposure `+0.45`, contrast `+18`, highlights `-25`, shadows `+30`, whites `+10`, blacks `-12`, temperature `+14`, tint `-6`, vibrance `+22`, saturation `+8`, sharpening `+25`, clarity `+15`, vignette `-18`) plus brush mask pass and JPEG quality 92 export encoding.
- **Measured Date:** 2026-12-26

## Before vs After Results

### Full-Resolution Render Time (`render(bitmap, edit, 10000)`)

| Source Size | Dimensions | Before (`0e6869f`) | After (Phase 02) | Improvement |
| --- | --- | ---: | ---: | ---: |
| 1080p | 1920 x 1080 | 2,833.5 ms | 1,149.2 ms | -59.4% (2.47x) |
| 4K | 3840 x 2160 | 6,653.3 ms | 3,971.5 ms | -40.3% (1.68x) |
| 12 MP | 4000 x 3000 | 12,585.1 ms | 5,983.3 ms | -52.5% (2.10x) |
| 24 MP | 6000 x 4000 | 22,512.8 ms | 11,936.7 ms | -47.0% (1.89x) |

### Preview & Mask Render Time

| Source Size | Metric | Before (`0e6869f`) | After (Phase 02) | Improvement |
| --- | --- | ---: | ---: | ---: |
| 1080p | 1400 px preview | 1,545.6 ms | 614.2 ms | -60.3% |
| 4K | 1400 px preview | 1,442.0 ms | 631.7 ms | -56.2% |
| 12 MP | 1400 px preview | 1,761.4 ms | 714.6 ms | -59.4% |
| 1080p | 720 px interactive | 460.2 ms | 192.9 ms | -58.1% |
| 4K | 720 px interactive | 400.9 ms | 181.4 ms | -54.8% |
| 12 MP | 720 px interactive | 287.2 ms | 210.1 ms | -26.8% |
| 24 MP | 1400 px masked | 1,837.7 ms | 693.9 ms | -62.2% |

### 10-Step Slider Interaction Burst (12 MP Source)

| Mode | Before (`0e6869f`) | After (Phase 02) | Improvement |
| --- | ---: | ---: | ---: |
| 10 renders at 1400 px | 20,076.2 ms (2,008 ms/step) | 7,470.4 ms (747 ms/step) | -62.8% (2.69x) |
| 10 renders at 720 px (interactive drag mode) | 5,309.6 ms (531 ms/step) | 2,232.2 ms (223 ms/step) | -58.0% (2.38x) |
| Effective drag latency vs previous 1400 px drag | 20,076.2 ms | 2,232.2 ms | -88.9% (8.99x) |

### JPEG Export Encoding Time & Output Parity

| Source Size | Before Encode | After Encode | Before Size | After Size |
| --- | ---: | ---: | ---: | ---: |
| 1080p | 496.6 ms | 548.0 ms | 56 KB | 56 KB |
| 4K | 302.1 ms | 475.5 ms | 175 KB | 174 KB |
| 12 MP | 345.7 ms | 405.9 ms | 228 KB | 228 KB |
| 24 MP | 1,144.0 ms | 1,127.5 ms | 397 KB | 397 KB |

## Key Optimizations Applied

1. **Precomputed sRGB/Linear LUTs (`src/engine.ts`):**
   - 256-entry `Float32Array` for sRGB-to-linear conversion (exact for all 8-bit inputs).
   - 8193-entry `Uint8Array` for linear-to-sRGB conversion with exact linear ramp for dark values `<= 0.0031308`.
2. **Loop-Invariant Hoisting & Polynomial Tone Math (`src/engine.ts`):**
   - Hoisted temperature, tint, brightness, shadow/highlight/white/black gains, and saturation/vibrance factors outside the pixel loop.
   - Replaced `Math.pow(x, 2)` and `Math.pow(x, 4)` with direct multiplications (`x * x`, `x2 * x2`) and skipped unused tone/saturation branches when neutral.
3. **Adaptive Interactive Preview (`src/prototype/Editor.tsx`, `useEditorHistory.ts`):**
   - Renders at 720 px max side while actively dragging sliders and automatically settles to 1200 px full preview on pointer/key release.
4. **Lightweight Export Size Estimation (`src/prototype/editor/useExportPreview.ts`):**
   - Eliminated full-resolution `render()` calls during export dialog setting tweaks; estimates file size from the 420 px preview encode scaled to target area.
5. **Off-Main-Thread Worker Infrastructure (`src/renderWorker.ts`, `src/renderClient.ts`):**
   - Added Transferable `ArrayBuffer` worker client with latest-request-wins scheduling and synchronous fallback.
6. **Canvas Memory Cleanup (`src/prototype/Editor.tsx`):**
   - Explicitly zeroes intermediate export canvases after blob encoding so browser backing stores are released promptly.
