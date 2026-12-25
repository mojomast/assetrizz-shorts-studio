# Conversational QA/repair + revision engine

Owner: `studio/conv-qa-revise`. Files: `lib/conv-qa.mjs`, `lib/conv-revise.mjs`,
`tests/conv-qa-revise.test.mjs`, this document. Both modules are pure,
deterministic, synchronous and have **no** dependency on other conversational
modules (only base `lib/*` validators, sound library, art-direction and
graphics helpers). No network, no renderer, no vision model, no voice.

---

## 1. `lib/conv-qa.mjs` — deterministic episode QA + bounded repair

### 1.1 `runQA(episode, project, options = {})`

Returns `{ ok, checks, issues, summary, stats }`.

- `checks[]`: `{ id, ok, severity: 'info'|'warning'|'error', message, evidence }`.
  A check with `ok:false` is an issue. Category-level `ok:true` checks are added
  when a category produced no failures (ids like `lines`, `overlap.actors`).
- `issues = checks.filter(c => !c.ok)`.
- `ok` is `true` when there are **no `error` issues** (warnings do not fail QA).
- `summary`: human-readable one-liner.
- `stats`: `{ duration, targetDuration, lineCount, sceneCount, actorCount, propCount, cueCount, soundCueCount, avgCps, maxCps, errors, warnings, frames }`.

Options:

| option | meaning |
| --- | --- |
| `frames` / `rendererFrames` | optional array of frame statistics `{ t?, lumaVariance?, meanLuma?, hash? }`. Numeric-only entries are ignored. When supplied, blank/frozen checks run. |
| `targetDuration` | optional override; otherwise `project.creative.brief.structured.durationSeconds`, then `project.brief.structured.durationSeconds`. |

Checks (ids are stable; per-item ids embed scene/actor/prop/line/cue indexes):

| category | ids | severity | notes |
| --- | --- | --- | --- |
| schema | `episode.schema` | error | `episode()` from `lib/network.mjs` on a clone. Deep checks still run on the raw data. |
| duration | `duration.target` | error | tolerance `±max(5s, 10% of target)`; skipped when no target exists. |
| lines | `lines.empty.<i>` (error), `lines.duplicate.<i>` (warning), `lines.pacing.<i>` (warning >20 cps, error >28 cps) | | duplicates compare normalized text; silent lines skip empty/pacing checks. |
| scenes/cast | `scenes.empty.<sid>` (warning), `scenes.cast.<sid>.<actorId>` (error, speaker has no placement in the scene), `cast.unused.<actorId>` (warning) | | |
| overlap | `overlap.actors.<sid>.<start|mid|end>.<a>|<b>` | error ≥ 50 % intersection, warning ≥ 18 % | approx actor box: `180*scale` wide × `300*scale` tall standing on placement `y`; overlap ratio = intersection / smaller box area. Placements without `start`/`end`/`path` are resolved with `position()` from `lib/stage.mjs` at scene window start/mid/end. |
| bounds | `bounds.actors.<sid>.<actorId>`, `bounds.props.<sid>.<propId>` | error | actors: x ∈ [70,1210], ground y ∈ [330,700], scale ∈ [0.35,2.5] (base + path points); props: x ∈ [24,1256], y ∈ [140,704]. |
| floating props | `props.floating.<sid>.<propId>` | error if owner not placed in scene; warning if `dx > 150*ownerScale+60` or `dy > 140` | |
| camera | `camera.speaker.<i>` (error, speaker not placed), `camera.zoom.<i>` (error), `camera.framing.<i>` (warning, speaker outside the zoomed/focused frame) | | geometry approximation: half-width = `640/zoom` centred on focus actors; 30px margin. `shot:'wide'` is always safe. |
| graphics | `graphics.invalid`, `graphics.cue.<i>`, `graphics.timing.<i>` (starts after episode), `graphics.overrun.<i>` (runs >1 s past end), `graphics.overlap.<i>.<j>` (same keyer/lane), `graphics.missingOpening` (error), `graphics.missingCredits` (error), `graphics.captionOverlap.<type>` | | cue indices are the original cue indices (aligned with repair). Opening = `title-card`/`bumper`/`explainer` starting within `min(8s, 20% duration)`; credits = `credits` starting in the second half. Caption-band check uses `SAFE_AREAS.caption` vs `CUE_LANES` from `lib/art-direction.mjs`. |
| sound | `sound.settings`, `sound.recipeSettings`, `sound.voice.<i>` (error, voice disabled), `sound.recipe.<i>` (error, `getRecipe` fails), `sound.cue.<i>` (error, invalid kind/params/gain/duration), `sound.timing.<i>` (warning, starts after episode) | | accepts normalized timeline cues (`{id,kind,start,duration,gain,recipe?,params?}`) and raw library-shaped cues. |
| art direction | `artDirection.invalid` (episode), `artDirection.creative` (`project.creative.visual.artDirection`) | error | `normalizeArtDirection` from `lib/art-direction.mjs`. |
| backdrop | `backdrop.invalid.<sid>` | error | `normalizeVectorArt` on `scene.backdrop`. |
| frames (optional) | `frames.blank` (error if all frames blank, warning if some), `frames.frozen` (warning, ≥3 consecutive identical hashes) | | blank: `lumaVariance < 0.0015`, or extreme `meanLuma` without variance. Frozen check skipped when fewer than 3 hashes. |

