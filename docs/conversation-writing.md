# Conversational writing: mock writer, screenplay review and repair

Owner: `studio/conv-writing` (files: `lib/conv-writing.mjs`, `tests/conv-writing.test.mjs`, this document).
Contract parent: [`docs/conversational-release.md`](conversational-release.md) — "Creative module contracts → `lib/conv-writing.mjs`".

Status: implemented on branch `studio/conv-writing` (base `d476aa9`). Pure ESM, **zero imports, zero network, zero model calls**.

---

## 1. What this module is (and is not)

`lib/conv-writing.mjs` is the deterministic, offline writing layer for the conversational Director:

1. **Mock creative writer** — `mockCreativeTask(task, input, ctx)` produces a complete, internally consistent, brief-driven episode artefact for every creative task the engine calls. It is a labelled **deterministic demo/test writer** (`mock:true`, `source:"deterministic-mock"`, `task`), never a language model and never presented as one. It is what powers `provider.kind = "mock"` ("Try with built-in demo writer") and offline tests.
2. **Objective screenplay review** — `reviewScreenplay({scenes, characters, targetDuration, concept, outline})` runs deterministic checks and returns `{verdict, issues, stats}`. It is used by `script.review` for both mock and real-model output: real LLM scripts are reviewed by the same checks before the engine decides to accept or repair them.
3. **Deterministic repair** — `repairScreenplay({...})` fixes pacing, duplicates, empty lines, unknown speakers, cast mismatches, missing scenes, over-long text and duration drift without calling a model. It returns `{scenes, repairs}` and is idempotent.
4. **Prompt guidance** — `CREATIVE_TASKS`, `TASK_GUIDANCE`, `QUALITY_RULES` and limit constants are exported for the provider/engine to build real-model prompts and validators.

**Mock vs real distinction**

| | mock (`provider.kind = "mock"`) | real model (`provider.kind = "model"`) |
| --- | --- | --- |
| Who writes | `mockCreativeTask` | configured provider (`server/conversation-llm.mjs`) |
| Prompt guidance | deterministic rules below | `TASK_GUIDANCE[task]` + `QUALITY_RULES` + brief |
| Output label | every result carries `mock:true, source:"deterministic-mock", task` | provider/model metadata; no mock flag |
| `script.review` / `qa.review` | deterministic checks on mock screenplay | deterministic checks on model screenplay (+ optional vision hook elsewhere) |
| `revision.plan` / `assistant.reply` | keyword plan + scripted reply | model plan/reply normalized by `conv-revise`; `mockCreativeTask` remains the offline fallback |
| Cost | 0 | normal provider usage accounting |

The mock never silently impersonates a real model: the engine must only call it when the project explicitly uses the mock provider (contract rule). The mock **never sees or special-cases acceptance prompts**; it reacts only to generic keyword/heuristic analysis of the brief text (genre words, duration phrases, aspect words, location words, a topic-noun filter). Two different briefs in the same genre produce different titles, premises, casts, locations, sets and dialogue (covered by tests).

---

## 2. Public API

```js
import {
  CREATIVE_TASKS, TASK_GUIDANCE, QUALITY_RULES,
  MOCK_SOURCE, MOCK_LABEL,
  LOCATION_VOCAB, GENRES, ASPECT_RATIOS, LIGHTING_VALUES, AUDIENCES, EDITORIAL_MODES, EMOTIONS,
  MAX_LINE_CHARS, MAX_CPS, TARGET_CPS, MAX_WPM, MIN_WPM, MIN_LINE_SECONDS, MAX_LINE_SECONDS,
  MIN_DURATION_SECONDS, MAX_DURATION_SECONDS, MAX_SCENES, MAX_CAST,
  DURATION_TOLERANCE_SECONDS, DURATION_TOLERANCE_RATIO,
  mockCreativeTask, reviewScreenplay, repairScreenplay, screenplayStats,
  analyzeCreativeBrief, splitSceneDurations, generateScene, normalizeLineKey,
} from './lib/conv-writing.mjs';
// default export is also mockCreativeTask
```

`CREATIVE_TASKS` (exact order):
`brief.interpret`, `concept`, `outline`, `cast`, `visual`, `scene.write`, `script.review`, `scene.revise`, `scene.breakdown`, `scene.direction`, `qa.review`, `revision.plan`, `assistant.reply`.

`TASK_GUIDANCE` has one prompt-guidance string per task (same keys). `QUALITY_RULES` is a frozen list of nine screenplay rules for real-model prompts. Unknown task names throw `Unknown creative task "<task>"`.

### Input tolerance

`mockCreativeTask(task, input, ctx)` accepts whatever the engine has at that stage:

- `input` may be a string (treated as the brief), `undefined`/`null`, or an object (a wrapper `{brief: ...}` is used for strings). Every task works with `{}` or no input at all.
- Brief text is looked up in `input.raw`, `input.brief` (string, or object with `.raw`), `input.prompt`, `input.message`, `input.text`, `input.request`, `input.instruction`, and from `ctx` as a fallback.
- Structured brief fields are accepted from `input.brief.structured`, `input.structured`, or a `brief.interpret`-shaped object (`genre`, `tone`, `audience`, `durationSeconds`, `aspectRatio`, `artDirection`, `animation`, `editorialMode`, `constraints`, `themes`, `title`, `keywords`, `castSize`, `sceneCount`). Explicit structured values win over heuristics.
- Cast may be passed as `characters`, `cast`, `concept.characters`, `castResult.characters`, `creative.characters`; entries may be strings or objects (`{id,name,role,...}`).
- Outline may be `outline.scenes`, a bare array, or `outlineScenes`. Scenes/screenplay may be `scenes`, `screenplay.scenes`, `existingScenes`, `previousScenes`, `creative.screenplay.scenes`, `project.creative.screenplay.scenes`, or the same via `ctx`.
- `ctx` is optional; mock outputs never call a model regardless of what `ctx` contains.

