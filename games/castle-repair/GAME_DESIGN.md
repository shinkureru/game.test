# 王城修補匠 / Castle Repair Rush
Prototype v0.02 — tray physics and swipe practice. Each room has a fixed repairer; the layout follows the three-room sketch with a top and a middle corridor, and a lower-right tool tray. Practice: hold a tool and swipe toward a room. The first crossed room wall counts as a geometry hit; any of the four tools is valid in v0.02. No actual repairs, match rules, timer, score, or Combo yet. Original hand-drawn canvas pixel art; all sound deferred to licensed GitHub sources in v0.09.

## Core contract
- 5 stages, 30 s each; each loop increases difficulty. Names are in layout.js. A completed item adds 2 seconds (proposed +30 s per-stage cap; calibrate with playtests). Max one resident/guard and one worker at a time in any room. Visitors walk, toss item to a table with bounce/dust, wait for repair, then leave.
- The tray spawns up to 6 tools, 4 types; weighted needed-tool arrivals, gentle push/collision/damping, no pull-back. Swipe object toward room, velocity from swipe speed with narrow clamp. Any hit on room exterior counts, not precision item aiming. Use swept collision; consume once. Wrong/missed throw resets combo. Correct tool adds one of three repair points; at 3 points repair is complete.
- Any room can receive any repair item in real play. Tool categories: 鐵錘 (騎士胸甲、頭盔、長劍、戰斧、鐵護手); 針線 (法師長袍、旗幟、襯衣、披風、布袋); 皮革錐 (皮甲、皮靴、馬鞍、皮帶、箭袋); 木工槌 (木盾、長弓、法杖、矛柄、木椅). Use distinct silhouette and material.
- Hit feedback: three progress pips, floating effect, repair animation appropriate to material, no literal 「計數+1」. Stage completion shows animated score tally + large SS/S/A/B/C/D grade. Combo continuous, tiers 30/50/100, 100+ stays at highest tier until broken. Difficulty, scoring, timing values subject to playtests. All sound effects and BGM are explicitly licensed GitHub assets, no generated audio.

## Batches
1. v0.01 scene / art / layout / isolated second tab (done)
2. v0.02 tool spawn, thumb swipe, damping, collisions, flight and room hit tests (current)
3. v0.03 visitor movement and room reservation, enter/throw/wait/leave
4. v0.04 tool/item match, repairs 3 hits, event bus
5. v0.05 repair and visitor animation / feedback
6. v0.06 timer, stages, increasing difficulty; time bonus
7. v0.07 combo thresholds and persistent tier effects
8. v0.08 visual lighting and pixel-art refinement
9. v0.09 licensed sound/BGM and audio settings
10. v0.10 results, score/rank tally, mobile performance/playtest

## v0.02 physics implementation
- `tool-physics.js`: independent fixed step 120 Hz, 6 tray tools (including arriving/held), 0.8 s refill interval, four-type shuffle bag, low restitution, strong damping, controlled right-side entry. Swipe threshold 12 logical pixels (6 world); 750–1,100 logical px/s flight speed, scaled by recent swipe velocity. No reverse pull or automatic aim. Swept segment vs expanded room rectangle (2 world px collision allowance), nearest room wins; consume each projectile once. Airborne tools do not collide with each other.
- `tool-input.js`: single primary pointer, capture, client-to-world conversion from canvas CSS bounds, gesture cancel on pointer cancellation, loss of capture, blur, resize or hidden tab. `tool-render.js`: aiming guide, actual first-hit outline, flight trail and impact feedback.
- Tool tray shapes are approximated by equal circles; arrivals use a shuffle bag until order-aware matching is introduced. Tight approach angle to the upper-left room from the lower-left tray is intentional first-wall geometry for now; the aim guide helps, evaluate playability before adjusting the room layout.
- Test with `node --test games/castle-repair/tests/tool-physics.test.mjs` from repository root. No external dependencies. Browser interaction is also checked separately.