### 1.2 `repairCreative(project, episode, qa, options = {})`

Returns:

```js
{
  creative,      // patched deep clone of project.creative (never mutated in place)
  episode,       // patched + re-validated episode (or the best-effort clone if still invalid)
  repairs,       // [{ issueId, action }] in application order
  remaining,     // authoritative unresolved issues from a fresh runQA on the result (+ repair.budget if exhausted)
  changed,       // repairs mapped to { type:'repair', issueId, detail }
  skipped,       // issues not attempted (e.g. still-invalid schema message)
  schemaOk,      // whether the returned episode passes episode()
  exhausted,     // true when the repair budget was hit
  qa             // fresh QA result of the repaired episode
}
```

Options: `maxRepairs` (default 60, clamped 1–400), plus the QA options (`frames`,
`rendererFrames`, `targetDuration`, `maxRepairCycles` is owned by the core).

Repair mapping (single structured pass, no loop):

1. `lines.pacing.<i>`: extend duration to `len/18` cps (0.1 s granularity, clamped 1–30 s).
2. `lines.empty.<i>` / `lines.duplicate.<i>`: remove the line (descending index; the only remaining line is replaced by `(Pause.)` instead of creating an empty episode). Creative screenplay lines are patched only when `creative` lines line up 1:1 with the episode lines **and** the text matches the pre-repair episode line (manual edits in creative are never guessed).
3. `duration.target`: one multiplicative pass over non-parallel line durations toward the target (clamped 1–30 s and never below `len/20` cps). If clamping cannot reach tolerance the fresh QA reports `duration.target` as remaining.
4. `bounds.actors.*`: clamp x/y/scale (base + path points); mirrored into `creative.sceneDirections[sceneId].placements` by `actorId`.
5. `overlap.actors.*`: deterministic collision-free re-placement at all sample times; candidate x slots `140, 240, …, 1140` (closest free slot to the current x first), path points shifted by the same dx. At most 3 passes; mirrored into `creative.sceneDirections`.
6. `bounds.props.*` / `props.floating.*`: clamp; clear `ownerId` when the owner is not placed in the scene; otherwise move the prop beside the owner. Mirrored into `creative.sceneDirections[sceneId].props`.
7. `camera.speaker.*` / `camera.framing.*` / `camera.zoom.*`: place a missing speaker at a free slot (`y=560, scale=1`), then set `shot:'wide'` and clear `focus`/`zoom`. Same patch on the mirrored creative line when aligned.
8. Graphics: drop invalid cues; move cues that start after the end inside the episode or trim overruns; delay the later cue of a same-keyer overlap; add an opening `bumper` and/or `credits` when missing. `creative.graphics.cues` is mirrored when it exists.
9. Sound: drop voice cues and cues with unknown recipe/params/timing; clamp fields; move cues that start after the episode inside it; sanitize `episode.sound` (remove invalid fields / unknown recipe). Same sanitization for `creative.sound` (`recipe`, `cues`/`soundCues`).
10. `artDirection.invalid` / `artDirection.creative`: remove the invalid value. `backdrop.invalid.<sid>`: remove the invalid backdrop (and mirrored sceneDirection backdrop/vectorArt).
11. `frames.blank` / `frames.frozen`: never repaired (no frame data is invented); they stay in `remaining`.

Honesty/bounds:
- Repairs stop as soon as `maxRepairs` actions have been recorded (`exhausted:true`, `repair.budget` appended to `remaining`). No changes are applied after the budget is hit.
- `remaining` is computed by running `runQA` again on the returned episode, so it reflects reality rather than bookkeeping.
- If the repaired episode still fails `episode()`, `schemaOk:false` and `remaining` contains `episode.schema`.
- Callers must not loop `repairCreative` more than `project.provider.budgets.maxRepairCycles` (default 2); a second pass only makes sense after new content was written.

---

## 2. `lib/conv-revise.mjs` — revision planning + application

Exports: `detectRevisionIntent`, `normalizeRevisionPlan`, `normalizeSelection`,
`planRevisionDeterministic`, `applyRevisionPlan`, `applyToEpisode`, helpers
`findCharacter`, `detectCharacterInText`, `characterFromSelection`,
`sceneFromSelection`, `lineRangeFromSelection`, `ordinalSceneIndex`, `mapLocation`,
`recipeForLocation`, constants `SUPPORTED_OPS`, `REVISION_LIMITS`, `LIGHTING`,
`SOUND_TARGETS`, `SOUND_ACTIONS`, `ANIMATION_MODES`, `SELECTION_KINDS`,
`DEFAULT_RECIPES`, `LOCATION_KEYWORDS`.

