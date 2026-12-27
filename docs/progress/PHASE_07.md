# Phase 07 Progress: Advanced Photo Editing

- **Branch:** `feature/phase-07-advanced-editing`
- **Status:** Complete
- **Date:** 2026-12-26

## Completed Items

- **FR-11 Noise Reduction (`src/noiseReduction.ts`, `src/engine.ts`):** Edge-aware 3x3 bilateral luminance and YCbCr chroma noise reduction integrated non-destructively into `render()`.
- **FR-12 Healing & Spot Removal / FR-13 Clone Stamp (`src/retouch.ts`, `src/engine.ts`):** Non-destructive feathered clone and luminance-matched healing spot engine integrated into `render()`.
- **FR-14 Perspective Correction (`src/perspective.ts`, `src/engine.ts`):** Non-destructive vertical/horizontal keystone and radial distortion via bilinear backward pixel sampling.
- **FR-15 Color Range Mask / FR-16 Luminance Range Mask / FR-17 Mask Combine (`src/rangeMasks.ts`):** Pure pixel-level color-range and luminance-range mask evaluators with tolerance, feathering, invert, and `add`/`subtract`/`intersect` combiners.
- **FR-18 RGB Histogram (`src/histogram.ts`, `src/prototype/Histogram.tsx`):** Extended histogram with Luma, RGB overlay, and individual R/G/B channel views while keeping Luma default compatible with existing tests.
- **FR-19 Color Picker (`src/colorInspector.ts`):** Pixel color sampler returning coordinates, HEX, RGB, and HSL with configurable radius.
- **FR-20 Local `.cube` 3D LUT Import (`src/lut.ts`, `src/engine.ts`):** Validated `.cube` parser (sizes 2..65, 8 MB byte limit) and trilinear 3D LUT interpolation with intensity blending.
- **FR-21 Custom Tone Curve Points (`src/customCurve.ts`):** Monotone cubic Hermite (Fritsch-Carlson) spline evaluator for arbitrary control points.
- **FR-22 Fine Rotation:** Preserved existing Straighten control without duplicating UI.
