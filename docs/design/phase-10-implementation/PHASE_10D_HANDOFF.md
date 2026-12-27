# 10D · Contextual editing and looks

W3, W11–13 on b68bed1. Home opens the Presets Library with the bundled sample. Editor opens a native drawer over the inspector, or a bottom sheet on narrow screens. Use search and category to filter by name, then select a stable ID. Revert pauses the proposal. Resume shows it again. Close discards it. A JSON file or pasted text still goes through the original parser and supports Merge and Replace. Save as preset stores the proposed settings locally. Apply commits once.

The transient proposal feeds only the existing preview renderer, using the existing disabled groups and stale job cancellation. It never becomes the autosave, thumbnail or export input. The preview uses the same source bitmap. Native dialogs keep keyboard focus. Delayed thumbnails pause in the drawer and resume only for a changed edit. The current image can still be partly obscured on small windows, especially at 1:1. No semantic background processing or new editing algorithm.

## Relocations

- Light → Tone Curve owns the existing points, with a link from Color. Color still exposes Basic, HSL, Grading and Effects. Detail → Denoise / LUT also retains perspective and other advanced operations.
- Retouch → Inspect color, Heal spot and Clone stamp. Remember selection and source while switching tools. Use the existing coordinate mapping. Masking exposes Brush, Linear, Radial and both range types. Active mask selector and order controls stay attached to the existing mask model.
- Selective copy and paste retain a named disclosure. History, Versions and Product Studio moved in 10C. With these replacements in place, More studio tools is retired.

## Review

Self-review checked all prior disclosure actions, shared adjustment group selection, rendering dependencies and absence of editor commits on selection. The separate review agent identified latched Compare obscuring a proposal, stale sampling and import responses, delayed thumbnail scheduling and loss of raw text on Revert. Guarded the responses, paused preview without clearing text and added a Compare and Recipe cancellation test alongside the existing preset pixel checks. See [test log](REGRESSION_RESULTS.md). Independent owner review is pending.
