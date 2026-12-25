# Conversational scene construction, performance and sound

Status: delivered on branch `studio/conv-scene` (worktree `worktrees/conv-scene`), additive to the shared contract in `docs/conversational-release.md`.

Owned files (all new):

| File | Role |
| --- | --- |
| `lib/conv-scene.mjs` | `buildEpisode(project, options)` plus `blockingForScene`, `planCamera` / `applyCamera`, `applyGraphicsAndTransitions`, location/lighting/kind/look/prop helpers |
| `lib/conv-performance.mjs` | pure `applyPerformance(episode, project, options)` and acting/motion helpers |
| `lib/conv-sound.mjs` | pure `planSound(episode, project)` / `applySound(episode, project)` + keyword → recipe selection |
| `tests/conv-scene.test.mjs` | fast synthetic sci-fi comedy and library mystery builds, pure-helper checks, optional single-frame render |
| `docs/conversation-scene.md` | this document |

Nothing in this bundle imports `conv-writing`, `conv-art`, `conv-qa`, `conv-revise` or server modules. Backdrops are injected by the caller (`options.art` / `options.backdrops`) or carried in `project.creative.sceneDirections[sceneId].backdrop`; when neither is present the scene simply has no `backdrop` and base location scenery renders.

## Input shape

`buildEpisode(project, options = {})` reads `project.creative` and `project.title` / `project.id` (all optional, missing pieces degrade to warnings):

```jsonc
{
  "title": "…",
  "brief": { "raw": "…", "structured": { "genre": "sci-fi comedy", "tone": "witty", "durationSeconds": 45, "artDirection": "science-fiction" } },
  "creative": {
    "concept": { "title": "…", "logline": "…", "genre": "…", "tone": "…" },
    "outline": { "scenes": [ { "id": "…", "title": "…" } ] },
    "characters": [ { "id": "vespa", "name": "Captain Vespa", "role": "Captain", "rig": null, "emotion": "triumphant", "description": "…" } ],
    "visual": { "look": "science-fiction", "palette": ["#0b1630", "#56efdb"], "era": "retro-futurist", "transitions": ["whip", "fade"], "lighting": "neon" },
    "screenplay": {
      "scenes": [ {
        "id": "bridge", "title": "Bridge at Red Alert", "location": "Starship bridge", "lighting": "night", "cast": ["vespa", "gx9"],
        "props": [ { "kind": "sign", "label": "RED ALERT", "x": 1120, "y": 470, "scale": 0.7 } ],
        "lines": [
          { "speaker": "vespa", "text": "Report!", "duration": 4, "action": "points at the console", "gesture": "point", "emotion": "triumphant", "prop": "clipboard" },
          { "speaker": null, "text": "", "duration": 2.5, "silent": true, "action": "A box lands on the table with a thud." }
        ]
      } ]
    },
    "sceneDirections": {
      "bridge": {
        "backdrop": { "version": 1, "width": 1280, "height": 720, "items": [ "…vector art…" ] },
        "location": "studio", "lighting": "night",
        "placements": { "vespa": { "x": 360, "y": 580, "scale": 0.92 } },
        "props": [ { "kind": "pot", "label": "SOUP", "x": 1130, "y": 600, "scale": 0.8 } ],
        "camera": { "format": "comedy", "shots": [ { "line": 0, "shot": "establishing" }, { "line": 2, "shot": "close" }, { "line": 1, "shot": "reaction" } ] },
        "performance": { "energy": 1.1, "actions": { "vespa": "point" }, "emotions": { "vespa": "triumphant" }, "gaze": {}, "listening": {}, "motions": { "gx9": "library-wave" }, "actionBias": ["present"], "intensity": 1 },
        "soundEvents": [ { "type": "louder alarm", "at": 0.4, "label": "Red alert klaxon" }, "door creak", { "recipe": "crowd_applause_small", "line": 1, "offset": 0.6, "gain": 0.8 } ],
        "ambience": "space hum", "transition": { "type": "wipe", "duration": 0.4 },
        "graphics": [ { "type": "location", "line": 1, "offset": 0.2, "duration": 2, "title": "GALLEY", "detail": "Deck 7" } ],
        "lowerThird": { "title": "…", "detail": "…" }
      }
    },
    "resources": { "items": [ { "kind": "prop", "…": "…" }, { "kind": "motion", "data": { "id": "library-wave", "name": "…", "loop": false, "duration": 2, "keys": [ "…" ] } } ], "pins": [ { "id": "asset-one", "version": "1.2.3" } ] },
    "graphics": { "title": "…", "tagline": "…", "lowerThird": { "title": "…", "detail": "…" }, "bumper": { "title": "…", "duration": 2.5 }, "credits": { "title": "THE END", "detail": "…" }, "cues": [ "…" ] },
    "sound": { "music": "mystery", "addJingle": "retro synth jingle", "louder": ["alarm"], "levels": { "alarm": 1.6 }, "ambience": "space hum", "sfxGain": 1, "cues": [ "…" ] }
  }
}
```

