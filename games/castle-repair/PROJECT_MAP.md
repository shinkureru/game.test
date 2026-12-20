# Fast routing index
| Area | Source | Tests |
|---|---|---|
| Input | tool-input.js, tool-render.js | input, tool-physics, presentation |
| NPC | visitors.js, visitor-render.js | visitors, arcade |
| Repair/supply | repair-loop.js, repair-system.js, supply-director.js, tool-physics.js | repair, supply, playability, arcade |
| Time/score | stage-system.js, score-system.js, score-timeline.js, score-render.js | stage, score, arcade |
| Streak/FEVER | combo-system.js, combo-render.js, fever-system.js | combo, arcade |
| Sound | audio-system.js, audio-catalog.js, audio/manifest.json, AUDIO_CREDITS.md | audio |
| World/HUD | art.js, exterior.js, lighting.js, layout.js, style.css, stage-render.js | presentation |
| Orchestration | main.js, index.html; root iframe integration | full test suite, browser |
| Run blessings | blessing-catalog.js, blessing-system.js | blessing |
| Blessing choice/HUD | blessing-render.js, main.js, index.html, style.css | blessing-ui, browser |
| Royal commissions / special modifiers | royal-catalog.js, special-tools.js, visitors.js, repair-system.js, repair-loop.js | royal, special-tools, supply |
| Special modifier presentation | tool-render.js, visitor-render.js, main.js, style.css, score-render.js | special-tools, browser-specials |
| Permanent workshop data and transactions | workshop-catalog.js, workshop-reward.js, workshop-store.js, workshop-run.js | workshop |
| Workshop presentation / lifecycle | workshop-ui.js, workshop-art.js, main.js, score-render.js, index.html, style.css | workshop, browser-workshop |

| Stage narrative events and achievement collection | event-catalog.js, achievement-catalog.js, event-presentation.js, achievement-render.js, workshop-store.js | events, workshop, browser-workshop |

Run from root: node --test games/castle-repair/tests/NAME.test.mjs. Full: node --test games/castle-repair/tests/*.test.mjs.
| Journal / event entrance | journal-catalog.js, journal-art.js, journal-render.js, event-entrance.js | journal, event-entrance, browser-journal, browser-blessings |
| Stage event gameplay | stage-event-rules.js, repair-loop.js, visitors.js, event-entrance.js, journal-render.js | stage-event-rules, supply, event-entrance, browser-blessings, browser-journal |

## v0.20 release balance
- BALANCE.md — current measurable balance contract, baseline/candidate data, remaining gates.
- tools/balance-sim.mjs / tests/balance.test.mjs — deterministic genuine-flight skill proxies, not human telemetry.
- stage-system.js / stage-render.js — active countdown closing rush and display; keep simulation step unchanged.
- workshop-reward.js — bounded post-20 diminishing return, independent of score; workshop-store retains exactly existing ownership/schema/locks.

| Render cadence and diagnostics | render-budget.js, main.js | render-budget |

| Shared SFX backend | buffer-audio.js, audio-system.js | audio, buffer-audio |

| Room score ledger | room-score.js, repair-loop.js, score-system.js, stage-system.js | room-score |
| Hidden swipe assistance | tool-physics.js, tool-render.js | assist, tool-physics |
| NEXT reservations (isolated) | next-queue.js | next-queue |

| Live NEXT | next-queue.js, next-ui.js, supply-director.js, tool-physics.js | next-live, next-queue, browser-workshop |
| Visible special badge pickup geometry | tool-badge.js, tool-physics.js, tool-render.js | pickup-motion, special-tools, input |