### 2.1 `detectRevisionIntent(text)`

Returns `{ revision, primary, intents, constraints:{preserveEnding}, confidence, text }`.
Generic keyword heuristics, no prompt-specific rules. Intent types and payload:

| type | payload | trigger examples |
| --- | --- | --- |
| `funnier` | – | "make it funnier", "more jokes" |
| `tone` | `tone` (`funnier`/`dramatic`/`scarier`/`serious`/…) | "more dramatic", "scarier" |
| `rewrite_ending` | – | "rewrite the ending", "make the ending happier" |
| `rewrite_scene` | – | "rewrite scene-2" |
| `preserve_scene` | – | "preserve the second scene", "don't touch scene 2" |
| `remove_scene` | – | "remove the second scene" |
| `replace_scene` | `description`, `ref` | "replace the second scene with a press conference", "replace this with a courtroom scene" |
| `shorten_scene` | `factor`, `how`, `ref` | "shorten the second scene" |
| `timing` | `factor`, `how`, `section` | "twice as fast", "20% faster", "slower", "make this section twice as fast" |
| `remove_character` | `target` \| null | "remove the character Milo", "write out Dr. Vex" |
| `add_character` | `name` \| null, `description` | "add a new character named Zara" |
| `rename_character` | `from`, `to` | "rename Dr. Vex to Dr. Malice" |
| `character_trait` | `trait`, `category` (`appearance`/`personality`), `pronoun`, `raw` | "make the villain more intimidating", "make him look more confused", "give her a new outfit" |
| `sound` | `target` (`music`/`sfx`/`ambience`/`jingle`/`alarm`/`voice`/`all`), `action` (`remove`/`add`/`adjust`), optional `gain` | "remove the background music", "add a jingle", "add an alarm", "turn down the sfx", "add some ambience" |
| `visual` | optional `lighting` (`day`/`dusk`/`night`), `location`, `background`, `artDirection` | "make the lighting night", "move the location to a restaurant", "change the background to a moon base", "make it look noir" |
| `audience` | `audience` (`kids`/`teens`/`adults`) | "make it for kids" |
| `genre` | `genre` (closed list) | "change the genre to horror" |
| `add_commercial` | `kind` (`commercial`/`psa`), `instruction` | "add a commercial", "add a P.S.A. about recycling" |
| `running_joke` | `text` | "add a running joke about the coffee machine" |
| `animation_only` | `mode` (`animation_only`/`redo`) | "redo the animation, keep the dialogue", "animation only" |
| `preserve_ending` | – | "preserve the original ending", "don't change the ending" |
| `undo` | – | "undo", "rollback", "revert" |
| `improve` | `instruction` | "make it better", "polish the script" |

No intent matched (questions, comments, "hello", "thanks") → `revision:false`,
`primary:null`. `preserve_ending` is a constraint: it is kept in `intents` and
`constraints.preserveEnding`, but `primary` prefers the first mutating intent.

### 2.2 Plan schema (strict)

```jsonc
{
  "version": 1,
  "summary": "≤240 chars",
  "intent": "≤120 chars",             // optional label (primary intent; longer values are trimmed)
  "operations": [ /* 1..12 ops, table below */ ],
  "preserve": { "ending": true, "scenes": ["scene-3"], "characters": ["char-vex"] }, // optional
  "selection": { /* normalized selection */ }, // optional, informational scope
  "reply": "≤400 chars",              // optional assistant text
  "action": "undo"                    // only with undo-only operations
}
```

Plan-level unknown keys are rejected. `preserve` operations are also hoisted
into `plan.preserve`. Arrays are bounded: ≤12 operations, ≤40 lines per scene
op, ≤20 ids per preserve list. Strings are trimmed/collapsed and length-checked.
Line `duration` is clamped to 1–30 s; other numbers out of range are rejected.
Unknown `op`, unknown op fields, missing required fields, unknown scene/character
ids, unknown recipes/art directions/genres/tones/lighting, `sound.voice` adds,
`preserve` without a target and empty operations all throw `Revision plan: …`.

