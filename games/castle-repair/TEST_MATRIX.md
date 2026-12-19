# Release verification
| Gate | Required |
|---|---|
| Baseline | existing tests before changes |
| Audio | event maps, visible/unlocked lifecycle, result music, no duplicated cues; each selected source license and original file checked; human audition |
| Input | 499/500ms boundaries, stationary tap, pointer cancellation, stale release, resized canvas, no aim ray |
| NPC | 10s no-hit, correct refresh, wrong no refresh, queue/promote, no extra customers, special cap and timeout |
| FEVER | gap/window boundaries, no retrigger, score accounting, +2s unchanged, refill bound |
| Visual | five vistas, protected placement, no stretch, room/tool/readability, reduced motion |
| Regression | full Node suite; sustained playability; Game 01 unchanged except iframe cache; mobile/desktop browser and real touch/device playtest |
| Release | review diff; all required gates and asset provenance pass before merge/deploy |

## v0.12.7 verified (2026-12-19)
- Baseline: 70/70 automated tests before changes.
- Final suite: 85/85 automated tests, zero failures. Includes 100 complete seeded stages at 1–3 attempts/s: maximum 286s, full tray blocked at most 0.325s, no waiting order at most 0.2s, maximum 12 visitors, max 6 tray tools. These are simulation results, NOT human playtest.
- Canvas: all five full scenes rendered using native Canvas for visual inspection. Optional `cd games/castle-repair && node tests/manual-native-smoke.cjs` (requires @napi-rs/canvas) passed boot → start → hidden pause/resume → results → next stage with real native Canvas and simulated DOM; not a browser or touch test.
- Source-level: root changes restricted to game 02 iframe cache version and shared tab navigation click; no combat changes or existing audio binary edits.
- Pending release gates: 13 selected audio originals (9 license-confirmed including Five Armies; 4 source/license unresolved), human audio mix/audition; actual browser portrait/landscape, tab switching, pointer/touch behavior and mobile performance. Current executor lacks Chromium executable. No merge or production deployment.
