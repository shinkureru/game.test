# 王城修補匠 / Castle Repair Rush — v0.09 audio credits

All assets are unchanged copies of prerecorded CC0 1.0 audio, not synthesized.
Local paths are relative to this game directory. No external network requests are required.
CC0: https://creativecommons.org/publicdomain/zero/1.0/

## Kenney (CC0 1.0)
Pinned mirror: https://github.com/Mcamento8/open-game-sfx-index/tree/34bbe8b525b5ceff3804915ea745532af11f6055/audio
Mirror provenance: https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/SOURCES.md
Original packs: https://kenney.nl/assets/ui-audio, https://kenney.nl/assets/impact-sounds, https://kenney.nl/assets/music-jingles

| Local asset | Original path in mirror |
| --- | --- |
| audio/pickup.ogg | audio/ui-audio/click1.ogg |
| audio/throw.ogg | audio/ui-audio/rollover1.ogg |
| audio/hammer.ogg | audio/impact-sounds/impactMetal_medium_000.ogg |
| audio/needle.ogg | audio/impact-sounds/impactSoft_medium_000.ogg |
| audio/awl.ogg | audio/impact-sounds/impactGeneric_light_001.ogg |
| audio/mallet.ogg | audio/impact-sounds/impactWood_medium_000.ogg |
| audio/drop.ogg | audio/impact-sounds/impactGeneric_light_000.ogg |
| audio/footstep.ogg | audio/impact-sounds/footstep_concrete_000.ogg |
| audio/error.ogg | audio/ui-audio/switch1.ogg |
| audio/complete.ogg | audio/music-jingles/jingles_PIZZI00.ogg |
| audio/tier30.ogg | audio/music-jingles/jingles_HIT03.ogg |
| audio/tier50.ogg | audio/music-jingles/jingles_STEEL01.ogg |
| audio/tier100.ogg | audio/music-jingles/jingles_SAX02.ogg |
| audio/end.ogg | audio/music-jingles/jingles_HIT11.ogg |
| audio/tick.ogg | audio/ui-audio/click3.ogg |

## Background music
Town Theme (RPG) — cynicmusic, CC0 as documented by the pinned mirror's license manifest.
Original: https://opengameart.org/content/town-theme-rpg
Pinned file: https://github.com/7etsuo/anvil/blob/699f0f6a07c4d2c649c5a44f97a9a578db5677db/anvil/assets/audio/music/town_theme.mp3
License manifest: https://github.com/7etsuo/anvil/blob/699f0f6a07c4d2c649c5a44f97a9a578db5677db/anvil/assets/audio/LICENSES.md
Local: audio/town.mp3. Original asset page blocked for direct retrieval; license verified via pinned manifest.

Playback levels and error playback rate are adjusted in-game; source bytes are unmodified.
Music uses one loop; no generated audio or separate ambient rain/fire loop in this batch.

## v0.11.6 rush sound set (active)
The previous v0.09 files remain as legacy assets but are no longer referenced by the runtime. New files in `audio/rush/` are byte-for-byte copies of the pinned GitHub sources. No generated sounds, remote streaming or external audio dependencies. Playback gain, sampled impact pitch, and temporary music ducking are runtime settings only.

**Battle Theme A (redone)** — cynicmusic / The Cynic Project, 95.90 s instrumental battle theme. CC0 according to the pinned Anvil audio manifest above. Original source: https://opengameart.org/content/battle-theme-a (direct verification blocked by robots; license basis is pinned manifest). GitHub file: https://github.com/7etsuo/anvil/blob/699f0f6a07c4d2c649c5a44f97a9a578db5677db/anvil/assets/audio/music/battle_theme_a.mp3 . Local path `audio/rush/battle.mp3`.

Kenney CC0 samples, same pinned mirror and SOURCES.md above. Original pack pages also include https://kenney.nl/assets/interface-sounds and https://kenney.nl/assets/rpg-audio.

| Active local file (under audio/rush/) | Pinned mirror path (under audio/) |
| --- | --- |
| pickup.ogg | interface-sounds/select_003.ogg |
| throw.ogg | ui-audio/rollover5.ogg |
| hammer.ogg | impact-sounds/impactMetal_heavy_001.ogg |
| needle.ogg | rpg-audio/cloth2.ogg |
| awl.ogg | rpg-audio/knifeSlice2.ogg |
| mallet.ogg | rpg-audio/chop.ogg |
| impact.ogg | interface-sounds/bong_001.ogg |
| drop.ogg | rpg-audio/dropLeather.ogg |
| footstep.ogg | rpg-audio/footstep02.ogg |
| error.ogg | interface-sounds/error_004.ogg |
| complete.ogg | music-jingles/jingles_NES06.ogg |
| tier30.ogg | music-jingles/jingles_HIT05.ogg |
| tier50.ogg | music-jingles/jingles_STEEL07.ogg |
| tier100.ogg | music-jingles/jingles_HIT15.ogg |
| end.ogg | music-jingles/jingles_NES00.ogg |
| tick.ogg | interface-sounds/tick_002.ogg |