Accepted `options` (all optional): `art` (map keyed by scene id, or `(scene, project) => vectorArt | {backdrop}`), `backdrops` (same), `motions` (`{actorId: motionId}` or an array of motion assets), `format`, `cameraOptions`, `sound`, `id`, `title`, `graphics: false`.

`project.creative.sound` is read tolerantly: `enabled:false` mutes everything; `music:false|'off'` removes music; `music:true|'auto'` forces a mood bed; `music:'mystery'|'space'|…` or a recipe id selects a bed; `addJingle` / `jingle` (boolean or phrase/recipe) adds a jingle; `louder:[keys]` multiplies matching sfx ×1.5; `levels:{key:multiplier 0–2}` scales individual keys; `sfxGain` / `musicGain` / `ambienceGain` / `gain` / `master` multiply buses; `cues` / `events` add explicit lanes; `ambience:false` mutes ambience; `ident:false` removes opening/sign-off idents.

## Assembly rules (`lib/conv-scene.mjs`)

1. **Identity** — `id` is a slug of `project.episodeId` / `project.id` / title (`cp-lunar-cafeteria`); scene and actor ids are slugged and de-duplicated. Stage scenes are keyed by the slugged id; sceneDirections and screenplay hints authored under the original id are re-keyed internally so performance, camera and sound still find them.
2. **Kind** — mapped into the only allowed network kinds (`news`, `talk`, `comedy`, `game`, `documentary`): explicit news/game/talk/documentary vocabulary wins, everything else (fiction, comedy, mystery, sci-fi, drama) becomes `comedy` (the story-channel bucket) so no factual claim is implied. `editorial` is always `{mode:'fiction'}`.
3. **Actors** — one stage actor per `creative.characters[]` entry (`id`, `name`, `role` ≤100, optional `rig` normalized permissively to `null` when malformed, baseline `emotion` from the character or role keywords). Missing characters fall back to screenplay speaker names (or a single `Host`, with a warning). `cast`/`rigs` are kept in sync by the network validator's `syncStage`.
4. **Locations & lighting** — `scene.location` / `sceneDirections.location` are resolved to the shared `locations` vocabulary (`lib/scenery-vocabulary.mjs`) by keyword, considering location-ish fields before titles (so "Outside the Library" on "Rainy street" is `street`, and "Cafeteria" no longer matches `cafe`). Lighting resolves to `day|dusk|night`. Unrecognised locations default to `studio`.
5. **Lines** — `speaker` accepts character id, name, cast index, or null. Valid durations (1–30 s) are preserved exactly; missing ones are estimated from word count, out-of-range values clamped with a warning, text trimmed to 240 characters. Empty text or `silent:true` yields a silent line (empty text is only valid when silent). Unknown speakers become narration (`speaker:-1`, `actorId:null`) with a warning. A scene with no lines gets one 2.5 s silent establishing beat. Line order, speaker, text and duration are never otherwise changed by any helper.
6. **Blocking** — `blockingForScene(scene, castIds, existingPlot)` places present actors on jittered marks across the stage (1→centre, 2→435/845, 3→315/640/965, 4/5/6 spread), `y≈580`, scale 0.94→0.78, `flip` for actors right of centre. Present cast = `scene.cast` ∪ speakers ∪ actors named in `sceneDirections.placements`; narration/empty scenes show up to two characters. Same-location continuity reuses the previous scene's marks. Authored placement hints (`x`, `y`, `scale`) override marks.
   - **Entrances**: in scenes after the first, an actor absent from the previous scene walks on from the nearest wing in 1.0 s before their first beat (when their first beat starts late enough and the scene is ≥4.5 s).
   - **Exits**: after an actor's last beat in a non-final scene (and only if they are not needed in the next scene), they walk off toward the nearest wing in 1.1 s. Entrance + exit in the same scene are chained in one path. Path times strictly increase.
