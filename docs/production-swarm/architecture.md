# Production Swarm architecture

Shared contract for specialist execution, observatory UI, and Director wiring.
Do not implement a competing scheduler or incompatible task/artifact shapes.

## Authority split

Deterministic software owns:

- task readiness and dependency release
- cycle detection
- asset-demand deduplication
- ownership, retries, cancellation, invalidation
- artifact validation and acceptance
- assembly of approved artifacts
- persistence, journal sequence numbers, recovery
- budget and concurrency gates

Language models own creative judgment and generation only.

## Production

```json
{
  "productionId": "prod-…",
  "projectId": "project-…",
  "episodeId": "episode-…",
  "brief": "…",
  "constraints": { "speechSynthesis": false, "voice": "disabled" },
  "revision": 1,
  "bible": { "revision": 1, "characters": [], "locks": { "scenes": [], "characters": [], "dialogue": [] } },
  "plan": {},
  "graph": { "nodes": [], "edges": [] },
  "tasks": {},
  "roster": [],
  "submittedArtifacts": [],
  "approvedArtifacts": [],
  "status": "created|running|paused|cancelled|completed|failed",
  "parentConversationId": null,
  "cancellation": {},
  "recovery": {}
}
```

`revision` is a monotonic integer. `keyRevisions` tracks `brief`, `bible`,
`scene:<id>`, `character:<id>` and `prop:<key>` so unaffected work can survive a
selective change.

## Task

```json
{
  "taskId": "s4-animation",
  "productionId": "prod-…",
  "parentTaskId": null,
  "role": "animator",
  "department": "animation",
  "status": "pending|ready|assigned|running|waiting|completed|failed|retrying|cancelled|invalidated",
  "dependsOn": ["s4-blocking"],
  "provisionalInputs": [],
  "inputs": {
    "sceneId": "s4",
    "sourceRevision": 3,
    "inputFingerprints": "sha256…",
    "appliesTo": ["scene:s4"],
    "keyRevisions": { "scene:s4": 3 }
  },
  "allowedOutputs": ["motionTracks", "performanceCues"],
  "budget": { "maxAttempts": 3, "maxTokens": 8000, "timeoutMs": 60000 },
  "attempts": 0,
  "lockedByHuman": false
}
```

Hard dependencies live in `dependsOn`. Soft/early inputs live in
`provisionalInputs` and do not block readiness.

## Artifact

Every submission carries `artifactId`, `taskId`, `productionId`,
`sourceRevision`, `inputFingerprints`, `outputType`, `authoringRole`,
`dependencyRefs`, `version`, `validation`, `provenance`, `usage`, `payload`.

`validateArtifact(production, task, artifact)` rejects:

- schema errors
- stale revision / fingerprint / key-revision mismatches
- submissions for cancelled or invalidated tasks
- outputs outside `allowedOutputs`
- unknown character or prop references
- overwrites of locked scenes, characters or dialogue
- conflicting exclusive slots
- voice payloads while speech synthesis is disabled

## Production Bible slices

`createProductionBibleSlice(bible, role, scope)` returns only the fields that
role needs. Specialists must not receive the full bible or the full production
object.

## Scheduler API

- `planSceneProduction(production, { sceneIds, missingAssets, compact })`
- `detectCycles(production)`
- `getReadyTasks(production)`
- `registerAssetDemand(production, assetKey, consumerTaskId)` — one generation task per key
- `publishAsset` happens automatically when a `propResource` artifact is accepted
- `invalidateAffectedTasks(production, changedKeys)` / `applyCreativeChange`
- `submitArtifact` / `acceptArtifact` / `completeTask` / `failTask` / `retryTask`
- `mergeApprovedArtifacts(production)`
- Scene preview/review tasks depend only on that scene, never on a global barrier

## Parallelism after the brief

Independent after `brief-interpret`:

- `cast-characters`
- `art-direction`
- `sound-palette`
- `showrunner-plan`

Independent after blocking of a scene:

- `{scene}-animation`
- `{scene}-camera`

As soon as `{scene}-assemble` completes:

- `{scene}-preview`
- `{scene}-technical-review`

`{scene}-visual-review` waits only for that scene's preview.

## Asset Forge hand-off

When three scenes need `brass-lantern`:

1. First `registerAssetDemand` creates `asset-brass-lantern`.
2. Later demands attach consumers; `generationRequests` stays `1`.
3. Publishing the prop releases every waiting consumer.

## Budgets

Profiles: `economy`, `balanced`, `fast`, `quality`, `custom`.
`resolveProfile(name, { concurrency: 1 })` forces sequential execution.

`createBudgetController` enforces inference, provider, model and render caps.
HTTP 429/503 reduces concurrency by one (floor 1) and returns bounded backoff
with jitter. `checkBudget(production)` pauses the production and keeps approved
work.

## Journal and store

Events use the types listed in `EVENT_TYPES`. Each event has monotonic `seq`,
`timestamp`, `productionId`, `taskId`, `parentTaskId`, `role`, `status`,
`durationMs`, `summary`, `artifactRefs`, `metrics`, `traceId`.

- `readEventsSince(productionId, cursor)` for reconnect
- `subscribe(productionId, listener)` for SSE fan-out
- `exportReport` strips secrets, system prompts and private reasoning
- `toOtelSpans` is optional; the core does not require an external collector

`createSwarmStore(dataDir)` writes `dataDir/swarm/productions/<id>.json`
atomically. `recoverOnStartup()` marks interrupted `running`/`assigned` tasks
`retrying`, pauses the production, and keeps approved artifacts.

## Integration notes for other teams

- Observatory: render journal events and production snapshots only. Do not invent activity.
- Specialists: submit artifacts; never write shared episode documents concurrently.
- Director: increment revision through `applyCreativeChange`; never overwrite locked human work.
- Keep the existing sequential Director path available behind a feature flag until swarm integration lands.
