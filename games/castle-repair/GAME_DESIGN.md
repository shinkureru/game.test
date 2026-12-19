# 王城修補匠 / Castle Repair Rush
Prototype v0.07 — timed stage loop and persistent Combo. Each room has a fixed repairer; the layout follows the three-room sketch with a top and a middle corridor, and a lower-right tool tray. Swipe a matching tool toward a waiting room. First crossed room wall determines the target; the third correct hit completes that order. Incorrect tools, misses, and non-waiting rooms count as errors but retain existing repair progress. Material-specific worker motion and the stage clock are implemented; Combo is implemented; score and animated rank are deferred. Original hand-drawn canvas pixel art; all sound deferred to licensed GitHub sources in v0.09.

## Core contract
- 5 stages, 30 s each; each loop increases difficulty. Names are in layout.js. A completed item adds 2 seconds (no per-stage bonus cap; replenishment bounds keep the round finite). Max one resident/guard and one worker at a time in any room. Visitors walk, toss item to a table with bounce/dust, wait for repair, then leave.
- The tray spawns up to 6 tools, 4 types; weighted needed-tool arrivals, gentle push/collision/damping, no pull-back. Swipe object toward room, velocity from swipe speed with narrow clamp. Any hit on room exterior counts, not precision item aiming. Use swept collision; consume once. Wrong/missed throw resets combo. Correct tool adds one of three repair points; at 3 points repair is complete.
- Any room can receive any repair item in real play. Tool categories: 鐵錘 (騎士胸甲、頭盔、長劍、戰斧、鐵護手); 針線 (法師長袍、旗幟、襯衣、披風、布袋); 皮革錐 (皮甲、皮靴、馬鞍、皮帶、箭袋); 木工槌 (木盾、長弓、法杖、矛柄、木椅). Use distinct silhouette and material.
- Hit feedback: three progress pips, floating effect, repair animation appropriate to material, no literal 「計數+1」. Stage completion shows animated score tally + large SS/S/A/B/C/D grade. Combo continuous, tiers 30/50/100, 100+ stays at highest tier until broken. Difficulty, scoring, timing values subject to playtests. All sound effects and BGM are explicitly licensed GitHub assets, no generated audio.

## Batches
1. v0.01 scene / art / layout / isolated second tab (done)
2. v0.02 tool spawn, thumb swipe, damping, collisions, flight and room hit tests (done)
3. v0.03 visitor movement and room reservation, enter/throw/wait/leave (done)
4. v0.04 tool/item match, repairs 3 hits, result events (done)
5. v0.05 repair and visitor animation / feedback (done)
6. v0.06 timer, stages, increasing difficulty; time bonus (done)
7. v0.07 combo thresholds and persistent tier effects (current)
8. v0.08 visual lighting and pixel-art refinement
9. v0.09 licensed sound/BGM and audio settings
10. v0.10 results, score/rank tally, mobile performance/playtest

## v0.02 physics implementation
- `tool-physics.js`: independent fixed step 120 Hz, 6 tray tools (including arriving/held), 0.8 s refill interval, four-type shuffle bag, low restitution, strong damping, controlled right-side entry. Swipe threshold 12 logical pixels (6 world); 750–1,100 logical px/s flight speed, scaled by recent swipe velocity. No reverse pull or automatic aim. Swept segment vs expanded room rectangle (2 world px collision allowance), nearest room wins; consume each projectile once. Airborne tools do not collide with each other.
- `tool-input.js`: single primary pointer, capture, client-to-world conversion from canvas CSS bounds, gesture cancel on pointer cancellation, loss of capture, blur, resize or hidden tab. `tool-render.js`: aiming guide, actual first-hit outline, flight trail and impact feedback.
- Tool tray shapes are approximated by equal circles; standalone arrivals use a shuffle bag; v0.04 runtime injects a demand-aware chooser. Tight approach angle to the upper-left room from the lower-left tray is intentional first-wall geometry for now; the aim guide helps, evaluate playability before adjusting the room layout.
- Test with `node --test games/castle-repair/tests/tool-physics.test.mjs` from repository root. No external dependencies. Browser interaction is also checked separately.

## v0.03 visitor flow
- `visitors.js`: independent 60 Hz step, one visitor slot reserved per room before entering; staggered arrivals use the upper corridor from left/right and middle corridor from left. Routes go through the room doorway to the assigned waiting point. No second visitor enters until the previous visitor leaves the scene. States: approaching, tossing, waiting, collecting, leaving, empty. Waiting never times out in this batch.
- `visitor-render.js`: original pixel soldiers/residents, directional walking and bobbing, material-specific item silhouettes (armor, cloak, boot, shield), carry/toss/bounce/collect poses, dust and short Chinese speech bubbles. Actor depth uses foot position. The original four example items are replaced by the twenty-item catalog in v0.04.
- `complete(roomId, visitorId)` accepts only the current waiting visitor once; mismatches and stale IDs are rejected. The v0.03 provisional one-hit delivery was removed in v0.04. Only the repair system invokes completion after exactly three correct hits.
- Hidden-tab suspension pauses NPCs and physics together. Run all tests with `node --test games/castle-repair/tests/*.test.mjs` from repository root. The visitor tests include more than 100 consecutive deliveries across all rooms.

