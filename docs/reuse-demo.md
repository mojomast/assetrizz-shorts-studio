# Controlled autonomous creative reuse demonstration

`scripts/demo-reuse.mjs` proves the missing-asset → review → publish → cross-production reuse loop
against a disposable local server and fresh SQLite creative library. It uses no language model,
provider key, external service or synthetic stand-in for the library: every lookup, pin,
publication and usage count goes through the real `/api/tv/library`, `/api/tv/forge` and `/api/tv`
HTTP routes. A second **separate Node process** (`scripts/reuse-second-agent.mjs`) receives only a
brief, server URL, station id, network revision and screenshot output path; it never receives an
asset ID, version, hash or forge request handle.

Reproduce:

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
node scripts/demo-reuse.mjs
# artifacts: cache/reuse-demo/report.json, production-a-storyboard.png,
#            production-a-phone.png, production-b-storyboard.png (gitignored)
```

## Phase A — an agent finds two missing assets and publishes them

Brief for the late-night call-in segment: *a phone labelled TIP LINE on the desk* and *a nervous
hang-up gesture for the host*. Neither exists in the 99-item starter library. The production agent
submits two requests through Asset Forge with `autoRun:true`:

1. **Prop request**: `{kind:"phone", color:"#e0b34c", label:"TIP LINE", name:"Late-night tip-line phone"}`.
   Forge generates a candidate and validates it through library preview/review-draft, returns
   status `review`, and waits for editorial approval.
2. **Motion request**: keyed clip `nervous-hangup` (2.2 s, six keys, non-looping).
   The same review gate applies.

The coordinator approves both through `POST /api/tv/forge/approve`. The candidates are published
as immutable `1.0.0` records with provenance (`requestId`, `brief`, `generator: "asset-forge"`,
`specHash`) and validation evidence. A requirement-only search (`q=tip line phone`,
`q=nervous hang-up`) then discovers the published items. The agent composes
`late-night-tip-a`, copies the exact `data`, records both `{id,version}` pins in
`episode.resources`, saves it via a checked `episode.save`, records library `use` actions, and
renders a storyboard plus a 1280×720 frame.

## Phase B — a fresh agent process reuses without regenerating

`reuse-second-agent.mjs` is started with only the brief and connection data. It:

- searches the published library for `tip line phone` (type `prop`) and `nervous hang-up` (type `motion`);
- resolves the **same IDs, versions and SHA-256 content hashes** as Phase A;
- composes and saves `late-night-tip-b` with the identical pins;
- records library `use` actions and renders its own storyboard;
- asserts that no new library items and no new forge requests were created.

## Measured result (2026-12-22, Windows 11, Node 26.8.1, disposable loopback server)

| Metric | Value |
| --- | --- |
| Library size before → after | 99 → 101 (+2) |
| New assets created in Phase A | 2 (1 prop, 1 motion) |
| Assets reused in Phase B | 2 |
| Existing assets modified | 0 |
| Forge requests total | 2 (both Phase A) |
| Forge requests in Phase B | 0 |
| New library items in Phase B | 0 |
| Duplicate generation calls avoided | 2 |
| Library searches in Phase B | 2 |
| Wall time Phase A (requests → render) | ~0.67 s |
| Wall time Phase B (fresh process → render) | ~0.31 s |
| Usage counter after both productions | 2 on each asset |

Times are single-run local loopback measurements and will vary; they are not a benchmark of LLM
generation because this deterministic path uses no model.

### Published asset evidence

| Type | ID | Version | SHA-256 content hash | Uses |
| --- | --- | --- | --- | --- |
| prop | `forge-prop-a446ebef6d` | `1.0.0` | `011c1ea54a446be3d94ae86f65a67676226ab307b01ba13e726debc9064b05af` | 2 |
| motion | `forge-motion-744a470aee` | `1.0.0` | `aa8430eec334caf1d6579de4d272a3fe479e03d0e38ce7bf0b2bf589448de582` | 2 |

Both episodes stay resolvable through their immutable pins. Visual review of
`cache/reuse-demo/production-a-phone.png` confirmed the gold phone on the call-in desk with the
readable `TIP LINE` plate; a first pass placed the prop at floor level behind captions, which was
corrected to a counter-mounted position before final capture.

## Honest limits

- This is a controlled deterministic demonstration, not a free-form brief-to-script LLM run.
  Brief interpretation in Asset Forge uses curated declarative specs/keyword hints; the Phase A
  requests pass explicit specs alongside readable briefs.
- The two productions are short segments, not the full flagship programs; flagship reuse is
  covered separately in `docs/flagships.md`.
- Library `uses` increments come from explicit library `use` actions performed by each agent, not
  automatically from episode saves.
- Reuse matching in Phase B is text search over library metadata followed by exact ID/version pin
  comparison in source and report. No human picked the returned rows.
