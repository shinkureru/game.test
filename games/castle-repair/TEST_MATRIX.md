# Release verification
| Gate | Required |
|---|---|
| Baseline | existing tests before changes |
| Audio | event maps, visible/unlocked lifecycle, result music, no duplicated cues; each selected source license and original file checked; human audition |
| Input | 499/500ms boundaries, stationary tap, pointer cancellation, stale release, resized canvas, no aim ray |
| NPC | 10s no-hit, correct refresh, wrong no refresh, queue/promote, no extra customers, special cap and timeout |
| FEVER | gap/window boundaries, no retrigger, score accounting, +2s unchanged, refill bound |
| Visual | five vistas, protected placement, no stretch, room/tool/readability, reduced motion |
| Regression | full Node suite; sustained playability; Game 01 unchanged except iframe cache; mobile/desktop browser and real touch/device playtest |
| Release | review diff; all required gates and asset provenance pass before merge/deploy |
