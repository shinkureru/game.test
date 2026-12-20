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