---

## 3. Brief analysis (`analyzeCreativeBrief`)

Deterministic for identical text + options. Defaults are chosen silently ("surprise me", "you decide" → `autonomy:"high"`).

| Aspect | Heuristic |
| --- | --- |
| Genre | Keyword rules, primary order: commercial, news, documentary, educational, talk, mystery, sci-fi, comedy, drama. `blend` preserves the user's mention order (e.g. "sci-fi comedy" → `genre:"sci-fi"`, `blend:["sci-fi","comedy"]`, tone `witty`). No genre word → seeded choice among drama/comedy/mystery. |
| Duration | Numeric and word forms: "five-minute"/"5 min" → 300, "three-minute" → 180, "ninety-second" → 90, "one-minute" → 60, "half a minute" → 30. Clamped to **8–300 s**. Defaults: commercial 30, news 60, educational 90, sci-fi/mystery/comedy/drama 120, talk/documentary 180. |
| Aspect ratio | `vertical/9:16/portrait/tiktok/reels/shorts` → `9:16`; `square/1:1` → `1:1`; `4:3` → `4:3`; `widescreen/21:9/cinematic` → `21:9`; default `16:9`. |
| Audience | kids/children/family-friendly → `kids`; family → `family`; teens → `teens`; else `general`. `kids` implies animation + `cartoon` art direction. |
| Animation | cartoon/animated/animation/toon/anime/puppet or `animationOnly` → `animation:true`; `artDirection:"cartoon"`. `animation-only` is recorded as a constraint. |
| Editorial mode | `fiction` by default, even for news/documentary; `factual` only when explicitly requested ("factual", "true report", "real news", "verified sources"). |
| Cast size | Count phrase ("three friends", "eight characters") → 1–8; explicit names ("starring Mara and Theo", "named X") are used first; else genre/duration default (2–4; 300 s fiction → 4; talk 3; commercial 3). |
| Scene count | `ceil(duration / 45)` clamped 1–8 (300 s → 7, 180 s → 4, 60 s → 2, ≤45 s → 1); overridable by `sceneCount`. |
| Locations | Keywords mapped onto the 10-location vocabulary (`street, restaurant, studio, cafe, park, apartment, kitchen, banquet, classroom, library`), position-ordered; genre defaults fill the rest. |
| Topic nouns | Brief words minus stop/format/genre words, location synonyms and common adjectives. Used for title, logline, premise and inside dialogue. |
| Themes | Keyword themes (trust, friendship, family, ambition, second chances, secrets, community, courage, curiosity, belonging), falling back to a genre theme. |
| Constraints | `animation-only`, `animated`, `no-dialogue` (recorded only, see limits), `kid-friendly`, `no-music`, `mockumentary`, `monochrome` + structured constraints. |
| Title | Topic nouns + genre emblem seeded from the brief hash (e.g. "Robot Moon", "Manuscript Cipher"); no topic words → seeded emblem + fallback noun. |

---

## 4. Tasks: inputs, outputs and mock behaviour

All mock outputs are plain JSON-serialisable objects carrying `mock:true`, `source:"deterministic-mock"`, `task`. Extra fields are additive; the fields below are stable and covered by tests.

### 4.1 `brief.interpret`
Input: `{brief}` (string among the tolerant inputs above).
Output:
```jsonc
{ "mock": true, "source": "deterministic-mock", "task": "brief.interpret",
  "raw": "...", "title": "Robot Moon", "genre": "sci-fi", "blend": ["sci-fi","comedy"], "tone": "witty",
  "audience": "general", "durationSeconds": 300, "aspectRatio": "16:9",
  "animation": false, "animationStyle": "cut-out animated short", "animationOnly": false,
  "editorialMode": "fiction", "constraints": [], "themes": ["ingenuity"],
  "keywords": ["robot","moon","base"], "topics": ["robot","moon","base"],
  "castSize": 4, "sceneCount": 7, "location": "kitchen", "locations": ["kitchen","studio","library","apartment","classroom"],
  "artDirection": "science-fiction", "autonomy": "high", "language": "en", "hasExplicitNames": false,
  "summary": "Original sci-fi 300-second 16:9 short for a general audience, told in 7 scenes with 4 characters." }
```
`keywords` are the brief's extracted topic words (empty for "surprise me"); `topics` are the story topic nouns actually used (falls back to genre nouns so the writer always has material).

### 4.2 `concept`
Input: `{brief}` (+ optional `concept` fields). Output keys:
`title, logline, premise, genre, blend, tone, audience, themes, setting{location,name,set}, locations[{location,set}], conflict, stakes, resolution, twist, hook, tagline, artDirection, palette{name,background,primary,accent,secondary,highlight,ink}, format{kind,genre,durationSeconds,aspectRatio,sceneCount,castSize,animation,animationStyle,editorialMode,lighting}, characters[{id,name,role,archetype,personality,want,flaw,appearance}], editorialNote, seed`.

- `format.kind` is a network-compatible episode kind (`news|talk|comedy|game|documentary`): news→news, talk→talk, documentary/educational→documentary, everything else→comedy; `format.genre` keeps the true genre.
- `artDirection` is always one of the art-direction ids (`science-fiction, noir, illustrated-sitcom, cinematic-drama, documentary, retro-1990s-tv, educational, minimal-vector, cartoon`).
- Genre-specific concept function (different conflict/stakes/resolution/twist/hook/premise templates for each genre). `editorialNote` flags human verification when `editorialMode:"factual"`.

