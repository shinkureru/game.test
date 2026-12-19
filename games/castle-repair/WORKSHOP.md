# v0.15 Workshop — proposed contract
Base: v0.14.7, stacked on draft PR #18. This is design only; no runtime or storage changes. Inherited audio/device release gates remain.

## Player loop
Complete a stage → seal genuine result → earn workshop tokens → inspect workshop between runs → purchase permanent unlock → start next run. Blessings remain run-only. No purchases during active stages. No paid currency.
Initial tuning proposal: 1 token per completed order, capped at 20 per sealed stage, plus 2 per completed royal order (cap 4). No reward for abandoning an unfinished stage. Never derive currency from score multipliers or combo. Values require human playtest.
Initial catalog: three cosmetic tracks, forge banners, tailor banners, carpenter banners; each has three unlock tiers costing 10/25/50 tokens. Cosmetic-only first release protects existing balance; mechanical perks deferred pending review. Stable IDs, no random purchases.

## Persistence contract for High review
Dedicated key castle-repair.workshop.v1; preserve existing score/audio keys. Envelope: schemaVersion, revision, balance, unlockIds, equippedByTrack, activeRunId, lastSettledStageOrdinal. Integer safe bounds; reject invalid IDs and malformed or future schema without overwriting. No personal data. Local-only, no cross-device guarantee.
Single writer with Web Locks where available; otherwise fail closed for mutation when exclusivity cannot be established. Re-read inside lock, validate revision and commit entire envelope once. Do not claim localStorage provides multi-tab transactions. Handle quota/security errors without granting or spending tokens in UI. Duplicate or stale settlement rejected by run identity and monotonically increasing stage ordinal; allocate new run identity under same lock. Never trust mutable presentation state. No retroactive grants from old scores. No cloud sync. Local data is editable by player; not an anti-cheat boundary.
Export/import and migration deferred until explicit schema review; never delete old data on parse failure. No unbounded receipt ledger. Rollback disables feature without deleting storage.
## UI
Workshop entry on ready screen, balance, three tracks with owned/equipped/locked states, explicit price and purchase confirmation, storage failure feedback. Result screen shows actual credited tokens separately from score. Preserve portrait frame, keyboard accessibility, pause and parent visibility. No changes to game 01.
## Acceptance
Pure catalog validation, reward cap, duplicate/stale settlement, multi-tab conflict, storage denied/quota/corruption/future schema, reload, purchase insufficient funds, equip ownership, rollback, old score/audio keys unchanged. Browser desktop/emulated touch and real device later.
## Batches
0.15.0 contract/catalog preparation (Instant); 0.15.1 persistence and transaction engine (High); 0.15.2 reward integration; 0.15.3 workshop UI; 0.15.4 regression and candidate. Do not merge or deploy before inherited gates.
