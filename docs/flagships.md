# Lantern Bay flagships · The Gilded Spoon on Channel 82

Five independent, editable, silent productions set in Lantern Bay around the new venue **The Gilded Spoon** (Pier 9, next door to the Dizzy Clam). Everything here is **fiction** (`editorial.mode: "fiction"`), including Signal News, Field Notes, the Gilded Spoon Catering commercial and the interactive special. There is no audio: dialogue is carried by captions and characters perform with real AssetRizz rigs and stock/custom motion clips.

| File | Role |
| --- | --- |
| `lib/flagships.mjs` | Director DSL (`Show`), cast/wardrobe mapping, productions A–D, station 82 and `flagships(ids)`. Re-exports `interactive` and `resolveInteractive`. |
| `lib/flagship-branches.mjs` | Production E: decision table, `interactive` manifest, `resolveInteractive(manifest, winners)` and the entry/branch/ending/stinger builders. |
| `lib/flagships-wave2.mjs` | Opt-in Wave 2 profile (`flagships(ids, {profile:'wave2'})`): art-direction looks, camera-director coverage with authored overrides, performance direction cues and Forge vector cake props. Legacy defaults are unchanged. See `docs/flagships-wave2.md`. |
| `scripts/produce-flagships.mjs` | Offline producer: `--out`, `--render`, `--install`, `--fps`, `--profile legacy|wave2`. Writes `operations.json`, `flagships.json`, `interactive-manifest.json`, `library-drafts.json`, SRTs, storyboards, frame PNGs and (with `--render`) MP4s + render manifests. |
| `tests/flagships.test.mjs` | Validation, reading speed, duplicate lines, per-production requirements, truthful pin audit, real SQLite pin resolution, interactive alignment/separation and a real-rig render preflight. |
| `docs/flagships.md` | This document. |

## API and document shape

```js
import {flagships, FLAGSHIP_IDS, FLAGSHIP_ORDER, flagshipStation, interactive, resolveInteractive} from './lib/flagships.mjs';
const episodes = flagships(rigIds); // rigIds = the six base IDs from data/real-rigs/selection.json, in order
```

`flagships(ids)` requires **six distinct rig base IDs** (throws `flagships needs six distinct rig base IDs` otherwise) and returns **nine normalised network episode documents** — the output of `episode()` from `lib/network.mjs`, safe to `JSON.stringify`, save with `episode.save` and render with `server/render.mjs`. The order is fixed and exported as `FLAGSHIP_ORDER` and `FLAGSHIP_IDS`:

| # | ID | Title | Kind | Role |
| --- | --- | --- | --- | --- |
| 1 | `flagships-dishwasher-incident` | The Dishwasher Incident | comedy | Production A, standalone sitcom |
| 2 | `flagships-behind-kitchen-door` | Behind the Kitchen Door | documentary | Production B, standalone investigation |
| 3 | `flagships-after-hours` | After Hours at the Gilded Spoon | talk | Production C, standalone talk show |
| 4 | `flagships-signal-news` | Signal News at Seven | news | Production D, standalone fictional bulletin |
| 5 | `flagships-interactive` | The Missing Topper | comedy | Production E entry + default branch (hold) |
| 6 | `flagships-interactive-open` | The Missing Topper: Open the Kitchen | comedy | E key-decision branch (replaces 1:00–2:00) |
| 7 | `flagships-interactive-nana` | The Missing Topper: Ask Nana | comedy | E key-decision branch (replaces 1:00–2:00) |
| 8 | `flagships-interactive-ending-gideon` | The Missing Topper: Gideon’s Toast | comedy | E toast replacement + default stinger (local 0:00–1:00) |
| 9 | `flagships-interactive-stinger-nana` | The Missing Topper: Nana’s Slice | comedy | E last-slice replacement (local 0:00–0:20) |

`flagshipStation(now)` returns station `{id:'gilded-spoon-tv', number:'82', name:'Gilded Spoon TV', logo:'GS', accent:'#f0b24a', enabled:true, start:now, playlist:[A,B,C,D,entry]}`. It never touches station 81 or the Dizzy Clam shows. `interactive` is the Production E manifest (below); `resolveInteractive(manifest, winners)` returns the playback segments for a set of winning option IDs.

Every episode shares the same fixed eight-actor cast order (so `line.speaker` indices are portable), carries `stage` scenes, `lines`, `motions`, `cues`, `markers` and, when library content is used, `resources` pins. All nine documents are fixed points of `episode()`: re-validating a clone returns an equal document.

## Cast and real-rig wardrobe

`ids` are passed in the order published in `data/real-rigs/selection.json`:

| Actor id | Character | Role in the flagships | Rig base | Wardrobe / accessory config |
| --- | --- | --- | --- | --- |
| `marnie` | Marnie Bell | Owner & master of ceremonies | `ids[0]` (`rigchar_001_average_workwear`) | none (plain base) |
| `milo` | Milo Calloway | Server | `ids[1]` (`rigchar_002_athletic_tailored`) | `clothing.outfit = outfit_exp_apron_work_outfit_athletic` |
| `verity` | Verity Vane | Signal News reporter / anchor | `ids[2]` (`rigchar_003_plussize_academic`) | none |
| `nana` | Nana Saffron | Regular guest | `ids[3]` (`rigchar_2001_tall_robot_service_butler`) | `accessories.neck_acc = beaded_wooden_necklace_neck_acc` |
| `gull` | Gideon Gull | Harbor regular | `ids[4]` (`rigchar_2103_stocky_monster_bog_witch`) | none |
| `crumb` | Lachlan Crumb | Health inspector | `ids[5]` (`rigchar_2202_petite_alien_cyclops`) | none |
| `priya` | Priya Nair | Wedding planner at The Gilded Spoon | `ids[0]` (reused) | `clothing.outfit = outfit_canvas_overalls_average` |
| `theo` | Theo Park | Dishwasher technician & groom | `ids[1]` (reused) | none (plain base; differs from Milo’s apron) |

