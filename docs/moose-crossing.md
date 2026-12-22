# Moose Crossing — production universe pack (Wave 3)

**Status: production pack authored, compiled, installed through real APIs, verified and rendered.**
The preproduction bible is now a complete, declarative production pack: `loadPack()` and `compilePack()` pass,
`scripts/moose-crossing.mjs` checks, compiles, installs, verifies, renders and verifies media, and the 7-day
broadcast week, interactive decision/follow-up and flagship episodes were exercised end-to-end on a disposable
local server. Commit-tied counts, receipts, render paths, test output and honest gaps are recorded in
[`docs/moose-crossing-production.md`](moose-crossing-production.md).

## What exists

- **1994 Canadian station identity:** `station/identity.json` — fictional CKMC-TV Channel 9 ("The Little Signal
  That Could"), Moose Crossing, Ontario, broadcast week 28 Feb–6 Mar 1994, 500-watt analog station at the Old
  Creamery, 6 Sept 1982 founding, America/Toronto timezone, sign-on/sign-off announcer copy, palette, logo/bug
  specs and station object. `station/graphics.json` holds 9 station graphics packages (all pass `normalizeCues`).
- **World bible:** `world/setting.json`, `history.json`, `businesses.json` (13 businesses), `locations.json`
  (8 locations with 20 reusable scene blueprints), `storylines.json` (9 storylines), `relationships.json`
  (56 directed relationships), `universe-seed.json` (13 proposed canon events; nothing published at baseline —
  canon publishes only via audience poll wins).
- **Cast:** 20 original characters in `world/characters/*.json` with roles, family, voice, traits, personality,
  bio, goals, motivations, fears, secrets, habits, appearance, history, direction, wardrobe/rig references,
  storylines and signature cues.
- **Manifest:** `manifest.json` declares 7 flagship programs A–G and reconciles Casino Night branch IDs with
  the universe seed (`mc-g-casino-branch-cash|ride|fold`), plus showrunner briefs and engine-contract notes.
- **Declarative recipes (no bespoke episode source modules):**
  - `shows/hard-water.json` — A, sitcom, 7:00 (420 s), 65 lines, 4 scenes, 1:00 encore copy.
  - `shows/under-the-headframe.json` — B, documentary, 5:00 (300 s), 46 lines, 4 scenes, encore copy.
  - `shows/ckmc-news-at-six.json` — C, news bulletin, 6:00 (360 s), 51 lines, 4 scenes, encore copy.
  - `shows/crossing-line.json` — D, debate, 6:00 (360 s), 52 lines, 3 scenes, encore copy.
  - `shows/midnight-signal.json` — F, late-night call-in, 5:00 (300 s), 43 lines, 3 scenes, encore copy.
  - `shows/casino-night.json` — G, 5:00 (300 s) interactive entry with the `house-edge` decision opening at
    0:50 for 12 s (closes 1:02), three 5:00 branches sharing the 62 s prefix (`mc-g-casino-branch-cash|ride|fold`)
    and three 3:00 follow-ups (`mc-g-morning-cash|ride|fold`), built from a shared declarative `casino-prefix` block.
  - `commercials/prospectors-rest.json`, `quills-hardware.json`, `northern-pines.json` — E, three 60 s ads
    (`mc-e-ad-prospectors-rest`, `mc-e-ad-quills-hardware`, `mc-e-ad-northern-pines`).
  - `shows/interstitials.json` — 11 × 60 s idents, coming-up promos, sign-on, sign-off, standby and storm card.
- **Schedule:** `schedule.json` — 7-day weekly template, `America/Toronto`, 189 explicit slots (≤ 200 engine
  limit), 435 scheduled minutes, 0 overlaps, whole-minute episodes, sign-on 06:00, sign-off 00:05, standby
  00:06, encores/promos/idents/ads/fallback, Friday 20:00 locked interactive premiere, Friday 21:00–21:10 left
  open for the winner-aware follow-up override, engine day convention Sunday = 0 … Saturday = 6.
- **Interactive/fallback manifests:** `interactive.json` (decision, branches, follow-ups, Friday 21:05
  follow-up slot, 4-voter verification ballot, expected canon statuses) and `fallback.json` (standby policy and
  default loop; playlist excludes interactive episodes).
- **Library/forge inputs:** `library/resources.json` (8 reusable graphics/camera/motion/reference items) and
  `library/forge-requests.json` (6 Asset Forge requests using explicit review → run → approve).
- **Compiler:** `tools/compiler.mjs` — fixed rerun copies being mixed into the whole-minute invariant (reruns
  now resolve to their compiled documents) and universe gesture validation now uses the same `lib/motions.mjs`
  gesture list as `server/universe.mjs`. Also shortened two bible strings that exceeded API limits
  (`world/universe-seed.json` relationship label ≤ 128; `station/graphics.json` midnight explainer title ≤ 48).
- **CLI:** `scripts/moose-crossing.mjs` — `--check`, `--compile --out <dir>`, `--install <baseUrl> [--viewer-url]`,
  `--verify [--base] [--receipt]`, `--render <dir> [--ids] [--jobs] [--fps]`, `--verify-media <dir>`.

## Compiled counts (deterministic from JSON recipes)

- 31 episode documents: 26 compiled recipes + 5 honest "(Encore)" rerun copies; every episode is editorial
  `fiction` and a whole number of minutes; every episode pins published scene resources.
- 37 library items (20 scene blueprints + 9 station graphics packages + 8 explicit resources), 6 forge requests,
  20 universe profiles, 56 baseline relationships, 13 proposed canon events.
- 189 weekly schedule slots: fallback 14, ident 37, encore 42, ad 55, promo 30, premiere 6, program 5.

## Verification snapshot (details and receipt hashes in the production doc)

- `--check`: ok, 0 rig issues against the real-rig catalogue (20 characters), 37 library items pass a real
  SQLite preview import, 6 forge specs normalize.
- `--install` on a fresh disposable server: library revision 0→1 (37 published items), 6 forge requests
  fulfilled (5 approved from review drafts + 1 reused publication), network revision 0→1 (31 episodes + station
  `ckmc-9`), universe revision 0→89 (20 profiles, 56 relationships, 13 proposed events), 189/189 weekly slots
  matched by an independent America/Toronto 7-day schedule audit, 2,758 XMLTV programmes over the week (189
  scheduled + 2,569 default-loop fillers), `/api/tv/guide.xml` HTTP 200.
- Real audience decision: 4 viewer cookies, 3 options, votes ride 2 / cash 1 / fold 1 → winner and effective
  option `ride`; winning branch `mc-g-casino-branch-ride` overlays ckmc-9 for 238 s from 62 s; only
  `canon-casino-ride` publishes; `canon-casino-cash`, `canon-casino-fold` and all follow-up proposals stay
  proposed; a one-off override places `mc-g-morning-ride` at the next Friday 21:05 America/Toronto.
- Renders and media verification: see `docs/moose-crossing-production.md`.

## Tests

`tests/moose-crossing.test.mjs` (7 tests) verifies the bible requirements (20 characters, 8 locations,
13 businesses, 9 storylines, 7 flagship programs incl. 3 commercials and interactive branches/follow-ups, 1994
station identity, referential integrity, proposed-only canon), that `loadPack()`/`compilePack()` succeed with
the expected 26/5/31/189 counts, flagship durations and whole-minute invariants, the 62 s decision alignment and
follow-up mapping, universe seed references, 7-day schedule validity (no overlaps, ≤ 200 slots, sign-on/sign-off/
standby every day, day convention, reserved 21:05 window, encores/premieres naming), station identity, library
plan (37 items) and forge spec normalization. Full `npm test` passes with `TMPDIR`/`ASSETRIZZ_ROOT` set.