Original SHA-1 Git blob hashes verified against GitHub; files parse with ffprobe. Actual listening and device loudness tuning still require human playtest.

## v0.12.1 selected audio (not yet active)
See audio/manifest.json for exact URLs and status. The official Five Armies track by Kevin MacLeod is CC BY 4.0: https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100875 . Eight linked Freesound pages explicitly show CC0; original downloads require login. 787907 could not be retrieved; the three numbered audition files need exact source IDs. No selected audio file has been substituted or downloaded. New events use existing documented local CC0 assets only. Results use legacy Town Theme, one-shot; score grade uses legacy tier100; UI uses legacy pickup; special/FEVER use legacy tier30/tier50; abandonment uses legacy error; tally uses legacy tick. No new binaries or synthetic audio.

The shared tab switch now uses legacy CC0 `audio/pickup.ogg`; game 01 internal UI and audio remain unchanged. Result music starts after the existing reveal cue (~1.8 sec); recheck this delay against the selected original when acquired. User audition names alone are ambiguous, so no unrelated sound with a matching title was assumed to be the same asset.

## v0.19.0 selected audio (active in development candidate)

Eleven of the thirteen files supplied in the user's `music.rar` were matched to source titles, authors, IDs, and CC0-1.0 source-license evidence on 2026-12-20. The archive was extracted and all 13 files decoded successfully; archive SHA-256: `bdaace0684362d6c829f402837c5aad746e7b74fe27bc40ad8d6f266d13a3c30`. Neither the archive nor original high-resolution downloads are committed. The manifest records original and converted hashes, durations, source links and conversion settings. The supplied file identity is based on filename/metadata/duration and source-page evidence, not an independent official download hash.

| Event | Artist / source | Local file |
| --- | --- | --- |
| Gameplay BGM | [Fun Little Happy Song — Seth_Makes_Sounds](https://freesound.org/people/Seth_Makes_Sounds/sounds/722428/) | selected/music.mp3 |
| Special visitor | [Game Show Winner Bell — oldedgar](https://freesound.org/people/oldedgar/sounds/97980/), [supplied converted edition](https://sfxfree.com/sound/fs-97980-game-show-winner-bell) | selected/special.mp3 |
| FEVER | [Bonus Points 01 — boynet](https://freesound.org/people/boynet/sounds/881295/) | selected/fever.mp3 |
| Completed commission | [Bonus Points 02 — boynet](https://freesound.org/people/boynet/sounds/881294/) | selected/complete.mp3 |
| Results music | [bagpipe-victory.mp3 — rivermagic321](https://freesound.org/people/rivermagic321/sounds/481061/) | selected/results.mp3 |
| Correct room impact | [Family Friendly Inspect Sound — LilMati](https://freesound.org/people/LilMati/sounds/657948/) | selected/impact.wav |
| Game 02 UI | [UI click — Ranner](https://freesound.org/people/Ranner/sounds/487588/) | selected/ui.mp3 |
| Throw | [Menu Scroll/Selection Sound — CS279](https://freesound.org/people/CS279/sounds/200469/) | selected/throw.wav |
| Visitor abandons | [Retro_UI_Click_81 — SignatureSoundsOrg](https://freesound.org/people/SignatureSoundsOrg/sounds/881012/) | selected/abandon.mp3 |
| Countdown | [Starry_UI_Click_63 — SignatureSoundsOrg](https://freesound.org/people/SignatureSoundsOrg/sounds/876010/) | selected/tick.mp3 |
| Pickup | [Puzzle piece rotation — el_boss](https://freesound.org/people/el_boss/sounds/560701/) | selected/pickup.wav |

The countdown uses actual linked and archived ID 876010, not the user's displayed link label 876012. Both Bonus Points pages identify their production as GenAI; these are explicitly user-selected published CC0 files, not new generated audio. The shared outer tab sound and game 01 remain unchanged. Five Armies is superseded, is not shipped, and must not be restored without a new user selection.

**Hold (do not distribute or route the supplied originals yet):**
- Grade stamp: [787907 — modusmogulus](https://freesound.org/people/modusmogulus/sounds/787907/). Original page inaccessible; secondary same-title/author CC0 record is insufficient to establish the exact original's license with certainty. Keep existing CC0 grade fallback.
- Stage end: [856038 — yokomatsuko](https://freesound.org/people/yokomatsuko/sounds/856038/). Page labels CC0 but describes a Pixabay-derived effect without identifying the original. Verify upstream permission for distribution as a separate audio file before vendoring. Keep existing CC0 end fallback and use its 1.758-second timing.

Full-length music encoded at 128 kbps MP3 with a measured loudness target of -17 LUFS and -2 dBTP; effects use bounded peak gain and 96 kbps MP3, or fast-transient PCM WAV. No synthesized audio, no network calls at playback. Human audition of the mix, physical iOS/Android audio unlock, and upstream hold resolution remain release gates.