The two new venue characters reuse Marnie’s and Milo’s bases with different wardrobe: Priya wears the canvas overalls and Theo wears the plain tailored base without Milo’s apron. These are exactly the published starter `character` records (`priya`, `theo`, `marnie`, `milo`, `verity`, `nana`, `gull`, `crumb`). Every clothing/accessory ID was checked against the local `real-rigs/data/catalog.json` and its `.webp` file; tests reject unsupported wardrobe and the real-rig export preflight (`prepareRenderCast` in `server/rig-assets.mjs`) renders every episode without a “Missing clothing/accessory” failure.

## Production A — The Dishwasher Incident (comedy, 6:26, 108 lines, 87 spoken, 3,624 dialogue chars)

Logline: Priya and Theo’s wedding reception at The Gilded Spoon. Marnie’s rule is simple — nobody starts the new commercial dishwasher, “Marguerite”, before the cake is served. Nana thinks the machine is a cupboard, gives it a carton of milk and a bottle of “Extra Bubbles”, and Theo presses Start. Suds take the banquet hall; the wedding moves to the pavement outside the Dizzy Clam on Pier 9.

| Scene | Location / light | Beats |
| --- | --- | --- |
| `cold` 0:00–0:46 | banquet / dusk | All eight characters, cake table, chandeliers; a hum under the floor; Verity arrives live; **title bumper**. |
| `rules` 0:46–1:45 | kitchen / day | Marnie enters, Crumb enters; rule one; milk is “for the chowder”; four-minute rinse boast. |
| `start` 1:45–2:42 | kitchen / day | Nana enters, loads the carton (`path` from pass to porthole) and soap; Theo starts Marguerite; the pass door bulges; the four run for the banquet (timed exits). |
| `showtime` 2:42–3:40 | banquet / dusk | Verity and Nana arrive late; foam under the door; “I pressed Start.”; ensemble suds tableau (8 simultaneous clips); Marnie to sponsor. |
| `spot` 3:40–4:07 | park / day | Fictional **Gilded Spoon Catering** commercial with Milo, Priya, Nana, Gideon, tray, bouquet, bench. |
| `fix` 4:07–5:00 | kitchen / day | Theo opens Marguerite, the carton rockets into Milo’s hands (`carton-catch`), Nana hugs Priya (`hug-open`/`hug-pat`), Marnie and Crumb shake on a provisional licence (`handshake-offer`/`handshake-shake`), the crew exits to the street. |
| `street` 5:00–5:54 | street / dusk | `location` cue “PIER 9”; queue jokes; **offline choreography** `pass-cup` between Milo and Nana (the cup moves from Milo’s hand to Nana’s as an owned prop); toast; all eight cheer; Crumb’s provisional sign-off. |
| `tag` 5:54–6:26 | kitchen / day | New label “NO SOAP”; provisional licence condition; **audience decision prompt** “WHAT SHOULD AIR NEXT?”; two credit rolls; station ident. |

Required A elements and where they live:
- **Locations (4):** banquet, kitchen, street, park. **Eight visible characters** in `cold`, `showtime`, `street`.
- **Simultaneous performances:** 49 lines map two or more actors; ensemble beats map up to eight.
- **Entrances/exits:** e.g. Verity and Crumb walk-ins in `cold`/`rules`, Nana and Verity arrivals in `showtime`, and timed exits in `start` and `fix` (`placement.start/end` + `path`).
- **Object manipulation:** fridge, milk carton (path into porthole, launch into Milo’s hands), cake, tray (owned by Milo), clipboard (owned by Crumb), pot `old-bessie`, bowl, ladle, choreographed cup.
- **New reusable prop:** `marguerite` (`kind:'dishwasher'`, label `MARGUERITE`, later `NO SOAP`), a dressed copy of the published `dishwasher@1.0.0` design. The milk carton design (`milk-carton@1.0.0`) is introduced as a loadable/launchable prop.
- **New reusable animations (defined in `episode.motions`, no external pin):** `suds-shake` (looping suds shake-off, 1.4 s, 8 keys) and `carton-catch` (scoop and catch, 2 s, 7 keys). Both pass `normalizeMotion`; `suds-shake` is performed by 2–3 actors in the burst tableau and `carton-catch` by Milo.
- **Coordinated multi-character interactions:** Marnie/Crumb handshake pair, Nana/Priya hug pair, and an **offline `choreograph(raw, {recipe:'pass-cup', ...})`** result embedded at the “Nana, your chowder” line (motions `dance-103-1/2`, owned cup hand-off).
- **Camera:** explicit `focus` + `zoom` (singles 1.5–1.6, two-shots 1.36–1.42, wides 1.0–1.06, prop inserts up to 1.6 on Marguerite/cake/milk), plus generated `dance-*` wide line from the choreography result.
- **Commercial:** `spot` with bumper “GILDED SPOON CATERING” and explainer fine print.
- **Graphics:** opening bumper `THE DISHWASHER INCIDENT`, commercial bumper + explainer, location `PIER 9`, explainer `WHAT SHOULD AIR NEXT?`, two `credits`, closing bumper `GILDED SPOON TV`.
- **Audience prompt + persistent consequence:** the explainer at 6:10–6:15 asks “The suds files, or the story behind the kitchen door? Vote on Watch.” (a graphic only — open a real poll in Audience; see the runbook). The consequence is stated and staged: provisional licence, “Nobody starts Marguerite before cake”, “no milk where the soap lives”, and the `NO SOAP` label on Marguerite, which B, C, D and E all treat as canon.
- **Pins (42):** 25 starter motions (incl. interaction/hug/handshake clips), scenes `gilded-banquet`/`gilded-kitchen`, and props `round-table`, `wedding-cake`, `flower-bouquet`, `balloon-bundle`, `fridge`, `dishwasher`, `pickup-counter`, `milk-carton`, `inspection-clipboard`, `serving-tray`, `park-bench`, `old-bessie`, `serving-bowl`, `silver-ladle`, `house-cup`.

