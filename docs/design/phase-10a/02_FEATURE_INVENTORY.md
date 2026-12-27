# Feature inventory · 09F.1

92 workflow capabilities. 88 verified against reachable source branches and corresponding UI or repository tests, 4 partial because platform availability varies. These are implementation classifications, not individual manual passes. 50 clear, 24 hidden behind another control and 18 ambiguous by label or context. No proven unreachable capability. Frequency and visibility are design estimates for a catalog owner, pending observation.

Paths begin with an open editable photo for editor actions. M = expanded inspector → scroll below adjustments → More studio tools. D = M → Denoise / LUT… . P = M → Product Studio with a decoded bitmap. X = toolbar Export photo. B = Home → Batch edit. ZIP in B means Output → JPEG files in a ZIP. Template paths require a compatible template, and saved projects appear only when present. Components resolve in src/prototype, its editor directory or src for shared modules. Skill B/I/A = beginner/intermediate/advanced. Frequency H/M/L = high/medium/low. IDB = IndexedDB.

| ID | Feature | Current entry and action | Component | Purpose | Skill / use | Dependency | Access | Status | Proposed placement | Treatment |
|---|---|---|---|---|---|---|---|---|---|---|
| F1 | Import JPEG PNG WebP | Home Edit photo / drop / paste | Prototype | Start project | BH | File | Clear | Verified | Home Edit photo | Keep |
| F2 | Sample | Home example card | Prototype | Practice safely | BM | Bundled JPEG | Clear | Verified | Home Try sample | Keep |
| F3 | Recent / reopen / rename | Home card → editor name | Prototype Editor | Resume local work | BH | IDB | Clear | Verified | Home Recent | Keep |
| F4 | Search | Header Search projects | Prototype | Find project | BH | index | Clear | Verified | Projects Search | Keep |
| F5 | Folders | Projects → folder create / rename / delete / move | Prototype | Group work | IM | IDB | Clear | Verified | Projects Folders | Keep |
| F6 | Favorites and tags | Projects → star / selection → tags → filters | Prototype | Organize | IM | IDB | Clear | Verified | Projects Filters | Keep |
| F7 | Bulk actions | Projects → select → move / favorite / tags / backup / Trash | Prototype | Manage collection | IM | selection | Clear | Verified | Projects selection bar | Keep |
| F8 | Duplicate | Projects card duplicate | Prototype | Branch edit | IM | original | Clear | Verified | Project menu | Keep |
| F9 | Soft delete | Projects → Trash action → confirm | Prototype | Hide project safely | BM | IDB | Clear | Verified | Project menu | Keep |
| F10 | Restore deleted | Trash → Restore | Prototype | Recover photo | BL | deleted ID | Clear | Verified | Trash row | Keep |
| F11 | Permanent delete / empty | Trash → delete / Empty Recycle Bin → confirm | Prototype | Free storage | IL | cascade | Clear | Verified | Trash danger area | Keep |
| F12 | Project archive | Projects backup or Editor Export → Project backup → Download backup | Prototype ExportDialog | Move editable copy | IM | source | Ambiguous | Verified | Project menu + Export link | Simplify |
| F13 | Restore .beti | Restore .beti → pick file, or drop .beti | Prototype | Open separate copy | IL | CRC | Clear | Verified | Projects Restore | Keep |
| F14 | Offline shell / update | Online load → Ready offline → Update ready | Offline | Work disconnected | BM | SW/cache | Clear | Verified | Status menu | Keep |
| F15 | Install | Supported browser → install prompt | Offline | Standalone launch | BL | OS event | Ambiguous | Partial | Status menu | Simplify |
| F16 | Quick guide | Help / ? | HelpDialog | Learn shortcuts | BL | keyboard | Clear | Verified | Help | Keep |
| F17 | Settings defaults | Settings → Editor & export defaults → backdrop / format / quality | SettingsDialog | Personalize | IM | prefs | Clear | Verified | Settings Editor & Export | Keep |
| F18 | Storage estimate and persistence | Settings → storage → request persistence | SettingsDialog | Monitor capacity | IL | browser API | Clear | Partial | Settings Storage | Keep |
| F19 | Workspace (also drop .betiworkspace for Preserve only) | Settings → workspace backup / restore → preserve or confirmed replace | SettingsDialog | Transfer library | IM | archive | Ambiguous | Verified | Settings Backup | Simplify |
| F20 | Reminders | Settings → backup reminder interval | SettingsDialog | Prompt backup | IL | prefs | Clear | Verified | Settings Backup | Keep |
| F21 | Key customization | Help → Keyboard shortcuts | HelpDialog | Remap actions | AL | prefs | Ambiguous | Verified | Settings Shortcuts | Simplify |
| F22 | Autosave | Edit → Saved locally / retry | useAutosave | Persist locally | BH | revision | Clear | Verified | Editor status | Keep |
| F23 | Recovery | Reopen matching project → banner → Restore edits / Download draft / Dismiss / Discard | Editor recovery | Protect competing edits | IL | draft + generation | Hidden | Verified | Editor alert | Reorganize |
| F24 | Undo / Redo | Editor toolbar | EditorToolbar useEditorHistory | Reverse session changes | BH | history | Clear | Verified | Toolbar | Keep |
| F25 | Session history | M → History & Snapshots → history | HistorySnapshotsDialog | Inspect session | IM | history | Hidden | Verified | History | Reorganize |
| F26 | Snapshots | M → History & Snapshots → create / compare / restore / delete | HistorySnapshotsDialog | Compare named points | IM | IDB | Hidden | Verified | History Snapshots | Reorganize |
| F27 | Versions | M → Checkpoints → save / restore / delete | VersionsDialog | Recover milestone | IL | IDB | Hidden | Verified | History Checkpoints | Reorganize |
| F28 | Copy / paste adjustments | Editor panel footer Copy / Paste | Editor | Reuse values | IM | clipboard | Clear | Verified | Toolbar Copy edits | Keep |
| F29 | Selective transfer | M → Selective copy → choose groups → Selective paste | SelectiveCopyDialog | Reuse subset | AM | clipboard | Hidden | Verified | Copy edits Groups | Reorganize |
| F30 | Reset | Inspector footer Reset all edits | Editor | Return to baseline | IM | history | Clear | Verified | Edit menu | Keep |
| F31 | Compare / split | Editor Compare / Split → drag divider | EditorToolbar CompareOverlay | See original | BH | viewport | Clear | Verified | View toolbar | Keep |
| F32 | Fit zoom pan pinch native | Bottom zoom → Fit / 1:1 / +/- / drag | Editor useViewport | Inspect pixels | BH | DPR | Clear | Verified | Canvas footer | Keep |
| F33 | Fullscreen | Editor key F (default, see Help) | Editor shortcuts | Maximize canvas | IM | browser API | Clear | Partial | View | Keep |
| F34 | Histogram / clipping | Inspector histogram → clipping toggle | Histogram | Detect extremes | IM | preview | Clear | Verified | Inspector scope | Keep |
| F35 | Bypass | Adjustment group toggle | Editor | Preview without group | AM | effective edit | Clear | Verified | Same group header | Keep |
| F36 | Auto tone and light | Light → Auto tone / Exposure / Contrast / Highlights / Shadows / Whites / Blacks / Brightness | Editor | Balance tones | BH | edit | Clear | Verified | Light | Keep |
| F37 | WB | Color → Basic → temperature / tint / picker → sample | Editor | Neutralize cast | BH | preview | Clear | Verified | Color White balance | Keep |
| F38 | Vibrance / saturation | Color → Basic | Editor | Balance intensity | BH | edit | Clear | Verified | Color | Keep |
| F39 | Sharpening | Color → Basic → Sharpening | Editor | Edge contrast | IM | edit | Ambiguous | Verified | Detail | Simplify |
| F40 | HSL | Color → HSL → hue band | AdvancedColor | Tune a color | IM | edit | Clear | Verified | Color HSL | Keep |
| F41 | Tone Curve | Color → Tone Curve → channel → fixed controls / point curve | AdvancedColor PointCurve | Shape tone | AM | curves | Clear | Verified | Light Curves + Color link | Keep |
| F42 | Color grading | Color → Grading → tonal zone | AdvancedColor Editor | Tint ranges | AM | edit | Clear | Verified | Color Grading | Keep |
| F43 | Texture / Clarity | Color → Effects | Editor | Local contrast | IM | edit | Clear | Verified | Detail | Keep |
| F44 | Dehaze / vignette / grain | Color → Effects | Editor | Finish image | IM | edit | Clear | Verified | Detail Effects | Keep |
| F45 | 3D LUT | D → 3D LUT → Import .cube → intensity / toggle / remove | AdvancedToolsDialog | Apply color mapping | AM | typed LUT | Hidden | Verified | Color LUT | Reorganize |
| F46 | Denoise | D → Noise Reduction → luminance / color / detail | AdvancedToolsDialog | Suppress noise | AM | edit | Hidden | Verified | Detail Noise | Reorganize |
| F47 | Perspective and lens | D → Perspective & Lens Distortion | AdvancedToolsDialog | Correct geometry | AM | frame | Hidden | Verified | Crop Perspective | Reorganize |
| F48 | Crop | Crop → ratio / handles / frame drag | Editor | Reframe | BH | viewport | Clear | Verified | Crop | Keep |
| F49 | Rotate / flip / straighten | Crop → geometry controls | Editor | Orient photo | BH | frame | Clear | Verified | Crop | Keep |
| F50 | Inspect color | M → Inspect color → tap photo | Editor | Sample rendered RGB | AM | canvas | Hidden | Verified | Color Inspect | Reorganize |
| F51 | Heal spot | M → Heal spot → source → targets | Editor | Correct blemish | IM | source coords | Hidden | Verified | Retouch Heal | Reorganize |
| F52 | Clone stamp | M → Clone stamp → source → targets / Reselect source | Editor | Copy detail | AM | source coords | Hidden | Verified | Retouch Clone | Reorganize |
| F53 | Brush mask | Brush → Add brush mask → paint / erase | Brush | Local stroke | IM | mask | Ambiguous | Verified | Masking Brush | Simplify |
| F54 | Linear mask | Brush → Add linear mask → place gradient | Brush | Shade transition | IM | gradient | Ambiguous | Verified | Masking Linear | Simplify |
| F55 | Radial mask | Brush → Add radial mask → place circle | Brush | Isolate center | IM | gradient | Ambiguous | Verified | Masking Radial | Simplify |
| F56 | Color range | Brush → Pick color range → sample | Brush | Select similar pixels | AM | range | Ambiguous | Verified | Masking Color range | Simplify |
| F57 | Luminance range | Brush → Luminance range → limits | Brush | Select tones | AM | range | Ambiguous | Verified | Masking Luminance | Simplify |
| F58 | Manage masks | Brush → Active mask → rename / duplicate / enable / overlay / invert / reorder / clear / remove | Brush | Control local stack | AM | masks | Ambiguous | Verified | Masking List | Simplify |
| F59 | Local adjustments | Brush → mask → Local adjustments | Brush | Edit region | IM | masks | Clear | Verified | Masking Adjust | Keep |
| F60 | Browse presets | Home Presets → category / favorite / recent | Looks | Find styles | BH | looks stars | Clear | Verified | Presets library | Keep |
| F61 | Apply preset | Editor Presets → choose → Intensity → Apply preset | Looks | Preview look | BH | edit | Clear | Verified | Editor Presets | Keep |
| F62 | Manage custom looks | Presets → custom → save / rename / delete | Looks | Maintain looks | IM | IDB | Clear | Verified | Library + Save in Editor | Keep |
| F63 | Preset library transfer | Settings → Preset library backup → Export presets / Import presets | SettingsDialog | Move looks | IL | library | Hidden | Verified | Library Transfer | Reorganize |
| F64 | Recipe helper | Editor Recipe → Copy AI prompt | Looks | Request recommendations externally | IM | clipboard | Ambiguous | Verified | Edit Recipe Help | Simplify |
| F65 | Recipe validation and apply | Editor Recipe → Import JSON or paste adjustment text or JSON → review → Merge / Replace → Apply recipe | Looks | Reuse numeric changes | IM | parser | Ambiguous | Verified | Edit Recipe | Simplify |
| F66 | Recipe transfer | Recipe → copy / export adjustments | Looks | Share settings | IM | codec | Ambiguous | Verified | Edit Recipe Share | Simplify |
| F67 | Brand profiles | Brand Kit → select / create / default / manage | BrandKitDialog | Reuse identity | IM | kit profiles | Clear | Verified | Brand Kit | Keep |
| F68 | Palette | Brand Kit → palette → HEX / preview sample / edit / delete | BrandKitDialog | Reuse colors | IM | active kit | Clear | Verified | Brand Kit Palette | Keep |
| F69 | Signature and date | Brand Kit → text / weight / date | BrandKitDialog | Mark output | IM | profile | Clear | Verified | Brand Kit Text | Keep |
| F70 | Logo | Brand Kit → Upload / Replace / Remove logo | BrandKitDialog | Watermark | IM | embedded image | Clear | Verified | Brand Kit Logo | Keep |
| F71 | Brand placement | Brand Kit → position / size / opacity / default → preview | BrandKitDialog | Set branding | IM | profile | Ambiguous | Verified | Brand Kit Placement | Simplify |
| F72 | Product Studio | P → Product template → Cover / Portrait / Story / Clean Detail | ProductStudioDialog | Compose catalog | IH | bitmap | Hidden | Verified | Editor Product Studio | Reorganize |
| F73 | Template management | P → duplicate / edit / delete / Import or Export JSON | TemplateControls ProductStudioDialog | Reuse layout | IM | local templates | Hidden | Verified | Studio Templates | Reorganize |
| F74 | Product positioning | P → Canvas and placement → scale / offsets / center / drag / guides | TemplateControls | Fit source frame | IH | layout | Hidden | Verified | Studio Placement | Reorganize |
| F75 | Product captions | P → Cover → Product fields → brand / product / dimensions | TemplateControls | Label SKU | IH | non Detail | Hidden | Verified | Studio Fields | Reorganize |
| F76 | Overlay layers | P → text layers → Text position and typography → drag / lock / rotate / opacity | TemplateControls ProductStudioDialog | Customize captions | AM | safe area | Hidden | Verified | Studio Text | Reorganize |
| F77 | Background cleanup | P → enable cleanup → sample / threshold / feather / protect / before / reset | ProductStudioDialog | Adjust near-background pixels | AM | RGB | Hidden | Verified | Studio Background | Reorganize |
| F78 | Product branding | P → Cover → Product Brand Kit → watermark | ProductStudioDialog TemplateControls | Associate identity | IH | kit ID | Hidden | Verified | Studio Branding | Reorganize |
| F79 | Product JPG | P → preview → Export template JPG | ProductStudioDialog | Download product | IH | compositor | Hidden | Verified | Studio footer | Reorganize |
| F80 | Single export | X → name / format / Long edge / quality → Download | ExportDialog | Save JPEG PNG WebP | BH | effective edit | Clear | Verified | Export Single | Keep |
| F81 | Social framing | X → layout / frame / matte → preview | ExportDialog | Fit platform | IM | layout | Clear | Verified | Single Layout | Keep |
| F82 | Apply kit | X → Brand Kit watermark | ExportDialog | Brand image | IM | default kit | Clear | Verified | Single Branding | Keep |
| F83 | Target file size | X → Target file size & multi-size ZIP → target | ExportDialog | Compress within limits | AM | lossy encoder | Hidden | Verified | Export Compression | Reorganize |
| F84 | Multi-size ZIP | X → Target file size & multi-size ZIP → profiles / original / custom → Export sizes | ExportDialog multiExport | Bundle outputs | IM | profiles | Hidden | Verified | Export Multiple | Reorganize |
| F85 | Naming tokens | X → File name with tokens → ZIP profiles or B → ZIP → Smart file naming | ExportDialog Batch | Avoid collisions | AM | fileNaming | Hidden | Verified | Output Naming | Reorganize |
| F86 | Share | X → Share when supported | Editor ExportDialog | Send file via OS | IM | OS | Ambiguous | Partial | Single Share | Simplify |
| F87 | Batch queue | B → Add photos / drop / Choose saved projects → select / remove | Batch | Process many | IH | queue keys | Ambiguous | Verified | Batch Sources | Simplify |
| F88 | Batch adjustments | B → preset / intensity or recipe / merge → preview | Batch | Apply consistently | IH | parser | Ambiguous | Verified | Batch Method | Simplify |
| F89 | Project output | B → New editable projects → process | Batch | Keep editable copies | IH | IDB | Clear | Verified | Batch Projects | Keep |
| F90 | JPEG archive | B → JPEG ZIP → long edge / frame / matte / kit / naming → Create ZIP → Download ZIP | Batch | Deliver files | IH | encoder | Clear | Verified | Batch ZIP | Keep |
| F91 | Batch variants | B → ZIP → Batch product template → Cover → expand photo → fields / resets | Batch | Label each SKU | IH | entry key | Hidden | Verified | ZIP Product | Reorganize |
| F92 | Batch lifecycle | B → process → stop / results → Review remaining photos | Batch | Retry unfinished work | IM | abort + results | Clear | Verified | Batch Results | Keep |

## Boundaries

- Storage estimates, install prompts, fullscreen and native share depend on browser support. A successful Chrome manifest check cannot guarantee OS integration.
- Mask selection by color or luma is implemented. Automatic subject isolation and object centering are absent. RGB cleanup and frame positioning are partial solutions only. An open tin needs its own photo.
- No general AI inference, integrated chat, cloud sync, account, video editor, ratings, editable batch ZIP quality or standalone Product Studio route established. No project sorting selector found. Keep the existing updated order. A separate Android import branch is outside this base.
- Render worker, fallback, generation, CRC, serialization, compositor and autosave queue are internal mechanisms. Expose user outcomes and error recovery, never a required technical mode switch.