### 4.3 `cast`
Input: `{brief, concept?, count?/castSize?}`. Output: `{characters, count, notes}`.
Each character: `{id, name, role, archetype, personality, want, wants, flaw, appearance, voice, color, tics{open,close}, quirks[], index}`.
- 1–8 characters; names come from a 20-entry pool (or explicit brief names) and are unique.
- Pool entries keep name, archetype, personality, want, flaw, appearance, voice and speech tics together, so facets stay distinct. Genre role lists give up to 8 different roles (sci-fi: chief engineer, enthusiastic cadet, systems officer, security chief, mission commander, …; news: anchor, field reporter, …; talk: host, lead guest, co-host, …; educational: explainer, curious student, …; commercial: enthusiastic customer, skeptical friend, announcer, …; default fiction: lead, foil, wildcard, …).
- `want` is localised with the brief's topic noun (`the robot`).

### 4.4 `visual`
Input: `{brief, concept?, characters?}`. Output:
`artDirection, style, look, medium, genre, palette{...}, colors[hex], lighting, era, backdropStyle, texture, lineWeight, camera{defaultShot,coverage,movement,zoomRange}, locationLooks[{location,set,lighting,palette[],era,description}], characterLooks[{characterId,name,role,outfit,colors[],silhouette,expression}], notes[], seed`.
- Genre palettes (hex validated by tests), animation-aware medium/line weight; one look per scene location for `conv-art` backdrops.