| op | required | optional | notes |
| --- | --- | --- | --- |
| `scene.replace` | `sceneId` \| `sceneIndex`; one of `lines`/`instruction`/`description` | `title` ≤60, `description` ≤300, `location` (valid or mapped), `lighting`, `lines[]`, `instruction` ≤400, `scaffold` | normalizer resolves `sceneIndex` → `sceneId`. |
| `scene.rewrite` | `sceneId` \| `sceneIndex`; `lines` or `instruction` | `lines[]`, `instruction` | |
| `scene.remove` | `sceneId` \| `sceneIndex` | | last scene cannot be removed. |
| `scene.add` | – | `title`, `location` (default `studio`), `lighting`, `kind` (`standard`/`commercial`/`psa`), `instruction`, `description`, `lines[]`, `afterSceneId`, `position` (`start`/`end`), `scaffold` | `position:'start'` inserts at the front; planner uses it for "open with a commercial". |
| `scene.move` | `sceneId` \| `sceneIndex`, `toIndex` 0..scenes-1 | | |
| `ending.rewrite` | `lines` or `instruction` | | targets the last scene; `lines` replaces the last *k* lines. |
| `character.rename` | `characterId`, `name` ≤48 | | id and rig stay. |
| `character.remove` | `characterId` | `reassignTo` (another character) | cannot remove the only character. |
| `character.add` | `character.name` ≤48 | `role`, `description`, `personality`, `appearance`, `rig`, `emotion` | id generated `char-<slug>[-n]`. |
| `character.update` | `characterId` + ≥1 field | `name`, `role`, `appearance` ≤300, `personality` ≤300, `description` ≤300, `emotion` (8 presets), `acting` (acting preset ≠ auto), `rig` | |
| `character.replace` | `characterId`, `character.name` | `character.{role,description,personality,appearance,rig,emotion}` | id preserved. |
| `tone` | `tone` ∈ `TONES` | `sceneId`, `instruction` | |
| `genre` | `genre` ∈ closed list | | |
| `audience` | `audience` ∈ `kids/family/general/teens/adults` | | |
| `visual` | ≥1 of `background`, `location`, `lighting`, `artDirection`, `era`, `palette`, `description` | `sceneId`/`sceneIndex` | |
| `sound` | `target` ∈ `music/sfx/ambience/jingle/alarm/voice/all`; `action` ∈ `remove/add/adjust` | `recipe` (must exist), `gain` 0.05–4 (required for `adjust`, forbidden otherwise), `sceneId`, `label`, `instruction` | `add` defaults recipe per target (`music_warm_pad`, `commercial_jingle_sting`, `oven_timer_beep`, `impact_thud`, `amb_studio_room`). Voice adds rejected. |
| `timing` | `factor` ∈ [0.25, 4] | `sceneId` \| `sceneIndex`, `lineRange:{start,end,sceneId?}`, `instruction` | `factor` is a **duration multiplier**: `newDuration = oldDuration * factor`. "twice as fast" ⇒ 0.5, "twice as slow" ⇒ 2, "faster" ⇒ 0.8, "slower" ⇒ 1.25, "shorten" ⇒ 0.7. New durations clamp to 1–30 s. |
| `animation` | `mode` ∈ `animation_only`/`redo` | `sceneId`, `instruction` | dialogue untouched. |
| `preserve` | ≥1 of `ending`, `scenes[]`, `characters[]` | | |
| `running_joke` | `text` ≤240 | `sceneId`, `characterId` | |
| `improve` | `instruction` ≤400 | | |
| `undo` | – | | |

Characters: `characterId` resolves an id or (case-insensitive) a display name to
the stored id. Line speakers in `lines[]` resolve the same way (`speaker`,
`characterId` or `character`); normalized lines keep both `characterId` and the
character's display `speaker` name.

### 2.3 Selection context

`selection` (third argument of `planRevisionDeterministic`, also accepted by
`normalizeSelection` / `normalizeRevisionPlan`):

```jsonc
{
  "kind": "character|scene|line|range|time|text",   // optional
  "id": "…",                    // optional shorthand for character/scene
  "characterId": "char-milo",   // validated against creative.characters
  "sceneId": "scene-2",         // or sceneIndex (0-based)
  "lineRange": { "start": 0, "end": 1, "sceneId": "scene-1" }, // 0-based inclusive
  "start": 0, "end": 12,        // optional time range, seconds (informational)
  "text": "…"
}
```

Scope rules used by `planRevisionDeterministic`:

- "make **him/her/them/this character** look more confused" → selected character (`character.update` + acting/emotion cues).
- "replace **this/that/selected** with a courtroom scene" → selected scene (`scene.replace`).
- "make **this section** twice as fast" + `lineRange` → `timing` scoped to that line range (scene-local indices when `sceneId` is present, global flattened screenplay/episode indices otherwise).
- "make **this scene** slower" + `sceneId` → `timing` scoped to that scene.
- Without selection, pronouns/`this` fall back to detectable scene/character references; if nothing resolves, no plan is produced (`revision:false`, explanatory `reply`).

### 2.4 `planRevisionDeterministic(text, project, { selection } = {})`

Pipeline: `detectRevisionIntent` → per-intent op synthesis using scene ordinals
("first/second/third/last scene", "scene 2", `scene-2`, scene title/location
mention), character names/roles ("villain"/"antagonist" → character with role
matching villain/antagonist/enemy/nemesis, "hero"/"protagonist", "sidekick",
"robot", "narrator", "scientist") → selection resolution → `normalizeRevisionPlan`.

Returns `{ revision, plan, intents, reply, warnings? }`. When the text is chat,
or no target resolves / no op is produced, returns `{ revision:false, plan:null,
intents, reply }` (and never throws).

Intent → operation highlights:

