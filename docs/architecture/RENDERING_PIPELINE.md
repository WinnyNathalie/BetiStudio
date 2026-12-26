# BetiStudio Rendering Pipeline Architecture

Last updated: 2026-12-26

## Non-Destructive Rendering Order (`src/engine.ts`)

1. **Original Decoding & EXIF Orientation:** `createImageBitmap(source, { imageOrientation: "from-image" })` with 80 MP safety cap.
2. **Geometry & Crop Transform:** `geometry(image, edit)` and `outputSize(crop, maxSide, upscale)` validated by `validCanvasSize` (max 10,000 px long edge, max 24 MP).
3. **Perspective & Lens Distortion (Optional, Phase 07):** `applyPerspectivePixels()` via bilinear backward sampling when non-zero.
4. **Healing & Clone Retouch Spots (Optional, Phase 07):** `applyRetouchSpots()` non-destructive feathered patches.
5. **Global Light, Tone, White Balance, Color & Curves (`adjustPixels`):**
   - Exact 256-entry sRGB-to-linear LUT (`SRGB_TO_LINEAR`), hoisted loop invariants, polynomial shadows/highlights/whites/blacks, linear contrast, temperature/tint, vibrance/saturation, 8193-entry linear-to-sRGB LUT (`toSrgbByte`).
   - HSL 8-band mixer & RGB tone curves (`colorTransform`), 3-way color grading (`gradingTable`).
   - Detail (`applyDetail`: clarity, texture, dehaze), 4-neighbor unsharp mask (`sharpening`), and finishing (`finishPixels`: vignette, deterministic film grain).
6. **Edge-Aware Noise Reduction (Optional, Phase 07):** `applyNoiseReduction()` bilateral luma + YCbCr chroma smoothing.
7. **Local 3D `.cube` LUT (Optional, Phase 07):** `applyCubeLut()` trilinear interpolation with intensity blending.
8. **Local Masks:** Brush, Linear, and Radial masks (`rasterMask` + `applyMask`), plus Color/Luminance range mask utilities (`src/rangeMasks.ts`).
9. **Export Composition (`src/brand.ts`, `src/multiExport.ts`, `src/productTemplates.ts`):**
   - Social/border frames (`composeExportCanvas` sharing logical `targetSize` between preview and final export).
   - Product Template Studio layouts, text overlays, and optional studio background cleanup.
   - Brand Kit watermark (logo + text + optional date stamp).
10. **Encoding (`src/targetSize.ts`):** JPEG, PNG, or WebP via `canvas.toBlob`, with optional bounded binary-search quality selection for target byte budgets.

## Phase 09C execution boundaries

Editor previews transfer the geometry readback to a per-editor worker for active steps 3–7. The worker and direct renderer call the same applyPixelPlan function. Masks and canvas presentation stay on the main thread. The preview controller coalesces requests and recovers a detached buffer from the pre-adjustment canvas on failure. Exports, snapshots used for split comparison, batch and product composition use the direct renderer. See [worker review](../reviews/PHASE_09C_WORKER_PERFORMANCE.md).

Phase 09D applies optional custom master and channel points after legacy adjustment processing and before denoise. The ordered local mask pass derives range coverage from the current layer input. Sampling reads the clean frame. Spot coordinates are relative to transformed output. Additional mask and point fields pass through editCodec with strict bounds.

Phase 09E shares cleanPhoto and renderProductTemplate between Studio and Batch. The photo is uniformly contained after editing. Optional cleanup precedes composition. Text uses local measured fonts, rotated bounds and percentage positions. Clean Detail skips both generated text and watermark including logo and date. Guides are preview-only. Optional template fields, cleanup, kit ID, lock state and watermark weight are validated through the existing workspace resource path.
