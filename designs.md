# BetiStudio — Design specification

Status: Salt Linen design approved by the user. Phase 1 implementation is in progress. Salt Linen is the only direction. This document and prototype supersede the earlier food-only design; BetiStudio is for everyday photography, with Beti Made an optional future brand kit.

## Reference audit

Reference: [BetiMusic repository](https://github.com/WinnyNathalie/BetiMusic), inspected at commit `97722a6`, and the supplied Home screenshot. `globals.css` provides the `linen` tokens; `layout.tsx` uses Plus Jakarta Sans; `TideApp.tsx` shows a 256px desktop sidebar, compact navigation and content headings; `BackdropTexture.tsx` layers low-opacity coastal contours and grain; `BetiMascot.tsx` references replaceable PNG assets; `SettingsModal.tsx`, `Icons.tsx`, and `types/music.ts` inform the compact controls and separation of product-specific concepts. The screenshot reinforces its tightly organized sidebar, navy selected state, tactile project-like cards, fine borders and understated coastal background. Music functionality and its theme selector do not carry over.

## Tokens

Source values: backdrop `#E2DDD4`; glow blue `rgba(111,159,200,.22)`; sand `rgba(216,203,178,.48)`; sidebar `rgba(244,241,236,.78)`; surface `rgba(244,241,236,.82)`; hover `rgba(216,203,178,.65)`; hairline `rgba(36,59,85,.14)`; primary text `#16263A`; secondary `#365478`; active navy `#243B55`; active text `#F4F1EC`; focus `#16263A`. Grain and contour reference opacity `.065`. The editing stage uses neutral `#b9bab9`, with no texture above the media. Plus Jakarta Sans is bundled locally. Numerals use tabular figures.

## Layout and behavior

Desktop Home: 240px sidebar, compact header, direct import action, recent projects and saved looks with real sample imagery. The example content is explicitly marked as sample. No fake project storage is implied. The desktop editor replaces navigation with a compact toolbar, left tool rail, central neutral canvas and right inspector. Keep controls near the image, not on it. Mobile Home uses compact header and bottom navigation; the editor has a top bar, large media stage, horizontal bottom tool selector and an expandable inspector below the image. Respect safe-area insets.

Navigation and tool selection animate in 150–220ms; panel transitions use 180–280ms. Buttons respond to press. Focus rings remain visible; reduced-motion disables nonessential transitions. Provide 44px touch targets and accessible names. Copy is functional and brief.

## Original prototype scope (historical)

The photo is a locally bundled sample from [Unsplash image source](https://images.unsplash.com/photo-1500530855697-b586d89ba3ee); it is not a user project. Uploading a local photo replaces the preview in this session. Tool tabs, adjustment values, history, comparison, panel and zoom controls are representative UI only; adjustments do not alter the image. Export, project management, presets, brand kit and video are not implemented in this prototype. The existing Phase 1 engine is retained separately in `src/engine.ts` and the prior interface in `src/main.tsx`; it is not connected to the prototype. Do not treat this prototype as a functional editor.

## Recommendation within the locked direction

Use a neutral editor stage and a quieter texture than Home: it maintains the BetiMusic family resemblance while supporting accurate image judgment. On mobile, place the inspector below the preview instead of covering it, with a collapse control to restore canvas space. These are layout refinements within Salt Linen, not alternate themes.

## Next step

Review desktop and mobile Home and editor layouts, touch targets, typography and motion. After design approval, integrate a modular editor and validate actual processing, persistence and export in later phases.

## Approval and implementation update

The user approved this direction and provided six original Beti mascot images. They are copied without alteration to `public/mascot`; the sparkle pose replaces the temporary mark. The editor now connects light, color, centered crop, geometry, history and export to the Canvas processing engine. The original prototype scope above describes the approval review, not current behavior. See `docs/KNOWN_LIMITATIONS.md` for what remains.