- "preserve scene X" / "don't touch scene 2" → `preserve {scenes:[id]}` (the scene is skipped by every other op, including `scene.replace`/`scene.remove`); "remove the second scene" → `scene.remove`.
- funnier/"first scene funnier" → `tone(funnier[, sceneId])`; character traits → `character.update` (appearance vs personality vs both by wording; known trait → `acting`/`emotion` cue, e.g. intimidating ⇒ deadpan, confused ⇒ think + suspicious). "make it look noir" is treated as a visual look, not a character trait.
- "replace ... with X" → `scene.replace` with `description`, `location: mapLocation(X)`, `instruction`, **no lines** ⇒ needs writing.
- rewrite ending → `ending.rewrite {instruction}` (no lines); "preserve the original ending" → `preserve {ending:true}` and `plan.preserve.ending`.
- remove/add/rename/replace character → `character.remove/add/rename/replace`; bare "remove X" is treated as a character only when X is not a reserved word (music, scene, lighting, …).
- music/sfx/ambience/jingle/alarm → `sound` ops; volume words → `action:'adjust'` with gain 0.6 (quieter) / 1.4 (louder).
- lighting/location/background/look → `visual` (single `op` carrying all detected visual fields).
- commercial/PSA → `scene.add {kind, title, location:'studio', instruction, scaffold:true}`.
- timing/shorten → `timing {factor, sceneId?, lineRange?}`.
- animation only/redo → `animation {mode, sceneId?}`.
- kids/adults/teens → `audience`; genre → `genre`.
- running joke → `running_joke`; improve → `improve`.
- undo/rollback/revert → `{operations:[{op:'undo'}], action:'undo'}`.

`planRevisionDeterministic` is the **offline/mock path**. With a configured
model, the core may ask the model for `revision.plan` JSON and pass it through
`normalizeRevisionPlan` instead; the normalized schema is identical.

### 2.5 `applyRevisionPlan(project, plan, { latestEpisode, locks, protected } = {})`

Returns:

```js
{
  creative,            // NEW deep-cloned creative state (project.creative is never mutated)
  changed,             // [{ op, target, detail }] including skipped/protected entries
  preserved,           // evidence list (see below)
  affectedScenes,      // scene ids that need restaging/camera/art rebuild
  requiresRebuild,     // core should call buildEpisode(projectWithCreative)
  needsWriting,        // scene ids whose lines must be written by the model (or deterministic writer)
  warnings,            // human-readable conflicts/protections
  summary,             // one-line summary for the assistant reply
  animationOnly,       // true when an animation-only op was applied
  undo,                // true when the plan asked for undo (no creative mutation)
  preservedSpec,       // { ending, scenes[], characters[] } merged from plan.preserve + preserve ops
  requiresModelRewrite // true for tone/improve (dialogue flagged, not rewritten deterministically)
}
```

`latestEpisode` is accepted for call-site symmetry; `applyRevisionPlan` works
purely on `project.creative` (line-level changes are derived from the plan, not
from the episode). `locks` / `protected` add to `project.protected`:
`{ characters[], scenes[], tracks[] }` (also accepts `episodeTracks`; a `music`
lock also honours `sound`/`soundtrack`/`audio`; `sfx`/`ambience`/`jingle`/`alarm`
honour `sound`/`audio`; `all` locks everything). Protected or plan-preserved
characters/scenes are **never mutated**; the op is skipped and recorded in
`changed` (`skipped (protected/preserved)`) and `warnings`.

Immediate creative semantics per op:

- **scene.replace / scene.rewrite**: sets `title/description/location/lighting` (replace), drops `sceneDirections[sceneId]`, sets `affectedScenes` + `requiresRebuild`.
  - `lines` supplied → mapped to creative lines `{speaker, characterId?, text, duration, action?, emotion?, silent?}`, `scene.cast` recomputed, `needsWriting` cleared.
  - No `lines` → `scene.lines = []`, `scene.cast = []`, `scene.needsWriting = true`, `scene.instruction = instruction ?? description`, id added to `needsWriting`.
