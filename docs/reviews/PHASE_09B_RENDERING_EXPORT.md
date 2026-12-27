# Phase 09B rendering and export review

Baseline fb0132c from PR #3. Reproduce with the scripts listed in the handoff, Chrome in isolated Playwright contexts.

## REV-05 and REV-06

An active group created a fresh effective Edit on each React render. Histogram state triggered another render and scheduled the effect again. Memoize the existing pure projection by edit and group set. The single download, file sharing and dialog thumbnail now use it too. Product and multi-size already consumed it. Batch uses each source and recipe independently. Clipboard actions copy settings, not image files. The persisted project and backup keep raw adjustments. Original, split, clipping, mask overlay and snapshot comparison are display modes only.

check-rendering.mjs counted Canvas2D readbacks over settled five-second intervals. Without bypass, Light only and Light plus Color gave 0, 92 and 45 before and 0, 0 and 0 afterward. A slider drag produced 10 reads in one run and zero in five seconds after release. Counts during movement depend on scheduling.

With a solid 300 × 150 RGB (112,72,48) fixture, exposure +1 exported (154,101,69), bypass exported the original color and re-enabling restored the bright image. Decoded PNG matched all channels exactly, including repeated downloads. JPEG and WebP maximum channel differences were 1 and 3. Allow 4/255 on this uniform input for lossy color conversion. The larger sample uses a downsampled preview and is diagnostic only. The unit matrix covers every supported group including Effects detail and both states of the independent LUT enable switch.

## REV-07

The old 1:1 control increased Fit by a fixed step, with an independent 4000 px preview cap. On the sample at 1440 × 900 and DPR 1, 1600 native pixels occupied 1840 CSS pixels (1.15×). Native inspection now uses rounded transformed dimensions as the backing store and divides by current DPR for CSS. The viewport observes stage and display changes. Fit and interaction previews retain their original limits. The existing 24 MP and 10,000 px canvas bounds are enforced, with feedback instead of a false native label.

check-native.mjs tested Chrome emulation, not physical devices. Expected scale is 1 on each axis. The threshold is 0.05 physical px across an entire side for fractional CSS layout rounding. Largest observed error was 0.015625 physical px. The rotated row uses 75% crop and perspective. Each DPR included resize and pan. The editor suite also passed pinch and Fit on responsive layouts.

```text
sourceW sourceH rotation DPR backingWxHxCSSWxH physicalScaleX physicalScaleY
800 600 0 1 800x600x800x600 1 1
1600 1200 0 1 1600x1200x1600x1200 1 1
1920 1080 0 1 1920x1080x1920x1080 1 1
4000 3000 0 1 4000x3000x4000x3000 1 1
6000 4000 0 1 6000x4000x6000x4000 1 1
600 800 0 1 600x800x600x800 1 1
1600 1200 90 1 900x1200x900x1200 1 1
800 600 0 1.25 800x600x640x480 1 1
1600 1200 0 1.25 1600x1200x1280x960 1 1
1920 1080 0 1.25 1920x1080x1536x864 1 1
4000 3000 0 1.25 4000x3000x3200x2400 1 1
6000 4000 0 1.25 6000x4000x4800x3200 1 1
600 800 0 1.25 600x800x480x640 1 1
1600 1200 90 1.25 900x1200x720x960 1 1
800 600 0 1.5 800x600x533.328125x400 0.999990234375 1
1600 1200 0 1.5 1600x1200x1066.65625x800 0.999990234375 1
1920 1080 0 1.5 1920x1080x1280x720 1 1
4000 3000 0 1.5 4000x3000x2666.65625x2000 0.99999609375 1
6000 4000 0 1.5 6000x4000x4000x2666.65625 1 0.99999609375
600 800 0 1.5 600x800x400x533.328125 1 0.999990234375
1600 1200 90 1.5 900x1200x600x800 1 1
800 600 0 2 800x600x400x300 1 1
1600 1200 0 2 1600x1200x800x600 1 1
1920 1080 0 2 1920x1080x960x540 1 1
4000 3000 0 2 4000x3000x2000x1500 1 1
6000 4000 0 2 6000x4000x3000x2000 1 1
600 800 0 2 600x800x300x400 1 1
1600 1200 90 2 900x1200x450x600 1 1
```

## REV-09

The old service returned 22-byte empty ZIPs after cancellation or total failure. Its controller was local to the handler and never aborted. The UI ignored failure details, only offered five fixed profiles and discarded target warnings. A 1-byte budget produced a 9325-byte archive in the baseline probe with no warning. Existing case-insensitive naming already deduplicated entries.

The editor now owns the AbortController, retains the token guard, and checks cancellation around native encoding, blob reads and ZIP completion. The service accounts for each requested profile. Cancelled runs discard the archive even if individual outputs finished. Partial output keeps the successful entries and shows the failed labels and reasons in the dialog. Original and Custom follow the edited crop without platform padding. Custom uses the existing Long edge field and permits intentional enlargement. Fixed profiles retain fit or center-fill. Custom file names and token templates share collision handling.

check-profiles.mjs decoded 1200×1200, 1080×1080, 1080×1350, 1080×1920, 1200×630, 320×200 original and 640×400 custom JPEGs. At a one-byte target, actual entry sizes were 11267, 11157, 12874, 14574, 5257, 1147 and 2257 bytes. All seven were flagged. Verified duplicate names, partial and total failures, cancellation before, during and at ZIP completion, and a successful UI retry with only one download. Browser encoding and synchronous drawing cannot be preempted mid-call.

## REV-13

Single and batch already used composeExportCanvas. The batch thumbnail computed layout at 640 px instead of the selected output size (e.g. border 19 at 640×480 versus 120 at 4000×3000). Batch now supplies final logical dimensions, matching the single preview. In the original 30×20 probe a minimum 11 px font had its center at y=3, outside safe text bounds. Caption layout now uses the actual remaining margin, proportional logo constraints, reduced type before width fitting, and scaled text shadows. The logo is drawn before setting the text shadow.

At Jakarta 2026-12-26 00:05 the previous UTC stamp returned 2026-12-25. Watermarks and filename date tokens now use the local calendar. A missing decoded logo previously produced an unchanged bitmap with no error. Single, share, product, batch and ZIP outputs now await the configured local image, reject invalid resources and avoid using an HTML image from a previous URL.

check-brand.mjs verifies 48 position/aspect cases (30×20, portrait, square and high resolution, wide and tall logos at six anchors), a transparent PNG at 60% opacity (alpha 153 and 0), invalid logo feedback and local date. All nine styles gave byte-identical single and batch JPEGs for the same input and settings. Quarter-scale preview dimensions, source center, matte and border thickness are checked. Tiny captions can have limited legibility. Web font metrics and browser codecs can vary.

## Verification checkpoint

The extended rendering script also matched decoded PNGs with a red 2×2×2 LUT enabled, then disabled, with simultaneous Light, Color and Effects bypass, and verified a split comparison's original-side pixel was absent from export. The raw adjustment values remain in the editor state. No worker integration or changes to project storage. See [handoff](../PHASE_09B_HANDOFF.md) for the reproducible commands and open limitations.