## Production B — Behind the Kitchen Door (documentary, 3:07, 46 lines, 32 spoken, 1,568 chars)

A Field Notes investigation with a deliberately different visual identity and pace: serif documentary masthead, night kitchen, dusk library, reconstruction chips, slower beats with prop inserts, seated interviews, location cards, a chart and an explainer.

| Scene | Location / light | Beats |
| --- | --- | --- |
| `open` 0:00–0:19 | kitchen / night | Bumper `FIELD NOTES`, location `THE GILDED SPOON`, Marguerite under `NO SOAP`, milk carton on the pass counter. |
| `milk` 0:19–0:56 | kitchen / night | `RECONSTRUCTION` 7:42 pm: Nana, Milo, Theo re-enact the loading (carton path); Verity narrates; exit beat; `EXHIBIT B` lower third. |
| `priya` 0:56–1:23 | library / dusk | Seated interview: Verity and Priya in chairs, lamp, `sit-down` then folded-leg `seated-*` clips; `speaker-close` applied via library retrieval; lower third `PRIYA NAIR`. |
| `floor` 1:23–1:52 | banquet / night | `RECONSTRUCTION` 7:51 pm: Crumb, Marnie, Gideon, Milo, cake insert, suds tableau. |
| `board` 1:52–2:12 | library / night | Chart `GUESTS WHO STAYED FOR CAKE` 94% + explainer `WHAT ACTUALLY HAPPENED`; `quiet-listen` applied to Crumb through `applyItem`. |
| `witnesses` 2:12–2:39 | street / dusk | Location `PIER 9`; Nana and Gideon interviewed beside the milk carton; timed exits. |
| `close` 2:39–3:07 | kitchen / night | Sign-off, two credit rolls, ident. |

**Actual library retrieval.** B is built to demonstrate the published starter collection at `1.0.0`:
- `applyItem` (the same pure transformation the `/api/tv/apply` endpoint uses) is called for `quiet-listen` (added to `motions`, assigned to Crumb, pin added) and `speaker-close` (sets `shot:'auto'`, `zoom:2.25`, `focus:[]`, pin added). Tests compare the resulting clip and camera fields against published rows.
- `starterProp` copies published prop records and pins them: `fridge`, `dishwasher`, `pickup-counter`, `milk-carton`, `guest-chair`, `reading-lamp`, `round-table`, `wedding-cake`, `inspection-clipboard`, `flower-bouquet`, `balloon-bundle`, `park-bench`.
- `cutStarter` / `pinCast` use `gilded-kitchen`, `gilded-banquet`, `reading-room` and all eight `character` records (rig configs checked equal; roles are episode credits).
- **Reused from A with explicit pins:** `dishwasher`, `milk-carton`, `wedding-cake`, `inspection-clipboard`, `pickup-counter`, `flower-bouquet`, `balloon-bundle`, plus the shared motions `hand-on-heart`, `take-floor`, `not-me`, `skeptic`, `startle-guard`, `face-palm`.
- `library-drafts.json` (from `harvest`) shows the cross-production reuse: 8 characters shared by all productions, 26 shared motion designs, 20 shared prop designs, 1 shared graphics package.
- **Pins (34).** Provenance stays truthful: every pin is a published starter item, and tests reject any pin whose motion is not performed, prop is not staged with the starter label/colour, scene is not staged, camera recipe is not used on a line, or character record differs. A’s own new motifs (`suds-shake`, `1 YEAR` cake variant, Gilded Spoon graphics) are **not** pinned in B because they are not published library items; B stays fiction and labels itself “A fictional investigation”.

## Production C — After Hours at the Gilded Spoon (talk, 3:04, 47 lines, 38 spoken, 1,785 chars)

Live from the Gilded Spoon banquet hall: host Marnie at the desk with a microphone, floor manager Milo with tray, three seated guests (Verity, Theo, Nana) on guest chairs, and a three-person audience pit (Gideon, Crumb, Priya) at the front edge.