- **scene.remove**: removes scene + `sceneDirections` entry (not the last scene).
- **scene.add**: new id `scene-<n>`, inserted at the front (`position:'start'`), after `afterSceneId`, or appended. `lines` supplied → used. `kind` `commercial`/`psa` without lines → deterministic 3-line scaffold built from existing character names (lines carry `scaffold:true`); otherwise `needsWriting`. `affectedScenes` includes the new scene (additions are not in `preserved`; "ending" evidence still refers to the original final scene).
- **scene.move**: reorders `screenplay.scenes`; all scenes with lines become "touched" (global line order changes on rebuild).
- **ending.rewrite**: last scene. If `plan.preserve.ending` (or preserve op) → skipped with warning. With `lines` → replaces the final *k* lines (or all lines when the scene has fewer); without → `scene.needsWriting = true`, id in `needsWriting`, `sceneDirections` cleared. Marks the ending as targeted (no "ending preserved" evidence).
- **character.rename**: updates `characters[].name`, scene `cast` names, and creative line speakers/`characterId`; id + rig preserved. Line hits make those scenes touched.
- **character.update**: merges fields; a `name` change also performs rename; `rig`/`role`/`emotion`/`acting` stored on the character; `affectedScenes` = scenes where the character speaks (performance rebuild). Line text untouched.
- **character.remove**: removes the character; drops it from placements and prop owners in `sceneDirections`; drops or reassigns (`reassignTo`) its lines; scenes left with zero lines get `needsWriting`.
- **character.add**: appends `{id:'char-<slug>', name, role, description, personality?, appearance?, rig?, emotion?, addedByRevision:true}`; never writes dialogue; `requiresRebuild:true`.
- **character.replace**: replaces fields on the same id (identity preserved); name change renames speakers.
- **tone**: sets `creative.tone`, `concept.tone`, `brief.structured.tone`; per target scene `scene.tone`, `sceneDirections[sceneId].tone` (+ `toneNote`); `affectedScenes` = targeted scenes (all by default); `requiresRebuild:true`, `requiresModelRewrite:true`; `needsWriting` is **not** set (the core decides whether to ask the model to rewrite lines).
- **genre**: `creative.genre`, `brief.structured.genre`, `concept.genre`. No rebuild required.
- **audience**: `creative.audience`, `brief.structured.audience`; `kids` appends constraints `family-friendly`, `no graphic violence`, `no strong language`. No rebuild required.
- **visual**: `artDirection` (validated id or `default`), `era`, `palette`, `description`, global `background`/`lighting` (when no `sceneId`) on `creative.visual`. Per target scene: `location`, `lighting`; `background`/location clears `sceneDirections[].backdrop`/`vectorArt` and sets `backdropPrompt`; `scene.backdropStale = true`. `affectedScenes` = targets; `requiresRebuild:true`; line text untouched.
- **graphics** `{action: add|remove|update, cueType, sceneId?, title?, detail?, style?, size?: bigger|smaller, hold?: longer|shorter, items?, ...}`: patches `episode.cues` without a rebuild and is remembered in `creative.graphics.edits`, so later rebuilds keep it. Added wording comes from the scene; numbers and options must come from the script or the request. A removed title or credits is not reported as missing by QA.
- **sound** (creative shape: `creative.sound` may hold `cues[]`, `soundCues[]`, `creative.soundCues[]`, `music{}`, `recipe`):
  - `remove`: filters matching cues from every cue array (`music` = kind/bus `music` or recipe `music_*`/category music; `ambience` = kind/bus ambience or `amb_*`; `sfx` = sfx kind/bus/non-music non-ambience; `jingle` = recipe/label contains jingle; `alarm` = `oven_timer_beep`/label alarm; `voice` = voice/dialogue; `all`). Music also sets `sound.music={enabled:false}` (merging), `sound.removeMusic=true`, drops a music `sound.recipe`. `sound.cues` is created only for `add`/`adjust`.
  - `add`: pushes a library cue `{recipe, at:0, gain (dB; -6 for music/jingle), label, loop?, duration?}` into the primary cue array (creating `sound.cues`); recipe validated with `getRecipe`.
  - `adjust`: multiplies gain (`timeline gain × g` clamped 0–2; library dB `+ 20·log10(g)` clamped −48..12) for matching cues.
  - `requiresRebuild:true` always when not locked/skipped.
  - **Locked tracks** → skipped with warning, no rebuild flag.
- **timing**: scales line durations (`round1(clamp(d* factor,1,30))`) for the target scope: `sceneId` (or `lineRange.sceneId`) → that scene; `lineRange` without scene → global flattened line indices; none → all scenes. Untouched scenes keep identical line hashes. `affectedScenes` = scenes with changed lines; `requiresRebuild:true`.
- **animation**: sets `creative.animation = {mode, only, sceneId?, instruction?}` and `sceneDirections[sceneId].reperformance = true`; `animationOnly:true`, `requiresRebuild:true`, **no screenplay/line changes**, `needsWriting` empty.
- **running_joke**: appends `{text, sceneId?, characterId?}` to `creative.runningJokes` + `concept.runningJokes`, and to `scene.notes` when scoped.
- **improve**: appends `instruction` to `creative.directives`; flags all scenes; `requiresRebuild:true`, `requiresModelRewrite:true`.
- **undo**: no creative mutation; `undo:true`; core restores the previous version from `project.versions`.

After the loop `creative.outline.scenes` is re-derived from
`creative.screenplay.scenes` (id, title, location, lighting, kind, description,
cast, lineCount, needsWriting) and `creative.revisionPlan = plan`.

`preserved` evidence entries:

| `what` | fields | meaning |
| --- | --- | --- |
| `scene:<id>` | `sceneId, lines, hash, reason:'not targeted'|'preserved by plan'` | line hash (speaker/characterId, normalized text, duration×100) identical before/after and not touched by any op |
| `ending` | `sceneId, lines, hash, reason:'ending not targeted'|'preserved by plan'` | the **original** last scene's lines are unchanged (still detected even when scenes are appended after it); absent when an ending rewrite/replacement was applied |
| `dialogue` | `lines, hash, reason:'animation-only revision keeps dialogue'` | all creative lines identical under animation-only plans |
| `character:<id>` | `characterId, reason:'unchanged'|'preserved by plan'` | identity fields unchanged / protected by plan |

