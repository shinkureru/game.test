# Current development state
Base: PR #16 v0.12.7 RC (0ca57e8921054b6178b279f9081612f0c439c1ae).
Branch: feature/castle-repair-0.13-blessings (stacked; v0.12 candidate untouched).
v0.13.4 candidate, Draft PR #17: 8 blessing definitions, 3 paths, weighted three-choice panel after score, 8 run picks, bounded runtime effects. Local 97/97 pass, 24 boosted stages terminate; see TEST_MATRIX. v0.13.3 GitHub Node regression and desktop/mobile-emulated browser tests passed (runs 50508836352 / 50508836415); v0.13.4 clarifies FEVER base score and checks fully settled visual screenshot. Physical device and audio audition not verified.
Release BLOCKED: selected audio/provenance and actual device/audio acceptance inherited from v0.12. User chose Fun Little Happy Song (722428) instead of Five Armies; no replacement audio uploaded in this batch. Continue independent development, no production merge/deploy.
Next: v0.14 special tools and royal commissions; first establish content rules and collision/score invariants, then isolated expansion. Read PROJECT_MAP and relevant tests only.

## v0.14 stacked candidate
PR #18, branch feature/castle-repair-0.14-commissions. Royal catalog, visitor metadata, speech and visual markers committed. Special tool contract proposed in SPECIAL_TOOLS.md; runtime not implemented. CI and visual acceptance pending. Inherited release gates remain. Next: verify CI and cache chain, then High review of special tool core.

## v0.14.5 candidate (2026-12-20)
- PR #18 stays stacked on #17; candidate includes v0.14.4 bounded modifier engine and v0.14.5 runtime UI/score/cache. Four modifiers/stage max; one live modifier; no change to four tool types or .70s floor. Royal only on eligible special visitor items. See SPECIAL_TOOLS.md.
- v0.14.3 baseline local 100/100; prior remote Node and browser CI passed. Final regression and browser evidence in TEST_MATRIX.
- Next: v0.15 permanent progression preparation (data/contract, no migration yet). Human tuning: rare seal usability and high-skill stage duration. Inherited audio archive/source/device/manual mix release gates remain; no merge/deploy. First game protected.

## v0.14.6 candidate
- v0.14.5 remote regression run 50511454530 and browser run 50511454584 passed; screenshot artifact 17319171970 inspected (precision badge clearly visible). Improved real-play seal accessibility: guaranteed reserved slot on eligible refill, mark on correct hit, pay only on completion; seeded 24-stage stress now 11 paid seals / 24 royal completions, zero errors, max 596s. See SPECIAL_TOOLS.md and TEST_MATRIX.
- Next Instant: v0.15 data catalog/contract and visible progression design preparation, then High for persisted transaction/migration. No release until inherited gate.

## v0.14.7 current candidate
- v0.14.6 local 108/108 and GitHub regression/browser 50511865730/50511865801 both passed. Visual fixture artifact 17319456885 inspected; v0.14.7 improves supply glyph readability and exercises actual result-mode header in score screenshot. No gameplay changes. PR #18 latest CI evidence in PR body. Next v0.15.0 Instant contract/catalog preparation; storage changes require High. Keep release gated.

## v0.15.3 candidate
- Branch feature/castle-repair-0.15-workshop stacked on PR #18 exact accepted head 10a73467c07cbd5683f4ab9a5aacbd9caa76c043; v0.14.7 GitHub regression/browser runs 50512193250 / 50512193312 both success.
- v0.15.0 contract, v0.15.1 versioned ledger, v0.15.2 run adapter, v0.15.3 ready/results workshop UI and cosmetic art. Dedicated save key; no old storage modification or migration, local-only; see WORKSHOP.md. Browser missing Web Locks falls back to explicit untracked play. No audio change.
- v0.15.4 local full regression 120/120 passed; browser acceptance pending. No merge/deploy; inherited audio/device/manual gates remain.

