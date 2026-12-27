# Feature parity at the cumulative checkpoint

Original paths from [10A](../phase-10a/02_FEATURE_INVENTORY.md). Original M means More studio tools, D means its Denoise / LUT dialog, P means its Product Studio. X means Export photo and B means Batch edit. Test names refer to check-NAME.mjs. Exercised indicates a representative assertion in that group. Partial denotes adjacent automated coverage with the named manual checks outstanding. No blanket certification of every variant.

| ID | Capability | Original | Current | Implementation | Verification | Test | Limitation |
|---|---|---|---|---|---|---|---|
| F1 | Import JPEG PNG WebP | Home Edit photo / drop / paste | Home Edit photo / drop / paste | Retained | Partial | editor,workflows | OS picker, drop and paste |
| F2 | Sample | Home example card | Home example card | Retained | Partial | shell | launch example |
| F3 | Recent / reopen / rename | Home card → editor name | Home card → editor name | Retained | Exercised | editor | Fixture scope |
| F4 | Search | Header Search projects | Header Search projects | Retained | Exercised | shell,trash-history | Fixture scope |
| F5 | Folders | Projects → folder create / rename / delete / move | Projects → folder create / rename / delete / move | Retained | Partial | recovery-metadata,workspace | folder UI mutations |
| F6 | Favorites and tags | Projects → star / selection → tags → filters | Projects → star / selection → tags → filters | Retained | Partial | recovery-metadata,workspace | tag and favorite controls |
| F7 | Bulk actions | Projects → select → move / favorite / tags / backup / Trash | Projects → select → move / favorite / tags / backup / Trash | Retained | Partial | trash-history | bulk backup and move |
| F8 | Duplicate | Projects card duplicate | Projects card duplicate | Retained | Partial | trash-history | duplicate via card |
| F9 | Soft delete | Projects → Trash action → confirm | Projects → Trash action → confirm | Retained | Exercised | trash-history | Fixture scope |
| F10 | Restore deleted | Trash → Restore | Trash → Restore | Retained | Exercised | trash-history | Fixture scope |
| F11 | Permanent delete / empty | Trash → delete / Empty Recycle Bin → confirm | Trash → delete / Empty Trash → confirm | Updated path | Exercised | trash-history | Fixture scope |
| F12 | Project archive | Projects backup or Editor Export → Project backup → Download backup | Projects backup or Editor Export → Project backup → Download backup | Retained | Exercised | backup | Fixture scope |
| F13 | Restore .beti | Restore .beti → pick file, or drop .beti | Restore .beti → pick file, or drop .beti | Retained | Exercised | backup | Fixture scope |
| F14 | Offline shell / update | Online load → Ready offline → Update ready | Online load → Ready offline → Update ready | Retained | Partial | offline | update on installed app |
| F15 | Install | Supported browser → install prompt | Home / install when available | Updated path | Partial | offline | native install |
| F16 | Quick guide | Help / ? | Help / ? | Retained | Exercised | features,shell | Fixture scope |
| F17 | Settings defaults | Settings → Editor & export defaults → backdrop / format / quality | Settings / Editor and export | Updated path | Partial | features,shell | every default format |
| F18 | Storage estimate and persistence | Settings → storage → request persistence | Settings / Storage | Updated path | Exercised | features,shell | Fixture scope |
| F19 | Workspace (also drop .betiworkspace for Preserve only) | Settings → workspace backup / restore → preserve or confirmed replace | Settings / Backup and restore / workspace | Updated path | Exercised | workspace,integrity | Fixture scope |
| F20 | Reminders | Settings → backup reminder interval | Settings / Backup and restore / interval | Updated path | Partial | workspace,integrity | reminder schedule |
| F21 | Key customization | Help → Keyboard shortcuts | Settings / Shortcuts / Open shortcuts or Help | Updated path | Partial | features,shell | remap on physical keyboard |
| F22 | Autosave | Edit → Saved locally / retry | Edit → Saved locally / retry | Retained | Exercised | recovery-metadata,tabs | Fixture scope |
| F23 | Recovery | Reopen matching project → banner → Restore edits / Download draft / Dismiss / Discard | Reopen matching project → banner → Restore edits / Download draft / Dismiss / Discard | Retained | Exercised | recovery-metadata,tabs | Fixture scope |
| F24 | Undo / Redo | Editor toolbar | Editor toolbar | Retained | Exercised | color | Fixture scope |
| F25 | Session history | M → History & Snapshots → history | History / history | Updated path | Partial | trash-history,advanced | history navigation |
| F26 | Snapshots | M → History & Snapshots → create / compare / restore / delete | History / Snapshots | Updated path | Exercised | trash-history,advanced | Fixture scope |
| F27 | Versions | M → Checkpoints → save / restore / delete | Versions / checkpoints | Updated path | Partial | trash-history,advanced | delete confirmation |
| F28 | Copy / paste adjustments | Editor panel footer Copy / Paste | Editor panel footer Copy / Paste | Retained | Exercised | features | Fixture scope |
| F29 | Selective transfer | M → Selective copy → choose groups → Selective paste | Inspector / Selective copy and paste | Updated path | Exercised | advanced | Fixture scope |
| F30 | Reset | Inspector footer Reset all edits | Inspector footer Reset all edits | Retained | Exercised | color,features | Fixture scope |
| F31 | Compare / split | Editor Compare / Split → drag divider | Editor Compare / Split → drag divider | Retained | Exercised | rendering | Fixture scope |
| F32 | Fit zoom pan pinch native | Bottom zoom → Fit / 1:1 / +/- / drag | Bottom zoom → Fit / 1:1 / +/- / drag | Retained | Partial | native | physical pinch |
| F33 | Fullscreen | Editor key F (default, see Help) | Editor key F (default, see Help) | Retained | Partial | workflows,features | native fullscreen |
| F34 | Histogram / clipping | Inspector histogram → clipping toggle | Inspector histogram → clipping toggle | Retained | Partial | workflows,features | clipping accuracy on real image |
| F35 | Bypass | Adjustment group toggle | Adjustment group toggle | Retained | Exercised | rendering | Fixture scope |
| F36 | Auto tone and light | Light → Auto tone / Exposure / Contrast / Highlights / Shadows / Whites / Blacks / Brightness | Light → Auto tone / Exposure / Contrast / Highlights / Shadows / Whites / Blacks / Brightness | Retained | Partial | editor,features,rendering | every auto setting |
| F37 | WB | Color → Basic → temperature / tint / picker → sample | Color → Basic → temperature / tint / picker → sample | Retained | Partial | editor,features,rendering | neutral reference |
| F38 | Vibrance / saturation | Color → Basic | Color → Basic | Retained | Exercised | editor,features,rendering | Fixture scope |
| F39 | Sharpening | Color → Basic → Sharpening | Detail / Sharpening (Color bypass) | Updated path | Exercised | shell | Fixture scope |
| F40 | HSL | Color → HSL → hue band | Color → HSL → hue band | Retained | Exercised | color,advanced | Fixture scope |
| F41 | Tone Curve | Color → Tone Curve → channel → fixed controls / point curve | Light / Tone Curve or link from Color | Updated path | Exercised | color,advanced | Fixture scope |
| F42 | Color grading | Color → Grading → tonal zone | Color → Grading → tonal zone | Retained | Exercised | color,advanced | Fixture scope |
| F43 | Texture / Clarity | Color → Effects | Color → Effects | Retained | Partial | color,detail | texture range |
| F44 | Dehaze / vignette / grain | Color → Effects | Color → Effects | Retained | Exercised | color,detail | Fixture scope |
| F45 | 3D LUT | D → 3D LUT → Import .cube → intensity / toggle / remove | Detail / Denoise and LUT / 3D LUT → Import .cube → intensity / toggle / remove | Updated path | Exercised | advanced,rendering | Fixture scope |
| F46 | Denoise | D → Noise Reduction → luminance / color / detail | Detail / Denoise and LUT / Noise Reduction → luminance / color / detail | Updated path | Exercised | advanced,rendering | Fixture scope |
| F47 | Perspective and lens | D → Perspective & Lens Distortion | Detail / Denoise and LUT / Perspective & Lens Distortion | Updated path | Partial | advanced,rendering | lens edges |
| F48 | Crop | Crop → ratio / handles / frame drag | Crop → ratio / handles / frame drag | Retained | Exercised | editor,brush | Fixture scope |
| F49 | Rotate / flip / straighten | Crop → geometry controls | Crop → geometry controls | Retained | Partial | editor,brush | flip combinations |
| F50 | Inspect color | M → Inspect color → tap photo | Retouch / Inspect color → tap photo | Updated path | Exercised | advanced | Fixture scope |
| F51 | Heal spot | M → Heal spot → source → targets | Retouch / Heal spot → source → targets | Updated path | Exercised | advanced | Fixture scope |
| F52 | Clone stamp | M → Clone stamp → source → targets / Reselect source | Retouch / Clone stamp → source → targets / Reselect source | Updated path | Exercised | advanced | Fixture scope |
| F53 | Brush mask | Brush → Add brush mask → paint / erase | Masking / Add brush mask → paint / erase | Updated path | Exercised | brush,advanced,shell | Fixture scope |
| F54 | Linear mask | Brush → Add linear mask → place gradient | Masking / Add linear mask → place gradient | Updated path | Exercised | brush,advanced,shell | Fixture scope |
| F55 | Radial mask | Brush → Add radial mask → place circle | Masking / Add radial mask → place circle | Updated path | Exercised | brush,advanced,shell | Fixture scope |
| F56 | Color range | Brush → Pick color range → sample | Masking / Pick color range → sample | Updated path | Exercised | brush,advanced,shell | Fixture scope |
| F57 | Luminance range | Brush → Luminance range → limits | Masking / Luminance range → limits | Updated path | Partial | brush,advanced,shell | luminance limits |
| F58 | Manage masks | Brush → Active mask → rename / duplicate / enable / overlay / invert / reorder / clear / remove | Masking / Active mask → rename / duplicate / enable / overlay / invert / reorder / clear / remove | Updated path | Partial | brush,advanced,shell | mask management combinations |
| F59 | Local adjustments | Brush → mask → Local adjustments | Masking / mask → Local adjustments | Updated path | Exercised | brush,advanced,shell | Fixture scope |
| F60 | Browse presets | Home Presets → category / favorite / recent | Home Presets → category / favorite / recent | Retained | Exercised | recipes,features,shell | Fixture scope |
| F61 | Apply preset | Editor Presets → choose → Intensity → Apply preset | Editor Presets → choose → Intensity → Apply preset | Retained | Exercised | recipes,features,shell | Fixture scope |
| F62 | Manage custom looks | Presets → custom → save / rename / delete | Presets → custom → save / rename / delete | Retained | Partial | recipes,features,shell | rename and deletion |
| F63 | Preset library transfer | Settings → Preset library backup → Export presets / Import presets | Settings / Backup and restore / presets | Updated path | Exercised | stability | Fixture scope |
| F64 | Recipe helper | Editor Recipe → Copy AI prompt | Editor / Edit Edit Recipe / Copy AI prompt | Updated path | Partial | recipes | native clipboard denial |
| F65 | Recipe validation and apply | Editor Recipe → Import JSON or paste adjustment text or JSON → review → Merge / Replace → Apply recipe | Editor / Edit Edit Recipe / Import JSON or paste adjustment text or JSON → review → Merge / Replace → Apply recipe | Updated path | Exercised | recipes | Fixture scope |
| F66 | Recipe transfer | Recipe → copy / export adjustments | Edit Recipe / copy / export adjustments | Updated path | Partial | recipes | clipboard permissions |
| F67 | Brand profiles | Brand Kit → select / create / default / manage | Brand Kit → select / create / default / manage | Retained | Partial | brand,features,shell,product | kit deletion |
| F68 | Palette | Brand Kit → palette → HEX / preview sample / edit / delete | Brand Kit → palette → HEX / preview sample / edit / delete | Retained | Partial | brand,features,shell,product | palette sampling |
| F69 | Signature and date | Brand Kit → text / weight / date | Brand Kit → text / weight / date | Retained | Partial | brand,features,shell,product | date locale |
| F70 | Logo | Brand Kit → Upload / Replace / Remove logo | Brand Kit → Upload / Replace / Remove logo | Retained | Partial | brand,features,shell,product | logo transparency on device |
| F71 | Brand placement | Brand Kit → position / size / opacity / default → preview | Brand Kit → position / size / opacity / default → preview | Retained | Partial | brand,features,shell,product | placement matrix |
| F72 | Product Studio | P → Product template → Cover / Portrait / Story / Clean Detail | Product Studio / Product template → Cover / Portrait / Story / Clean Detail | Updated path | Exercised | product,visual,batch-variants | Fixture scope |
| F73 | Template management | P → duplicate / edit / delete / Import or Export JSON | Product Studio / duplicate / edit / delete / Import or Export JSON | Updated path | Partial | product,visual,batch-variants | cross-device import |
| F74 | Product positioning | P → Canvas and placement → scale / offsets / center / drag / guides | Product Studio / Canvas and placement → scale / offsets / center / drag / guides | Updated path | Partial | product,visual,batch-variants | off-center tin |
| F75 | Product captions | P → Cover → Product fields → brand / product / dimensions | Product Studio / Cover → Product fields → brand / product / dimensions | Updated path | Partial | product,visual,batch-variants | owner typography |
| F76 | Overlay layers | P → text layers → Text position and typography → drag / lock / rotate / opacity | Product Studio / text layers → Text position and typography → drag / lock / rotate / opacity | Updated path | Partial | product,visual,batch-variants | locked and rotated layers |
| F77 | Background cleanup | P → enable cleanup → sample / threshold / feather / protect / before / reset | Product Studio / enable cleanup → sample / threshold / feather / protect / before / reset | Updated path | Partial | product,visual,batch-variants | reflective surfaces |
| F78 | Product branding | P → Cover → Product Brand Kit → watermark | Product Studio / Cover → Product Brand Kit → watermark | Updated path | Partial | product,visual,batch-variants | missing kit fallback on device |
| F79 | Product JPG | P → preview → Export template JPG | Product Studio / preview → Export template JPG | Updated path | Exercised | product,visual,batch-variants | Fixture scope |
| F80 | Single export | X → name / format / Long edge / quality → Download | Export / Single photo / name / format / Long edge / quality → Download | Updated path | Exercised | rendering,brand,features | Fixture scope |
| F81 | Social framing | X → layout / frame / matte → preview | Export / Single photo / layout / frame / matte → preview | Updated path | Partial | rendering,brand,features | all border styles |
| F82 | Apply kit | X → Brand Kit watermark | Export / Single photo / Brand Kit watermark | Updated path | Exercised | rendering,brand,features | Fixture scope |
| F83 | Target file size | X → Target file size & multi-size ZIP → target | Export / Target file size | Updated path | Partial | profiles,rendering | unreachable size target |
| F84 | Multi-size ZIP | X → Target file size & multi-size ZIP → profiles / original / custom → Export sizes | Export / Multi-size ZIP / profiles | Updated path | Exercised | profiles,rendering | Fixture scope |
| F85 | Naming tokens | X → File name with tokens → ZIP profiles or B → ZIP → Smart file naming | Multi-size ZIP / naming pattern or Batch / Smart file naming | Updated path | Exercised | profiles,rendering | Fixture scope |
| F86 | Share | X → Share when supported | Export / Single photo / Share when supported | Updated path | Partial | workflows | native OS share |
| F87 | Batch queue | B → Add photos / drop / Choose saved projects → select / remove | Batch / Add photos / drop / Choose saved projects → select / remove | Updated path | Partial | batch,batch-variants | drag from phone |
| F88 | Batch adjustments | B → preset / intensity or recipe / merge → preview | Batch / preset / intensity or recipe / merge → preview | Updated path | Exercised | batch,batch-variants | Fixture scope |
| F89 | Project output | B → New editable projects → process | Batch / New editable projects → process | Updated path | Exercised | batch,batch-variants | Fixture scope |
| F90 | JPEG archive | B → JPEG ZIP → long edge / frame / matte / kit / naming → Create ZIP → Download ZIP | Batch / JPEG ZIProduct Studio / long edge / frame / matte / kit / naming → Create ZIProduct Studio / Download ZIP | Updated path | Exercised | batch,batch-variants | Fixture scope |
| F91 | Batch variants | B → ZIP → Batch product template → Cover → expand photo → fields / resets | Batch / ZIProduct Studio / Batch product template → Cover → expand photo → fields / resets | Updated path | Exercised | batch,batch-variants | Fixture scope |
| F92 | Batch lifecycle | B → process → stop / results → Review remaining photos | Batch / process → stop / results → Review remaining photos | Updated path | Partial | batch,batch-variants | owner interruption timing |
