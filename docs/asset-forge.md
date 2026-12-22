# Asset Forge — autonomous missing-asset lifecycle

Asset Forge closes the gap between a library request and a published, pinned resource:

```
request (open) -> generating -> review draft -> published item + fulfilled request (resource pin) -> episode pin
                       \-> failed (attempts exhausted, diagnostics kept)
        \-> cancelled (review draft removed)
```

It uses the existing SQLite creative library (`server/library.mjs`) as the single source of truth: requests are ordinary library `requests` entries (with extra fields preserved by the queue), candidates are ordinary versioned resources, and every write goes through the library API with its own scope and revision checks. There is no `eval`, no generated code execution, no network call, no paid service and no voice path.

Files added or changed:

| File | Purpose |
| --- | --- |
| `lib/asset-forge.mjs` | Declarative spec schemas, presets, deterministic generation, content/spec hashes and reuse matching. Pure; no I/O. |
| `server/asset-forge.mjs` | `createForge(library, options)` — durable state machine, recovery, direct methods and HTTP handler. |
| `tests/asset-forge.test.mjs` | Lifecycle, reuse, security, retries, recovery, concurrency and HTTP tests. |
| `docs/asset-forge.md` | This document. |
| `public/library.mjs` | Small additive request-panel hook (Forge / Approve & publish / Cancel buttons and a "Generate & validate now" checkbox). |