## v0.16.0
Base PR #19 head fa15a14da66f889757f3720e85704652b82dbf49; Node 120/120 and remote runs 50514127091/50514127090 passed. New branch feature/castle-repair-0.16-events: isolated event and achievement catalogs, tests, EVENTS.md. CI pending; no runtime or persistence changes. Next read-only presentation. Release gates unchanged.

## v0.16.1
Read-only stage event title and settled achievement summary integrated. Royal thresholds use royalCompleted, not specialCompleted. v0.16.0 regression 50555383452 passed. Latest CI pending. Next High for durable ownership and atomic settlement; no storage changes yet.

## v0.16.2
Schema-2 collection transaction implemented; 20/20 targeted workshop/event tests pass. Legacy strict read, lazy migration, atomic ownership and reward, quota/retry and stale-run fences covered. Next v0.16.3 collection presentation. No production release.

## v0.16.3
Collection tab and receipt-only result notice integrated. Targeted 25/25 workshop/events/presentation tests passed. Event label moved out of stage title, rank reveal preserved. Next actual browser migration, repair, collection/reload and layout verification.

## v0.16.4 candidate
Full local Node 128/128; actual v0.15.4 store read/write refuses schema 2, retains bytes. Browser CI now covers migration, genuine swipes and first achievement, persisted collection/reload, concurrent tabs, maximum result height at 320×568. Local Chromium missing; GitHub browser and regression pending. No merge/deploy.

## v0.16.5 acceptance/handoff
- v0.16.4 exact remote head 9bf97e4a27a56560b35d90476787cd4b5cabbf6f: GitHub regression 50556526470 and browser smoke 50556526467 success. Artifact 17337895866: actual mobile collection, mobile result and 320×568 max result visually inspected; card fits and medal ownership readable. Footer still showed 0.16.1; fixed footer and parent iframe cache only in 0.16.5. Existing JS/CSS runtime byte-identical to tested v0.16.4.
- Next Instant: presentation-only event descriptions and commission journal/catalog, UX polish and content tuning. Do not add persisted IDs without schema compatibility review, do not alter storage/physics/economy for content batches. High only for genuine event rule modifiers or new transaction/schema contract. Release BLOCKED: selected audio files/provenance and physical-device/manual feedback still unverified. No merge/deploy.

## v0.17.2 journal
Draft PR #21: read-only journal catalog, fifth workshop tab, eight original pixel emblems. No storage or gameplay changes. CI and visual acceptance pending. Next event entrance presentation, regression and handoff. Inherited release gates remain.

## v0.17.4
Event entrance uses isolated DOM presenter, pointer-transparent CSS animation and reduced-motion fallback; cleared on preparation/results. Added lifecycle test. CI pending; no gameplay or storage changes.

## v0.17.6 journal acceptance
- Exact v0.17.5 head 11d5f9338b8c4926f0601cb9f4a0d352fcad36d6 remote regression 50558472461 and browser 50558472468 succeeded; local 130/130.
- Split eight journal entries into two four-entry pages, show canonical tool names, clear stale purchase confirmation, fix version label/cache. Browser regression now checks both page/card bounds at 320×568 and landscape, read-only bytes, back action, and true stage 3 transition rather than injecting an entrance. New CI pending. No storage, clock, gameplay or audio changes.

## v0.18.0 candidate
- Stacked branch feature/castle-repair-0.18-event-rules on PR #21 v0.17.6 final head 513b049bf6a511b854906c57dfc5c6595be23b28; parent latest browser CI pending at branch creation, regression 50559025880 success. Changes confined to game 02, parent iframe cache string only.
- Four rotating immutable rule modifiers now affect true repair-loop gameplay. Fixed special chance cap, refill and arrival floors; no change to clock, score formulas, storage schema, currency, existing audio or item identities. Persistent HUD label and matching journal explanations. See EVENTS.md.
- 14/14 targeted tests: four rule-contract tests, actual eligible visitor probability, 60 ordinals with max difficulty/blessings/FEVER, 24 full special-tool stages with all events (3,453 actual repairs, 27 royal completions, 10 paid seals, zero simulated errors, max 598s). All terminate under stress, but perfect-play length is a human tuning concern.
- Next: actual browser event transition, journal bounds/screenshots, physical touch/audio and human tuning. No merge/deploy pending gates. Instant suitable for presentation/content only after core CI green.