| Scene | Location / light | Beats |
| --- | --- | --- |
| `open` 0:00–0:52 | banquet / dusk | Bumper + ident, opening monologue, all eight on floor, guests lower into chairs (`sit-down`), three guest introductions with lower thirds, audience laughter. |
| `guests` 0:52–1:39 | banquet / dusk | Banter with each guest, audience members Gideon and Crumb speak up, Priya reacts, overlapping listener clips. |
| `segment` 1:39–2:18 | kitchen / night | Recurring segment **The Tasting Spoon**: Old Bessie’s chowder, cloche lift, Nana’s verdict (“Needs pepper. And a second spoonful.”), Milo exits with the tray. |
| `poll` 2:18–3:04 | banquet / dusk | **Live audience poll**: `countdown` cue “LIVE POLL: MARGUERITE” at 2:24–2:36.5 (“Second chance or hand wash only? Vote now!”), audience hand-raise beat, Nana and Priya campaign, `chart` result 68% at 2:36.5, good nights, credits, station bumper. |

Notes:
- Custom `seated-rest`, `seated-explain`, `seated-laugh`, `seated-wave` clips keep the folded-leg pose of `sit-down` while acting; the starter `seated-idle/talk` clips do not bend the knees, so switching to them would stand a seated actor up. Every line in a seated scene restates the seated clip for each of the three guests (tested).
- Pins (22): 8 motions, scene copies `gilded-banquet` (dusk) and `gilded-kitchen` (night), props `pickup-counter`, `open-mic`, `guest-chair`, `serving-tray`, `balloon-bundle`, `flower-bouquet`, `inspection-clipboard`, `old-bessie`, `serving-bowl`, `silver-ladle`, `milk-carton`.

## Production D — Signal News at Seven (news, 2:21, 32 lines, 28 spoken, 1,458 chars)

A fictional local bulletin from the Signal News studio, clearly labelled at every level: `editorial.mode: fiction`, masthead “NEWS / FICTION · SYNTHETIC”, bumper “Fictional bulletin”, ticker title `FICTIONAL BULLETIN`, credit “Fictional bulletin”.

| Scene | Location / light | Beats |
| --- | --- | --- |
| `desk` 0:00–0:32 | studio / night | Anchor Verity at the news desk (counter + desk phone); bumper, ticker, anchor lower third, explainer `STORY SO FAR`; headlines on the Gilded Spoon licence, 94% cake stat and house rule. |
| `live` 0:32–1:03 | street / dusk | Remote correspondent Milo outside The Gilded Spoon with witnesses Nana and Gideon and the milk carton; `location` card, `MILO CALLOWAY` lower third, `coming-up` promo for Field Notes, timed witness exits. |
| `interview` 1:03–1:31 | studio / night | Anchor interviews Priya and Theo; lower third, `chart` 94% “GUESTS WHO STAYED FOR CAKE”, food-truck line. |
| `kitchenD` 1:31–1:53 | kitchen / night | Remote inside the kitchen with Marnie and Crumb beside Marguerite (“NO SOAP”), counter, carton, clipboard; `location` card, explainer `THE NEW HOUSE RULE`. |
| `wrap` 1:53–2:21 | studio / night | `weather` cue (17 °C, “Light foam advisory”), `coming-up` for Field Notes, explainer promo for After Hours, sign-off, credits, station bumper. |

Map/explanatory coverage uses the 13 available cue templates: `location` (two remote datelines), `explainer` (story map in words: “Cake at nine, suds at 7:51, street party by eight.” and the new rule), `chart` (94%) and `weather`. There is no dedicated map-drawing cue type in `public/core/tv-cues.mjs`; adding one would be a core change and is not done here. Pins (10): 4 motions and props `pickup-counter`, `desk-phone`, `milk-carton`, `balloon-bundle`, `dishwasher`, `inspection-clipboard`.

## Production E — The Missing Topper (interactive, 3:00 per path)

One year after A, Priya and Theo renew their vows at The Gilded Spoon. The cake has no gilded spoon topper. The audience votes three times. The entry episode is the complete default cut and every branch/ending/stinger is also a complete standard episode, so everything saves and renders before any branching server exists.

### Manifest shape (`interactive`, exported from `lib/flagships.mjs` and written to `interactive-manifest.json`)

