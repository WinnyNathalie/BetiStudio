# Local AI Technical Feasibility Review (Phase 08)

Last updated: 2026-12-26

## Executive Verdict

Under BetiStudio's strict constraints (100% local-first browser processing, zero mandatory backend, zero automatic image uploads, static hosting on Vercel Hobby free tier, offline-first PWA, mobile compatibility, and zero bundled multi-megabyte model weights in the initial bundle), **semantic neural AI features (AI-01 through AI-06) are DEFERRED pending explicit model-hosting and licensing approval from the repository owner.**

Instead of shipping fake AI or bundling 40 MB to 250 MB weights into the core app, Phase 08 implements a zero-weight runtime capability probe (`src/localAiCapabilities.ts`) and documents the exact technical, licensing, and hosting requirements below.

## Implemented vs Proposed Capabilities

### Implemented (Deterministic, Non-AI, Zero Model Weight)
- **Auto Tone (`src/autotone.ts`):** Deterministic histogram percentile analysis for exposure, contrast, highlights, shadows, whites, and blacks.
- **White Balance Eyedropper (`src/whitebalance.ts`):** Deterministic sampled-gray neutralization.
- **Background Cleanup (`src/backgroundCleanup.ts`):** Color-threshold + feathered studio background cleanup with center protection radius. Explicitly labeled as threshold cleanup, never as AI segmentation.
- **Runtime Capability Probe (`src/localAiCapabilities.ts`):** Zero-network detection of WebGPU, WebAssembly, CacheStorage, and device memory.

### Proposed / Deferred (True Neural Local AI: AI-01 through AI-06)

| ID | Capability | Typical ONNX/WebGPU Model | Approx. Size | WebGPU Speed | WASM Fallback | Mobile Feasibility | Status |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| AI-01 | Background Removal | RMBG-1.4 / BiRefNet-lite / MODNet | 40 - 180 MB | 0.5 - 2.0 s | 6 - 25 s | Marginal on <4 GB RAM | DEFERRED |
| AI-02 | Subject Selection | MobileSAM / SlimSAM | 40 - 100 MB | 0.8 - 2.5 s | 8 - 20 s | Marginal on <4 GB RAM | DEFERRED |
| AI-03 | Sky Selection | SegFormer-B0 / DeepLabV3 | 15 - 45 MB | 0.4 - 1.5 s | 4 - 12 s | Viable on modern mobile | DEFERRED |
| AI-04 | Object Removal (Inpainting) | LaMa (quantized FP16/INT8) | 50 - 200 MB | 1.5 - 5.0 s | 15 - 60 s | High OOM risk on mobile | DEFERRED |
| AI-05 | Smart Auto Enhancement | Lightweight CNN / LUT predictor | 5 - 20 MB | 0.2 - 0.8 s | 1 - 4 s | Viable on modern mobile | DEFERRED |
| AI-06 | Image Upscaling | Real-ESRGAN-lite / SwinIR-tiny | 15 - 65 MB | 2 - 10 s (tiled) | 20 - 90 s | High OOM risk on 4K+ | DEFERRED |

## Detailed Constraint Analysis

1. **Browser Compatibility:** WebGPU is available in Chromium desktop and recent Android Chrome, but Safari/iOS WebGPU and cross-origin isolation (`SharedArrayBuffer` for multi-threaded WASM) vary significantly across devices. Single-threaded WASM fallback is 5x to 15x slower.
2. **Static Hosting & Bandwidth (Vercel Hobby):** Serving 50 MB to 200 MB ONNX model files from Vercel static assets would consume Fast Data Transfer quota rapidly if shared publicly. External CDN hosting (e.g., Hugging Face Hub with explicit user opt-in and SHA-256 verification) requires owner approval for third-party model origin and licensing review.
3. **Model Licensing:** Popular matting/inpainting weights (e.g., RMBG-1.4, BiRefNet) carry non-commercial or custom licenses (e.g., BRIA non-commercial license, Apache-2.0, MIT). Every model must pass explicit commercial/personal license review before integration.
4. **Offline & Cache Management:** Models must be downloaded only on explicit user click, display exact MB size before download, show progress and cancellation, store in Cache API / OPFS separately from IndexedDB project storage, and provide a one-click Delete Model action in Settings.
5. **Memory Limits:** Decoding a 12 MP to 24 MP photo plus holding ONNX Runtime Web GPU tensors can exceed 512 MB - 1 GB of memory, causing tab termination on mobile browsers.

## Recommended Future Implementation Path (When Owner Approves Model Origin & License)
1. Lazy-load `onnxruntime-web` via dynamic `import()` only after the user enables Local AI in Settings.
2. Start with the smallest Apache-2.0 / MIT model (e.g., AI-03 Sky / AI-05 Auto Enhancement or quantized MobileSAM for AI-02) hosted on an owner-approved CDN with SHA-256 integrity checks.
3. Gate behind `detectLocalAiCapabilities()` with clear warnings on `wasm-only` or `< 4 GB` devices.