`server/library.mjs` and `server/network.mjs` are **not** modified here. The library already persists arbitrary extra request fields (`queue()` spreads the request patch), already has a closed-status list that frees deduplication, and already enforces the 16 KiB request limit. `server/network.mjs` is wired by the coordinator (see [Wiring](#wiring-servernetworkmjs)).

## Durable request state

A forge request is a library request entry with these additional fields:

| Field | Meaning |
| --- | --- |
| `forge` | Forge marker/version (`"1.0.0"`). Manual queue entries are adopted on first `run`. |
| `spec` | Normalized declarative spec (see below). Re-validated on every run. |
| `specHash` | SHA-256 of canonical JSON of the normalized spec. |
| `generatorVersion` | Generator version recorded at claim time. |
| `reviewPolicy` | `"review"` (default) or `"autoPublish"`. |
| `attempts` | Number of generation attempts claimed (bounded by `maxAttempts`). |
| `diagnostics` | Last 6 failure records `{attempt, at, stage, message}`; `stage` is `generate`, `validate`, `save`, `publish` or `recover`. |
| `evidence` | Validation evidence: hashes, candidate pin, `validated` steps, checks, provenance summary, license, reuse details. |
| `candidate` | `{id, version}` of the review draft / published candidate. |
| `resource` | Publication pin `{id, version}` once fulfilled. |
| `resolution` | `"generated"` or `"reused"` on fulfilment. |
| `reused` | `true` when an existing publication was linked. |
| `submittedAt`, `updatedAt`, `lastAttemptAt`, `generatedAt`, `publishedAt`, `resolvedAt`, `approvedBy`, `reviewedAt`, `failedAt`, `lastError`, `cancelledAt`, `cancelledDraft`, `recoveredAt` | Timestamps and audit fields (`Date.now()` by default; injectable via `options.now`). |
| `requestedBy`, `priority`, `idempotencyKey`, `type`, `description`, `status`, `created`, `updated` | Existing library request fields. `created`/`updated` remain library revisions. |

Request statuses: `open`, `generating`, `review`, `fulfilled`, `failed`, `cancelled`. There is no separate `published` request status: the **item** moves to `published` and the request moves to `fulfilled` with `resource: {id, version}` and `resolution: "generated"`. Closed statuses (`fulfilled`, `failed`, `cancelled`) are in the library's closed set, so the brief becomes requestable again.

`candidate` and `resource` are exact `{id, version}` pins. When a request is fulfilled by reuse, both point at the existing publication and `evidence.reuse` records `{matchedBy, resource, hash, name}`.

### Revision accounting and atomicity

All library calls are synchronous, so a single forge method never interleaves with another operation in the same process. Every write re-reads the current library revision. A client-supplied optimistic `revision` (HTTP body field or `{revision}` option) is checked before any write; a stale value returns `409` with the current revision in the body.

- Rejected inputs, missing edit scope, unknown IDs, stale revisions, invalid transitions, tampered stored specs and failed candidate validation never change the library revision or write rows.
- The library API advances its revision once for every accepted write, including request updates. Therefore a **recorded failed attempt** advances the revision by exactly two steps (claim `generating` + record the failure) and writes no resource rows. A terminal failure with drafts left from a later stage (for example publication failure) cleans those drafts up, one extra step.
- Per attempt success: claim (`+1`), save review draft (`+1`), mark request `review` (`+1`); with `autoPublish` add publish (`+1`) and fulfil (`+1`). Approval adds publish (`+1`) and fulfil (`+1`). Reuse adds claim (`+1`) and fulfil (`+1`).
- No candidate resource row is saved unless the library's own `normalize`/`save` validation accepts it (checked first with `preview:true`, which rolls back and does not bump the revision). A failed save or preview therefore cannot leave an orphan draft.

## Declarative generation specs

`normalizeSpec(input, {brief, type})` validates a spec strictly against closed per-type schemas and returns a normalized, idempotent spec. Common rules:

- Only known fields are accepted; unknown fields fail with `400`.
- Input must be plain JSON: depth ≤ 20, arrays ≤ 128, objects ≤ 64 fields, finite numbers only, strings ≤ 4000 characters, no control characters, no `__proto__` / `prototype` / `constructor` keys.
- `type` must be one of `prop`, `motion`, `camera`, `scene`, `character`, `graphics` and must match the request type.
- Common optional fields: `preset` (curated template, aliases accepted), `name` (bounded string), `tags` (≤ 12 tags, normalized lowercase `[a-z0-9_.:-]`), `reuse` (boolean, default `true`).
- Normalized specs must serialize to ≤ **6144 bytes** (`413` otherwise) so the full request stays under the library's 16 KiB cap.
- Brief heuristics only fill fields the explicit spec left open (for example a color word, a gesture word, "night kitchen", "close-up", "MARNIE", or "breaking news"). Explicit spec fields always win. If no spec and no recognizable hint exist, submission fails with `400`.
- Every preset normalizes idempotently: storing the normalized spec on the request and re-normalizing it on `run` produces the same spec and `specHash`.

Deterministic identity:

- `specHash = sha256(JSON.stringify(canonical(spec)))`.
- Candidate item ID = `forge-<type>-<first 10 hex of sha256(generatorVersion + "\n" + specHash)>` and starts at version `1.0.0`; an occupied patch version moves to the next free `1.0.x`.
- Item content hash = library's own `{type, data}` hash: `sha256(JSON.stringify(canonical({type, data})))`.
- Generation depends only on the normalized spec (never on the clock, randomness or request ID), so replay produces identical content. Request ID, brief, generator version and preset are recorded separately in provenance (`item.provenance`), which is not part of the content hash.

### Presets

`listPresets()` / `GET /api/tv/forge/presets` returns all names. Starter-backed presets copy the published starter payloads, so an unmodified preset request produces the identical content hash and resolves by reuse to the existing starter publication instead of generating a duplicate.

| Type | Presets (starter-backed in bold) |
| --- | --- |
| `prop` | **fridge** (alias refrigerator), **milk-carton** (carton), **cup** (coffee-cup), **cake** (wedding-cake), **dishwasher**, **tray**, **bouquet** (flowers), **balloons**, **podium**, **clipboard**, **pot**, **ladle**, **bowl**, **phone** |
| `scene` | **kitchen**, **banquet**, **classroom**, **library**, studio, cafe (aliases: banquet-hall, reading-room, school) |
| `camera` | **wide**, **follow**, **left**, **right**, **insert**, **two-shot**, **establish**, **speaker**, **reaction**, **detail**, **group** (aliases: close-up, closeup, tight) |
| `character` | **marnie**, **milo**, **verity**, **nana**, **gull**, **crumb**, **priya**, **theo** (aliases: gideon, lachlan) |
| `motion` | gestures: wave, point, bow, shrug, celebrate, step, nod; keyframe templates: curious-tilt (alias curious), double-nod, sway-loop (alias sway) |
| `graphics` | **breaking-news**, **opening**, **credits**, **weather**, lower-third, scoreboard, countdown, coming-up, chart (aliases: breaking-news-banner, station-opening, rolling-credits, weather-and-promo, score) |

A prop kind that has a preset uses that preset's defaults (anchor position, data ID, default color/label/scale and tags) unless an explicit field overrides them. Giving only `kind` therefore reproduces the starter prop for those kinds (for example `{kind:'fridge'}` matches the starter refrigerator and reuses it; `{kind:'fridge', color:'#d64545'}` is a variant). For kinds without a preset, defaults are `x=640, y=570, z=640, scale=1, color=#ffca54`.

### `prop`

Allowed keys: `type, preset, kind, color, label, name, scale, tags, reuse`.

- `kind`: one of `propKinds` from `public/core/scenery.mjs` (all 23 kinds, including cake, dishwasher, fridge, carton, tray, bouquet, balloons, podium, clipboard, pot, ladle, bowl, phone).
- `color`: `#rrggbb` (normalized lowercase). Brief color words: red, blue, green, gold/golden, purple, orange, pink, yellow, white, black, teal, brown, silver.
- `label`: 1–40 characters, or `""` for no label (overrides a preset label).
- `scale`: `0.01–20`.
- Preset positions, prop data ID and default label/color come from the preset. Variants get a descriptive name suffix and a `color-<hex>` tag so they do not accidentally match a preset publication by name.

```json
{"type":"prop","spec":{"kind":"cake","color":"#ff66aa","label":"HAPPY BIRTHDAY","name":"Birthday cake","scale":1.15}}
```

### `motion`

Allowed keys: `type, preset, source, gesture, side, intensity, duration, loop, clipId, name, tags, reuse, keyframes`.

- `gesture`: one of `gestures` from `lib/motions.mjs` (wave, point, bow, shrug, celebrate, step, nod). Uses `generateMotion` with `side` (`left|right`), `intensity` (`0–1`), `duration` (`0.2–30`), `loop` (boolean).
- `keyframes`: declarative 1–100 key list; each key accepts only `at, ease, head_angle, left_wrist, right_wrist, left_ankle, right_ankle`. `at` must increase in `0–1`; `ease` is `smooth|linear|hold`; wrists are `[-650, 650]`, ankles `[-300, 300]`, `head_angle` `[-60, 60]`; joints are two finite numbers. Validated and normalized with `normalizeMotion`.
- `preset` selects a gesture preset or a curated keyframe template (`curious-tilt`, `double-nod`, `sway-loop`). Gesture presets cannot be combined with `keyframes`; keyframe templates cannot be combined with `gesture`; `side`/`intensity` are rejected on keyframe motions; `source` must match the chosen mode.
- `clipId`: valid motion asset ID (1–160 chars, `[A-Za-z0-9_-][A-Za-z0-9_.-]*`, no `..`) and not a reserved stock clip (`auto`, `idle`, `speaking`, `typing`, `walk`, `wave`, `apose`). Defaults to `forge-<preset or gesture>` / `forge-keys`.
- Names are limited to 80 characters (clip schema limit).

```json
{"type":"motion","spec":{"gesture":"celebrate","side":"left","intensity":0.6,"duration":1.5,"loop":false,"name":"Forge cheer"}}
{"type":"motion","spec":{"keyframes":[{"at":0},{"at":0.5,"head_angle":10,"right_wrist":[-20,-30],"ease":"linear"},{"at":1}],"duration":1.5,"loop":false}}
```

### `camera`

Allowed keys: `type, preset, shot, zoom, focus, name, tags, reuse`.

- `shot`: `auto | wide | left | right`.
- `zoom`: `0.5–5`.
- `focus`: up to 32 unique valid identifiers (actor/prop IDs are resolved against the target episode when the camera is applied).
- With no explicit fields, the brief picks a camera preset (default `follow`). Example hints: wide/room → wide, close-up/speaker → speaker, left/right, insert, detail/macro, reaction, group/ensemble, dialogue/follow.

```json
{"type":"camera","spec":{"shot":"left","zoom":2.1,"focus":["actor-1","cup-1"],"name":"Left focus"}}
```

### `scene`

Allowed keys: `type, preset, location, lighting, props, name, tags, reuse`.

- `location`: one of `locations` (street, restaurant, studio, cafe, park, apartment, kitchen, banquet, classroom, library).
- `lighting`: `day | dusk | night`.
- `props`: up to 24 curated entries `{kind, color?, label?, scale?, x?, y?, z?}`; defaults `x=640, y=570, scale=1`; kinds are validated against `propKinds`. Curated props get deterministic IDs `<kind>-<index>` in draw order.
- A location-only spec without props resolves through that location's starter-backed scene preset when one exists (kitchen, banquet, classroom, library, studio, cafe). A conflicting explicit `location` with a preset fails. Custom props are embedded in the scene payload (not library dependencies).

```json
{"type":"scene","spec":{"location":"kitchen","lighting":"night","name":"Midnight kitchen","props":[{"kind":"fridge","x":1050,"y":550,"z":640,"scale":1.05,"color":"#d6e0e5","label":"OPEN"},{"kind":"dishwasher","x":880,"y":560,"scale":0.95},{"kind":"cake","x":500,"y":590,"color":"#fff1dc","label":"SORRY"}]}}
```

### `character`

Allowed keys: `type, preset, name, actorId, role, rig, characterId, hidden, tags, reuse`.

- `name`: display/actor name, 1–48 characters. Required unless a preset or brief hint supplies one.
- `actorId`: optional stage identifier, 1–64 characters; defaults to the preset's actor ID or a slug of the name.
- `role`: 1–100 characters, `null` to omit.
- `rig`: `null` or `{base, fullBody?, flip?, scale?, parts?, accessories?, clothing?}` validated by `normalizeRig` (asset ID syntax, scale `0.5–1.5`, wardrobe slots `/^[a-zA-Z][\w-]{0,47}$/`, ≤ 32 slots per wardrobe group, accessory `{id, x?, y?, scale?}` bounds). Omitted rigs default to `null`.
- `characterId`: optional identifier (`null`/omitted for none); `hidden`: boolean.

```json
{"type":"character","spec":{"name":"Riley Forge","actorId":"riley","role":"Host","rig":{"base":"rigchar_001_average_workwear","fullBody":true,"flip":true,"scale":1.1,"parts":{"hair":"hair_bob"},"accessories":{"neck_acc":{"id":"beaded_wooden_necklace_neck_acc","x":2,"y":-3,"scale":0.9}},"clothing":{"outfit":"outfit_canvas_overalls_average"}}}}
```

### `graphics`

Allowed keys: `type, preset, name, cues, tags, reuse`.

- `cues`: 1–100 valid cues strictly validated by `lib/graphics.mjs` (`normalizeCues`): allowed keys are `type, start, duration, title, detail`, plus `scoreA`/`scoreB` for `scoreboard` and `percent` (chart) or `celsius` (weather). Unknown templates/fields, bad ranges or non-integer metrics fail with `400`.
- Presets supply curated valid cue sequences; passing `cues` with a preset replaces the sequence and marks the candidate as a custom-cues variant. Without spec fields, brief keywords choose a preset (breaking news, weather, credits, opening, scoreboard, countdown, coming-up, chart, lower-third), defaulting to `lower-third`.

```json
{"type":"graphics","spec":{"name":"Match day graphics","cues":[{"type":"scoreboard","start":0,"duration":6,"title":"HOME","detail":"AWAY","scoreA":3,"scoreB":2},{"type":"chart","start":6.5,"duration":4,"title":"POSSESSION","detail":"First half","percent":57}]}}
```

## Reuse before generation

Before saving a review draft, `run` searches published resources of the candidate's type (deprecated and draft rows are never reused) using targeted library queries: content hash, spec fingerprint tag, and name terms. Tiers, in order:

1. **hash** — a published item has the identical `{type, data}` hash. This covers identical content under any name/ID and every starter-backed preset.
2. **tag** — a published item carries `forge-key:<specHash[0..16]>`, i.e. the same declarative spec produced by this or an earlier generator version.
3. **name** — same type, same folded name, and every non-`forge*` tag of the candidate (kind/preset tags, variant tags such as `color-<hex>`/`rig-<hash>`, explicit tags) is present on the published item.

Ties pick the highest semantic version, then the lowest ID. On a hit the request is fulfilled directly (`resolution: "reused"`, `reused: true`, `resource` = existing pin, `evidence.reuse.matchedBy` = tier) and no draft is saved. `reuse: false` in the spec bypasses all tiers and forces generation. If a generated candidate ID already has an immutable publication, the next free `1.0.x` patch version is chosen, so a forced variant never collides with an immutable row.

## Provenance and license

Generated items carry:

- `provenance: {source: "Studio original", generator: "asset-forge", generatorVersion, requestId, specHash, preset?, brief?}` (brief truncated to 200 characters). The request ID and generator version are always written by the server even when a custom generator hook returns its own provenance.
- `license: {name: "MIT", origin: "Studio original", terms: "MIT-compatible"}` by default.
- `review: {source: "asset-forge", policy, requestId, specHash, generatorVersion}` while in review (and preserved after publication as item metadata).
- Tags: `forge`, `forge:<type>`, `forge-key:<specHash16>`, intrinsic kind/preset/variant tags and explicit spec tags (≤ 50 total).

## Direct API (unit tests and scripts)

```js
import {createLibrary} from './server/library.mjs';
import {createForge, forgeRequest} from './server/asset-forge.mjs';

const library = createLibrary('data');
const forge = createForge(library, {
  now: Date.now,              // optional clock for timestamps (default Date.now)
  maxAttempts: 3,             // 1–10, bounded generation attempts per request (default 3)
  defaultReviewPolicy: 'review', // 'review' | 'autoPublish'
  actor: 'studio',            // default actor label
  generate: undefined         // optional in-process generator hook (spec, ctx) => item; tests only
});
```

`library` may be:

- the library function returned by `createLibrary(dir)` (has `.close`), or
- a zero-argument opener returning that function (for example `openLibrary` inside `server/network.mjs`; it is called lazily once), or
- `{library}`.

`createForge` returns an async route function `forge(req, res, url, body, scopes, reply)` with methods attached:

| Method | Scopes | Returns |
| --- | --- | --- |
| `forge.submit(input, {scopes, actor, revision, autoRun})` | `edit` | `{revision, request, item, candidate, resource, evidence, diagnostics, reused, resolution?, created, duplicate?, matchedBy?}` |
| `forge.run(id, {scopes, actor, revision, autoPublish})` | `edit` | same shape plus `ran`; drives `open`/`generating` to `review`, `fulfilled` (reuse/autoPublish) or `failed` |
| `forge.approve(id, {scopes, actor, revision, autoPublish})` | `edit` | same shape plus `approved`; publishes the review draft and fulfils with pin (`autoPublish: true` is rejected with `403` unless the request policy is `autoPublish`) |
| `forge.cancel(id, {scopes, actor, revision})` | `edit` | same shape plus `cancelled`, `removedDrafts`; removes owned unpublished drafts |
| `forge.get(id)` | — | `{revision, request, item, candidate, resource, evidence, diagnostics, reused}` |
| `forge.status(id?)` | — | request view when `id` is given, otherwise the forge request list |
| `forge.list()` | — | `{revision, total, counts, requests}` |
| `forge.execute(input, opts)` / `forge.forgeRequest` | `edit` | submit + run (`autoRun: true` by default) |
| `forge.handle({method, url, body, scopes, headers})` | per action | `{status, body}`; never throws |
| `forge(req, res, url, body, scopes, reply)` / `forge.route` | per action | calls `reply(body, status)` or writes JSON to `res` |
| `forge.recover()` | — | runs recovery now and returns the summary plus list |
| `forge.presets()` | — | `{version, types, presets}` |
| `forge.libraryRevision()` | — | current library revision |

Direct methods default `scopes` to `['edit']` for convenience; pass `{scopes: [...]}` to test authorization. `handle`/`route` default to **no scopes** (fail closed) and must receive the caller's scopes from the network layer. `forgeRequest(forge, input, opts)` is the standalone equivalent of `forge.execute`.

Example: request → review draft → approve → fulfilled pin, with reuse:

```js
const draft = forge.execute({
  type: 'prop',
  description: 'A birthday cake with pink icing',
  spec: {kind: 'cake', color: '#ff66aa', label: 'HAPPY BIRTHDAY', name: 'Birthday cake', scale: 1.15},
  requestedBy: 'mira', priority: 'high', idempotencyKey: 'cake-1'
});
// draft.request.status === 'review'
// draft.item.status === 'review'
// draft.evidence.validated === ['library:preview', 'library:review-draft']

const done = forge.approve(draft.request.id, {actor: 'editor-pia'});
// done.request.status === 'fulfilled'
// done.request.resource === {id: done.item.id, version: '1.0.0'}
// done.item.status === 'published'

// Starter refrigerator already exists: no new row is generated.
const reused = forge.execute({type: 'prop', description: 'We need a refrigerator for the kitchen'});
// reused.request.status === 'fulfilled'
// reused.reused === true
// reused.resource === {id: 'fridge', version: '1.0.0'}
// reused.evidence.reuse.matchedBy === 'hash'
```

Persisting an episode with the pin is intentionally outside the forge: use the returned pin with the existing preview + save flow (`applyItem` embeds the data and adds `{id, version}` to the episode `resources`, then `episode.save` in `/api/tv`). The test suite exercises this handoff.

## HTTP API

Routes are handled under `/api/tv/forge`:

| Method & route | Body / query | Action |
| --- | --- | --- |
| `POST /api/tv/forge` | flat request fields, or `{request:{...}, autoRun?, revision?}` | submit (`action` field optional; defaults to `submit`) |
| `POST /api/tv/forge/submit` | same as above | submit |
| `POST /api/tv/forge/run` | `{id, revision?, autoPublish?}` | run generation (alias action: `generate`) |
| `POST /api/tv/forge/approve` | `{id, revision?, autoPublish?}` | approve & publish (alias actions: `publish`, `review`) |
| `POST /api/tv/forge/cancel` | `{id, revision?}` | cancel |
| `GET /api/tv/forge/status?id=…` | request ID | request status + item + evidence + diagnostics (without `id`: list) |
| `GET /api/tv/forge?id=…` or `/request` | request ID | same as status (without `id`: list) |
| `GET /api/tv/forge` or `/requests` | — | list forge requests + `{counts}` |
| `GET /api/tv/forge/presets` | — | presets and supported types |

POST bodies may also carry `action` on the base route. Custom headers: `Idempotency-Key` (used when the body omits `idempotencyKey`), `X-Forge-Actor` (informational actor recorded as `approvedBy`/default `requestedBy` when `actor`/`requestedBy` are absent).

Responses:

- Success: `200` with `{revision, request, item, candidate, resource, evidence, diagnostics, reused, resolution?, ...}` (plus `created`, `duplicate`, `matchedBy` on submit; `ran` on run; `approved` on approve; `cancelled`, `removedDrafts` on cancel). Lists return `{revision, total, counts, requests}`.
- Errors: `{error, revision}` with `400` invalid input, `403` missing edit scope or denied autoPublish, `404` unknown request/route, `405` wrong method, `409` stale revision / invalid transition / duplicate conflict / immutable conflict, `413` size limit.

Submit / run / approve / cancel require the `edit` scope. `GET` status/list/presets are read-only at the forge level, but the network route's viewer gate still applies (see below). Examples:

```http
POST /api/tv/forge
Content-Type: application/json
Authorization: Bearer <agent token with edit scope>
Idempotency-Key: cake-1
{"type":"prop","description":"A birthday cake with pink icing","spec":{"kind":"cake","color":"#ff66aa"},"requestedBy":"mira","priority":"high"}
```

```http
POST /api/tv/forge/run
Content-Type: application/json
{"id":"forge-…"}
```

```http
POST /api/tv/forge/approve
Content-Type: application/json
{"id":"forge-…","actor":"pia"}
```

```http
GET /api/tv/forge/status?id=forge-…
```

`forge.handle({method, url, body, scopes, headers})` returns the same payloads as `{status, body}` without HTTP and is the easiest entry point for tests. `forge(req, res, url, body, scopes, reply)` is the network-compatible adapter; when `reply` is supplied it calls `reply(body, status)` (matching `const reply = (data, status = 200) => send(res, status, data)` in `server/network.mjs`).

## Wiring `server/network.mjs`

`server/network.mjs` is owned by the coordinator and is not edited here. Exact steps:

1. **Import** near the other handler imports (for example after `import {createLibrary} from './library.mjs';`):

   ```js
   import {createForge} from './asset-forge.mjs';
   ```

2. **Create the forge inside `createNetwork(dir, …)`** after `openLibrary` is defined (it is already defined before the other handlers, around the `let library; function openLibrary(){return library??=createLibrary(dir)}` lines). `openLibrary` is a zero-argument opener, so the forge stays lazy until the first request; or pass `openLibrary()` if eager opening is acceptable:

   ```js
   const forge=createForge(openLibrary,{
     maxAttempts:Math.max(1,Math.min(10,Number(process.env.TV_FORGE_MAX_ATTEMPTS||3)||3))
   });
   ```

   `createForge` also accepts the library function returned by `openLibrary()` directly.

3. **Route placement**: inside the returned `route(req, res, url, viewer = false)` function, immediately after the existing library route block (after `if(p==='/api/tv/library'){ … }`, before the stage/choreograph/coverage/apply block). At that point `reply`, `post`, `body`, `scopes`, `p` and the viewer gate are all set up:

   ```js
   if(p==='/api/tv/forge' || p.startsWith('/api/tv/forge/')) {
     return await forge(req,res,url,post?body:{},scopes,reply);
   }
   ```

   - Keep this placement **after** `if(viewer) return denied();`. Before that line the `scopes` variable is the full operator permission list even for viewer requests, so placing the forge before the gate would let a viewer attempt writes. After the gate, viewers are denied, agents get their token scopes, and the operator gets the full permission list.
   - The surrounding route already rejects non-GET/POST (`405`) and POST without `application/json` (`415`) before this point, so the forge only sees parsed `body` objects for POST and `{}` for GET. `scopes` is an array (`TV_AGENT_SCOPES` split by comma for agents; `permissions` for the operator). The forge itself enforces `edit` on submit/run/approve/cancel; `GET` status/list/presets are allowed for any caller that passes the network gate/authentication.
   - The outer `try/catch` in `route` is unaffected: `forge(...)` catches its own errors, always replies once through `reply(data, status)`, and never throws.

4. **Environment and scopes**:

   - No new required environment variable. Existing auth applies: agent requests need `Authorization: Bearer $TV_AGENT_TOKEN`; mutating forge actions need `edit` in `TV_AGENT_SCOPES` (for example `TV_AGENT_SCOPES=edit,render`). Operator browser sessions (non-viewer) have all permissions. Viewer sessions are denied by the gate above.
   - Optional: `TV_FORGE_MAX_ATTEMPTS` (1–10, default 3) as shown above; `DATA_DIR` is unchanged because the forge uses the same `openLibrary()` as `/api/tv/library`.
   - Optional discovery: add a line to the `/api/tv/commands` payload, for example `forge:{endpoint:'/api/tv/forge',submit:'POST /api/tv/forge',run:'POST /api/tv/forge/run',approve:'POST /api/tv/forge/approve',cancel:'POST /api/tv/forge/cancel',status:'GET /api/tv/forge/status?id=…'}`.

## Library UI hook

`public/library.mjs` keeps the existing request dialog and adds, only for forgeable types (`prop, motion, camera, scene, character, graphics`):

- A **"Generate & validate now"** checkbox (checked by default) on the submit form. After the request is queued, it calls `POST /api/tv/forge {action:'run', id}`; if the route is not wired it reports "Request saved, but Asset Forge is unavailable: …" and the request remains in the queue.
- Per-request **Forge** (open/generating), **Approve & publish** (review) and **Cancel** (open/generating/review) buttons, plus a small metadata line showing policy, attempts, candidate pin, resource pin, reuse tier and the last failure diagnostic.
- Existing status select and Update button are unchanged; forge statuses (`generating`, `review`, `failed`) appear in the select because the current status is always included.

## Restart recovery

Recovery runs once per forge instance on the first operation (and on `forge.recover()`), rehydrating from library request entries and owned candidate rows (`provenance.generator === 'asset-forge'` and `provenance.requestId === request.id`, located by deterministic candidate ID and request-ID search):

- `generating`/`review` with an owned published row -> request fulfilled with that pin (`resolution: "generated"`), even if publication happened just before a crash.
- `generating`/`review` with an owned mutable draft -> non-autoPublish returns to `review` with the candidate pin and evidence (`recoveredAt`); autoPublish requests publish and fulfil.
- `review` whose draft was removed -> reopened to `open` if attempts remain, otherwise failed with a recovery diagnostic.
- `generating` with no candidate: left for `run` to resume if attempts remain; failed if the attempt budget is already spent.
- `failed`/`cancelled` with owned leftover drafts -> drafts deleted.

Recovery writes only when repair is needed, using library updates with fresh revisions.

## Design decisions, deviations and limitations

- **`fulfilled` instead of a separate `published` request status.** Publication is represented by the candidate item's `status: "published"` and by the request's `resource` pin, `resolution`, `publishedAt` and `resolvedAt`. This matches the library's closed-status dedup semantics and the existing queue vocabulary.
- **Revision bumps for recorded failures.** The library increments its revision on every accepted write, including request updates. Failures that never write (invalid/malicious spec, scope errors, stale revisions, invalid transitions, tampered stored specs, library-rejected candidate saves) change nothing. A generation attempt that fails durably records diagnostics by updating the request entry: exactly one `generating` claim and one failure record per attempt, no resource rows. This is documented and asserted in tests.
- **autoPublish still saves the review draft first.** The draft is the durable handoff/evidence row; autoPublish then publishes it and fulfils in the same run. This makes crash recovery straightforward at the cost of one extra revision step. `autoPublish` cannot be asserted by a caller on a `review`-policy request (`403`, no writes); a human with `edit` can always approve a `review`-policy draft without the flag.
- **Name+tag reuse is heuristic.** It is deterministic and conservative (same type, folded name, every candidate signature tag present), but a manually published item deliberately sharing a candidate's name and tags would be linked. Set `"reuse": false` in the spec to force a new candidate. Only `published` rows are reused; deprecated rows are ignored.
- **Brief hints are a small English keyword table.** They cover required presets/keywords (`refrigerator`, `milk carton`, `cup`, colors, gestures, camera shots, locations/lighting, character names, graphics types). They are not natural-language understanding; unrecognizable briefs return `400` asking for an explicit spec. Add an explicit `spec` for anything beyond the table.
- **No background worker.** Generation is synchronous inside the request; `run` is explicit, or `submit`/`execute` with `autoRun: true`. A coordinator may scan `GET /api/tv/forge` for open requests and call `run` (also useful for retrying generation after transient failures while attempts remain). The forge does not poll or schedule itself.
- **Single-process writer assumption.** Like the rest of the network, the forge assumes one Node process owns the SQLite file. Cross-process concurrent writers can still surface as `409` conflicts from the library; forge-internal writes always re-read the revision immediately before writing.
- **Generator hook is in-process only.** `options.generate` exists for fault-injection tests and trusted local extensions; it is not exposed over HTTP. No user-supplied code, templates with expressions, or remote generators are executed.
- **Forge does not write production episodes.** It returns the publication pin; pinning into an episode remains the existing `apply`/`episode.save` workflow (validated against the same library). No network.mjs edits were made here.
- **Generator version is fixed at `1.0.0`.** A future generator change should bump `FORGE_VERSION`; candidate IDs change (version is part of the ID digest), while the `forge-key:<specHash>` reuse tier still links publications created from the same declarative spec by an older version.
- **Request size budgeting.** Specs are capped at 6144 bytes and descriptions at 4000 characters; diagnostics are limited to 6 entries of 240 characters. Before each request update the merged request is measured against 16000 bytes (library hard limit 16384); under extreme pressure older diagnostics and then evidence details are trimmed before the update is rejected with `413`.
- **Actor labels are informational.** `actor`/`requestedBy`/`X-Forge-Actor` are audit text, not authentication; authorization is strictly the `edit` scope supplied by the network layer.

## Tests

`tests/asset-forge.test.mjs` covers: full prop lifecycle including applying the publication to a staged episode; motion gesture/keyframe/template lifecycles; reuse by hash, forge tag and name+tags across types plus `reuse: false` and patch-version collision; all supported spec types and preset idempotence; invalid/malicious specs (unknown fields, prototype keys, code gestures, reserved clip IDs, bad keyframes, rig/wardrobe rules, cue rules, oversize specs, cycles, tampered stored specs) with zero writes; transient and permanent generator failures with diagnostics, bounded attempts and cleanup of drafts after publication failure; cancellation from open and review (draft removal, idempotent replay); idempotent submit/run/approve replay and restart recovery (draft crash, publication crash, autoPublish crash, exhausted budget, orphan draft cleanup, interrupted attempt resume); duplicate open prevention and legacy manual request adoption; autoPublish policy enforcement; stale revisions; rejection/failure revision accounting; and the HTTP `handle`/`route` surface with scope checks.

```powershell
# PowerShell in this worktree
New-Item -ItemType Directory -Force -Path data\tmp | Out-Null
$env:TMPDIR = (Resolve-Path data\tmp).Path; $env:TMP = $env:TMPDIR; $env:TEMP = $env:TMPDIR
node --test tests/asset-forge.test.mjs
npm test
```

```bash
# POSIX
TMPDIR=$PWD/data/tmp node --test tests/asset-forge.test.mjs
TMPDIR=$PWD/data/tmp npm test
```