```jsonc
{
  "version": 1,
  "id": "flagships-interactive",
  "entryEpisodeId": "flagships-interactive",
  "title": "The Gilded Spoon: The Missing Topper",
  "kind": "comedy",
  "editorial": "fiction",
  "totalDuration": 180,                 // seconds on the entry timeline (0:00–3:00)
  "defaultBranch": "hold",              // branch id when no vote passes
  "defaultOptions": {"topper": "hold", "toast": "priya", "last-slice": "crumb"},
  "timing": {
    "units": "seconds on the entry episode timeline",
    "episodes": { "flagships-interactive": {"offset": 0, "duration": 180, "entryRange": [0, 180]}, "...": {} },
    "rule": "localTime = entryTime − offset; resolveAt switches to option.episodeId at local option.resumeAt"
  },
  "decisions": [{
    "id": "topper", "key": true,
    "prompt": "The cake has no topper. What should Marnie do?",
    "start": 48, "end": 60, "winWindow": {"start": 48, "end": 60}, "resolveAt": 60,
    "defaultOption": "hold",
    "marker": "Your call • The missing topper (vote 0:48–1:00)", "markerAt": 48,
    "cue": {"type": "countdown", "title": "YOUR CALL: THE MISSING TOPPER",
            "detail": "Hold the doors • Open the kitchen • Ask Nana", "start": 48, "duration": 12},
    "options": [
      {"id": "hold", "label": "Hold the doors", "default": true, "effect": "continue",
       "episodeId": "flagships-interactive", "resumeAt": 60, "summary": "..."},
      {"id": "open", "label": "Open the kitchen", "default": false, "effect": "replace",
       "episodeId": "flagships-interactive-open", "resumeAt": 60, "summary": "..."},
      {"id": "nana", "label": "Ask Nana", "default": false, "effect": "replace",
       "episodeId": "flagships-interactive-nana", "resumeAt": 60, "summary": "..."}
    ],
    "branches": [
      {"id": "open", "optionId": "open", "episodeId": "flagships-interactive-open", "divergesAt": 60, "reconvergesAt": 120},
      {"id": "nana", "optionId": "nana", "episodeId": "flagships-interactive-nana", "divergesAt": 60, "reconvergesAt": 120}
    ],
    "branchEpisodeIds": ["flagships-interactive-open", "flagships-interactive-nana"]
  }],
  "episodes": {
    "flagships-interactive": {"role": "entry", "optionId": "hold", "offset": 0, "duration": 180, "replaces": null},
    "flagships-interactive-open": {"role": "branch", "optionId": "open", "offset": 0, "duration": 180, "replaces": {"from": 60, "to": 120}},
    "flagships-interactive-nana": {"role": "branch", "optionId": "nana", "offset": 0, "duration": 180, "replaces": {"from": 60, "to": 120}},
    "flagships-interactive-ending-gideon": {"role": "ending", "optionId": "gideon", "offset": 120, "duration": 60, "replaces": {"from": 120, "to": 180}},
    "flagships-interactive-stinger-nana": {"role": "stinger", "optionId": "nana", "offset": 160, "duration": 20, "replaces": {"from": 160, "to": 180}}
  },
  "examples": [{"id": "default", "winners": {}, "playback": {"choices": {}, "segments": [], "duration": 180}}]
}
```

Three prepared audience choices, in chronological order:

| Decision | Key? | Win window (entry time) | Resolve | Options → episode (local resume) |
| --- | --- | --- | --- | --- |
| `topper` — “The cake has no topper. What should Marnie do?” | yes | 0:48–1:00 | 1:00 | `hold` (default) → entry continues; `open` → `…-open` @1:00; `nana` → `…-nana` @1:00 |
| `toast` — “Who gives the toast?” | no | 1:48–2:00 | 2:00 | `priya` (default) → current episode continues @2:00; `gideon` → `…-ending-gideon` @0:00 |
| `last-slice` — “One slice left. Who gets it?” | no | 2:22–2:32 | 2:40 | `crumb` (default) → current episode continues @2:40; `nana` → `…-stinger-nana` @0:00 |

Aligned timeline used by `resolveInteractive`:

```
entry / open / nana   [0:00──Act 1 (shared, 8 chars)──1:00][1:00──branch act (unique)──1:48][bridge vote 1:48–2:00][ending Priya 2:00–2:40][Crumb stinger 2:40–3:00]
open                  replaces 1:00–2:40? No: replaces 1:00–2:00 only (night kitchen); rejoins at 2:00
nana                  replaces 1:00–2:00 only (bouquet confession); rejoins at 2:00
ending-gideon         offset 120: [0:00──Gideon toast──0:22][vote 0:22–0:32][0:32–0:40][Crumb stinger 0:40–1:00 = entry 2:40–3:00]
stinger-nana          offset 160: [0:00──Nana slice──0:08][credits 0:08–0:20 = entry 2:40–3:00]
```

Server algorithm (implemented by `resolveInteractive(manifest, winners)`):
1. Keep `current = entry`, `offset = 0`, `localPos = 0`. `winners` is `{decisionId: optionId}`; missing IDs use `defaultOption`.
2. For each decision by `resolveAt`: play `current` to `resolveAt − offset`. If the winning option has `effect: 'replace'`, switch to `option.episodeId` at local time `option.resumeAt`; the new offset is `resolveAt − option.resumeAt`. `effect: 'continue'` keeps the current episode running.
3. Finish the current episode at `totalDuration − offset`; adjacent pieces of the same episode merge into one segment.

`interactive.examples` are produced by this function (default: one segment `[entry 0–180]`; `open + gideon + nana`: entry 0–60 → open 60–120 → ending-gideon 0–40 → stinger-nana 0–20; `nana`: entry 0–60 → nana 60–180). All 12 option combinations total exactly 180 s (tested).

How the interactive episode is wired:
- **Cue and marker metadata:** each decision has a `countdown` cue starting exactly at `winWindow.start` with duration `winWindow.end − start`, title, detail and option labels, plus a marker `"Your call • …"` at the same time. The entry and both branches carry all three countdown cues (48–60, 108–120, 142–152) and markers; `ending-gideon` carries the last-slice countdown locally at 0:22–0:32 with its marker and starts at entry offset 120; `stinger-nana` carries the credits cue.
- **Story changes per branch:** hold → Milo finds the gilded spoon in the bouquet; open → the night kitchen improvises a topper from the silver ladle, a lemon and a disused Marguerite (`UNPLUGGED` label); nana → Nana confesses she hid the topper in the bouquet so everyone would slow down and look at each other; Gideon’s toast replaces Priya’s; Nana’s slice replaces Crumb’s.
- **Separability:** Act 1 (0:00–1:00), the toast bridge (1:48–2:00), Priya’s ending from 2:00 and Crumb’s stinger from 2:40 are byte-identical across entry/open/nana where they overlap; the branch-unique windows 1:00–1:48 share zero spoken lines across branches; Gideon’s 0:00–0:22 shares zero lines with Priya’s 2:00–2:22; Nana’s stinger shares zero lines with Crumb’s stinger. Tests assert all of this and that losing branches never appear in resolved playback.
- **Reusable pieces:** custom `gasp` clip, `gilded-banquet`/`gilded-kitchen` scenes, `round-table`, `flower-bouquet`, `balloon-bundle`, `serving-tray`, `inspection-clipboard`, `silver-ladle`, `pickup-counter`, `dishwasher` and 12 starter motions. The cake carries a custom `1 YEAR` label (not pinned to `wedding-cake`, whose starter label is `JUST MARRIED`).

