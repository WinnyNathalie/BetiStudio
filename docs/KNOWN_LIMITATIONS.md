# Current limitations

The approved Salt Linen design is connected to an initial functional photo editor, but Phase 1 acceptance is not complete. It needs an end-to-end import/edit/export test, console and keyboard checks, and validation on actual Android devices with real photographs. Browser preview access was unavailable during the latest integration check.

The current editor processes previews and exports on the main thread; large images can make the interface unresponsive. Original-resolution export rejects images above 24 megapixels or 10,000 pixels on the longest side; smaller maximum-side exports preserve aspect ratio without upscaling. JPEG export drops transparency; browser Canvas color management and codec support vary. Location and other original metadata are not copied. Crop is centered; free-position crop, straighten, pinch/pan, histogram and exact output dimensions are not implemented. Adjustment formulas are creative approximations and have not been calibrated against reference photographs. Undo coalesces pointer slider gestures, but history is in memory only.

Projects, presets, recipes, persistence, offline PWA, video, batch and brand overlays are later milestones. Home previews for saved looks are illustrative only. Closing or leaving the editor discards edits. Browser storage, once added, will not be a guaranteed permanent backup.
