# BetiStudio

BetiStudio is a local-first photo editor in development. Start with `npm install` and `npm run dev`; open the local URL printed by Vite. Select the sample photo or import JPEG, PNG or WebP. The current editor supports basic light and color adjustments, free and fixed-ratio crop, straightening, rotation, flips, comparison, history and JPEG/PNG/WebP download. See [known limitations](docs/KNOWN_LIMITATIONS.md) before use.

The original is not overwritten. The editor saves the original and edits locally in IndexedDB. Wait for Saved locally before refreshing. Refresh restores the project from its URL. Use Projects to reopen earlier photos in the same browser profile and origin (including port). Click the project name to rename it. Clearing site data or browser eviction can erase local projects. Export important photos separately. There is no automatic upload or account. Plus Jakarta Sans is bundled locally. The sample image source and design audit are in [designs.md](designs.md); supplied mascot assets are stored unmodified in `public/mascot`.

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` for validation. Static build output is in `dist`.

Use Crop to select a ratio or Free. Reduce the frame to reveal position controls. To export a 1080 by 1350 portrait, select 4:5 and choose Custom with a 1350 px long edge.

Run `node check-editor.mjs` with Google Chrome installed for the browser smoke test. It uses the bundled sample and an isolated local server.

## Install and work offline

Run `npm run build` followed by `npm run preview` and open the localhost address, or serve the contents of `dist` at the root of a dedicated HTTPS origin. Offline support is disabled in the Vite development server. Wait for **Ready offline** near the bottom of Home before disconnecting. Use **Install BetiStudio** when offered or follow **How to install** in a supported browser. You can also reopen the same address offline without installing.

Projects are scoped to the browser storage and address used to create them. Use a .beti backup when moving between dev, preview and hosted copies. Clearing site data can remove offline access and projects. For updates, open the app online, close all BetiStudio windows and tabs, then reopen it. Run `node check-offline.mjs` after building to verify Chrome installability, offline startup and editing.

## Back up an editable project

Choose **Back up** on a saved project card or **Export photo > Project backup > Download backup** for the current edit. Keep the downloaded `.beti` file somewhere safe. It contains the original photo with any embedded metadata (including possible location data), the project name and the current adjustments and crop. It is unencrypted. Undo history, presets and favorites stay out of the backup.

Choose **Home > Restore project** and select the file to open a new local copy, even in another browser. Existing projects are preserved. Run `node check-backup.mjs` with Chrome to test the round trip.

## Inspect a photo

Pinch on the preview or use the zoom buttons (50-500% of Fit). Drag with a finger or mouse above 100%, or focus the preview and use arrow keys. Fit restores the centered view. Zoom and pan leave crop, history and the exported photo unchanged.

Expand Histogram in the adjustment panel to see brightness across the entire cropped preview. Black and White show the percentages at the two ends of the scale. Compare switches both the preview and the chart to original color.

## Presets and recipes

Choose Recipe in the editor, paste settings or import JSON, review the preview, then apply or save as a preset. Use Presets to preview a look on the current photo, adjust intensity, save current settings or manage favorites. Custom presets are local to this browser. Export their JSON to transfer them. See [recipe examples and ChatGPT prompt](docs/EDIT_RECIPE_SCHEMA.md).

Run `node check-recipes.mjs` with Chrome installed to exercise text and JSON input, validation, saving, undo, reopening, intensity and both apply modes.
