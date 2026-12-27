# Phase 09A baseline

Integration and local Phase 08 were both 0966cd59fd09d38e0d984b7150fb58f1fd09b091. The initial tree was clean, with no prior 09A branch, checkpoint or PR. The original report is in PHASE_09A_EXTERNAL_REVIEW.md.

Locally verified at that SHA: lint, typecheck, 107 tests, production build (555.42 kB JS warning), check-storage, check-backup and check-stability. An isolated Chrome migration probe opened native IndexedDB versions 10 and 20 with legacy stores and verified v3, revision, exposure, identical 734667-byte original and v2 preset and favorite. Other original review results are external evidence.
Chrome reproduced the strict-mode ambiguity at check-recipes.mjs line 42 (Recent presets and primary list). check-integrity.mjs failed on all six probes before changes: denoise, perspective and LUT backup, preset overwrite, stale resurrection and silent omission. Inspection confirmed single-kit-only coverage and whole-archive synchronous processing. No baseline memory failure was assumed.