## Resource pins and library provenance

Pins are attached by construction, never by hand:
- `Show.starterProp(id, starterId, …)` copies the published prop `data` (kind, colour, label, scale unless overridden) and calls `pin(starterId)`.
- `Show.starterMotion(id)` copies a published motion clip into `episode.motions`, pins it, and returns the clip id.
- `Show.cutStarter` copies the published scene name/location/lighting (lighting may be overridden for night scenes) and pins it.
- `Show.retrieve(lineIndex, itemId, options)` calls `lib/apply-item.mjs` `applyItem` on a draft episode and adopts its lines, motions, stage and pins — the same pure transformation used by `/api/tv/apply` (used for `quiet-listen` and `speaker-close` in B).
- `Show.pinCast()` pins each `character` record whose published name and rig configuration match the actor (B only). With the `selection.json` order all eight match; if a caller passes other rig IDs, the episodes still compile but no character pin is claimed.
- Generated gestures (`g-point`, `g-shrug`, `g-celebrate`, `g-nod`, `g-bow`, plus `suds-shake`, `carton-catch`, `gasp` and `seated-*`) are episode-local clips and are never pinned.

`tests/flagships.test.mjs` opens a real seeded SQLite library (`createLibrary` in a temp directory) and resolves every one of the **60 unique** `{id, version:'1.0.0'}` pins (A 42, B 34, C 22, D 10, E 10–24 per variant) to a `published` row; it also audits each pin’s use in its episode. `produce-flagships.mjs` runs `harvest(episodes)` and writes `library-drafts.json` (drafts, not publications): 8 characters (all shared), 43 motion designs (26 shared), 62 prop designs (20 shared), 7 graphics packages. Publish reviewed drafts through `POST /api/tv/library` if you want to pin A’s new `MARGUERITE` dishwasher design, `1 YEAR` cake or custom clips in future productions; they are not pinned today because they are not published starter items.

## Audience and continuation runbook (fiction)

1. Install offline: `ASSETRIZZ_ROOT=<real-rigs> node scripts/produce-flagships.mjs --install http://127.0.0.1:<port>` (agent token via `TV_AGENT_TOKEN`). The script refuses if any flagship episode already exists, if station 82 is taken, or if another station already lists a flagship ID. It sends a preview then a commit with 9 `episode.save` operations and one `station.save` for channel 82 “Gilded Spoon TV”, playlist A, B, C, D, entry.
2. Production A: on the airing station open Audience around 6:05. The explainer “WHAT SHOULD AIR NEXT?” is on screen from 6:10 to 6:15 (it is followed immediately by credits at 6:15); open a 25–30-second poll around 6:10 offering **Behind the Kitchen Door** vs **The Dishwasher Incident** (or **After Hours**). The graphic alone does not open a poll and no outcome is assumed by installation.
3. Production C: the live poll graphic runs 2:24–2:36.5 with the results `chart` (68%) from 2:36.5 to 2:41.3. For a real audience vote, open an Audience poll around 2:24 with two episode options and a ~12–15 s window; the on-screen 68% is staged fiction until wired.
4. Production E: a branching server polls during each `winWindow` and calls `resolveInteractive(interactive, winners)` at `resolveAt`. With no votes, the default path (hold → Priya → Crumb) is the entry episode unchanged.
5. Universe/continuity proposals (Control room → Universe; all fiction): for `flagships-dishwasher-incident` propose “Marguerite flooded the Gilded Spoon kitchen and stays on probation: no soap, no milk, no rinse before cake” with witnesses Marnie Bell, Priya Nair, Lachlan Crumb and Nana Saffron; for `flagships-behind-kitchen-door` propose “The after-hours reconstruction confirmed milk, soap and a turbo rinse caused the suds” with Verity Vane and Priya Nair. For E, only publish the winning branch event after playback (hold: “Milo found the gilded spoon in the bouquet”; open: “Theo and Milo crowned the cake with a silver ladle”; nana: “Nana hid the topper in the bouquet”). Losing branch proposals stay pending/skipped, mirroring `docs/dizzy.md`.

## Producing and verifying

```powershell
$env:ASSETRIZZ_ROOT = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\real-rigs'  # any real-rigs root
$env:TMPDIR = (Resolve-Path data\tmp).Path
npm ci --include=optional
node --test tests/flagships.test.mjs
npm test
node scripts/produce-flagships.mjs --out data/flagships            # SRT, storyboards, frame PNGs, manifests
node scripts/produce-flagships.mjs --out data/flagships --render --fps 24   # + MP4s and render manifests

# Wave 2 profile (opt-in; legacy defaults and tests above are unchanged)
node scripts/produce-flagships.mjs --out data/flagships-wave2 --profile wave2
node scripts/render-flagships-parallel.mjs --fps 12 --concurrency 2 --out data/flagships-wave2
node scripts/verify-flagships.mjs data/flagships-wave2 cache/flagships-wave2/media-verify.json
node scripts/measure-static-holds.mjs data/flagships-wave2 --out cache/flagships-wave2/static-holds-after.json
```

