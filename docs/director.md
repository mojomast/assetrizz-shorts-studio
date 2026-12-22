# Guided Director (human + agent)

The Director is one deterministic planning engine (`lib/director.mjs`) with two equal surfaces:
a human workspace at `/director.html` (linked from Producer, Control room, Stage, Timeline,
Coverage and Library) and agent HTTP routes under `/api/director/*`. It turns natural-language
direction into concrete engine operations on the real TV network, shows a diff and preview,
and only commits through a checked, reversible proposal. It never calls a paid provider;
voice synthesis stays disabled.

## Six explicit modes

| Mode | Writes during plan | Apply | Undo | Purpose / guardrail |
| --- | --- | --- | --- | --- |
| **TEACH ME** (`teach`) | never | no | no | Contextual steps highlight real controls through the coach overlay. Progress, dismiss and restart are browser-local. |
| **SUGGEST** (`suggest`) | never | no | no | Analyzes the selected episode/scene from its real state and recommends improvements with evidence. Open a suggestion in Preview to act on it. |
| **PREVIEW** (`preview`) | never | yes, after review | yes | Reversible proposed operation batch with diff, storyboard and PNG frame preview (before/after) without writing. |
| **ASSIST** (`assist`) | never | yes, after review | yes | Performs the explicitly requested bounded action on the selected scope. |
| **CO-DIRECT** (`co-direct`) | never | yes, after review | yes | Improves only permitted tracks/areas. Locked or out-of-scope tracks are skipped and listed, never written. |
| **AUTOPILOT** (`autopilot`) | never | starts a labeled handoff | showrunner only | Hands off to the showrunner, Factory or season autopilot with explicit budgets and permissions. Nothing starts until confirmed. |

Mode ids and aliases are normalized (`teach-me`, `co_direct`, `AUTOPILOT`). Unknown modes return
`400 unknown_mode`. Apply on a Teach/Suggest proposal is always rejected with `403 mode_read_only`.

## Six natural-language intents

Recognition is deterministic keyword/emotion/location/format scoring in `recognizeIntent()`;
no model is involved. Each plan returns `intent`, `target`, `scope`, `operations`, `changes`,
`diff`, `preview`, `validation`, `locks`, `authorization`, `reversible`/`undo`, `revision`
and a deterministic proposal id (`dir-<16 hex>`).

| Example request | Intent id | Real engine operations | Tracks |
| --- | --- | --- | --- |
| “Make this character look more impatient” | `acting.impatient` | `line.acting` via `normalizeActing` + `line.direction[actorId]` (`normalizeDirection`) using `emotionPresets.impatient` (tempo 1.35×, amplitude 1.05×, `skeptical` listening). Presenter episodes use `line.acting` emotion/reaction only. | `acting` |
| “Make this scene more dramatic” | `scene.dramatic` | Scene lighting `day→dusk→night`, camera director `directEpisode(stage, {strategy:'drama'})`, +0.5–1s hold on the scene’s last spoken beat, tempo 0.9×/amplitude 1.15× acting. Converts presenter layouts with `toStage()` only when the needed tracks are unlocked and in scope. | `set`, `camera`, `timing`, `acting` |
| “Improve the camera work without changing the script” | `camera.improve` | `lib/camera-director.mjs directEpisode()` with a format from the request or mapped from the show kind (news→news, comedy→sitcom, talk→interview, documentary→documentary, game→game-show). Writes `shot`, `focus`, `zoom`, `camera`; dialogue, speakers, order and durations are verified unchanged. | `camera` (+`set` when stage conversion is needed) |
| “Create a new restaurant with the same visual style” | `scene.new-restaurant` | Copies the source episode into a **new** episode id (`ep-restaurant-<hash>`), chooses the best matching published library scene recipe for the location (ranked by lighting/prop/tag similarity), copies source lighting/backdrop, maps placements to existing actors, pins the recipe resource and clears decisions/camera moves/stale focus. | `set` (new episode only) |
| “Find a suitable animation for carrying three plates” | `library.find-carry` | Ranks library records with explicit rationale and caveats, then proposes applying the best published motion to the selected line/actor (`motions` clip copy, `line.performances` for stage or `line.clips` for presenter, resource pin). | `acting` |
| “Turn this scene into a reusable template” | `library.template` | Runs `lib/harvest.mjs` on the selected scene (characters, props, used motions, graphics) plus a portable `scene` template item, bumps versions deterministically to avoid collisions with the current library snapshot, and proposes a draft `library.import`. | `library` |