## v0.18.1 event acceptance polish
- v0.17.6 final 513b049bf6a511b854906c57dfc5c6595be23b28: regression 50559025880 and browser 50559025772 success. Artifact 17337434924: 320×568 both journal pages readable, all eight entries across pages, back button visible; no write and actual stage 3 transition passed.
- v0.18.0 exact 561ea4adc26736f173ee80cace03a9a161a3e6b9: full local 134/134, GitHub regression 50559170962 and browser 50559171017 success. Artifact 17338875605 inspected: event rule descriptions and persistent header visible in 320×568/mobile/desktop; journal fits without scrolling. Entry capture happened during initial fade. v0.18.1 adds four distinct accents and browser check of fully visible banner above game controls, no gameplay changes.
- Next Instant: only UI/content and playtest preparation following latest acceptance; High for any new gameplay mechanics/economy or persistence changes. No merge/deploy until inherited audio provenance/upload and physical/manual acceptance.

## v0.19.0 selected audio candidate
- Exact accepted base PR #22 v0.18.1 HEAD 73097ac0ee57b0432e8be87a65a371f4972fea20; remote regression 50559550515 and browser 50559550401 successful. Stacked branch feature/castle-repair-0.19-selected-audio. v0.18.2 UI work deferred on user's request.
- Earlier binary transfer blocker resolved via verified Git blobs. User-supplied archive recovered and decoded (13 items), 11 sources accepted and converted; selected BGM is Fun Little Happy Song. Grade 787907 and end 856038 remain local legacy fallbacks pending exact verifiable license/provenance. See audio/manifest.json and AUDIO_CREDITS.md; never commit the archive or held originals.
- Local targeted audio 12/12 and full Node 137/137. Browser smoke expanded to test native decoded audio, actual play/pause, touch/mouse-triggered cues and results transition. CI pending initially; exact-head final evidence belongs in draft PR.
- No game 01, stage mechanics, save, score, economy or visual changes beyond version label/cache. Release BLOCKED on two held sources and physical-device/human mix acceptance. No merge/deploy. Next: finish CI and audio audition, then return to presentation batches (Instant); use High only if actual sound lifecycle changes require it.

## v0.20.0 numerical balance candidate
- Stacked on exact verified PR #23 HEAD dab8b0d6c96372b0cd8ef5a51cbb62cffcadb60e; regression 50561369812/browser 50561369821 success. v0.19.1 was inspection only; no code commit; source holds and physical audition remain.
- Branch feature/castle-repair-0.20-balance. Added active-clock closing rush at 60s, ×1.75 only countdown (all genuine commissions still +2s, no throughput/physics or score formula change). 58 paired real-flight skill cases; max 608→95.43s, novice sample identical. Economy: 1 extra token per five completions past 20, max four; old prices, ownership and schema unchanged; separate balanced personal-best key preserves legacy bytes. BALANCE.md is current source, not old proposal.
- Targeted tests 52/52 and full local Node 143/143 passed; exact-head remote evidence in draft PR. Remote regression and browser pending until observed. Do not claim manual device/mix completed. No merge/deploy. Next v0.20.1 Instant limited presentation/performance, then High candidate integration; continue no new systems.

## v0.20.0-r1 viewport acceptance
- Initial 5755b251cc2309c69ede296953d940e053c04937 regression 50563497703 passed; full browser 50563497759 and artifact 17339963807 produced. Manual screenshot found top clipped on mobile resize despite relative label test. R1 fixes fixed portrait placement against visible viewport at ordinary zoom, strengthens resize and fresh 320×568 acceptance; no numerical changes. Exact R1 CI/visual review required in PR #24 before acceptance.

