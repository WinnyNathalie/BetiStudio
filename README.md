# BetiStudio

BetiStudio is a local-first photo editor that runs entirely in the browser with no account, backend, or automatic upload. Start with `npm install` and `npm run dev`; open the local URL printed by Vite. Select the sample photo, import JPEG, PNG or WebP files, drop a file onto Home, or paste an image with `Ctrl/Cmd + V`.

The editor supports one-click **Auto tone**, light and color sliders, **White Balance Eyedropper**, HSL, five-point RGB/channel Tone Curves, three-way Color Grading, Clarity/Texture/Dehaze/Vignette/Grain, selective **Brush / Linear / Radial masks**, interactive **Crop** corner handles and drag-to-reframe, **Split** before/after comparison, **Histogram clipping** warnings, project duplication, **Copy/Paste edits**, **Brand Kit** watermarks, **Social matte framing** (`4:5`, `1:1`, `9:16`, gallery borders), **Batch edit**, and offline PWA installation. Press `?` or click the help icon in the top bar for the in-app quick guide and keyboard shortcuts. See [known limitations](docs/KNOWN_LIMITATIONS.md) before use.

The original is not overwritten. The editor saves the original and edits locally in IndexedDB. Wait for Saved locally before refreshing. Refresh restores the project from its URL. Use Projects to reopen earlier photos in the same browser profile and origin (including port). Click the project name to rename it. Clearing site data or browser eviction can erase local projects. Export important photos separately. There is no automatic upload or account. Plus Jakarta Sans is bundled locally. The sample image source and design audit are in [designs.md](designs.md); supplied mascot assets are stored unmodified in `public/mascot`.

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` for validation. Static build output is in `dist`.

Use Crop to select a ratio or Free. Reduce the frame to reveal position controls. To export a 1080 by 1350 portrait, select 4:5 and choose Custom with a 1350 px long edge.

Run `node check-editor.mjs` with Google Chrome installed for the browser smoke test. It uses the bundled sample and an isolated local server.

## Local use without hosted traffic

For a private local build, use Node 24 and npm. From the repository root in Windows PowerShell, run the following commands on first setup or after a dependency change.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [BetiStudio locally](http://127.0.0.1:4173/) on this computer. Keep the terminal open. For later sessions with the same build, run just the preview command. Rebuild after source changes. No hosting account or paid API is needed. Installing packages initially can use an internet connection. Use the same browser profile, address and port. If moving from a hosted address, export a workspace there first, then restore a copy here. The two sites have separate storage.

On a hosted build, the initial load and updates use bandwidth. Wait for **Ready offline** before disconnecting. The service worker caches app files locally while retained. Photos, project saves, batch processing and exports run on the device. Avoid clearing site data. Keep backups separate from the browser.

## Batch edit

1. Choose **Batch edit** on Home or Projects. Add multiple JPEG, PNG or WebP files, select saved projects, or mix both.
2. Choose a built-in or custom preset and adjust its intensity. Alternatively, open **Edit Recipe** and paste a recipe JSON or one setting per line, for example `Exposure: +0.30` and `Highlights: -25`. For saved projects, merge keeps unspecified adjustments and replace resets them. Presets replace adjustments. Each photo retains its own crop, rotation and flips.
3. Select a photo in the list to preview it. Use **Show before** to compare.
4. Save new editable projects, or create and download a ZIP of numbered JPEGs. ZIP mode does not add projects. Choose a maximum long edge or original crop size. Exports never upscale.
5. Wait for the report. Stopping finishes the current photo. Save any ZIP before closing the dialog or reviewing remaining photos. Completed project copies persist even when stopped.

Run `node check-batch.mjs` after building for the offline Chrome batch test.

## Deploy and host

BetiStudio compiles to a pure static bundle in `dist` with zero server runtime or environment secrets:

1. Build command: `npm run build` (runs TypeScript check, Vite production bundle, and `build-offline.mjs` to generate `dist/sw.js`).
2. Output directory: `dist`.
3. Host at the **root** of an HTTPS domain or subdomain (such as Vercel, Cloudflare Pages, or Netlify, e.g. `https://betistudio.example.com/`). Both `vercel.json` and `public/_headers` are included so `/sw.js`, `/index.html`, and `/manifest.webmanifest` revalidate cleanly on every deploy while hashed `/assets/*` files are cached immutably. Avoid subdirectory paths (such as `example.com/subfolder/`) because the PWA manifest and Service Worker scope target `/`.

## Install and work offline

