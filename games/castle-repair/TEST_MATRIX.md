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

## v0.13.3 candidate
- Baseline 85/85. Local full regression 97/97 pass, including 100 baseline stages and 24 boosted real-flight simulated stages (12 actual run builds and 12 all-effects upper-envelope stages); 1,850 completions, max 302s, max full-tray block 0.267s, max no waiting 0.242s, ≤6 tools/≤12 visitors, no overlapping customers in rooms, exact +2s each.
- Blessing engine: unique weighted choices, retry stability, cap, invalid RNG, deterministic builds, immutable snapshots and single-use stage tokens. Runtime: actual expiry/refresh, fever duration/gap, safe refill, exact score and separate local best. UI: fixed choice nodes, focus, duplicate click protection, owned summary and HUD.
- Browser CI: existing pointer smoke plus desktop standalone and emulated mobile parent-tab choice lifecycle, portrait ratio, card containment and screenshot capture. CI results must be verified separately; not a physical device/manual audio audition.
- Pending exact audio/provenance and human playtest/mix. First-game root is cache-only. No merge/deploy.

## CI evidence (v0.13.3 code)
- GitHub Actions regression 50508836352: success; browser 50508836415: success, including original pointer test and new desktop/mobile parent-tab workflow.
- Artifact 17317839443 inspected: capture occurred during entry animation, so visual acceptance was incomplete. v0.13.4 waits for animations and verifies opacity before recording screenshot; wording clarifies FEVER doubles base score, not blessing points. Await subsequent CI/evidence on PR #17.
