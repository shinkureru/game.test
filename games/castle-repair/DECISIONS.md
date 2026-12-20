# Decisions
- Keep existing native Canvas/ESM, no framework or unrelated rewrite.
- Game 01 protected; no edits except strictly required iframe version and shared tab cue. Its internal UI audio is not changed by this release; the shared tab switch uses the game 02 cue and preference.
- Original audio files must be licensed and locally vendored before switching; temporary fallback is existing documented CC0, explicitly not the selected sound.
- Timeout uses simulation time only; correct hit resets, wrong/miss no reset. Abandonment does not break Combo or award time.
- Refill interval floor 0.70 s while FEVER to keep sustained generation below 1.5 tools/s. No extra tools, no extra time awards, no duplicate completion.
- FEVER is per stage, independent of run-wide Combo; fifth completion starts FEVER after scoring itself; active window never retriggers.

- 0.13: stacked feature branch on v0.12.7 RC; audio and device release gates remain, never gate independent development. Blessings apply starting next stage, at most eight picks per run. Keep three shots per repair, +2s per completion, no passive repairs or bonus-time stacking. Rarity weights apply per eligible card, not guaranteed rarity quotas.

- 0.14: modifiers are limited to four scheduled refills per stage to preserve finite play under precision +2s extensions; a royal-matching eligible refill favors seal. Seal points are flat; supply priority cannot increase projectile generation. Royal commission names reuse existing item IDs. Best score uses a new namespace to avoid comparing across scoring rules. No new sound assets or audio routing changes.

- 0.14.6: natural stress had no paid seals despite eligible royal orders, so reserve one of four modifier slots and guarantee it on eligible scheduled matching refill. A correct seal hit marks that visitor; pays only at genuine completion. 5% ordinary chance and all existing caps unchanged.

- 0.15: cosmetic-only first release prevents permanent balance inflation. No score-based coins, no ongoing stage purchases, no cloud/cross-device promise. Explicit local save scope, schema 1, strict decode, same-origin exclusive Web Lock or read-only, no destructive fallback. New run replaces prior unfinished run explicitly; old identity cannot claim or end new. Result reward has capped amount and actual credit; skip failed claim allowed but no retroactive settlement. Ready-only equip, per-run visual snapshot; iframe reload for explicit new session resets combo/score ledger/unique offer tokens while preserving the independent durable keys.