## v0.04 repair core
- `items.js`: immutable 20-item catalog, five distinct items per tool; room-independent shuffled bag includes all 20 before reshuffling. `item-render.js` draws 20 distinct silhouettes and three progressive damage marks; order strip shows the item name and three pips. Tool type does not depend on room theme.
- `repair-system.js`: DOM-free state, per-room progress scoped to visitor ID, projectile ID dedupe, exact tool matching and one-time completion. Wrong/missed/empty-room hits count as separate internal errors (combined on HUD) without reducing repair points. Only completed waiting orders can trigger collection. Emits immutable result events (correct, complete, wrong, unavailable, miss), with item/order IDs and progress for downstream effects, timers and scoring. No timer, Combo or score implemented yet.
- `chooseSupply`: counts tray/held/entering inventory, excludes flights; prioritizes absent types, then weights unmet material demand. A full six-slot tray always includes all four types; bonus slots lean toward pending orders (including approaching visitors). No forced replacement of a visible/held tool. A recently thrown last copy can be temporarily absent until refill arrives. Physics geometry and hand tracking unchanged.
- Aim preview only changes the first-wall outline color (green correct, red wrong, gray unavailable); no snapping, speed boost or control assistance. Hit flash distinguishes result. Material-specific repairer actions and particle/sound choreography remain for later batches.
- Tests: 27 node tests, including all 20 exact match rules, three-hit lifecycle, invalid and duplicate results, room isolation, future-demand supply, repeat refill and integrated physics/order simulation. Pixel silhouettes inspected as a sprite sheet. Real phones still require manual testing.

## v0.05 repair presentation
- repair-effects.js consumes correct/complete events only; bounded transient effects, material-specific tool motion, visitor reaction, floating progress and completion ring. Reduced motion suppresses moving particles and gestures. Existing repair rules and timing unchanged. Browser and mobile visual verification pending.


## v0.06 stage loop
- stage-system.js owns five named stages, 30 seconds of active simulation time per stage, and exactly +2 seconds per unique completed order, with no bonus cap. Starts on explicit input; hidden document or inactive parent tab freezes clock, NPCs, effects and tool physics together. The simulation clock is capped per RAF to avoid processing an uncontrolled frame gap.
- Stages advance through the five names then return to stage 1 of the next round. Difficulty level increases across rounds. NPC walk speed rises up to 1.4× and respawn delays shrink to at least 58%; refill interval rises from 0.8 to 1.22 s and demand preference declines from 3 to 0.35. Bounds keep tool availability and rounds finite (sustained refill <=1.25 tools/s, three correct hits per +2s). All four types remain represented when the tray is full; room geometry, swipe and waiting rules are unchanged. Numbers are prototype tuning; no customer patience or hitbox shrink.
- stage-render.js owns five pixel portraits, clock, urgency below 8 seconds, +2s feedback, ready and interim results panels. A time-out freezes the stage; held tools and unresolved flights are discarded without penalty. Press next stage to create fresh orders, supplies, effects and per-stage stats. The fifth summary button starts the next round. Interim results show correct, errors, completion and added time; final animated score/rank will be v0.10. No Combo until v0.07.
- 33 automated Node tests passed, including ten complete simulated stages with real flight collisions and resets, 50-stage cycle/index checks, bonus deduplication and deadline ordering. Local Chromium binary unavailable; browser/mobile playability must be checked separately.


## v0.07 Combo
- combo-system.js: one tracker per run; each correct/complete projectile adds exactly one combo regardless of item progress. Wrong tool, unavailable room and missed wall reset the streak; a canceled/held swipe, stage expiry and discarded flight do not. The highest streak, count, break count and reached tier carry across all five stages and round cycles. Reload starts a new run (no leaderboard or persistence yet).
- Stage tokens and projectile-ID deduplication reject stale/duplicate outcomes. Stage result snapshots preserve start, end, stage peak, run best, correct/error counts, stage/run break counts and milestone crossings. Results UI adds current carried streak and run best; stage repair counters remain independent.
- Three exact threshold transitions: 30 gold motes, 50 violet/cyan electricity and 100 crimson/gold multi-layer charge. Values above 100 retain tier 3 until an actual error. Each transition emits one immutable tier-up event for later open-source sound integration. Reaching a threshold again after resetting emits it again. No generated audio or score/rank changes in this batch.
- combo-render.js uses a separate fixed 88×48 pixel HUD canvas and active-game time. Impact/ripple/ray effects expire; the number glow and tier-specific orbit/edge lighting persist. Effects are suspended with game pause, do not intercept input or obstruct repair rooms/tools, and reduced-motion renders static tiers with no moving pulse/particles. Clear transient effects, not streak/tier, at a new stage.
- 42 Node tests (including 9 new Combo tests); integration crosses all three tiers across five real-flight stages. Actual Canvas/mocked DOM smoke tested; deployed browser and real phone acceptance checked separately. Asset/iframe query version 0.07.0 ensures a new client does not reuse v0.06 JavaScript/CSS.
