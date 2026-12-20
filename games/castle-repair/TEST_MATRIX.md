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

## v0.14.5 candidate
- v0.14.3 baseline 100/100, remote regression 50510182721 success, browser 50510182728 success.
- Final local regression: 108/108 pass. Final special tests: duplicate, cancellation, wrong/late/miss, stage close, four-per-stage/one-live cap, real sweep with modifier, stock protection, priority refill, score validation. Royal-seal deterministic real-flight test includes active FEVER and maximum blessing effects.
- Special stress: 24 max-blessing full stages, 3 attempts/s, 3,280 completions, 96 issued, 25 precision pips, 53 supply tokens, 29 royal completions, 0 seal finishes in the seeded natural sample, 0 misses/errors; deterministic seal fixture independently verifies actual grant. Max duration 604s; all terminate, <=6 tray, <=12 visitors, no shared active rooms, exact +2s each. Long high-skill stage duration and natural seal rarity need human tuning; not a claim of physical-device play.
- Browser CI includes original portrait/landscape and parent-tab checks, special-tool real emulated touch cancel/swipe/swept impact and screenshot; pending latest remote run. Actual device/audio audition and exact selected audio still gated.

## v0.14.6 tuning verification
- v0.14.5 remote Node regression 50511454530 success; browser 50511454584 success (all original, blessing and emulated actual touch checks). Artifact 17319171970 inspected; precision badge fixture distinct.
- Revised 24 full stages: 3,245 completions, 90 modifiers issued, 20 precision pips, 39 supply tokens, 24 royal completions including 11 paid seals, zero errors, max 596s. Added seal mark persistence/abandonment check and assert natural seal grants. All stages end, caps and score consistency hold.
- v0.14.6 full regression 108 tests; latest CI and visual artifacts tracked in PR #18. Actual mobile hand feel and audio still unverified.

## v0.14.7 visual acceptance polish
- v0.14.6 remote regression 50511865730 and browser 50511865801 succeeded. Artifact 17319456885 inspected: three modifier badges and score summary all rendered within portrait; test-only score fixture used ready header, corrected to drive actual stage results UI. Supply arrow looked too much like precision cross, replaced with distinct horizontal arrow. No gameplay changes.
- Latest v0.14.7 CI status and screenshots recorded in PR #18; physical device and human audio/tuning remain blocked.

## v0.15 workshop candidate
- Prior v0.14.7 remote regression 50512193250 and browser 50512193312 success (artifact 17318844808 reviewed).
- Workshop core: 12 local tests cover catalog, reward caps/valid counts, immutable save, duplicate/stale and cross-tab revision fencing, purchase/equip, quota/security/lock failures, corrupt/future schema preserve, balance/revision bounds, immutable retry, explicit no-record mode, real ScoreBook result and unrelated keys. Browser fixture funds cosmetics through actual store + sealed score; subsequent real gesture gameplay must complete repair and persist positive reward. Real two-page Web Locks fencing, portrait/landscape, purchase/equip, return/reload, screenshots; pending remote acceptance.
- Real hardware and exact audio provenance/audition remain unverified.

- Full local Node regression: 120\/120 passed before remote browser acceptance.

- First v0.15 browser run 50513906383: original pointer, blessings, special tool, and real two-page Web Locks passed; workshop mobile entry assertion failed before panel became visible. Gate ready action by parent visibility and wait actual panel in test; rerun required. Node regression 50513906371 success.

## v0.16.4 collection regression
- Local full Node regression: 128/128 pass. Exact v0.15.4 store implementation loaded separately against upgraded v2 envelope: read/end-run return future-version and leave raw bytes unchanged. No synthetic audio.
- Browser CI extends existing desktop and parent mobile real swipes: v1 read without write, explicit purchase upgrades, actual completed repair awards first medal, result notice after animation, end/reload preserves equip and collection, real concurrent tabs award once. 320×568 maximal result fixture (all four medals + special stats + five history rows + actions) checks card bounds. Screenshot evidence pending remote CI; local browser binary unavailable.
- v0.16.4 exact remote head 9bf97e4a27a56560b35d90476787cd4b5cabbf6f: both GitHub Actions successful (regression 50556526470; browser 50556526467), artifact 17337895866. Visual inspection: mobile collection and result legible; max result card at 320×568 contained. Identified stale footer version (display-only), fixed v0.16.5. No game 01 changes except iframe cache, no audio changes. Physical device and manual audio acceptance remain open.

