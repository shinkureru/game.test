# v0.20 balance candidate — 2026-12-20

Scope: release tuning only; no new content, migration or new audio assets. Exact accepted parent: PR #23 HEAD `dab8b0d6c96372b0cd8ef5a51cbb62cffcadb60e`, v0.19.0 regression and Chromium successful (50561369812 / 50561369821). v0.19.1 licensing/mix follow-up was inspection only; no commit. Retain the 11 verified selected files and two reviewed fallbacks, and do not declare physical audition complete.

## Reproduce
`node games/castle-repair/tools/balance-sim.mjs` from repo root emits 58 JSON rows. Same seeds and action policy measured against v0.19.0 and candidate. Real ToolPhysics hold/release/swept projectiles, VisitorFlow, SupplyDirector, actual completion awards, FEVER, all rotating events, ComboTracker, scoreStage and workshopReward; no synthetic hit or currency grants. Novice proxy tries every 1.25 s with 20% deliberate misses, regular every .625 s with 7% misses, expert every 1/3 s and no deliberate mistakes. Only real matching available tools are selected. Error RNG independent of simulation RNG. Five stage ordinals × three seeds per skill; later ordinals use the all-effects envelope. Twelve additional expert all-effects cases cover early and later events; one idle. All-effects is an upper envelope, not a possible eight-pick build. These are skill proxies, not human telemetry.

| Profile | n | v0.19 median / max seconds | v0.20 median / max seconds | v0.19 median tokens | v0.20 median tokens | v0.20 rank |
|---|---:|---:|---:|---:|---:|---|
| Idle | 1 | 30 / 30 | 30 / 30 | 0 | 0 | D |
| Novice | 15 | 50 / 50 | 50 / 50 | 10 | 10 | B/A |
| Regular | 15 | 162 / 204 | 79.43 / 85.14 | 20 | 22 | S |
| Expert | 27 | 306 / 608 | 87.43 / 95.43 | 22 | 24 | SS |

The 15 novice rows are identical before/after (including hits, rewards, errors, FEVER and completion counts). Expert maximum stress case dropped 84.3%. Normal/boosted maximum sampled FEVER share .56, longest full-tray mismatch 0s, max period with no waiting customer 1.12s (idle; active profiles .12s); note the expert proxy still attempts faster than supply and sometimes waits for an available tool. No artificial stalls introduced; 0.70s refill / 0.55s arrival floors, six tools, twelve people, four special issues and one active special remain. No evidence to slow supply, reduce FEVER or rebalance blessings further; leave their parameters, odds, scores and grade thresholds unchanged pending human feedback.

## Decision: closing rush instead of starving skilled players
- First 60 **active simulation** seconds: original clock, starting at 30s. After 60 elapsed active seconds the countdown rate is 1.75 while physics/input/arrival/refill/FEVER continue at normal rate. Paused/hidden time never advances it. Awards remain exactly +2 displayed game-clock seconds per genuine completion, even in rush. No hard cutoff, no cap on +2, no fake bonus. Piecewise deadline math computes a partial simulation step even when crossing the 60s boundary. Duplicate and after-deadline awards still rejected.
- Header explicitly shows "收工 ×1.75" and ready instructions announce the acceleration. Final five displayed seconds still produce the selected countdown cue, at bounded 1.85 playback rate during rush only (1.045 s clip fits within ~.571s tick); normal audio behavior unchanged.
- Conservative structural bound: 4 initial tools + at most T/.70 scheduled additions; one-for-one exchanges cannot add stock; at most 4 extra precision pips; 3 pips per complete. Thus total earned clock is at most 30 + 2(8 + T/.70)/3. For T > 60 elapsed, consumption is 1.75T−45. Their intersection is about 101s (numerical and one-frame rounding allowance). Regression ceiling 110s in 58 cases, not a guarantee of human play quality.
- Keep score formula/grades unchanged. Old best could be from a ten-minute round and is incomparable. New best key `castle-repair.arcade-specials.best.v2` with "本版最高" label. Prior key `castle-repair.arcade-specials.best.v1` remains byte-for-byte; no erase/migrate or import into new best. Workshop key/schema/ledger/ownership intact.

## Economy
Old min(20, completed) + min(4, 2×royal); new base + min(4, floor(max(0, completed−20)/5)) + same royal bonus. Cap 28 (was 24). <=20 completion rewards unchanged; 25/30/35/40+ add 1/2/3/4. Existing 10/25/50 prices and all item IDs unchanged (nine cosmetics, total 255). No retroactive reward, score multiplier or free claims. Median tokens per active minute novice 12→12, regular 7.8→16.6, expert 4.3→16.0; only a rough proxy ignoring menus/learning/purchases, not real progression telemetry. Expert reward per stage 24 vs regular 22; avoid escalating economy further without playtest.

## Remaining gates
Exact-head full Node and Chromium CI, verify compact mobile rush label; manual iOS/Android real touch/audio, difficulty and mix audition, resolve or explicitly accept licensed alternatives for two held requested sources. No production merge/deploy. Next v0.20.1 Instant presentation/performance polish only; then High integrated RC review.

### v0.20.0-r1 viewport acceptance correction
First exact-head browser suite succeeded, but visual artifact 17339963807 showed the top edge clipped when the emulated mobile viewport was resized from 390×844 to 320×568. Relative label-only geometry had missed this. Fix the portrait using fixed positioning and visible viewport center/size at ordinary zoom; preserve intentional pinch zoom. Listen to visual viewport resize/scroll. Require full portrait bounds after live resize and on a fresh 320×568 mobile page; capture both. No balance, score, audio or storage changes in R1.