Unrecognized requests in Preview/Assist/Co-direct return `400 unrecognized_intent` with guidance
to use the six examples; Suggest with empty text runs the state-derived review.

### State-derived suggestions (Suggest mode)

`analyzeEpisode()` measures the selected episode every time:

- stage conversion (presenter episodes) — evidence lists lines, cast, duration, `stage=false`;
- lighting — measured from each staged scene’s `lighting` value;
- camera coverage — framing-change count computed by actually running the camera director and
  comparing every line, plus cuts, average shot length, close/reaction counts, safe-area pass;
- acting — speaker line counts and default `auto` acting lines for the busiest actor;
- pacing — longest line duration and average line length when thresholds are met;
- reusable template — props, placements and scene line counts;
- graphics/sound advice (no intent writes; links to guides). Voice synthesis is disabled.

### Optional local first-edit recommendation (operator API)

`POST /api/director/plan` with `{"mode":"suggest","options":{"localReview":true}}`
asks for one existing, available suggestion without locked tracks. Set `DIRECTOR_LOCAL_MODEL`
on the server process to an installed local Ollama GGUF tag to enable it. Only operator
episode analysis uses this option. The model sees numeric episode statistics, stage presence,
suggestion IDs and priorities. It cannot supply operations, advice text or new IDs. Look up
`localReview.suggestionId` in `suggestions` for the evidence and Preview command. The original
plan, order and ID are preserved. No model is needed to use Preview, Apply or Undo.

**Owner verification** (repository root, Node 22, authorized local Ollama with structured
output support and an already installed GGUF model; no downloads or Studio server needed):

1. On a host with port 11434 free, start `OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 ollama serve`.
2. In another terminal run `OLLAMA_HOST=127.0.0.1:11434 ollama list`. Pick an installed
   local `name:tag` (no registry or namespace). Stop if none is available.
3. Substitute that tag in `DIRECTOR_LOCAL_MODEL='name:tag' node scripts/check-director-local.mjs`.
   Expect exit 0 and `PASS: Ollama selected ...`. This uses a bundled pilot and removes its
   temporary directory. Stop the test daemon with Ctrl+C when done.

The reviewer calls `/api/show` then `/api/generate` on that fixed loopback address with
redirects disabled. Any fallback fails the smoke check: `disabled` means no tag, `not-local`
means a rejected tag or model, `unavailable` means a service or HTTP failure, `invalid` means
no valid pick, and `timeout` means the 30-second deadline elapsed. Concurrent requests return
`busy`; `no-candidates` means no eligible suggestions. Offline tests use an injected transport:
`node --test tests/director-local.test.mjs`.

## Locks, permissions and revisions

- **Planning is pure and read-only.** `POST /api/director/plan` never writes the network,
  library or disk state except storing the proposal record in `DATA_DIR/director.json`
  (for apply by id). `writes:false` and `applyAllowed` describe what applying would do.
- **Locks.** Episode locks from `/api/tv/revisions` are read for the target episode. Each edit
  is attempted track by track through a workbench (`Bench.permit`); locked tracks are skipped
  and listed in `locks.blocked` (also mirrored as validation warnings) — never silently
  overwritten. A final `changedTracks()` guard compares the proposed episode against the
  original using the same track semantics as `server/revisions.mjs` (plus `line.direction`
  under `acting` and `soundCues` under `sound`). If a locked track would change indirectly (for
  example a stage conversion touching `set`/`acting`/`cast`/`dialogue`), conversion is skipped
  and reported, or validation fails. Apply re-checks locks both with the stricter Director
  view and through the network’s `enforceLocks`.