## v0.20.0-r2 native reveal acceptance
- R1 85082953f6bc252181fe15207cc942ab58f30214 regression 50563966495 passed. Browser 50563966546 passed resized/fresh compact bounds; manually inspected both 320×568 screenshots from artifact 17339749773: top, bottom and labels visible. Workshop native audio check exposed intermittent result-track overlap (timer measured from play request, not actual clip end).
- R2 listens for actual end-cue completion before starting result music; stale events cancelled, hidden/muted reveal stopped, bounded 5s failure watchdog stops clip before release. Browser verifies native playing → ended → result playing and expected fallback duration. No new audio bytes, no numerical or game-01 changes.
- Final exact-head CI remains required; do not treat pending or previous-head tests as final evidence.

## v0.20.1 presentation polish
- Base PR #24 exact 01a14a7143811f47e55a6c6f7aa154f47819dda8; remote regression 50564564711 and browser 50564564739 passed. Ready instructions clarify swipe, three hits and active closing rush. HUD avoids redundant urgent/bonus writes and rounds timebar to 0.01%. No simulation, storage or audio changes. Exact-head CI pending; physical device, human tuning and two source holds remain. No merge/deploy.

## v0.20.2 mobile performance candidate
User reports severe lag after starting game 02 on iPhone 13 Pro Safari. Cache darkness mask at 30 Hz active time; retain live screen blend over moving sprites. Guard repeated HUD/bubble writes, quantize patience display to 0.5%, cache timer width independently of CSS serialization. No physics, scoring, storage, audio or game 01 changes. CI pending; physical Safari FPS unmeasured. Next: profile render cadence and adaptive quality only after regression.

## v0.20.3 presentation cadence
60Hz target render scheduler, simulation unchanged; rolling render FPS and CPU draw time (not GPU frame time), optional FPS toggle, ambient motion freezes after two slow windows and restores after five healthy windows. No persistence. Physical Safari validation pending. Prior v0.20.2 Node passed; browser pending at implementation. 

## v0.20.4 Safari diagnostic candidate
Physical iPhone 13 Pro feedback C: still severe lag. Three session-only quality modes, default balanced; high retains live screen passes, balanced caches screen glow at 15Hz, fast retains darkness mask but skips glow and ambient particles, disables CSS animations. FPS panel adds last-frame CPU segment timings, not GPU timing. No simulation changes. Sprite cache deferred pending profiling; physical device improvement unverified. CI pending.

## v0.20.5 simulation budget diagnostic
Physical Safari screenshot: 2 FPS, 133ms simulation phase, 2ms mean CPU draw. Keep 120Hz fixed collision steps and six iterations. Stop catch-up after a completed step if CPU simulation exceeds 6ms; discard unprocessed active time (clock and simulation remain in lockstep, slow devices may take longer in wall time). Cannot interrupt a single synchronous step. Profile fever, NPC, collision including callbacks, supply, audio urgency, frame gap, steps and budget cuts. No claim of root cause or physical FPS improvement. Standalone page can be compared with launcher. CI pending.

## v0.20.6 audio backend candidate
Physical iPhone Safari A/B both 60 FPS with music/effects off, versus 2–3 enabled. Shared AudioContext for short cues, lazy decoded buffer cache, max eight pending/active voices, cancellation generation, async playback, existing native music and result tracks retained. Existing assets/preferences unchanged. Native fallback on unsupported context; selected decode failure retries approved fallback on subsequent cue. Browser tests may need adaptation to observe Web Audio rather than native short media. Physical audio-on FPS and OGG compatibility unverified. CI pending.