Run `npm run build` followed by `npm run preview` and open the localhost address, or serve the contents of `dist` at the root of a dedicated HTTPS origin. Offline support is disabled in the Vite development server. Wait for **Ready offline** near the bottom of Home before disconnecting. Use **Install BetiStudio** when offered or follow **How to install** in a supported browser. You can also reopen the same address offline without installing.

Projects are scoped to the browser storage and address used to create them. Use a .beti backup when moving between dev, preview and hosted copies. Clearing site data can remove offline access and projects. For updates, open the app online, close all BetiStudio windows and tabs, then reopen it. Run `node check-offline.mjs` after building to verify Chrome installability, offline startup and editing.

## Back up an editable project

Choose **Back up** on a saved project card or **Export photo > Project backup > Download backup** for the current edit. Keep the downloaded `.beti` file somewhere safe. It contains the original photo with any embedded metadata (including possible location data), the project name and the current adjustments and crop. It is unencrypted. Undo history, presets and favorites stay out of the backup.

Choose **Home > Restore project** and select the file to open a new local copy, even in another browser. Existing projects are preserved. Run `node check-backup.mjs` with Chrome to test the round trip.

## Inspect a photo

Pinch on the preview or use the zoom buttons (50-500% of Fit). Drag with a finger or mouse above 100%, or focus the preview and use arrow keys. Fit restores the centered view. Zoom and pan leave crop, history and the exported photo unchanged.

Expand Histogram in the adjustment panel to see brightness across the entire cropped preview. Black and White show the percentages at the two ends of the scale. Compare switches both the preview and the chart to original color.

## Brush and selective editing

Choose **Brush > Paint** and drag or tap on the photo. A new selection starts with +0.5 exposure. Size is a percentage of the shorter crop edge. Feather softens the brush edge. Use Erase to subtract from the same mask, or Pan to move and pinch the preview. Show mask displays a pink overlay only in the editor.

Add up to 12 masks using **+ Brush**, **+ Linear** or **+ Radial**. Select a mask from the numbered list to change its settings, disable it for comparison or delete it. Each mask starts at +0.5 exposure. Overlapping adjustments apply in list order.

- For Linear, drag from the fully affected area to where the effect should end.
- For Radial, drag from the center to the edge of the circle.
- Drag again to replace the gradient. Feather controls the width of the fade. Invert gradient swaps the affected and protected areas.

Local exposure, contrast, saturation and temperature affect only the selected mask. Reset restores default local values. Clear mask removes that mask's strokes or gradient geometry. Undo reverses one stroke at a time. The mask follows the photo through cropping and rotation. Backups include it. Presets and recipes contain global adjustments only. Existing masks stay with their individual projects during batch edits.

Run `node check-brush.mjs` after building to test pointer and touch input, rotation, persistence and export.

## Advanced color

Open **Color > HSL** and choose a swatch. Shift hue by up to 60 degrees or adjust saturation and luminance from -100 to 100. Neighboring ranges blend. A dot marks an edited range. Reset range clears one swatch, while Reset clears the active tab.

Open **Color > Tone Curve** and choose RGB or an individual color channel. Drag one of five points vertically, or choose the input and type an output from 0 to 255. For gentle contrast, try Shadows 64 to 56 and Highlights 192 to 200 on RGB. Reset channel clears only the current curve.

Open **Color > Grading** and select Shadows, Midtones or Highlights. Drag around the wheel to choose a hue and outward to increase strength. The sliders and numeric inputs allow precise adjustments. Reset tone clears the selected range.

Open **Color > Effects** to adjust detail. Clarity changes local contrast in midtones, Texture emphasizes or softens fine structure, and Dehaze reduces the appearance of a light veil. Negative Dehaze adds mist. For a gentle starting point, paste these into Edit Recipe.

    Clarity: +12
    Texture: +16
    Dehaze: +5

Run `node check-detail.mjs` after building to verify these controls, undo and persistence in Chrome.

Use Vignette to darken the edges with a negative vignette, brighten them with a positive one, or add monochrome film grain. Grain is repeatable at a given output size.

Presets, recipes, batch processing and project backups include these settings. Run `node check-color.mjs` after building to check preview and PNG pixel values in Chrome.

## Presets and recipes

Choose Recipe in the editor, paste settings or import JSON, review the preview, then apply or save as a preset. Use Presets to preview a look on the current photo, adjust intensity, save current settings or manage favorites. Custom presets are local to this browser. Export their JSON to transfer them. See [recipe examples and ChatGPT prompt](docs/EDIT_RECIPE_SCHEMA.md).

Run `node check-recipes.mjs` with Chrome installed to exercise text and JSON input, validation, saving, undo, reopening, intensity and both apply modes.
