# v0.16 event and achievement contract
- 0.16.0: independent immutable catalogs and pure selectors. Every third stage has a rotating narrative event; no changes to supply, clock, scoring, collision or reward.
- Achievement candidates are per-stage thresholds, not cumulative counters. Evaluate only a sealed genuine settlement in future integration. Eligibility does not grant ownership or currency.
- 0.16.1: read-only event/achievement presentation and tests; no storage changes.
- High gate: permanent achievement ownership, schema migration, atomic grants, deduplication, and gameplay-changing events require separate review.
- Event cadence, names and thresholds are provisional prototype decisions. Preserve all inherited release gates.

- v0.16.1 uses royalCompleted <= specialCompleted <= completed. Read-only labels in stage header and score panel. No ownership or reward granted.

## v0.16.2 durable collection contract
- Schema 2 adds only bounded `achievementIds` (four stable catalog IDs). Same storage key and Web Lock name as schema 1; a valid schema-1 envelope is normalized in memory without a write, then upgraded by the first successful explicit transaction under the existing lock/revision fence. No retroactive grants, no reset, no old score/audio key writes. An old schema-1 writer refuses schema 2; do not downgrade without understanding the read-only behavior.
- A genuine settled stage grants newly eligible IDs in the same atomic single-key write as reward and stage ordinal; zero-credit capped stages may still grant an achievement. No additional currency, gameplay bonus or cloud sync. Duplicate, stale, skipped, invalid, read-only and failed claims cannot grant ownership. The latest immutable failed claim can retry under the existing rules.

## v0.16.3 presentation
- Fourth workshop tab = 成就; four pixel medals with explicit single-stage requirements and saved ownership state. Missing/invalid storage is unknown, not falsely locked. Collection is read-only and cosmetic.
- Stage event label uses the compact kicker, keeping the normal stage name and timer intact. No early rank disclosure in result description. Newly owned achievements appear only after tally completion and successful settlement receipt; no announcement on failure, untracked play, or repeat grants.

- Future content: adding/removing persisted achievement IDs is a schema-compatibility decision; keep four IDs stable in the next Instant-only content batches.

## v0.17.6 read-only journal
Two four-entry pages, canonical tool names, route-independent art and genuine third-stage entrance. No persisted journal state, no scrolling gameplay surface.

## v0.18.0 gameplay contract
- Existing deterministic cadence (stage ordinals 3, 6, 9, 12 then repeat) selects exactly one sealed rule for the current repair-loop instance; all other stages use neutral values. Stage token is the single runtime source. No random selection, mutable global modifiers, or stacking event rules.
- 王城巡禮: special visitor roll 8% → 16% on eligible new arrivals only; at most one special among all queued/active/departing customers; initial guests remain ordinary. Only matching catalog items are royal commissions.
- 工匠集會: subtract 45ms from ordinary refill interval, combine with existing supply blessing, floor 700ms both normally and in FEVER. No instant refill/exchange override.
- 守夜之約: multiply existing visitor movement rates by 1.12; not patience, not toss duration, not tool velocity. Cross-room/queue occupancy caps remain unchanged.
- 商旅來訪: new customer arrival interval ×0.85 with existing 550ms floor; no extra customer capacity. At the floor the rule may yield no additional improvement.
- Presentation: brief event entrance shows actual rule and persistent header short label. Journal lists the same descriptions from the immutable rule catalog. No direct score, bonus currency, achievement, storage, timer or audio change. No new score schema. Existing repair and event caps, including +2s/repair and special-tool limit, remain mandatory.
- These are provisional tuning values, not proven optimal for human play. The accelerated perfect-play scenario can yield long rounds despite finite replenishment; manual tuning is still open.