- **Revision freshness.** Every plan records the network revision (and library revision for
  library plans). Apply requires `expectedRevision`/`revision` to match the proposal and the
  live network (`409 stale_revision`), and refuses a proposal already applied
  (`409 already_applied`). Library proposals additionally require the current library
  revision (`409 stale_library_revision`).
- **Scope.** Scopes: `project`, `episode`, `scene`, `actor`, `lines` (1-based line ranges in the
  UI), `tracks` (checkboxes: dialogue, camera, acting, sound, graphics, cast, timing, set),
  `camera`, `graphics`. Tracks outside the chosen scope are skipped and listed in
  `locks.skipped`. `camera` scope permits only camera edits; `actor` only acting; `graphics`
  only graphics. `allowedTracks` on apply can further narrow what may commit (`403 track_not_allowed`).
- **Authorization scopes.** Operators hold all scopes. Agents authenticate with
  `Authorization: Bearer <TV_AGENT_TOKEN>`; any valid agent token may read modes/capabilities/
  proposals and plan (nothing is written). Apply requires the permission scopes computed from
  the operations: `edit` for episode/library operations; `editorial` additionally when an
  episode’s `editorial` policy differs from the current one (including new episodes that carry
  editorial policy); `edit, render, schedule` for Factory and season autopilot handoffs.
  `allowedScopes` on apply narrows the caller’s own scopes (`403 insufficient_scope`). Viewers
  are always denied (`403`).

## Reversibility (apply + undo)

- `POST /api/director/apply` returns `{applied, kind, revision, libraryRevision, undoToken,
  undo:{token, available, strategy}, result, message}`.
- **Network edits** record the previous episode snapshot(s). Undo (`POST /api/director/undo`
  with `{undoToken, revision}`) restores updated episodes via `episode.save` and removes
  created episodes via the additive `episode.remove` operation (which refuses episodes still
  referenced by playlists, decisions, branches or scheduled ids, and locks protect removal).
  Undo is a new checked network revision.
- **Library template imports** record imported item ids/versions and the library revision.
  Undo deletes draft/review drafts (published items would be deprecated, though any publish
  bumps the library revision and therefore turns undo into `409 stale_library_revision`
  first). Undo also requires the library revision from apply. The library API deletes one
  draft per checked action, so undo advances the library revision once per deleted draft.
- Undo tokens are single-use (`409 already_undone`) and revision-bound: if the network or
  library changed after apply, undo is refused as stale instead of overwriting newer work.
  Only the most recent apply is offered in the UI Undo button; earlier tokens remain in
  `GET /api/director/proposals` until they are stale.
- **Autopilot handoffs:** the showrunner handoff runs the deterministic mock provider
  (`maxCostUsd: 0`, `continuity:'none'`, `harvest:false`, `stationId` stripped and the mock
  provider forced even if a forged plan asks for `model` → `403 paid_provider_blocked`).
  The showrunner engine only saves its episode when `policy.schedule` is true, so the
  Director passes `schedule:true` **without** a station: the episode is saved unscheduled
  and can be removed by undo while still unscheduled and unlocked. Factory and season
  handoffs are asynchronous; they return a non-undoable token and must be cancelled in
  Control → Automation/Autopilot.

## HTTP API