7. **Props** — sources: `scene.props`, `sceneDirections.props` (array, single object, or keyed map), `sceneDirections.prop`, and per-line `prop` hints (the line's speaker owns it). Standard kinds are matched by keyword (`cup`, `phone`, `clipboard`, `mic`, `table`, `sign`, `box`, `cake`, `pot`, `plant`, `lamp`, `chair`, …); unknown descriptions become `box`; `{kind:'vector', art}` is validated with `normalizeVectorArt`. Duplicate kind+label entries are collapsed. Portable props attach to a present owner with rig-local offsets (`OWNER_OFFSETS`, e.g. cup at `[62,−150]`, scale 0.42); free-standing props are placed at edge/back spots clear of every actor's face and previous props, and skipped (with a warning) if no clear spot exists. Each scene also receives 1–2 location signature props when the authored list leaves it bare (library: table/lamp/box, kitchen: counter/pot, …). Max 7 props per scene; owner ids always name a present actor. A `table`/`counter` sits behind the actors (`y≈512–520`).
8. **Backdrops** — `resolveBackdrop` tries `options.backdrops`, `options.art` (map or factory), `sceneDirections[id].backdrop`, `scene.backdrop`, `sceneDirections[id].art.backdrop`, validates with `normalizeVectorArt`, and drops invalid art with a warning. No art means no `backdrop` field.
9. **Graphics/transitions/markers/look** — see `applyGraphicsAndTransitions` below.
10. **Validation** — the assembled episode is validated with `lib/network.mjs` `episode()`; a final repair pass (drop optional extras that could be rejected, re-check backdrops/props/acting) runs only if validation throws, then validation is retried.

### Report

`buildEpisode` returns `{episode, report}` with `report = { id, title, kind, actors, scenes, props, backdropCount, duration, lineCount, shotCounts, cues, cueTypes, soundCues, transitions, markers, artDirection, camera:{format, templates, cuts, averageShotLength, safeAreaPassRate, presenterDesk:false, issues}, performance:{motions, actorEmotions, actingLines, directionLines, performancesLines}, sound:{cues, summary, notes}, blocking:{entrances, exits}, targetDuration, warnings }`.

`shotCounts` counts the director's plan by shot type (`establishing`, `wide`, `medium`, `two-shot`, `over-the-shoulder`, `speaker-close-up`, `reaction-close-up`, `insert`, `reaction-cutaway`); authored/override entries are classified from their final framing so they never hide under `manual-override`.

## Performance strategy (`lib/conv-performance.mjs`)

`applyPerformance(episode, project, options)` clones and returns the episode; it only writes `stage.actors[].emotion`, `line.acting`, `line.performances`, `line.direction`, and `episode.motions`. Dialogue fields are untouched. It works on an already validated episode as well as a pre-validation draft.

- **Baselines** — `baselineEmotion(character)` uses an explicit valid `emotion`, otherwise keyword scores over role/personality/description/name (`deadpan`, `nervous`, `shy`, `suspicious`, `impatient`, `triumphant`, `warm`, neutral). `sceneDirections.default.performance.emotion` / `creative.performance.emotion` may override untyped actors.
- **Acting presets** — per spoken line `line.acting = {action, reaction, intensity}` using `lib/acting.mjs` presets. `action` comes from an explicit `gesture` hint, `sceneDirections[id].performance.actions[actorId]`, or text heuristics (greetings→`wave`, exclamations→`surprised`, laughter→`laugh`, thanks/win→`cheer`, worry→`concerned`, doubt/`but`/questions→`skeptical`/`think`, pointing words→`point`, introductions→`present`, flat lines→`deadpan`), then a per-emotion cycle. Consecutive lines by the same actor avoid the same action and the two most recent actions anywhere. `reaction` is chosen from the action's tone (laugh→`laugh`, concerned→`concerned`, …). `intensity` combines text emphasis (exclamation, caps, strong words, questions, ellipses) with `sceneDirections.performance.energy` / `intensity` and explicit `acting.intensity`.
- **Motions** — `ensureMotions` merges up to 64 clips into `episode.motions`: 15 deterministic gesture clips generated with `generateMotion` (`conv-wave`, `conv-point`, `conv-nod`, `conv-skeptical`, `conv-surprised`, `conv-laugh`, `conv-think`, `conv-concerned`, `conv-present`, `conv-cheer`, `conv-deadpan`, `conv-shrug`, `conv-warm`, `conv-suspicious`, `conv-nervous`) plus optional project motion assets from `creative.resources.items` (`kind:'motion'` with `data.keys`) or `options.motions`. A motion is only referenced if it is in `episode.motions`/stock clips.
- **Clips** — the speaker gets `conv-<action>` when the action maps to a gesture and is not the same motion as their previous line (deadpan uses the gesture only ~40 % of the time); otherwise `speaking`. A project motion named in `sceneDirections[id].performance.motions[actorId]` or `options.motions[actorId]` wins. Listeners get a reaction gesture (`laugh`/`surprised`/`cheer`/`wave`/`shrug`) only on clearly theatrical lines and ~42 % of the time, otherwise `idle`, `apose` (deadpan baseline), `auto`, or `walk` while moving on a path.
- **Direction** — `line.direction[actorId]` is a valid `normalizeDirection` object:
  - speaker: `{emotion, gaze:'partner'|'audience', listening:'attentive', footPlant:!moving, amplitude, tempo, handTarget?}`;
  - listeners: `{emotion, gaze:'speaker', listening:<style from emotion/reaction>, footPlant:!moving, amplitude?, tempo?}`;
  - `handTarget` (`{prop, hand:'right', window:[0.18,0.78]}`) is added only when the line's `prop` hint or spoken prop word matches a prop present in the scene and owned by / reachable for that actor.
  - `footPlant` is false while the actor's placement path is active during the line (entrances, exits, walking).
  - `sceneDirections[id].performance.emotions/gaze/listening` override baselines per actor; authored `line.direction` fields win on merge.
- **Silent action beats** — a silent line with `actorId` gives that actor a gesture inferred from the action text (`opens`/`presents`→`present`, `surprised`, `laugh`, `shrug`, `skeptical`, `think`, `concerned`, `cheer`, `wave`, `point`, `nod`) or a rotating fallback; an actor-less silent beat picks a present actor deterministically to react, so the beat reads on camera. `line.actorId`/`speaker` are never changed.

## Camera strategy (`lib/conv-camera` via `lib/camera-director.mjs`)

`planCamera(episode, project, options)` returns `{episode, plan, diagnostics, format, warnings}`; `applyCamera` returns just the episode.

- **Format** — `cameraFormatFor`: explicit `creative.direction.camera`, `visual.camera`, `screenplay.camera`, `camera` or a sceneDirection camera `format`/`strategy` (must be a real `formatProfiles` id), else keyword inference: sitcom→`sitcom`, mystery/noir→`mystery`, news→`news`, documentary→`documentary`, game show→`game-show`, talk/interview show→`interview`, action→`action`, drama→`drama`, default `comedy` (single-camera stage grammar). It never selects `interview`/`late-night` unless authored, and never emits the two-presenter desk format for stage episodes (`report.camera.presenterDesk === false`).
- **Authored hints** — each `sceneDirections[id].camera.shots[]` (or `.lines`) entry is mapped with `line` (scene-relative by default, absolute accepted) and one of `establishing|wide|master|group`, `close|close-up|single|speaker-close-up`, `medium`, `two-shot`, `reaction|reaction-close-up|cutaway`, `insert|prop` (+ `prop`/`focus`), `over-the-shoulder`, `left`, `right`. Hints become `directEpisode` overrides `{shot,focus,zoom}`; invalid/unresolvable hints are ignored. Existing authored `line.focus`/`zoom`/`shot`/`camera` are preserved (`preserve:true`).
- **Coverage** — `directEpisode(ep, {strategy, preserve:true, overrides})` plans establishing/wide/two-shot/singles/reactions/OTS/inserts from stage geometry and timing. Fallback formats (`comedy`, then `drama`) are tried if the chosen profile throws; a final manual pass gives every line a safe speaker/prop/wide framing if the director fails entirely.
- **Framing guarantee** — the test asserts every spoken line either includes its speaker in `focus`, inserts a prop, frames only co-present actors (reaction coverage), or is an explicit wide. Reaction cutaways to a previous speaker are expected grammar from `camera-director` and can occur while another character speaks.

## Graphics, transitions, markers, look (`applyGraphicsAndTransitions`)

- **Cues** come from `lib/graphics-director.mjs` (`planEpisodeGraphics`), driven by `cueCatalog` when `lib/graphics.mjs` exports one. A title card opens the episode (a `bumper` when a full-screen card would swallow a short first line), `location`/`chapter` cards appear only when the place or time changes, each character gets one `lower-third` at a first real line, and credits close. Content cards (`breaking`, `stat`, `quote`, `list`, `message`, ...) need their material in the dialogue. Nothing covers a punchline, an emotional close-up or the speaker's face; one cue per lane; silent films and minimal looks get fewer. `sceneDirections[id].graphics[]` is trusted when authored, and checked against the script when `graphicsSource` is `model`. `graphics:false`, `graphics.enabled:false`, `bumper:false`, `lowerThird:false`, `credits:false` and `sceneCards:false` still work. `planSceneGraphics({ scene, lines, cast, genre, look, sceneIndex, sceneCount, duration, title, hints, catalog })` is the pure per-scene form with scene-relative starts; pass `previousScene`, `visited` and `introduced` (as `planEpisodeGraphics` does) so later scenes get accurate place cards and name straps.
- **Transitions**: first scene only when authored; later scenes take `sceneDirections[id].transition` → `scene.transition` → `visual.transitions` (array cycles by scene, or a preset string: whip/fade/wipe/crossfade/iris/cut) → default cycle `fade`, `wipe`, `crossfade`, `iris`, `whip` with durations 0.35–0.6 s. Only `transitionTypes` from `lib/tv-timeline.mjs` are emitted; `cut` is duration 0.
- **Markers**: one `Scene: <name>` per scene start plus `Closing credits`.
- **Art direction**: `visual.artDirection|look|style`, `creative.artDirection`, `direction.artDirection`, `brief.structured.artDirection` are matched against `artDirectionIds` (`lib/art-direction.mjs`) or keyword-mapped (`science-fiction`, `noir`, `cinematic-drama`, `retro-1990s-tv`, `illustrated-sitcom`, `graphic-novel`, `cartoon`, `minimal-vector`, `detailed-illustrated`, `educational`, `documentary`). No hint → no `artDirection` (legacy renderer).

## Sound strategy (`lib/conv-sound.mjs`)

`planSound(episode, project, options)` → `{cues, summary, warnings, notes}`; `applySound` returns a cloned episode with those `soundCues`; `applySoundWithPlan` returns both. Lanes follow the timeline schema: `{id, kind:'ambience'|'music'|'sfx', label, start, duration, gain(0–2 linear), recipe, loop?, fadeIn?, fadeOut?, pan?, params?, priority?}`; results are re-checked with `normalizeSoundCues` + `validateEpisodeSoundCues`. **No cue ever uses `kind:'voice'`** and every recipe is verified with `getRecipe` (the module self-checks all rules at load time in tests). Ids are `amb-N`, `mus-N`, `sfx-N`, unique and sequential. All lanes satisfy `0 ≤ start < duration`, `start+duration ≤ episode duration`, `0.1 ≤ duration`, `0 ≤ gain ≤ 2`, `fadeIn+fadeOut ≤ duration`. The 100-lane cap drops the lowest-priority cues first.

- **Ambience** — per scene from `sceneDirections[id].ambience` / `.sound.ambience` (keyword or recipe id) or location: `restaurant|cafe→amb_restaurant`, `kitchen→amb_kitchen_room`, `banquet→amb_banquet_hall`, `park→amb_outdoor_park`, `street→amb_outdoor_street`, `library|studio|apartment|classroom→amb_studio_room`; sci-fi/space scene vocabulary or a space concept with a studio backdrop → `station_offair_hum` ("Ship hum", gain 0.38). Contiguous scenes with the same loop are merged into one cue; loops span the scene with fades (`min(0.5, 25 %)`). Non-loop weather hints (e.g. `rain_light`) are fitted to the scene end.
- **Music** — `music:false|'off'` → none. Otherwise a single mood-chosen looped bed (or an explicitly named recipe, or a one-shot sting when the recipe isn't a loop): mystery → `music_mystery_pizzicato` (0.40), space/sci-fi → `music_suspense_pulse` (0.24), news → `music_news_bed`, drama/romance → `music_warm_pad`, jazz/talk → `music_jazz_sting`; comedy/neutral gets no default bed but one `music_comedy_punctuation` sting after the strongest comedic beat. `music:true`/`'auto'` forces the mood bed. The bed is split around awkward-silence windows.
- **Idents & jingle** — opening sting at 0 (`station_comedy_bumper` for comedy, `station_news_stinger` news, `station_game_show_stinger` game, `station_ident` others, `music_suspense_stab` for mystery fiction), unless `ident:false`/duration <3 s. Closing `station_signoff` on the music bus near the end (≥6 s episodes), slid past an awkward-silence window. `sound.addJingle` / `sound.jingle` / raw brief phrases like "add a jingle" / "retro synth jingle" add `commercial_jingle_sting` (retro/synth), `music_fanfare_short` (fanfare), `music_rock_1994_theme` (rock theme) or `station_ident`; a string/recipe id is honoured directly.
- **Transition whooshes** — for later scenes whose transition type is not `cut` (from episode transitions or hints), `whoosh_fast` for whips and `whoosh_slow` otherwise at `sceneStart−0.25`, gain 0.36.
- **Events** — in priority order:
  1. explicit `creative.sound.cues` / `.events` (global `line`+`offset` or `at`, `recipe` or keyword `type`, optional `gain`, `duration`, `loop`, `pan`, `kind`);
  2. `sceneDirections[id].soundEvents` — strings or `{type|description|recipe, at (scene-relative seconds) | line (scene-relative index)+offset, duration, gain, loop, label}`; phrases containing "louder/loud/blast" get ×1.5; explicit `gain` is final (before `sfxGain`);
  3. per-line `sound/sfx/effect` hints (global line index, +0.15 s);
  4. action/prop text from the screenplay (scene-relative, up to two distinct effect families per line, second at +1.05 s) and a limited set of unambiguous dialogue triggers (door slam, knock, alarm, beeps, phone, buzzer, thunder, applause, cheer, gasp, crash, explosion, drop-with-thud, glass break, cork, clink, etc. — ordinary mentions of "door" or "fall" do not fire).
  - **Gain policy**: rule base gains 0.55–0.9, then ×1.5 for each key in `louder`, ×`levels[key]` (0–2), ×`sfxGain`/`gain`/`master`, clamped to 0–2. Example: alarm 0.75 × 1.5 (`louder:['alarm']`) × 1.6 (`levels.alarm`) = 1.8; an explicit alarm at 0.75 × 2.4 clamps to 2.
  - **Clutter control**: one derived cue per effect family within 1.2 s, derived cues across different lines are spaced ≥1.1 s (two effects from the same line may sit ~1 s apart), at most 24 derived cues, ≤100 lanes total.
- **Awkward silence** (`awkward silence|crickets|dead air|uncomfortable silence|stares in silence|nobody speaks…` in spoken text, action, sound hints or a sceneDirection event) opens a silence window covering that line (or the given `at`/`duration`): no cue starts inside it, ambience and the music bed are cut into separate segments around it (if the remaining side is ≥0.4–0.5 s), one-shots that would ring into it are trimmed hard at the window (or dropped if <0.15 s would remain), and derived/explicit events inside it are suppressed (override with `force:true`). The closing ident slides past it.
- **`selectRecipe(text, {kind})`** — exported keyword mapper returning `{recipe, kind, gain, loop?, tag?, label?}` or `null` for silence. Verified examples: `door slams→door_slam`, `footsteps in the corridor→footsteps_walk`, `the alarm blares→gameshow_time_up`, `console beeps→oven_timer_beep`, `the phone rings→phone_ring_classic`, `a tray drops→tray_drop`, `thunder claps→thunder_roll`, `crowd applause→crowd_applause_small`, `book drops→book_drop`, `restaurant ambience→amb_restaurant`, `space hum→station_offair_hum`, `retro synth jingle→commercial_jingle_sting`, `awkward silence→null`, `crickets→null`. Exact recipe ids are accepted with spaces/hyphens normalised (`rain light→rain_light`, `paper rustle→paper_rustle`); `weather` recipes map to the ambience lane.

## Exports

- `lib/conv-scene.mjs`: `buildEpisode` (default and named), `blockingForScene`, `planCamera`, `applyCamera`, `applyGraphicsAndTransitions`, `resolveLocation`, `resolveLighting`, `resolveKind`, `resolveArtDirection`, `cameraFormatFor`, `buildActors`, `estimateDuration`, `propKindFor`, `slugId`.
- `lib/conv-performance.mjs`: `applyPerformance`, `performanceHints`, `projectMotions`, `gestureMotions`, `ensureMotions`, `baselineEmotion`, `validEmotion`, `emphasisOf`, `inferSpeakerAction`, `GESTURE_MOTIONS`, `GESTURE_MOTION_IDS`, `ACTING_MOTION`, `hash`.
- `lib/conv-sound.mjs`: `planSound`, `applySound`, `applySoundWithPlan`, `selectRecipe`, `hasRecipe`, `EVENT_RULES`, `AMBIENCE_BY_LOCATION`, `AMBIENCE_RULES`, `JINGLE_RULES`, `MUSIC_BEDS`.

## Test evidence

`node --test tests/conv-scene.test.mjs` (≈0.25 s on this checkout):

```
✔ sci-fi comedy: three scenes build into a valid, editable stage episode
✔ library mystery: scene locations, mystery music, silence cut and derived events
✔ pure helpers preserve dialogue and never mutate their inputs
✔ buildEpisode is deterministic and accepts injected backdrops without conv-art
✔ selectRecipe maps common sound phrases to verified recipes
✔ screenplay scene ids with spaces keep their sceneDirections hints and camera hints
﹣ optional: one 1280x720 frame renders non-blank (skipped without @napi-rs/canvas)
✔ blockingForScene keeps actors on stage without overlaps and attaches owner props
tests 8, pass 7, fail 0, skipped 1
```

What the tests cover:

- **Sci-fi comedy** ("The Lunar Cafeteria Incident", 4 characters, 3 scenes, 12 lines incl. one silent beat): `episode()` validation, exact duration match (40.5 s), locations `[studio, kitchen, studio]`, lighting `[night, day, dusk]`, 3 backdrops preserved, props with valid on-stage owners and labels (`RED ALERT`, `EVIDENCE CAKE`, clipboard owned by Milo), entrance/exit paths, varied coverage (`wide/establishing/medium/speaker-close-up/reaction-cutaway/reaction-close-up/insert`, no desk format), authored establishing + close + reaction hints preserved, speaker-visible framing, actor baselines (`deadpan`, `triumphant`), varied acting presets with explicit gestures honoured, no repeated gesture motion on consecutive lines, valid clips/directions/motions, listener direction + hand target, bumper/lower-third/credits within duration, scene markers, transitions `[cut, wipe, iris]`, `artDirection: science-fiction`; sound: verified unique lanes, `station_offair_hum`, `music_suspense_pulse`, `commercial_jingle_sting`, `gameshow_time_up` boosted to the 0–2 clamp versus the unboosted project, `oven_timer_beep`, `crowd_applause_small`, `music:false` yields no music lanes, awkward-silence windows contain no cues at all.
- **Library mystery** ("The Whispering Stacks", 3 characters, 3 scenes, 12 lines): locations `[library, library, street]`, lighting `[dusk, night, night]`, `mystery` camera format with inserts, `noir` look, `music_mystery_pizzicato` bed, `amb_studio_room`/`amb_outdoor_street`/`rain_light`, derived `door_locked_rattle`, `phone_ring_classic`, `impact_thud`, `paper_rustle`, `book_drop`, no voice cues, ambience cut for and resuming after the awkward-silence beat, `music:false` respected, explicit jingle added exactly once.
- **Purity**: `applyPerformance`, `applyCamera`, `applyGraphicsAndTransitions`, `applySound` preserve every dialogue tuple and never mutate the input episode; `applyPerformance` is idempotent on dialogue when applied twice; `planCamera` works on a hand-built stage episode.
- **Determinism & injected art**: two builds with an `art` map and an `art(scene, project)` factory are deeply equal; invalid/missing art is skipped with warnings; no art → `backdropCount 0` and no `backdrop` fields.
- **Keyword mapping**, raw scene-id hints, and `blockingForScene` stage-safety/continuity/entrance/exit/owner checks.
- **Optional frame**: the 1280×720 single-frame non-blank check is written against `server/render.mjs` `frame()` and skips cleanly when `@napi-rs/canvas` is not installed (it is not installed in this worktree, so it was **skipped**, not verified, here). A manual `mixEpisode` run over a short 3-line mystery episode resolved 5 cues with no warnings and produced audio on the ambience/music/sfx buses (316 ms).

## Limits and gaps

- **Frame render not executed here**: `@napi-rs/canvas` (optional dependency) is absent from this worktree and from `C:\Users\kyle\projects\studio\node_modules`, so the visual frame test skipped. `buildEpisode` output is validated structurally and against `tv-frame.mjs` field expectations (stage placements/props/direction/performances/cues), but pixel appearance of backdrops/props/prop offsets was not inspected in this environment.
- **No built-in backdrop generation**: by design backdrops come from `sceneDirections[id].backdrop` or `options.art/backdrops`; without them scenes carry no `backdrop` and render base location scenery. Invalid art is dropped with a warning, never repaired.
- **Location vocabulary is fixed** (10 values from `lib/scenery-vocabulary.mjs`); space ships, cargo bays, archives, laboratories etc. map to `studio`/`library` and rely on backdrops and props for flavour. Lighting is only `day|dusk|night`.
- **Props** are limited to the standard `propKinds` plus validated `vector` art; unknown prop descriptions degrade to `box`. In dense casts (5–6 present) an auto prop may be skipped rather than overlap a face. Portable props are attached at fixed rig-local offsets; there is no hand-contact solving beyond `handTarget`.
- **Camera**: `directEpisode` overrides only accept `{shot:'auto'|'wide'|'left'|'right', focus, zoom}`; authored `shotType`/template hints are mapped onto those (e.g. `insert` → prop focus + zoom 2.0), not passed through as templates. `manual-override` plan entries are re-classified in `report.shotCounts`, so the diagnostics `templates` table still shows `manual-override`. The director may still cut to a listener's reaction while another character speaks; every such focus target is co-present and the test allows it. With rich listener clips, `comedy` coverage can over-weight reaction cutaways.
- **Performance**: gesture motions are a fixed built-in set (no per-line `generateMotion` durations); project motions are only used when authored in `performance.motions` / `options.motions`. `typing` and other stock clips are available but not auto-assigned. Hand targets are heuristic (prop hint or named prop).
- **Sound**: recipes come only from the existing `sound-library.mjs` catalog; "space hum" reuses `station_offair_hum`, the alarm uses `gameshow_time_up`, and there is no dedicated clock-tick or synth-jingle recipe. There is no ambient library room tone (uses `amb_studio_room`). Durations for loops other than ambience/music are not stretched to the full episode unless explicitly authored. Timing is derived from program-time line durations ignoring `parallel` overlaps (the builder never emits parallel lines). `sound.cues` with `line` uses a global line index while `sceneDirections.soundEvents[].line` uses a scene-relative index.
- **Durations**: valid screenplay durations are preserved exactly; nothing is retimed to hit `brief.structured.durationSeconds` (only reported as `targetDuration`; QA/revise own retiming). Missing/out-of-range durations are estimated/clamped.
- **Unknown `creative.sound` shapes**: only the documented keys are interpreted; unknown keys are ignored silently. Explicit `soundCues` already on an episode passed to `applySound` are replaced by the new plan rather than merged.
