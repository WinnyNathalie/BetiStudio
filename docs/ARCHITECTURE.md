# Architecture

A React/TypeScript interface holds canonical adjustment and crop state. A Canvas 2D pixel pipeline renders a downscaled preview and the same ordered pipeline renders export from the original decoded image. Original files are never modified. History stores bounded snapshots. The browser decodes images and encodes output. No network processing.

Pipeline: sRGB channels are converted to linear light; exposure multiplies by 2^EV; tonal controls use luminance-weighted masks; contrast pivots around middle gray; temperature and tint alter channel gains; vibrance and saturation scale chroma; values are converted back to sRGB. Controls are creative approximations, not Lightroom-compatible. Canvas decoding may apply browser color management.

Phase 1 uses CPU Canvas for portability. Large full-resolution exports can consume substantial memory; export dimensions are capped and errors reported. After quarter turns, straightening inscribes a safe rectangle of the same aspect. The frame uses percentages of that rectangle and position uses percentages of the available travel. Preview and export share geometry and uniform scaling.

## Technical decisions and sources

Phase 1 deliberately substitutes React state and Canvas 2D for Zustand, WebGL and workers to keep the initial pipeline small; the CPU work runs on the main thread, so responsiveness on mid-range Android is not yet verified. Tailwind is replaced by plain CSS. Phase 2 adds local persistence with Dexie (Apache-2.0). Offline PWA support remains pending. [MDN describes createImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap) as widely available, but individual decoding behavior varies. [MDN WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API) notes that device codec support varies and that muxing/demuxing require separate handling; video therefore requires a separate feasibility assessment.

Brightness adds up to ±0.18 linear-light channel units. Exposure scales linear light by 2^EV; highlights, shadows, whites and blacks apply luminance-weighted additive masks. Contrast scales distance from 0.18 linear gray. Temperature scales red and blue in opposite directions; tint scales green against red and blue. Saturation scales chroma about luminance, while vibrance applies a smaller chroma-dependent multiplier. These are approximate creative controls, not Lightroom-compatible values.

The viewport tracks at most two pointer IDs and bounds the translation to the scaled photo. CSS transforms never enter edit state. The preview renderer shares its RGBA buffer with a 256-bin histogram using rounded sRGB luma (0.2126 R + 0.7152 G + 0.0722 B). Fully transparent pixels are excluded. Bar heights use square-root scaling to show low counts, and endpoint percentages use raw counts. Export skips histogram collection.

## Local projects

IndexedDB database BetiStudio v2 stores originals and projects separately, keyed by a random ID. Creation and deletion are atomic. The project record contains schema version, name, last update time, thumbnail, revision and canonical edit instructions. A single writer per editor coalesces pending updates and checks the stored revision in each transaction. The URL fragment identifies the active project on refresh. A stale tab cannot overwrite a newer revision or recreate a deleted project. Export remains available on storage failure.

## Portable projects

A v1 .beti file begins with eight ASCII bytes BETI0001 and a big-endian uint32 header length. The UTF-8 JSON header (up to 4 MiB including optional brush strokes) stores name, type, size and edit. Original image bytes follow unchanged. The last four bytes store a big-endian CRC-32 over all preceding bytes for accidental damage detection. Restore validates the header, edit ranges and checksum, decodes the photo, renders a thumbnail and atomically stores a fresh project and original under a new ID.

## Looks

Database version 2 adds looks and stars alongside the existing project and original stores. Older edits load with zero sharpening. A look uses the v1 recipe format with local identity and category metadata. Favorites are keyed separately so built-ins remain immutable. The recipe dialog previews with the canonical renderer and commits adjustments only on Apply. Sharpening adds a fraction of the difference from the four direct neighbors after sRGB conversion. The outermost pixels and transparent boundaries are skipped.

## Offline production build

After Vite builds, build-offline.mjs generates dist/sw.js with a cache name derived from the worker and the contents of its static asset list. Installation fetches the entire list before activation. The worker uses the standard waiting lifecycle so running editors can finish with their original build. Activation removes obsolete BetiStudio shell caches. Only listed same-origin GET paths and the root page are served from cache. Photo imports, projects and presets continue to use IndexedDB independently.

## Batch editing

Files start with neutral settings. Saved project inputs are reopened and checked against their selected revisions. The same transformation runs for preview and output, using the shared recipe parser and renderer. The queue processes one source at a time and checks cancellation between items. Each successful project copy saves independently under a fresh ID. ZIP output streams numbered JPEG entries through fflate without recompressing them, collecting the archive as local Blob chunks. The dialog owns the queue and download.

## Advanced color

After basic adjustments and sRGB conversion, the HSL mixer blends neighboring ranges with smoothstep weights at one-degree resolution. Achromatic pixels bypass the mixer and luminance changes taper near gray. The combined RGB and individual channel tables use piecewise cubic Hermite interpolation before sharpening. Each table maps 256 byte values. The graph displays the same table used by the renderer. Neutral offsets are zero. Reopen and backup restore fill missing advanced keys from neutral defaults for earlier projects.

Three-way grading follows the curves. A 256-entry table combines luma-compensated tint offsets with smooth, overlapping shadow, midtone and highlight weights. The effect fades at black and white. After sharpening, a normalized elliptical vignette and fixed-seed monochrome grain operate on the final crop. All stages preserve alpha.

Before sharpening, Dehaze estimates a neutral veil from the lowest RGB channel. Negative values blend toward white. Texture uses the difference between luminance and a fine local mean. Clarity compares fine and broad means with extra midtone weight. Both suppress large differences to limit halos. Alpha-weighted moving sums ignore transparent neighbors, and the window radii scale with the output long edge.

## Brush mask

An edit can contain an ordered array of masks. The original single mask is read as a one-item list and migrated on modification. Each mask holds local adjustments and either ordered strokes or a two-point linear or radial gradient. The points are transformed into output coordinates before creating the canvas gradient. Disabled masks are skipped. A shared scratch canvas is reused between masks except when retaining the selected overlay. The editor maps pointer coordinates through the inverse canvas transform to source pixels relative to the photo center. Rendering replays those strokes through the crop transform at the requested resolution, then blends local corrections using coverage alpha. Feathered strokes use nested rounded paths. The editor composites the optional selection overlay after histogram calculation and thumbnail capture. The export renderer never draws this overlay.