All routes are additive under `/api/director/` and require `Content-Type: application/json` on
POST. `server.mjs` routes the prefix through the TV handler; `server/network.mjs` mounts
`createDirector()`.

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /api/director/modes` | operator or agent token | `{version, modes, scopes, tracks, intents, examples, guides, endpoints, docs}` |
| `GET /api/director/capabilities` | operator or agent token | Human UI vs agent endpoint parity matrix with preview/apply/undo, auth, tests and honest gaps |
| `GET /api/director/proposals` | operator or agent token | Stored proposal summaries and undo records |
| `POST /api/director/plan` | operator or agent token (no write scope) | Plan/suggest/preview; nothing is written. Body: `{mode, text, episodeId, scope, selection, guide?, frames?, options?}`. `frames:true` (default for successful preview plans with an `episode.save`) renders before/after PNG data URLs at one changed line. |
| `POST /api/director/apply` | required scopes above | Body: `{proposalId, expectedRevision, allowedScopes?, allowedTracks?, expectedLibraryRevision?}` or `{plan, ...}`. Checked commit. |
| `POST /api/director/undo` | `edit` (plus `editorial` if restoring editorial policy) | Body: `{undoToken, revision?, libraryRevision?}`. Reverses as a new checked revision. |

Example agent flow:

```js
const base = 'http://127.0.0.1:8797/api';
const headers = { authorization: 'Bearer ' + process.env.TV_AGENT_TOKEN, 'content-type': 'application/json' };
const call = async (p, body) => (await fetch(base + p, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined })).json();
const { revision } = await call('/tv');
const plan = await call('/director/plan', { mode: 'preview', episodeId: 'pier-launch', scope: { kind: 'episode' }, text: 'Improve the camera work without changing the script' });
// review plan.diff, plan.preview.storyboard, plan.preview.frames, plan.validation, plan.locks, plan.authorization
const applied = await call('/director/apply', { proposalId: plan.id, expectedRevision: revision });
await call('/director/undo', { undoToken: applied.undoToken, revision: applied.revision });
```

## Human UI

- `/director.html?episodeId=…&mode=…&guide=…` — reachable from Producer’s nav (Director, plus
  Render and Sound links to Control room), the Control room header, and Stage/Timeline/
  Coverage/Library navigation.
- **Mode selector:** native radio group (arrow keys work); `#mode-help` explains what the mode
  writes and its guardrails.
- **Scope selector:** episode, scene (per staged scene), actor, lines (1-based ranges),
  tracks (checkboxes), camera, graphics, project; context facts and locked-track chips shown
  under it.
- **Intent box:** six clickable example chips plus free text; Ctrl/⌘+Enter plans.
- **Proposal panel:** summary and status badges, rationale, camera diagnostics, handoff card,
  new-episode preview, recommendations with rationale, template capture list, performance
  preview, storyboard cards, PNG frame previews, diff with before/after per change, validation
  errors/warnings, locks/permissions/revision details, Apply / Discard / Render frame preview
  / Clear, and an applied box with undo token and revision.
- **Teach-me guide panel:** 12 walkthroughs (format, cast, dialogue, performance, camera,
  graphics, sound, preview, render, schedule, publish, reuse), progress bar, previous/next,
  “Show on page” (opens the real page with the coach overlay), dismiss, restart and doc links.
  Progress persists in `localStorage` (`rizz.director.guides.v1`).
- **Coach overlay (`public/coach.mjs`):** `?coach=<guide>:<step>` highlights the real control
  with a gold outline and explains the step; Previous/Next/Finish move through steps and mark
  progress; dialog/closed-section targets highlight their opener instead and say so; it never
  edits controls. Also available on Producer, Control room, Stage, Timeline, Coverage and
  Library.
- **Proposals list:** session proposals with status (planned/applied/undone/discarded) and
  View; plus recent proposals stored on the server.
- **Undo:** enabled when the last apply’s revision still matches the network; asynchronous
  handoffs show “Undo unavailable (handoff)”.
- **Viewports:** verified without horizontal page overflow at 1366×768 and 1024×768; layout
  stacks to one column with the guide/proposals beside each other at 1024 and below the
  proposal at narrower widths. Controls are native, labelled and keyboard reachable with
  visible focus rings and status/alert live regions.