### 4.5 `outline`
Input: `{brief, concept?, characters?, sceneCount?, durationSeconds?}`. Output: `{scenes[], totalSeconds, sceneCount, locations[], cast[]}`.
Scene: `{id:"scene-N", index, title, location, set, lighting, cast[names], targetSeconds, targetLines, purpose, beats[], summary, props[kinds]}`.
- `sceneCount` scenes scaled to duration; `targetSeconds` are positive integers summing **exactly** to `durationSeconds` (weights: first 0.9, penultimate 1.05, last 1.15, middle 1.0; largest-remainder split). Deterministic spread means 300 s → e.g. `[38,42,42,42,42,45,49]`.
- `location` is always in the allowed vocabulary; `set` is an original sentence combining a genre/location base description with a genre flavour clause (and sometimes a nod to the brief's topic). Later scenes rotate through ≥2 distinct locations; titles are unique when there are enough titles.
- `lighting` (`day|dusk|night`) follows a per-genre cycle; `cast` names always exist in the cast list and cover all main characters over the episode (host/anchor/explainer genres keep the host in every scene).
- `targetLines ≈ max(3, round(targetSeconds / 4.3))`.

### 4.6 `scene.write`
Input: `{brief, concept?, visual?, outline?, characters?/cast?, scene? | sceneId? | sceneIndex?/index?, targetSeconds?, existingScenes?/scenes?/screenplay?/previousScenes?, avoidLines?, topics?}`.
Output: a scene object **with a `scene` alias** for tolerant consumption:
```jsonc
{ "mock": true, "source": "deterministic-mock", "task": "scene.write",
  "id": "scene-1", "index": 0, "title": "Signal Drift", "location": "kitchen", "lighting": "dusk",
  "set": "A starship galley ...", "cast": ["Ada","Juno","Rafael"], "targetSeconds": 38,
  "summary": "Ada ... the robot ... at the kitchen.", "totalSeconds": 38,
  "lines": [
    { "id": "scene-1-l1", "sceneId": "scene-1", "speaker": null, "text": "", "duration": 2,
      "action": "Ada taps the console while warning lights ripple across the kitchen.", "silent": true, "kind": "action" },
    { "id": "scene-1-l2", "sceneId": "scene-1", "speaker": "Ada",
      "text": "Welcome to the kitchen, Rafael, where the robot is supposed to behave on a Tuesday.",
      "duration": 7, "emotion": "warm", "gesture": "present", "kind": "dialogue" }
  ],
  "scene": { /* same fields as above */ } }
```
- `speaker` is the character **name** (or `null` for silent/action lines). `cast` lists the speakers who actually speak in the scene (so the review never reports unused cast).
- Silent/action lines: `speaker:null, text:"", silent:true, kind:"action", action:"…"`, duration 1–4 s. Spoken lines: `kind:"dialogue"` with optional `emotion` (one of the eight performance presets), `gesture`, `prop` (`present|point|nod|wave|think|auto` for gesture).
- `targetSeconds` is resolved from `targetSeconds` input → `scene.targetSeconds` → outline scene → existing scene length → proportional split of the brief duration (1–480 s clamp).
- **Writer algorithm** (in `generateScene`): the genre's spoken templates are flattened into a beat-ordered list (`setup → short → escalate → turn → reveal → confront → payoff → button`), ~45 templates per genre. Scenes walk this list as one continuous writer pass (`pos = sceneIndex * block + spokenIndex`), so early scenes get setups, late scenes get reveals/payoffs/buttons; single-scene episodes pick fitting templates along the beat arc. Every non-owner reuse of a template gets a genre-specific trailing beat (e.g. "For now.", "Before the alarm.") so scenes never repeat dialogue verbatim even when the engine does not pass previous scenes. When previous scenes *are* passed, their lines seed the duplicate guard as an extra safeguard.
- Lines are planned (`≈ target/4.3`, at least 3, alternating action beats every 4th line where duration allows), then **durations are balanced to the exact target**: each spoken line has readable bounds `min = max(2, ceil(chars/16), ceil(words/3.4))`, `max = max(min, words)` (so cps ≤ 16 at generation, ≤ 20 enforced, wpm between 60 and ~204); silent lines 1–4 s. Extra seconds are distributed round-robin up to each line's max; if capacity is short, original filler lines are appended (never duplicates). Sum of line durations equals `targetSeconds` exactly.
- Voice tics from `cast[].tics` are applied occasionally (≤28%, only when the line still fits its planned duration and stays unique). Text is always ≤ 240 chars.
- **Integration tip:** pass accumulating scenes as `existingScenes` (or `scenes` / `screenplay` / `project.creative.screenplay.scenes`) for cross-scene duplicate and action-line avoidance. It is optional; without it the mock still produces non-repeating dialogue for all supported durations (stress-tested 60 random briefs, 8–300 s).

### 4.7 `scene.revise`
Input: `{brief, outline?, characters?, scene | sceneId/sceneIndex | scenes[], note/feedback/instruction/request?, targetSeconds?}`.
Output: same shape as `scene.write` plus `revision{note, changes[], before, targetSecondsBefore, targetSecondsAfter, scenesRevised}`; when several scenes are supplied/referenced, `scenes[]` and `revised[{id,targetSeconds,lines}]` are also returned (top-level fields describe the first revised scene).
- Note handling: `short/shorter/trim/tighten/condense/faster/snappier/briefer` → target × 0.6 (× 0.8 for "slightly/a bit"); `longer/expand/pad/extend/slower/more detail` → × 1.4; explicit "make it 20 seconds" or `targetSeconds` input wins; "funnier/funny/joke" → comedy line bank; "serious/dramatic/emotional/sad" → drama; "scary/suspense/mystery" → mystery; "educational/explain" → educational; "more action/less talk" → action beat every 3rd line; "more dialogue/less action" → every 6th. A different seed/template offset ensures a fresh pass even for tone-only notes. Unaffected scenes and characters keep their identity.

### 4.8 `script.review`
Input: `{scenes | screenplay, characters, targetDuration?, concept?, outline?}` (also `durationSeconds`).
Output: `{mock, source, task, ...reviewScreenplay(input), notes}` where `notes` is a one-line deterministic summary.

### 4.9 `qa.review`
Input: same as `script.review` plus optional `episode` (`{lines, soundCues}`).
Output: `{mock, source, task, ok, verdict, checks[{id, ok, severity, message}], issues, summary, stats, notes}`.
Error checks: `script.structure`, `script.pacing`, `script.repeats`, `script.cast`, `script.duration`. When `episode` is supplied: `episode.voice_absent` (any `soundCues[].kind === "voice"` fails) and `episode.duration` (warning). Warnings for `scene_cast_unused`, `scene_cast_unknown`, `scene_duration` are appended as their own checks. `ok` is true only when every error-severity check passes; `verdict` mirrors it.

### 4.10 `scene.breakdown`
Input: `{brief, scenes | screenplay | scene | outline?, characters?, visual?}` (falls back to generating the outline and its cast).
Output: `{mock, source, task, scenes[{sceneId, title, index, location, lighting, set, cast[{id,name,role}], castIds[], props[{id, sceneId, kind, label, ownerId?}], resources[]}], characters[], resources[], propKinds[]}`.
Props use only allowed vocabulary (`cup, table, chair, sign, mic, plant, counter, box, bench, lamp, cake, dishwasher, fridge, carton, tray, bouquet, balloons, podium, clipboard, pot, ladle, bowl, phone, vector`), chosen from the location's prop list, with sign/clipboard labels from the topic. Resources: one `scene` backdrop need per scene plus one `prop` need per prop, ready for `conv-resources`/`conv-art`.

### 4.11 `scene.direction`
Input: `{brief, scene | scenes[] | outline?, characters?, visual?, breakdown?}` (first scene is directed).
Output: `{mock, source, task, sceneId, title, index, location, lighting, mood, backdrop{description, location, lighting, palette[], era, seed}, placements[{actorId, characterId, name, x, y, scale, flip}], props[{id, kind, x, y, scale, label, ownerId?}], camera{openingShot:"wide", defaultShot:"auto", style, zoom, coverage[{line, shot, focus[], zoom, speaker?|action?}]}, cameraHints{perLine[]}, soundEvents[{at, line, kind:"ambience"|"sfx"|"music", label, description}], soundHints{ambience, music, sfx[]}, performanceHints{characterId:{emotion, gesture, notes}}, notes[], scene{...alias}}`.
- Placements use 1280×720 stage pixels with deterministic, non-overlapping x positions (1 actor `[640]`, 2 `[430,850]`, 3 `[330,640,950]`, 4 `[250,510,770,1030]`), y 545–560, inside x 160–1120 / y 480–620.
- Camera coverage starts and ends wide, alternating left/right/auto singles focused on the speaker; `soundEvents` never include `voice`.

### 4.12 `revision.plan`
Input: `{request | text | message | note | instruction | feedback, characters?, outline? | scenes? | screenplay?, concept?, project?}`.
Output:
```jsonc
{ "mock": true, "source": "deterministic-mock", "task": "revision.plan",
  "request": "replace scene 2 with a press conference, make the villain more intimidating, remove background music, preserve the ending",
  "summary": "…", "assistantMessage": "Here is the plan: 1) … 2) …",
  "preserveEnding": true, "preserved": [{ "target": "ending", "sceneId": "scene-4" }],
  "edits": [{ "type": "scene.replace", "category": "replace_scene",
              "target": { "kind": "scene", "sceneId": "scene-2", "sceneIndex": 1, "position": "index" },
              "params": { "sceneId": "scene-2", "sceneIndex": 1, "position": "index", "setting": "press conference",
                          "location": "studio", "set": "A press conference room with a podium, clustered microphones, …", "description": "a press conference", "instruction": "…" },
              "description": "Replace scene-2 with a new press conference scene." }],
  "categories": ["replace_scene", "character_intimidating", "remove_music", "preserve_ending"],
  "affectedScenes": ["scene-2", "scene-4"],
  "requiresRebuild": ["screenplay", "scene:scene-2", "scene:scene-4", "sound"],
  "recognized": true }
```
Detection is generic keyword/clause based (English), one edit per requested change, all combinable in one request. `preserveEnding` is evaluated **before** ending rewrite so "preserve the ending" never also rewrites it. Categories → edit types:

| Category | Edit `type` | Notes / params |
| --- | --- | --- |
| `funnier` | `dialogue.tone` | `params:{tone:"funnier", intensity:0.6, characterIds?}` |
| `ending` | `scene.rewrite` | rewrite/happier/sadder/etc. on the ending, final scene or "the end"; `params:{target:"ending", sceneId, sceneIndex, position, tone?, instruction}` |
| `shorten_scene` | `scene.shorten` | "shorten/trim scene 2", "trim scene 3 by 30%" → `params:{sceneId, sceneIndex, position, factor, percent?}` |
| `shorten` | `runtime.shorten` | whole episode/unspecified shortening → `params:{factor, percent?}` |
| `remove_character` | `character.remove` | name or role word (villain/sidekick/host/narrator…) or generic "a character"; `params:{characterId, name, role}` |
| `add_character` | `character.add` | "add a sarcastic robot named Bolt" → `params:{description, role, name?, wants}` |
| `rename` | `character.rename` / `title.rename` | "rename Mara to Captain Vega" → `params:{characterId, from, to}`; unknown names keep `unresolved:true` |
| `replace_scene` | `scene.replace` | ordinal/numbered scene + setting phrase; canonical sets (press conference, courtroom, interrogation room, hospital, newsroom, spaceship bridge, banquet hall, beach, park, library, classroom, cafe, restaurant, kitchen, apartment, street, studio) or generic custom set; `params:{sceneId, sceneIndex, position, setting, location, set, description, instruction}` |
| `character_intimidating` | `character.appearance` | "make the villain/Mara more intimidating" → `params:{characterId, name, traits:["more intimidating", …], keepPersonality:true}`; role words resolve to a matching character |
| `character_appearance` | `character.appearance` | older/taller/younger/new outfit/look/makeover |
| `remove_music` | `audio.remove_music` | `params:{buses:["music"], keepAmbience:true, keepSfx:true}`; never also adds music |
| `add_music` | `audio.add_music` | add/more/louder music, score, jingle, theme; `params:{intensity:"more"|"normal", style, description}` |
| `add_sfx` / `add_ambience` | `audio.add_sfx` / `audio.add_ambience` | sound effects/foley/sound cues/ambience/room tone |
| `change_location` | `scene.location` | location/setting/background/backdrop/venue change (optionally per scene); canonical sets or detected vocabulary word; `params:{location, set, description, sceneId?|all:true}` |
| `lighting` | `lighting.change` | night/darker/dim → `night`; dusk/sunset/golden hour/evening/dawn → `dusk`; day/brighter/daylight/morning → `day`; `params:{lighting, label, sceneId?|all:true}` |
| `add_commercial` | `commercial.insert` | "add a 15-second commercial in the middle/after scene 2/at the start/end"; `params:{placement:"start"|"middle"|"end"|"after_scene", durationSeconds, afterSceneId?, afterSceneIndex?, product?}` |
| `commercial` | `format.commercial` | "make it a commercial" (no separate insert) |
| `kids_audience` | `audience.change` | kids/children/family-friendly → `params:{audience:"kids"|"family", simplify:true, contentGuidance}` |
| `change_genre` | `genre.change` | "change the genre to mystery", "make it a sci-fi"; `params:{genre, mappedGenre, requestedGenre, tone}`; unsupported genres map to the nearest supported one (horror/romance→drama, thriller→mystery, fantasy→sci-fi, musical→comedy). A genre word inside a replaced scene phrase ("turn scene 3 into a courtroom drama") is **not** a genre change. |
| `animation_only` | `animation.only` | "animation only, keep the dialogue" → `params:{keepDialogue:true, keepScript:true, alter:["performance","camera","transitions"]}` |
| `preserve_ending` | `preserve` | `params:{target:"ending", sceneId, sceneIndex}`; also `preserveEnding:true` and `preserved[]` |
| `preserve_scene` | `preserve` | "keep the first scene exactly as it is" → `params:{target:"scene", sceneId, sceneIndex}` |
| `undo` | `undo` | "undo"/"roll back" convenience |
| `improve` | `script.improve` | explicit general improve/polish/better, or fallback when nothing matched (`recognized:false`, `params.fallback:true`) |

`requiresRebuild` tags: `screenplay` (+ `scene:<id>` for affected scenes), `sound` for audio edits, `backdrops` for location/lighting, `performance`+`camera` for animation-only, `episode` for commercial changes. `conv-revise` owns normalisation/application; these edit shapes are stable and self-describing.

### 4.13 `assistant.reply`
Input: `{message | text | request, project?, concept?, outline?, characters?, plan?}`.
Output: `{mock, source, task, text, reply, intent, suggestions[], plan?}` (`reply` mirrors `text`).
Intents: `prompt` (empty message), `greeting`, `help`, `revision` (keyword plan detected; includes `plan{edits[{type,category,params}], categories, preserveEnding, affectedScenes}`), `explain` ("what is it about?" → title/logline/cast/scene count from project context), `suggest` ("what next?"), `status` (project summary), `brief` (anything else). Replies never claim to be an LLM/AI or to have called a model.

---

## 5. Screenplay review (`reviewScreenplay`)

Signature: `reviewScreenplay({scenes, characters, targetDuration, concept, outline})` → `{verdict:"accept"|"revise", issues[], stats}`.
- `scenes`: array of scene objects `{id, cast?, lines[]}` (or a flat line array / `{scenes}` wrapper). `line.sceneId` is optional; if present it must match the containing scene.
- `characters`: array of names or `{id,name}` objects. If omitted/empty, the roster falls back to the union of scene casts; if that is also empty, unknown-speaker checks are skipped.
- `verdict` is `"revise"` iff at least one issue has `severity:"error"`; warnings never force a revise.
- Every issue: `{code, severity, sceneId|null, line|null (0-based overall line ordinal), message, ...optional evidence}`.

| Code | Severity | Trigger |
| --- | --- | --- |
| `missing_scenes` | error | No scenes at all. |
| `missing_scene` | error | Outline scene id absent from the screenplay, or present with zero lines. |
| `empty_scene` | error | A non-outline scene has no lines. |
| `unknown_scene` | error | `line.sceneId` does not match its scene. |
| `duration_bounds` | error | Line duration missing, `< 1` or `> 30` s. |
| `line_too_long` | error | Spoken text > 240 characters. |
| `empty_line` | error | Spoken line with empty text, or action/silent line with neither text nor action. |
| `unknown_speaker` | error | Spoken line speaker is not in the roster (id or name, case-insensitive). |
| `pacing` | error | `chars / duration > 20` characters per second. |
| `pace_wpm` | error | `words * 60 / duration > 210`, or `duration >= 5` and wpm `< 60`. |
| `repeat_line` | error | Normalised spoken text (case/punctuation/whitespace-insensitive) repeats an earlier spoken line. |
| `scene_cast_mismatch` | error | A known character speaks in a scene whose non-empty `cast` does not list them (name or id). |
| `too_few_lines` | error | Fewer than 3 spoken lines, or (with a target) fewer than `ceil(targetDuration / 12)` spoken lines. |
| `duration_mismatch` | error | `|total − target| > tolerance`, with `tolerance = max(5 s, 15% of target)`. Evidence: `deltaSeconds`, `targetDuration`, `toleranceSeconds`. |
| `scene_cast_unused` | warning | Declared scene cast member has no spoken line in the scene. |
| `scene_cast_unknown` | warning | Scene cast lists someone who is not in the character list. |
| `scene_duration` | warning | Scene total deviates from its outline `targetSeconds` by more than `max(4 s, 30%)`. |

`stats` (`screenplayStats(scenes)` returns the same base object):
`{scenes, lines, spokenLines, silentLines, durationSeconds, words, chars, avgCps, maxCps, avgWpm, avgLineSeconds, speakers[], targetDuration?, toleranceSeconds?, deltaSeconds?}`. `avgCps` = total spoken characters / total spoken seconds (0 when there are no spoken lines).

Tolerance examples: 300 s target → ±45 s; 60 s → ±9 s; 30 s → ±5 s; 10 s → ±5 s.

---

## 6. Deterministic repair (`repairScreenplay`)

Signature: `repairScreenplay({scenes, characters, targetDuration, concept, outline, issues})` → `{scenes, repairs[]}`. Input is never mutated (deep copy). `repairs[]` entries: `{code, action, sceneId|null, line|null (ordinal before repair), message}`.

Passes, in order:
1. **Scenes** — normalise ids/locations/lighting; add outline scenes missing from the screenplay (`missing_scene`); create scenes from the outline if the screenplay is empty.
2. **Line normalisation** —
   - action/silent lines: fill missing actions (`empty_line`, `add_action_text`), clamp durations to 1–4 s, convert speakerless text lines to dialogue with an assigned speaker (`missing_speaker`) or to an action line if nobody can speak them.
   - spoken lines: map id/name to the canonical character name; unknown speakers are reassigned to a valid scene/roster speaker (`unknown_speaker`, `reassign_speaker`) or converted to action if no roster exists; empty spoken text becomes a new original filler line (`empty_line`, `replace_text`); speakers missing from a non-empty scene cast are added to it (`scene_cast_mismatch`, `add_to_scene_cast`).
   - text > 220 chars is split at sentence/word boundaries into multiple lines of the same speaker (`line_too_long`, `split_line`).
   - duplicates (normalised) are replaced with original unique lines from the genre/filler banks (`repeat_line`, `replace_duplicate`).
   - durations are raised/lowered to satisfy readable bounds and 60–210 wpm (`pacing`, `pace_wpm`, `duration_bounds`; `lengthen_line` / `shorten_line`).
3. **Minimum spoken lines** — if fewer than 3 spoken lines exist, original spoken lines are added to the first scene (`too_few_lines`, `add_dialogue_line`).
4. **Duration balancing** — per-scene goals come from the outline's `targetSeconds` (scaled to `targetDuration` if they differ) or `splitSceneDurations(targetDuration, sceneCount)`:
   - under target: alternate original dialogue lines (≤ 8 s each, within readable bounds) and action beats (≤ 4 s) until the scene hits its goal exactly (`duration_pad`); speakers added to the scene cast when needed.
   - over target: trim durations down to their readable minimum (`duration_trim`, `shorten_line`); drop added/action lines, then spoken lines only while ≥ 3 spoken lines remain in the screenplay (`drop_line`); if only the three spoken lines remain, replace the longest line's text with a short original line and shorten its duration (`shorten_line_text`); any overshoot from dropping a line is padded back with 1–4 s action beats (`duration_pad`).
- Result: after repair, total duration equals the target exactly and `reviewScreenplay` returns `"accept"` for the repaired screenplay when a valid target (≥ 8 s) is supplied. Re-running `repairScreenplay` on its own output returns `repairs: []` and identical scenes (idempotent).
- `issues` is accepted for contract compatibility but repair always runs the full deterministic pass (so it also fixes problems the caller did not list).

---

## 7. Quality rubric (applies to mock and real output)

1. **Brief fidelity** — genre, tone, audience, duration, aspect ratio, explicit names and constraints are reflected; the title/premise/dialogue use the brief's subject (topic nouns), not generic filler.
2. **Cast** — 1–8 distinct characters; unique names, roles, personalities, wants, flaws, appearances and voices. Every speaker is in the cast list and every scene cast member speaks.
3. **Structure** — 1–8 scenes; outline targets sum to the brief duration; scene targets are met; setup escalates and pays off; the last scene carries a button; per-scene casts rotate so all main characters contribute.
4. **Locations & look** — at least two distinct allowed locations for multi-scene episodes, each with an original set description; one visual direction across all scenes; lighting varies.
5. **Line craft** — 1–30 s per line, ≤ 240 chars, ≤ 20 chars/s, 60–210 wpm (for lines ≥ 5 s), mix of spoken dialogue and silent action beats, distinct voices, no empty or duplicate lines, no cross-scene verbatim repeats.
6. **Runtime** — total within `max(5 s, 15%)` of the target; generation hits it exactly.
7. **Progressive discipline** — reviews are objective and explainable (codes + line numbers); repairs are targeted, bounded, deterministic and idempotent; revisions change only the requested material and never rewrite a preserved ending.
8. **Honesty** — mock output is always labelled; assistant/revision text never claims model use, real facts or unsupported actions; factual news/documentary is marked for human verification.

---

## 8. Test evidence

`node --test tests/conv-writing.test.mjs` (Node ≥ 20, no network, no model calls):

```
tests 14
pass 14
fail 0
duration_ms ≈ 250 ms  (well under the 15 s budget)
```

Coverage map:

| Test | Covers |
| --- | --- |
| exports | task list, guidance strings, quality rules, vocabularies, unknown-task error |
| every mock task returns a labelled, JSON-safe shape | all 13 tasks with realistic inputs, field-by-field shapes, and `{}`/`undefined`/`null`/string partial inputs |
| 300s sci-fi comedy sample | duration 300, 7 scenes, 4 distinct cast facets, ≥3 allowed locations, unique custom sets, primary location/set from the brief, 60–80 lines, every line constraint, exact per-scene targets, review + QA accept, scene split scaling |
| 180s mystery differs materially | duration 180, 4 scenes, review accept, different title/premise/logline/art direction/lighting/cast/locations/sets/dialogue, line count scales down |
| "funny cartoon surprise me" | comedy + animation + cartoon art direction + 120 s default, no leftover keyword, valid episode, review accept |
| duration, aspect, genre and cast detection | 14 duration/aspect/editorial cases, genre defaults, 1 and 8 cast, explicit names, 8-scene outline, animation-only, structured brief, all 9 genres build accepting episodes |
| generateScene tight targets | 8, 10, 12, 15, 20, 24, 37, 61, 90, 180, 300 s: exact totals, pacing bounds, review accept (≥ 8 s) |
| reviewScreenplay detects … | `missing_scene`, `pacing`, `pace_wpm`, `repeat_line`, `unknown_speaker`, `empty_line`, `scene_cast_mismatch`, `duration_mismatch`, `line_too_long`, `scene_duration`, issue field shape, stats, empty input, clean accept, ±max(5 s, 15%) tolerance edges, QA checks |
| repairScreenplay fixes … | all repair codes, input immutability, repaired screenplay accepted at exactly 60 s with 3 scenes, missing scene created, idempotency, pad preserves originals, trim reaches 30 s, sparse dialogue gets a third line |
| revision.plan detects every common category | 28 request/category pairs + parameter checks (scene ids, factor, rename, press conference/courtroom sets, villain traits, no music added when removed, location+lighting, commercial placement, kids, genre, animation-only, preserve ending/scene), combined Test D-like request, no-scene positional refs, fallback improve, different plans for different requests |
| scene.revise | funnier/length/action/explicit target, identity preserved, totals exact, review accept, determinism, bare input |
| assistant.reply | greeting/help/explain/revision/empty/status intents, suggestions, no LLM claims, determinism |
| brief-driven, not acceptance-prompt special-cased | same genre/length different topics → different title/premise/logline/cast/locations/sets/dialogue; topics appear in dialogue; arbitrary unseen prompt; generic prompt; repeat determinism; one-word brief change alters output; `analyzeCreativeBrief` purity |
| pacing and duration bands | `script.review` mirrors `reviewScreenplay`; broken line → revise; episode voice/duration checks; silent-line stats |

Additional ad-hoc verification during development (scripts kept outside the repo, not part of the test suite):
- 60 random briefs across 12 genre words × 10 duration phrases × 18 subjects, built without passing previous scenes: **0 review failures** (all `accept`).
- 25 random malformed mini-screenplays repaired at random targets (8–60 s): **0 remaining review errors**.

---

## 9. Integration notes for the core engine

- **Mock provider:** `server/conversation-llm.mjs` with `kind:"mock"` should call `deps.mockComplete` → `mockCreativeTask(task, input, ctx)` and validate/return `{value, raw:null, model:"deterministic-mock", usage:{inputTokens:0,outputTokens:0,costUsd:0}, repaired:false, attempts:1}`. `mockCreativeTask` already labels its result; the project should keep `provider.kind:"mock"` so the UI shows the demo writer.
- **Stage → task mapping:** `brief.interpret` → `brief.interpret`; `concept` → `concept`; `cast` → `cast`; `visual` → `visual`; `outline` → `outline`; `screenplay.write` per scene → `scene.write`; `script.review` → `script.review` (real model output reviewed with `reviewScreenplay`, repaired with `repairScreenplay`, bounded by `maxRepairCycles`); `breakdown` → `scene.breakdown`; `scenes.direction` → `scene.direction`; `qa.review` → `qa.review` (+ `conv-qa`); revision requests → `revision.plan`; chat/questions → `assistant.reply`.
- **Scene persistence:** write `written.lines` and `{id,title,location,lighting,set,cast,targetSeconds}` into `creative.screenplay.scenes`. `creative.outline.scenes` should keep `id → targetSeconds`. Pass `existingScenes` (accumulated scenes) or `screenplay`/`scenes` to `scene.write` for cross-scene dedupe.
- **Dialogue speakers are names**, not indices; the scene builder must map names → cast actor ids (case-insensitive). Silent/action lines have `speaker:null, text:"", action:"…", silent:true`.
- **Real-model review loop:** `reviewScreenplay` returns stable codes; feed `issues` back to the model or call `repairScreenplay` for deterministic fixes; rebuild `stats` after repair. `qa.review` mock folds script checks and optional episode checks (`episode.voice_absent`, `episode.duration`).
- **Revision:** for the offline/mock path use `mockCreativeTask('revision.plan', {request, characters, outline, ...})` or import `detectRevisionPlan`-equivalent output through the task. `conv-revise.normalizeRevisionPlan` owns final normalisation; edit `type`s and `params` above are intended to be directly mappable. Preserve edits (`type:"preserve"`) must be applied before any rewrite and must protect the listed scene id.
- **Art / sound hints:** `visual.artDirection` is a valid `artDirection` id; `outline[].set` / `direction.backdrop.description` are ready for `conv-art.createBackdrop`; `direction.placements` are 1280×720 stage pixels; `direction.soundEvents` never include `voice`.
- **No shared-file edits** were made by this branch; nothing here imports server modules, so core can integrate in any order.

---

## 10. Limits and known gaps

- **Deterministic templates, not comprehension.** The mock understands keywords and counts, not plot logic. Dialogue is built from ~45 templates per genre plus genre-specific trailing beats, filler and character tics; it is coherent enough for demos and tests but will feel formulaic over long episodes, and topic words are inserted as nouns ("the robot"), so unusual phrasing can read oddly.
- **Finite template pools.** A 300 s episode uses ~49 spoken lines; uniqueness across scenes is guaranteed by scene-specific beat tags on reused templates. Passing previous scenes (`existingScenes`/`scenes`/`screenplay`) is still recommended and gives the cleanest results. Longer or forced many-scene scripts with very few characters rely more on those tags.
- **Adjectives as topics** are filtered with a fixed list; an unlisted adjective could be picked as the topic noun. Unknown/very short briefs with no nouns fall back to genre topic nouns.
- **English only.** Duration words, genre/role/location keywords, revision detection and replies are English heuristics.
- **`no-dialogue` / "silent film" briefs:** the constraint is detected and recorded, but the mock still writes spoken dialogue and `reviewScreenplay` requires ≥ 3 spoken lines. Animation-only briefs work (lines kept, animation/art direction changed); truly silent episodes are not supported by this contract.
- **Factual news/documentary:** the mock always produces fictional, generic copy in broadcast style. `editorialMode:"factual"` adds a human-verification note; it does not fetch or verify facts.
- **Genre coverage:** the nine named genres are first-class. Extra genres in revision requests map to the nearest supported genre (e.g. horror → drama) and are reported as `requestedGenre` + `mappedGenre`.
- **Revision intent detection** is single-pass keyword/clause parsing. Multi-clause requests with unusual grammar (e.g. "don't make it funnier") are not negated; direct name resolution is limited to cast names present in the input. Unknown requests fall back to a general `improve` plan with `recognized:false`.
- **Review scope:** objective only — pacing, duplicates, speakers, cast, structure, duration. It does not judge humour, originality, factual accuracy or visual quality; `qa.review` adds episode checks only from supplied data and never inspects rendered frames itself (that belongs to `conv-qa`).
- **Repair scope:** repairs are local text/duration/speaker fixes. They do not rewrite story meaning, invent new scenes beyond outline scenes, or fix creative problems (e.g. an unfunny script). Trimming a very long script to a very short target replaces some line texts with short generic lines and drops surplus lines.
- **`scene.direction`** returns hints (placements, camera coverage, sound events, performance notes), not a validated `episode`; the scene builder must still place/validate actors, props and backdrops against the stage schema.
- **`revision.plan` output schema** is owned in normalised form by `conv-revise`; if that module expects different `type` strings, core should map them (the categories and params above are stable, documented and tested).
- **`brief.interpret` `locations`** are vocabulary strings; custom sets are produced by `concept.locations[]` and `outline.scenes[].set`.
- No vision, Forge, asset or render calls happen in this module, by design.
