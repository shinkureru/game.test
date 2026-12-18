# 王城修補匠 / Castle Repair Rush
Prototype v0.01 — scene foundation. Each room has a fixed repairer; the layout follows the three-room sketch with a top and a middle corridor, and a lower-right tool tray. Preview: touch a room to see one animation; no real time, work counter or score yet. Original hand-drawn canvas pixel art; all sound deferred to licensed GitHub sources in v0.09.

## Core contract
- 5 stages, 30 s each; each loop increases difficulty. Names are in layout.js. A completed item adds 2 seconds (proposed +30 s per-stage cap; calibrate with playtests). Max one resident/guard and one worker at a time in any room. Visitors walk, toss item to a table with bounce/dust, wait for repair, then leave.
- The tray spawns up to 6 tools, 4 types; weighted needed-tool arrivals, gentle push/collision/damping, no pull-back. Swipe object toward room, velocity from swipe speed with narrow clamp. Any hit on room exterior counts, not precision item aiming. Use swept collision; consume once. Wrong/missed throw resets combo. Correct tool adds one of three repair points; at 3 points repair is complete.
- Any room can receive any repair item in real play. Tool categories: 鐵錘 (騎士胸甲、頭盔、長劍、戰斧、鐵護手); 針線 (法師長袍、旗幟、襯衣、披風、布袋); 皮革錐 (皮甲、皮靴、馬鞍、皮帶、箭袋); 木工槌 (木盾、長弓、法杖、矛柄、木椅). Use distinct silhouette and material.
- Hit feedback: three progress pips, floating effect, repair animation appropriate to material, no literal 「計數+1」. Stage completion shows animated score tally + large SS/S/A/B/C/D grade. Combo continuous, tiers 30/50/100, 100+ stays at highest tier until broken. Difficulty, scoring, timing values subject to playtests. All sound effects and BGM are explicitly licensed GitHub assets, no generated audio.

## Batches
1. v0.01 scene / art / layout / isolated second tab (current)
2. v0.02 tool spawn, thumb swipe, damping, collisions, flight and room hit tests
3. v0.03 visitor movement and room reservation, enter/throw/wait/leave
4. v0.04 tool/item match, repairs 3 hits, event bus
5. v0.05 repair and visitor animation / feedback
6. v0.06 timer, stages, increasing difficulty; time bonus
7. v0.07 combo thresholds and persistent tier effects
8. v0.08 visual lighting and pixel-art refinement
9. v0.09 licensed sound/BGM and audio settings
10. v0.10 results, score/rank tally, mobile performance/playtest