### Teach-me guides

| Guide | Screens | Docs |
| --- | --- | --- |
| format | Producer | editor.md, network.md |
| cast | Producer, Stage | rigs.md, stage-acceptance.md |
| dialogue | Producer, Timeline | timeline.md, editor.md |
| performance | Producer | animation-quality.md, writing.md |
| camera | Coverage, Stage | coverage.md, camera-intelligence.md |
| graphics | Timeline, Control | cues.md, graphics.md |
| sound | Control, Timeline | sound-design.md, audio.md |
| preview | Producer, Control | editor.md, render.md |
| render | Control | render.md, stage-render.md |
| schedule | Producer, Control | programming.md, timeline.md |
| publish | Control | editorial.md, playout.md |
| reuse | Director, Library | library-api.md, director.md |

Guides link to `/docs/*.md`, which the operator listener now serves read-only (additive).

## Parity matrix

`GET /api/director/capabilities` is generated from the same definitions as the UI and planner
(`capabilitiesMatrix()`); `tests/director.test.mjs` asserts that every mode/intent row names
real tests from `TEST_COVERAGE`. Summary:

| Capability | Human UI | Agent endpoint | Preview | Apply | Undo | Auth |
| --- | --- | --- | --- | --- | --- | --- |
| Teach me | Mode radio, guide panel, coach overlay | `POST /api/director/plan` (`mode:'teach'`) | steps only | no | no | token only |
| Suggest | Analyze button, suggestion cards, Open in Preview | `POST /api/director/plan` (`mode:'suggest'`) | analysis + proposed batch if intent text | no (`mode_read_only`) | no | token only |
| Preview | Plan button, diff/storyboard/frames, Apply/Discard | plan + apply | yes | yes | yes | `edit` |
| Assist | Intent box + scope, Apply/Undo | plan + apply | yes | yes | yes | `edit` |
| Co-direct | Scope/tracks picker, skipped/blocked display | plan + apply | yes | yes | yes | `edit` |
| Autopilot | Handoff card, budgets, Start handoff | plan + apply | yes | showrunner: `edit`; Factory/season: `edit,render,schedule` | showrunner episode only | same |

Intent rows list engines, tracks, human controls, agent endpoints, scopes and tests. Endpoints,
tests and gaps are included verbatim in the JSON.

## Tests and acceptance

- `tests/director.test.mjs` (16 tests): all six modes, six intents, lock/stale/revision
  protection, reversible apply/undo for network and library, real mock showrunner handoff,
  state-derived suggestions, capability matrix and a real spawned server run with operator,
  edit-scope agent, read-only agent and viewer ports (PNG frame preview included).