Artifacts written under `--out` (git-ignored): `operations.json`, `flagships.json`, `interactive-manifest.json`, `library-drafts.json`, `AssetRizz-LICENSE.txt`, and per episode `<id>.srt`, `<id>.png` contact sheet, `<id>-frame.png`, plus `<id>.mp4` / `<id>.manifest.json` with `--render`. `--render` is intentionally not run here for the full six-minute sitcom; the coordinator can run it (or `TV_VERIFY_EXPORT=1 npm test` for the existing rig/media tests).

## QA, reading speed and honest visual review

- **Reading speed:** auto duration = `max(2, ceil((chars / 12.8 + 0.2 + hold) * 2) / 2)` seconds. Measured maximum across all nine episodes: **12.33 chars/sec** (test limit 14.2, product target ≤ ~15). Silent lines carry physical comedy, establishing shots, voting windows and credits.
- **Duplicate lines:** tests normalise and reject duplicates inside every episode and across A–D; interactive branch-unique windows and ending windows share no lines across variants, while aligned shared windows are intentionally identical.
- **Staging/targets:** tests verify that every speaker, focus target and performer is on stage for each line, all cues end inside the episode and non-scoreboard cues never overlap. Cue/marker/line/placement times were tuned by a builder-time check (`Show.#targets`, `align`, `padTo`).
- **Visual review:** contact sheets (`data/flagships/*.png`) and 1280×720 stills were rendered with real AssetRizz rigs and inspected. Confirmed: eight real rigs readable in wide frames; kitchen/banquet/street/park/library/studio sets distinct; the `MARGUERITE` / `NO SOAP` / `KEEP CLOSED` / `1 YEAR` / `SOUP` labels legible in prop inserts and wide shots; `handshake-offer`/`handshake-shake`, the choreographed cup pass (Milo → Nana), hand-raise poll, suds tableau and exit runs read clearly; title, commercial, prompt, weather, chart, ticker, location, explainer, credits and bumper cues render without clipping.
- **Known visual limitations (fixed or accepted):**
  - In two-row staging, front-row actors were lowered to y≈700 (banquet) so their heads no longer float above the caption bar in back-row close-ups. Front-row close-ups use zoom ≈1.30–1.36 instead of 1.55 so standing back-row faces stay below the top masthead; corner actors (Nana/Verity in A showtime, Priya/Crumb in A street) consequently get wider, off-centre singles. A’s cold open uses the same trick.
  - Seated starter clips (`seated-idle`, `seated-talk`) do not fold the knees while the `sit-down` clip does, so C and B use custom folded-leg `seated-*` clips; Nana’s `sit-down` leg pose is wide and reads as a relaxed slouch.
  - A few background/foreground overlaps remain in dense eight-character wides (e.g. a foreground guest’s head near the caption plate); labels are short because the scenery fonts clip longer strings; Marguerite’s label sits near her base and is hidden by the caption bar in wide group shots.
  - The `street` backdrop is literally the Dizzy Clam storefront, so the fiction places The Gilded Spoon next door/upstairs on Pier 9; location cues read “Pier 9 • outside the Dizzy Clam & The Gilded Spoon”. D’s “map” is text-based (`location` + `explainer` + `chart`); no map-drawing cue exists in the core 13 templates.
  - `ending-gideon` (1:00) and `stinger-nana` (0:20) are short standalone tag episodes; they only make full sense as branch target episodes, though both validate and render alone. Branch episodes duplicate the shared prefix (0:00–1:00 and the aligned ending/stinger) so each stays playable without a branching server.
  - No MP4/audio export was run in this worktree; stills and contact sheets cover picture only, motion timing is untested in video playback. The on-screen polls/prompts are graphics, not wired to `/api/audience`.

## Integration and live-server evidence (coordinator, 2026-12-22)

- **Automated tests:** `tests/flagships.test.mjs` passes 12/12 with `ASSETRIZZ_ROOT`; the integrated
  repository suite passes **240 tests** (including branching, forge, Studio UX and performance).
- **Fresh-server install:** `node scripts/accept-flagships-install.mjs` boots a disposable server,
  runs `produce-flagships.mjs --install`, and verifies station 82 *Gilded Spoon TV* with playlist
  A ? B ? C ? D ? interactive, nine saved episodes with non-empty resource pins, viewer visibility,
  guide XML containing the channel and sitcom, and refusal of a second install.