R1: exact initial regression passed; browser failed at old HTML media-only short-cue assertion after genuine repair. Observe actual AudioBufferSourceNode.start and ended via test-only decoder/source instrumentation, retain native BGM checks. Voice saturation is not a decode error and must not change selected asset. CI pending.

R2: R1 regression passed but short-cue browser assertion still timed out. Await pending context resume before starting decoded cue; suspended context no longer triggers asset fallback. Warm six common clips on first gesture; retain bounded voices. Test records decoded source before returning buffer and reports missing cue and observed events. No assertion removed. CI pending.

R3: R2 browser log shows native BGM only, missing pickup.wav. Correct default fetch receiver (Window rather than BufferAudio instance) and test fetch wrapper receiver. This is a concrete possible illegal-invocation failure; actual playback still gated by CI. No playback assertion removed.

## v0.21 room score candidate
Draft PR #31: runtime opts into room multipliers ×1.1 forge / ×1.2 cloth / ×1.0 wood; immutable per-room ledger from deduplicated repair outcomes. Only base hit and completion points (including special base) are multiplied; FEVER, blessings, seal, combo, penalty and time remain independent. New best-score key preserves legacy keys. 22/22 targeted tests; 12 paired live-flight cases preserve time, accuracy, completions, rewards and ranks, while score increases appropriately. Baseline 47/47. Browser/full CI and physical acceptance still required. No audio changes, no deployment.

## v0.21 hidden swipe assistance
Opt-in runtime assist corrects only a unique near miss (≤3° and ≤6 world pixels at a room corner), preserves speed, direct hits and ambiguous misses, and never considers tool correctness. Removed correct-room highlight on selection; held-tool ring remains. Tested with actual emitted hit/miss and existing flight/score cases (17/17). Thresholds provisional pending real touch acceptance; no layout, audio or deployment change.

## v0.21 NEXT foundation
Isolated four-slot reservation queue with immutable preview, exact scheduled-spawn acknowledgement, explicit priority promotion and stage reset. 3/3 focused tests. Not wired to live adaptive supply or UI; emergency exchange and priority fallback for missing types require integration and paired balance evidence. Do not display speculative tools. No runtime or audio change.

## v0.21 reference geometry and combo
Large upper-left forge (4,104,103,145), smaller upper-right cloth (118,108,84,95), narrow lower-left wood (5,291,58,123), chamfered tool room (96,314,106,100; cut 36). Cloth deliberately taller than sketch for sprite/order/shot space. Shared tray polygon and circle half-plane constrain the physical diagonal; capacity, cadence and IDs unchanged. Rear/side NPC exits preserve separation and <1.25s forge handoff. All legal integer origins have direct center rays to all three rooms; min sectors 22.5° forge, 24.5° cloth, 50° wood (previous roughly 21/29/51). Upper room center distances closer/equal (~216/215 vs ~239/188 world px). Combo moved onto chamfer, larger number, static label, retained bounded hit FX; stats and FEVER separate. Room plaques near top, compact wood labels. No audio/save changes. 72/72 local targeted; paired 58 seeded stages retain ranks; mean completions novice 9.33→9.73, regular 32.87→33.53, expert 39.74→39.85; idle 30s. Prior head regression success, browser failure because old workshop test imported ToolPhysics at a different module URL (no live prototype observation); aligned fixture URLs, retain real repairs/audio assertions. Local Chromium binary unavailable; exact-head GitHub browser required. NEXT live integration follows. No merge/deploy.

## v0.21 live NEXT
Runtime enables four exact material reservations, planned with existing weighted demand plus virtual reserved stock. Scheduled spawn validates capacity before choosing and commits only after creating a body; emergency one-for-one swaps are explicit and do not consume NEXT. Supply modifier visibly promotes an existing needed material or inserts an absent one at head (drops tail), immediately on earned event; modifiers assigned at drop, only base tool icon forecast. New stage always primes fresh queue; stable immutable views redraw only changed icons. 30/30 targeted; 58 actual-runtime seeded cases retain bands/caps and expert zero errors, max full blocked .62s / max duration 96.57s. Compared with geometry-only model, mean completions novice 9.73→8.93, regular 33.53→32.53, expert 39.85→40.85; monitor novice friction in real touch. Browser fixture verifies displayed first refill and retains genuine repair/audio/workshop assertions. No audio assets or production merge.