## v0.17.6
- v0.17.5 exact remote regression 50558472461 and Chromium 50558472468 success; 130/130 local. New journal split tests both cards and return within surface at 320×568 and desktop, confirms all eight unique entries and canonical tool labels, no storage writes. Real third-stage entrance and timer verified by added browser scenario (pending CI).

## v0.18.0
- Targeted 14/14 pass (event rule, entrance and supply); validates strict ordinal, immutable nonstacking effects, neutral stages, actual special selection threshold, floors and max effects over 60 stage ordinals. 24 full-stage live-flight stress exercise includes all four events twice, 3,453 repairs, 27 royal completions, 10 paid seals, zero errors, max 598s; all finish with inherited caps and sealed score/time invariants.
- Browser stage 3 genuine transition asserts rule description + persistent header, journal actual four entries per page, current codes, both screen sizes and no read-time writes. CI pending. Physical device and actual chosen audio remain unverified.

## v0.18.1 evidence
- Exact v0.18.0 remote regression 50559170962 and Chromium 50559171017 success; artifact 17338875605 inspected. Persistent rule label and journal details present; both journal pages contained at 320×568. Banner capture was at initial fade; updated browser test captures opacity >= .95 and asserts no overlap with clock/audio, persistent label above timebar. Four event-specific visual accents only, no mechanics. Latest v0.18.1 CI pending.

## v0.19.0 selected audio
- [x] Extract user RAR and validate all 13 original streams with ffprobe and ffmpeg; no archive or held originals committed.
- [x] Confirm CC0 source-license evidence for 11 selected assets, record original/source/converted hashes and exact sizes. Verify 11 local asset hashes in Node.
- [x] Audio unit suite 12/12: selected routing, one-time local fallback, bounded ducking/completion priority, visibility, mute, result delay and stale-transition fences.
- [x] Full local Node suite 137/137; no new save/score/gameplay paths.
- [ ] Remote Chromium exact candidate: decode all 11 asset streams, genuine BGM after gesture, mobile parent-tab pause/resume, real swipes produce pickup/throw/impact/completion, actual end cue precedes result music, no selected asset error; existing full browser acceptance preserved. Record exact-head evidence in PR.
- [ ] Physical iOS Safari / Android Chrome unlock, background/foreground and repeat swipe playback; human check BGM/SFX mix and result delay.
- [ ] Grade 787907 exact license and end 856038 upstream provenance verified, or fresh user-approved alternatives. No production release until all outstanding gates are accepted.

## v0.20.0 balance
- [x] Paired seeded 58-case actual swept-flight matrix; 15 novice cases identical, regular median 79.43s, max expert 95.43s; bounded queues, inventory, FEVER, grade and reward.
- [x] Targeted 52/52: active-time clock boundary and partial deadlines, exact awards and frame-rate independence, accelerated sampled countdown, diminishing rewards/atomic duplicate protection, old best bytes and new reload.
- [x] Full local Node regression: 143/143; existing 100 + 24 + 24 full-stage stress cases terminate (special/all-effects max 95.44s, zero errors).
- [ ] Exact-head CI: actual desktop/mobile gameplay and separate renderer-only 320×568 closing-rush fixture, actual audio, storage and existing browser regression. Note fixture is not an end-to-end 60-second human run.
- [ ] Human skill, economy and physical-device mix/audio/provenance gates as before.

### v0.20.0-r1
Original browser label geometry passed but screenshot showed clipped top after emulated resize; do not count as visual acceptance. R1 asserts entire portrait in viewport after same resizing, fresh 320×568 mobile page and screenshot, plus normal regression. Record actual final exact-head result and inspected artifact in PR.

### v0.20.0-r2
- R1 compact screenshot review passed (fresh and resized artifact 17339749773); full R1 browser failed the native result-audio order assertion.
- R2 targeted audio includes delayed decode, real end, hidden/mute, stale callback, media error and bounded watchdog. Browser must observe native end cue playing and ended before result track playing, with expected media duration. Final exact-head evidence in PR #24.