- **Interactive Production E on a real server:** `node scripts/demo-flagship-interactive.mjs`
  installs the nine flagship documents plus a `flagships-interactive-hold` copy (used only as the
  "Hold the doors" branch), attaches the key `topper` decision at entry time 0:48 with
  `openSeconds: 12` and three aligned options (`hold`, `open`, `nana`, each `offset: 60`), and
  puts channel 82 on air 47 seconds into the entry episode. Results from the passing run:
  - the scheduled poll opened automatically **0.98 s later** (no `/arm` call; entry offset 0:48);
  - three fresh viewer cookies voted **open 2, nana 1, hold 0**; after 12 s the poll auto-closed
    with winner/effective `open`, basis `votes`;
  - the branch window was `flagships-interactive-open` with `offsetMs: 60000`, window length
    **120 s** (episode local 1:00?3:00);
  - at branch start + 1 s, `schedule()` returned episode `flagships-interactive-open` with local
    time **61 s**; no sample during the window returned the losing `nana` or `hold` branches;
  - 1 s after the window ended, playback resumed on `flagships-dishwasher-incident` at the exact
    parent slot start (`station.start + 180000 ms`), with no time swallowed;
  - canon: only the winning branch's proposed event published (`open: published`,
    `nana: proposed`, `hold: proposed`); witness knowledge for Marnie Bell contained the winner
    and neither loser;
  - guide XML contained both the winning branch title and the resumed sitcom;
  - a 672,904-byte frame from the open-kitchen branch was decoded and inspected
    (`cache/flagship-interactive/open-branch-frame.png`).
  The later `toast` and `last-slice` manifest decisions remain prepared in
  `interactive-manifest.json` and `resolveInteractive` (all 12 combinations align to 180 s);
  the single-overlay server currently wires the key three-way `topper` decision. Wiring those two
  later decisions would need sequential overlay chaining beyond this release.
- **Aligned-branch schema extension:** options now accept an optional local `offset` (seconds);
  `schedule()` shifts the returned slot start back by that offset so viewers and HLS read local
  episode time from the divergence point while the wall-clock overlay still ends on time. See
  `docs/branching.md`.
- **Rendering/export:** see the verification table appended after `scripts/verify-flagships.mjs`
  runs; MP4s/manifests live under git-ignored `data/flagships/`.

### Exported MP4 verification ? 12 fps 720p

All nine flagship documents were exported with `scripts/render-flagships-parallel.mjs --fps 12 --concurrency 4`
(shared `server/render.mjs` pipeline, 1280?720 H.264, silent, 4 concurrent processes, total wall time
124.1 s). Artifacts are under git-ignored `data/flagships/` with manifests and
`render-summary-12fps.json`. `node scripts/verify-flagships.mjs data/flagships` independently checked
every file: size, SHA-256, ffprobe H.264 1280?720, exact planned/decoded frame count, 12 fps, a decoded
mid-program RGB frame with non-blank luminance variation, and non-empty SRT cues for spoken episodes.
All 9 passed.

| Episode | Planned duration | Frames | MP4 size | SHA-256 | Decoded luma std |
| --- | ---: | ---: | ---: | --- | ---: |
| `flagships-dishwasher-incident` | 386.0 s | 4632 | 21.5 MB | `5cd23bfad21aae10bca6fe172971dc4670f228c69c5de64277274cd3d8b6ee83` | 79.5 |
| `flagships-behind-kitchen-door` | 187.0 s | 2244 | 6.5 MB | `b0a870fea9aef76cf9fba28a2e001d9e55197bf5851c36dc5d71759d214cf9a4` | 84.4 |
| `flagships-after-hours` | 183.9 s | 2207 | 10.7 MB | `3fd99799b35696194ce13096d4b06476c141d15c6035746a9c2e0da6c26b47a2` | 74.8 |
| `flagships-signal-news` | 141.1 s | 1694 | 4.9 MB | `640c531a889a38bf1f21bd59b0c1fac10f94f4ef7e90bc0113a41756410c0585` | 93.3 |
| `flagships-interactive` | 180.0 s | 2160 | 9.2 MB | `ccc0f1e6359c192bc80baa4821c826fa25dba4f378d70d27e82696b109491842` | 76 |
| `flagships-interactive-open` | 180.0 s | 2160 | 8.9 MB | `85d05525dc71414baeb835fa6ecb0316c50b01da56fa037f890e115e428c4a0c` | 68.6 |
| `flagships-interactive-nana` | 180.0 s | 2160 | 9.2 MB | `2ade884ef1bf464928974d08948c242fdd45d69c1b1d7f5cc1a6452d8440de9d` | 78.3 |
| `flagships-interactive-ending-gideon` | 60.0 s | 720 | 3.3 MB | `e3626255c019b253cba6654f3c6654b6a8931e7ec7dad5233e7d47561bcaad2d` | 81 |
| `flagships-interactive-stinger-nana` | 20.0 s | 240 | 1.0 MB | `68141b8f7265becd630c02b5c9d21fc0930a3829a6a8a178691465a5f3a6ef58` | 75.3 |

Decoded MP4 frames were extracted from each programme and inspected at representative moments
(`cache/flagship-review/`): the A cold open, kitchen carton beat, suds tableau, park commercial and
street queue; B's night reconstruction and seated library interview; C's guest/poll sequence and
countdown; D's desk and remote; E's vote, open-kitchen branch, Nana branch and Gideon ending. Titles,
captions, lower thirds, tickers, charts, countdowns, credits and channel bug render legibly without
clipping. Honest picture limits: upstream rig sleeve textures stretch into long cloth arcs on wide
gestures in several poses; dense eight-person wides overlap foreground guests and the caption bar hides
lower legs/prop bases; some seated guests (C) look theatrical rather than natural. These are visual
quality limitations, not export or validation failures, and motion timing is only reviewed through
sampled decoded frames, not full real-time playback.

- **Video files:** A 21.5 MB (4632 frames, 6:26), B 6.5 MB (2244 frames, 3:07), C 10.7 MB (2207 frames,
  3:04), D 4.9 MB (1694 frames, 2:21), E entry 9.2 MB (2160 frames, 3:00), E-open 8.9 MB, E-nana 9.2 MB,
  E-ending-gideon 3.3 MB (720 frames, 1:00), E-stinger-nana 1.0 MB (240 frames, 0:20).