### 2.6 `applyToEpisode(episode, plan, project, { locks, protected } = {})`

Patches a validated episode directly for changes that need no scene writing,
and reports `requiresRebuild` when the core must rebuild from creative instead.
Inputs are never mutated. Returns
`{ episode, changed, preserved, affectedScenes, requiresRebuild, needsWriting, warnings, summary, animationOnly }`.
`episode` is re-validated with `episode()`; if validation fails the original
episode is returned with `requiresRebuild:true` and a warning.

| op | direct episode effect | `requiresRebuild` |
| --- | --- | --- |
| `character.rename` / `update` / `replace` | renames `stage.actors[].name` (cast/speaker indices resynced), sets `actor.role`/`actor.emotion`, applies `acting` (`line.acting`) and `emotion` (`line.direction[actorId].emotion`) to all lines of that actor | false (true if the actor is missing → rebuild) |
| `character.remove` | removes actor, its placements, prop ownership, and its lines (or reassigns to `reassignTo`) | false (true if zero lines remain) |
| `character.add` | deferred to builder | true |
| `sound remove` | filters `episode.soundCues` (music removal also drops a `music_*` `episode.sound.recipe`); jingle/alarm/sfx/ambience/voice matching as in 2.5; `all` clears all cues | false |
| `sound add` | appends a timeline cue `{id, kind: music|ambience|sfx, label, start:0, duration: natural, gain: 0.5 for music else 1, recipe, loop}` (jingle/alarm are `kind:'sfx'` so background-music removal never deletes them) | false |
| `sound adjust` | multiplies timeline gain by `op.gain` clamped 0–2 | false |
| `visual lighting` | `stage.scenes[].lighting` | false |
| `visual location` | `stage.scenes[].location` (+ removes stale backdrop) | false |
| `visual artDirection` | `episode.artDirection` | false |
| `visual background` | removes scene backdrops (art must be regenerated) | true |
| `timing` | scales `episode.lines[].duration` within the scene/range scope (scene-local indices when a scene is selected, global episode indices otherwise), clamped 1–30 s, 0.1 granularity | false |
| `animation` | no episode change (dialogue hash preserved) | true |
| `scene.replace` / `scene.rewrite` | with `lines` whose speakers map to stage actors: replaces the scene's lines (actorId/speaker resolved, optional `emotion` → direction, `shot:'auto'`), updates `scene.name`/`location`/`lighting`; without `lines` (or unresolvable speaker): updates scene meta only and leaves old lines until rewritten | false with lines; true + `needsWriting:[sceneId]` otherwise |
| `ending.rewrite` | with lines: replaces the final *k* lines of the last scene (preserve-ending wins); without lines: `needsWriting:[lastSceneId]` | false with lines; true otherwise |
| `scene.remove` / `scene.add` / `scene.move` | structural; no direct mutation | true |
| `tone` / `improve` | dialogue must be rewritten | true |
| `genre` / `audience` / `running_joke` / `preserve` / `undo` | no episode change (metadata lives in creative/version history) | false |

`preserved` for `applyToEpisode` is the same evidence shape (per-scene hashes,
`ending`, `dialogue`, `ending` preserved by plan).

### 2.7 Core integration contract (revision turn)

```js
// 1. Interpret the user's revision message.
const det = detectRevisionIntent(text);
if (!det.revision) { /* assistant reply/chat; no writes */ }
let plan;
// Model path (preferred when a model is configured): ask `revision.plan`, then
//   plan = normalizeRevisionPlan(modelJson, project);      // throws typed errors → 1 repair call
// Offline/mock path:
const detPlan = planRevisionDeterministic(text, project, { selection });
if (!detPlan.revision) { /* assistant reply, no writes */ }
plan = detPlan.plan;

// 2. Undo / rollback: plan.action === 'undo' or plan.operations only undo
//    → core restores the previous version from project.versions (checked save).

// 3. Apply to creative (pure; returns a clone).
const applied = applyRevisionPlan(project, plan, {
  latestEpisode: networkEpisode,
  locks: project.locks,            // or { characters, scenes, tracks } from manual locks
  protected: project.protected,
});
let creative = applied.creative;

// 4. If the model path is used and tone/improve was requested, or any scene is in
//    needsWriting, the core asks the scene writer to write those scenes and
//    assigns the returned lines:
//      creative.screenplay.scenes.find(s => s.id === sceneId).lines = lines; // [{speaker|characterId,text,duration,...}]
//      delete scene.needsWriting; delete scene.instruction;
//    Then rebuild:
const built = buildEpisode({ ...project, creative });     // lib/conv-scene.mjs (other owner)
let episode = built.episode;
// 5. QA + bounded repair (at most budgets.maxRepairCycles, default 2):
for (let cycle = 0; cycle < maxRepairCycles; cycle++) {
  const qa = runQA(episode, { ...project, creative }, { frames: optionalFrameStats });
  if (qa.ok) break;
  const fixed = repairCreative({ ...project, creative }, episode, qa);
  creative = fixed.creative;
  episode = fixed.episode;          // already re-validated when fixed.schemaOk
  if (!fixed.exhausted && fixed.remaining.filter(i => i.severity === 'error').length === 0) break;
}
// 6. Save version (label/reason:'revision'), checked episode.save, assistant reply
//    built from applied.summary + preserved evidence.
```