## v0.21 motion-aware pickup and number-only FX
Runtime snapshots actual painted tool poses into two reusable samples/body (no per-simulation-step history allocation). Direct latest displayed sprite, then direct current sprite, then nearest current/recently displayed outline; older fallback only within 75ms/8 world px travel/2px outline and unambiguous. Entering/held bodies excluded; hold clears samples. Boundary remains physical, no aiming UI. Strip persistent rectangular combo frame; localized number-centered rings, sparks, jelly, ghost and flash, fixed static COMBO label. 25/25 motion/input/live NEXT/score gate and 9/9 combo. Parent iframe changes cache string only. Local browser binary unavailable; remote browser acceptance and actual Safari audio-on performance remain unverified. No auto-merge.

## v0.21 UX R1 acceptance polish
Geometry exact 1591a28 remote regression 50584076497 and browser 50584076523 passed. Inspected actual 320×568 closing-rush and mobile special-tool screenshots (artifact 17348059571); room silhouettes, score plaques and chamfer visible. Move static COMBO word next to unscaled number layout (not on tray title) and shift corridor torch above best count. NEXT exact a43da9e regression passed; browser fixture syntax failed due duplicate surfaceBounds name, not runtime. Corrected variable, add explicit parse regression and visual bounds assertion while preserving all actual gameplay/audio checks. 105/105 local targeted before R1; exact final CI and physical Safari acceptance pending.

## v0.21 UX R2 special badge pickup
R1 exact HEAD e7c02bec0ede6e9cb8a0078e8a5ec3160d5a703d: GitHub full regression 166/166 (50584677415), browser smoke 50584677401, inspected 390×844 and 320×568 artifact 17348898776. R2 treats actual visible special badge pixels as a direct pick on that tool, sharing bounds with renderer; clipped/off-tray badge pixels and unseen padding do not count. Rendered pose retains immutable effect ID; current and recent rules and draw-order priority remain. No physics radius, pickup tolerance, supply, score, audio or persistence changes. 36/36 targeted including real-flight and 58-case balance contracts. Exact-head remote CI required. Physical acceptance grouped at end per owner.

## v0.21 UX R3 truthful NEXT feedback
R2 commit 31f17d020b8ef191fb5ccc86d8ea1a1463a1fb27 (remote regression 50601000808 passed; browser 50601000807 pending when R3 prepared). SupplyDirector.requestPriority returns whether published reservations actually changed; composition passes that presentation fact with the original immutable repair event. Status differentiates true NEXT change, unchanged priority, and emergency exchange that does not consume NEXT. Same RNG draws, queue policy, stock, earned token, score and clock. 31/31 targeted including real special-flight callback; all 58 full runtime matrix rows byte-identical to R2. No audio or persistence changes. Owner's physical acceptance deferred to final review.

## v0.21 UX R4 grouped acceptance coverage
R2 exact regression/browser 50601000808/50601000807 passed. R3 exact regression 50601194563 passed; browser 50601194553 pending at preparation. R4 adds real CDP touch on a painted special badge outside normal outline tolerance, live DOM observation of actual repair-triggered squash/stretch/ghost (reduced-motion contrast), and isolated compact-browser 1–1000 combo digit geometry/center/word/preview assertions with 100-combo screenshot. Unit tests explicitly check rapid restart, centered transforms, ghost, flash and reduced-motion; 11/11 targeted. No runtime change beyond prior R3; test-only fixtures clearly distinguished from actual play. UX_021.md now holds consolidated physical acceptance checklist. No human/device test claimed, no merge/deploy.