- `scripts/accept-director.mjs` (Playwright, disposable server): creates/edits an episode in
  Producer, opens Director, switches all six modes by click and arrow keys, walks the camera
  guide through the Coverage coach overlay (2/5 progress), dismiss/restart, lock protection,
  preview with diff/storyboard/frames, Apply → network changed → Undo → restored, Assist
  acting apply/undo, Suggest analysis on two episodes, Preview hand-off, new restaurant
  apply/undo, proposal list, 1366×768 and 1024×768 overflow checks and screenshots under
  `cache/experience/` (gitignored), plus Control room link and render-guide coach overlay.

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
$env:PLAYWRIGHT_MODULE='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify\node_modules\playwright-core\index.js'
$env:CHROMIUM_PATH='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\browsers\chromium-1260\chrome-win64\chrome.exe'
node scripts/accept-director.mjs
```

Screenshots produced: `director-1366.png`, `director-1024.png`, `director-teach-1366.png`,
`director-preview-1366.png`, `director-applied-1366.png`, `director-assist-1024.png`,
`director-suggest-1366.png`, `director-restaurant-1024.png`,
`guide-coach-coverage-1366.png`, `guide-coach-control-1366.png`.

## Storage, undo and additive integration

- Proposals and undo records persist in `DATA_DIR/director.json` (atomic temp-file rename,
  mode 0600, capped at 40 each). Corrupt/unsupported files fail at startup rather than being
  overwritten. They reference network/library revisions; restore them with the data directory.
- `lib/network.mjs` adds one command, `episode.remove` (scope `edit`), used by undo of created
  episodes; it refuses episodes still referenced by playlists, decisions, branches or
  scheduled ids. `server/revisions.mjs` now treats removing a locked object as a lock
  violation. Existing commands, routes and persistence are unchanged.
- `server.mjs` adds `/api/director` to the TV route regex, serves `/lib/*` (already),
  `/docs/*.md` (new, operator only) and an alias for `/public/*` so browser imports of
  `lib/art-direction.mjs` (`../public/core/tv-art.mjs`) resolve — this also fixes a
  pre-existing Control room 404. The live viewer allowlist gains `lib/performance.mjs`,
  `lib/vector-art.mjs` and `core/rig-animation.mjs`, which the viewer frame/rig chain already
  imports; before this, `scripts/accept-ui.mjs` observed three 404s on the viewer port.
- `server/network.mjs` wraps the showrunner’s `change` callback so its own editorial-review
  stage (which auto-approves fiction/satire and gates factual/human review before this point)
  is allowed to save the episode’s `editorial` policy. Without this, showrunner runs with
  scheduling hit `Requires editorial permission` in the real server. This also fixes the
  showrunner HTTP route; Director handoffs inherit it.

## Honest gaps

- Teach me highlights real controls and explains them but does not press buttons or fill
  fields for you; dialog-contained controls highlight their opener and ask you to open it.
- Preview frames render real before/after PNGs for one changed line (two with
  `preview.frameCount:2`); storyboard cards are framing data, not a full pre-commit video.
  MP4 rendering remains an explicit Factory job.
- Factory and season autopilot handoffs start asynchronous jobs that the Director does not
  undo or cancel; use Control room → Automation/Autopilot. The showrunner handoff always
  forces the deterministic mock provider and a $0 cost ceiling; real-provider execution is not
  exposed through the Director.
- The showrunner handoff saves an unscheduled episode and ignores any station; it never
  schedules or publishes, and it does not attach storyboards, renders or continuity to the
  production because those optional engine callbacks are not supplied by the Director.
- Undo is last-apply oriented and revision-bound: only the newest apply is offered in the UI,
  a second apply replaces the UI Undo target, and older tokens become stale once the network
  or library revision moves. Library undo cannot delete items once anything else changed the
  library (including publishing them); the published-item deprecation branch is therefore
  defensive only — manage publications in Library. Deleting N drafts advances the library
  revision N times because the library API has no batch-delete action.
- Locks on `sound`/`soundCues` and `line.direction` are guarded by the Director’s stricter
  track view, while `server/revisions.mjs` still has its original narrower `sound` tracking.
- No audio edits are proposed: sound mixing and `soundCues` are not yet wired into rendering
  or playout, and voice synthesis is disabled.
- The Director does not write to Studio projects (`/api/capabilities` reducer format); its
  targets are TV network episodes and the creative library. Existing Studio surfaces are
  unchanged except for shared coach scripts.
- Intent recognition is deterministic English keyword/score matching, not a language model;
  unusual phrasing may fall back to `unrecognized_intent` or the wrong intent, which is why
  every plan is previewed and validated before apply.
- Real-browser verification covers 1366×768 and 1024×768 (and the Playwright flow); narrow
  mobile widths are styled responsively but not part of `scripts/accept-director.mjs`.
- `server/director.mjs` is wired with dependency injection; `tests/director.test.mjs` uses
  stubs for Factory queue submission and exercises Factory/season handoffs at plan level plus
  honest `503 engine_unavailable` when deps are absent, while the real HTTP test exercises the
  showrunner handoff end to end.