- **Episode-only sound/lighting/timing/rename/remove** plans may skip
  `buildEpisode` by calling `applyToEpisode(latestEpisode, plan, project)`;
  when the result has `requiresRebuild:false` and no `needsWriting`, continue
  with `qa = runQA(result.episode, ...)` and save. When `requiresRebuild:true`
  or `needsWriting.length`, fall back to steps 4–5 (keep the `creative` from
  `applyRevisionPlan` so both stay in sync).
- Scene rewrites supplied by the model belong in `plan.operations[].lines`
  (schema-normalized); alternatively assign them post-apply and clear
  `needsWriting` as in step 4.
- `tone`/`improve` only flag scenes (`requiresModelRewrite:true`,
  `affectedScenes`), they do not invent dialogue.
- Deterministic scaffold scenes (`scene.add` commercial/PSA) are already
  complete (`needsWriting` empty) and only need `buildEpisode`.
- Undo/versions/checkpoint replies stay core-owned.

#### Test D-like walkthrough

Input: "Replace the second scene with a press conference, make the villain more
intimidating, remove the background music, and preserve the original ending."

1. `detectRevisionIntent` → `replace_scene("press conference", ref:"second")`,
   `character_trait("intimidating", "appearance")`, `sound(music, remove)`,
   `preserve_ending`.
2. `planRevisionDeterministic` → ops:
   `scene.replace{sceneId:"scene-2", description:"press conference", location:"studio", instruction:…}`,
   `character.update{characterId:"char-vex", appearance:"more intimidating…", personality:"more intimidating…", acting:"deadpan", emotion:"deadpan"}`,
   `sound{target:"music", action:"remove"}`, `preserve{ending:true}`; `plan.preserve.ending = true`.
3. `applyRevisionPlan` → `needsWriting:["scene-2"]`, `requiresRebuild:true`,
   `affectedScenes:["scene-2", <villain speaking scenes>]`; scene 2 becomes a
   placeholder (`lines:[]`, `needsWriting:true`); villain keeps id `char-vex`
   and rig; music cues removed from `creative.sound.cues` (`music.enabled=false`);
   `preserved` contains `ending` (hash equal to the original scene 3 lines),
   `scene:scene-1` and untouched characters. Supplying `lines` on the
   `scene.replace` op replaces scene 2 immediately and empties `needsWriting`.
4. `applyToEpisode` with the same plan (and supplied lines) patches scene-2
   lines, removes music `soundCues` (keeps ambience/sfx/jingle), sets the
   villain actor's emotion/acting cues, and the scene-3 line hash still equals
   the original.

---

## 3. Limits and known gaps

- QA overlap/camera checks are geometry approximations on a 1280×720 stage;
  they do not evaluate real rig sprites, z-order occlusion, or rendered pixels.
  Frame checks rely entirely on caller-supplied luma variance/hashes.
- `runQA` uses `episode()` from `lib/network.mjs`; a schema-invalid episode
  always fails QA, and `repairCreative` can only recover from schema problems
  that the structured repairs above address (anything else stays in `remaining`
  with `schemaOk:false`).
- Creative line patches from repair only apply when creative lines and episode
  lines align 1:1 and the text matches; otherwise only the returned episode is
  repaired and rebuilding from the untouched creative could reintroduce the
  issue (the core should rebuild from `fixed.creative` and re-run QA).
- Intent detection is keyword heuristics for the offline/mock path; unusual
  phrasing can produce no plan (handled honestly with `revision:false`), and
  contradictory requests keep their literal plan (e.g. rewrite ending +
  preserve ending → preserve wins with a warning).
- The deterministic planner never writes dialogue: `scene.replace`/`rewrite`,
  `ending.rewrite`, `tone` and `improve` need either supplied `lines` or the
  configured model; `scene.add` scaffolds exist only for commercial/PSA.
- `mapLocation` maps free-text places onto the closed stage location vocabulary
  (courtroom/press room → `studio`, etc.); the descriptive text is preserved in
  `scene.description` / `backdropPrompt`.
- `applyToEpisode` cannot add scenes/actors or regenerate backdrop vector art;
  those return `requiresRebuild:true`.
- `applyRevisionPlan` accepts `latestEpisode` for symmetry but does not diff
  against it; preservation is proven against the pre-plan creative snapshot.
