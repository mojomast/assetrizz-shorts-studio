# Moose Crossing — preproduction universe pack (Wave 2)

**Status: preproduction bible and compiler foundation complete; production pack inputs are incomplete.**
No Moose Crossing episodes have been compiled, rendered, installed or scheduled yet. Do not treat this as a
finished production.

## What exists

- **1994 Canadian station identity:** `content/moose-crossing/station/identity.json` — fictional CKMC-TV
  Channel 9 ("The Little Signal That Could"), Moose Crossing, Ontario, broadcast week 28 Feb–6 Mar 1994,
  500-watt analog station at the Old Creamery, 6 Sept 1982 founding, America/Toronto timezone, sign-on/sign-off
  announcer copy, palette, logo/bug specs and station object. `station/graphics.json` holds station graphics
  packages.
- **World bible:** `world/setting.json`, `history.json`, `businesses.json` (13 businesses), `locations.json`
  (8 locations: Prospector's Rest Diner, Quill's Hardware & Feed, CKMC-TV, Memorial Arena, Legion Branch 92,
  Centennial Hall, Public Library, Main Street/Nine Bridge), `storylines.json` (9 storylines),
  `relationships.json` (56 directed relationships), `universe-seed.json` (proposed canon events; no baseline
  event is published — canon publishes only via poll wins).
- **Cast:** 20 original characters in `world/characters/*.json` with roles, family, voice, traits,
  personality, bio, goals, motivations, fears, secrets, habits, appearance, history, direction, wardrobe/rig
  references, storylines and signature cues.
- **Manifest:** `manifest.json` declares 7 flagship programs A–G (Hard Water sitcom, Under the Headframe
  documentary, CKMC News at Six, The Crossing Line debate, three 60-second commercials, The Midnight Signal
  late-night call-in, Casino Night interactive special with three branches and three follow-ups), plus
  showrunner briefs and engine-contract notes.
- **Compiler:** `tools/compiler.mjs` (810 lines) is a generic declarative recipe compiler that turns editable
  JSON cuts/blocking/dialogue/cues/decisions into validated `lib/network.mjs` episodes, expands weekly
  schedules, builds library/forge/universe payloads and validates rigs. It contains no Moose Crossing story
  content.

## What is missing (blocking production)

`loadPack()` currently fails because the following declared inputs were not authored before the workstream
was interrupted: `shows/*.json` (7 shows), `commercials/*.json` (3 commercials), `schedule.json`,
`interactive.json`, `fallback.json`, `library/resources.json`, `library/forge-requests.json`. The manifest
also lists `world/characters.json` (optional; the compiler falls back to `world/characters/*.json`).
Additionally, `manifest.json` branch IDs (`mc-g-casino-cash|ride|fold`) differ from `universe-seed.json`
branch IDs (`mc-g-casino-branch-cash|ride|fold`); these must be reconciled when authoring the Casino Night
recipes. No `scripts/moose-crossing.mjs` installer/checker exists yet.

## Next steps

1. Author the missing declarative recipe files using the compiler's op schema (cuts, place, talk, act,
  cue, decision, block) and reconcile branch/follow-up IDs.
2. Run `compilePack()` in check mode; fix whole-minute duration, cue-overlap, cast and schedule validation.
3. Install through real APIs (library/forge/universe/network/station), render flagship episodes, run the
   interactive Casino Night decision and winner-aware follow-up, and verify the 7-day schedule/guide.
4. Re-run independent QA and update this document with commit-tied evidence.

## Tests

`tests/moose-crossing.test.mjs` verifies the preproduction requirements (20 characters, 8 locations, 13
businesses, 9 storylines, 7 flagship programs incl. 3 commercials and interactive branches/follow-ups,
1994 station identity, referential integrity of relationships/witnesses, proposed-only canon) and that the
compiler exports its pipeline. It also asserts that `loadPack()` currently fails on missing pack files so
the incomplete state cannot be mistaken for production-ready.
