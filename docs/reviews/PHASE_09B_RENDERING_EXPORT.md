# Phase 09B rendering and export review

Baseline fb0132c from PR #3. Reproduce with the scripts listed in the handoff, Chrome in isolated Playwright contexts.

## REV-05 and REV-06

An active group created a fresh effective Edit on each React render. Histogram state triggered another render and scheduled the effect again. Memoize the existing pure projection by edit and group set. The single download, file sharing and dialog thumbnail now use it too. Product and multi-size already consumed it. Batch uses each source and recipe independently. Clipboard actions copy settings, not image files. The persisted project and backup keep raw adjustments. Original, split, clipping, mask overlay and snapshot comparison are display modes only.

check-rendering.mjs counted Canvas2D readbacks over settled five-second intervals. Without bypass, Light only and Light plus Color gave 0, 92 and 45 before and 0, 0 and 0 afterward. A slider drag produced 10 reads in one run and zero in five seconds after release. Counts during movement depend on scheduling.

With a solid 300 × 150 RGB (112,72,48) fixture, exposure +1 exported (154,101,69), bypass exported the original color and re-enabling restored the bright image. Decoded PNG matched all channels exactly, including repeated downloads. JPEG and WebP maximum channel differences were 1 and 3. Allow 4/255 on this uniform input for lossy color conversion. The larger sample uses a downsampled preview and is diagnostic only. The unit matrix covers every supported group including Effects detail and both states of the independent LUT enable switch.
