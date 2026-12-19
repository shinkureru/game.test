# Decisions
- Keep existing native Canvas/ESM, no framework or unrelated rewrite.
- Game 01 protected; no edits except strictly required iframe version and shared tab cue. Its internal UI audio is not changed by this release; the shared tab switch uses the game 02 cue and preference.
- Original audio files must be licensed and locally vendored before switching; temporary fallback is existing documented CC0, explicitly not the selected sound.
- Timeout uses simulation time only; correct hit resets, wrong/miss no reset. Abandonment does not break Combo or award time.
- Refill interval floor 0.70 s while FEVER to keep sustained generation below 1.5 tools/s. No extra tools, no extra time awards, no duplicate completion.
- FEVER is per stage, independent of run-wide Combo; fifth completion starts FEVER after scoring itself; active window never retriggers.
