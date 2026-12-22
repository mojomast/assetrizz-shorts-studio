# Research brief: AssetRizz Studio / RizzTV

Desk research informing implementation choices, not evidence of compliance or quality. Links opened 22 Dec 2026 via `webfetch`; exceptions noted.

## 1. Skeletal animation: IK, foot planting, layers, masks, gaze

- [Blender Manual: Inverse Kinematics](https://docs.blender.org/manual/en/latest/animation/armatures/posing/bone_constraints/inverse_kinematics/introduction.html) — moves a bone chain's tip to a target; pole targets steer bend; locks/limits protect joints.
- [Unity Manual: Animation Layers](https://docs.unity3d.com/Manual/AnimationLayers.html) — avatar masks per body part, Override/Additive blending, synced layers.
- [Unity Animation Rigging](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.3/manual/index.html) — IK and Aim constraints ("world interaction rigs") target objects and correct animation compression.
- [Godot: Using AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) — blend trees with per-track filters, OneShot overlays, sync modes, root motion; deterministic blends need rest values.

**Takeaway:** Solve contacts and gaze to world targets after base motion, mask overlays by body part, and sample poses purely from time.

**Applied here:** `lib/motions.mjs` clips are offset channels (head, wrists, ankles) sampled by line-local time (`sampleMotion`); there is no IK, masks or additive layering. `lib/choreography.mjs` (`gripOffset`, `gripMarks`) is the only contact solve — aligning estimated hand/prop grips on the beat — while root travel stays in stage paths. `lib/acting.mjs` overlays action/reaction presets by intensity. Decisions: add channel masks, world-space foot pins or leg IK, and a gaze target driving `head_angle` instead of emotion keywords.

## 2. Broadcast graphics: safe areas, lower thirds, tickers, contrast

- [EBU R 95, Safe areas for 16:9 television production](https://tech.ebu.ch/publications/r095) — action-safe 3.5%, graphics-safe 5% per edge (7%/10% of the image).
- [WCAG 2.2 Contrast (Minimum), SC 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum) — 4.5:1 normal text, 3:1 large text; SC 1.4.11 adds 3:1 for UI and graphics.
- [BBC Editorial Guidelines, Section 3: Accuracy](https://www.bbc.co.uk/editorialguidelines/guidelines/accuracy/) — never present invented material as fact; label fiction so audiences are not misled.

**Takeaway:** Keep text inside graphics-safe rectangles, test contrast ratios, and never let colour or motion alone carry meaning.

**Applied here:** `public/core/tv-cues.mjs` keeps the caption-clear strip at x 64–1216, y 438–540 and the scoreboard at x 695–929, y 37–113 (EBU 5% at 1280×720 is 64 px/36 px); `activeCues` runs two keyers, scoreboard and strap, last active wins. `lib/graphics.mjs` caps copy (title 48, detail 80, ticker 240 characters; 100 cues). Palette colours are hard-coded (station `accent` decorative only) with no contrast test; add WCAG ratio assertions per text/background pair and caption-clear pixel checks. `lib/editorial.mjs` (`disclosure`, `broadcastable`) labels output `FICTION/SATIRE/FACTUAL · SYNTHETIC` and requires a source plus review for every factual news or documentary line.

## 3. Station identity, program guides and XMLTV / HLS / DVB interoperability

- [XMLTV DTD](https://github.com/XMLTV/xmltv/blob/master/xmltv.dtd) — `channel@id` plus `display-name+`; `programme@start/@channel` plus `title+`; half-open `YYYYMMDDhhmmss +hhmm`; DNS-like channel ids preferred; numbers are informal names.
- [RFC 8216: HTTP Live Streaming](https://www.rfc-editor.org/rfc/rfc8216.html) — playlist tags, `EXT-X-PROGRAM-DATE-TIME`, discontinuities and live-update rules.
- [DVB-SI, ETSI EN 300 468](https://dvb.org/?standard=specification-for-service-information-si-in-dvb-systems) — service selection, auto-configuration and EPG source data; on-screen presentation is left to receivers.

**Takeaway:** Separate stable channel ids from display branding, express listings as half-open UTC intervals, and keep HLS metadata consistent with actual media.

**Applied here:** `lib/schedule.mjs` `xmltv()` emits `<tv generator-info-name="RizzTV">`, enabled `<channel id=station.id>` with name and number, and `<programme start/stop +0000 channel><title><category>` with UTC second rounding and half-open intervals. Gaps: no DTD validation test; no `lang`, `icon`, `sub-title`, `desc` or `episode-num`; channel id is the internal station id, not a stable DNS-like key. Station identity (`id`, `name`, `number`, `logo`, `accent`) lives in `lib/network.mjs`; `server/hls.mjs` `inventory()` rejects renders whose saved episode/station snapshot differs, so rebrands invalidate old media; `lib/presets.mjs` branding copies only logo and accent. DVB/ATSC broadcast emission is out of scope.

## 4. Digital asset management and versioned libraries

- [Blender Manual: Asset Libraries](https://docs.blender.org/manual/en/latest/files/asset_libraries/introduction.html) — registered, indexed libraries; assets carry catalogs, descriptions, authors, tags; primitives are linked/appended, presets applied; sources stay editable.
- [OpenAssetIO (ASWF)](https://github.com/OpenAssetIO/OpenAssetIO) — tools reference data by identity ("Entity Reference"), not paths; manager plugins resolve locations, versions and traits on demand; covers resolution, publishing, relationships; not a database or format.
- [Adobe XMP documentation](https://developer.adobe.com/xmp/docs/) — XMP (ISO 16684-1) embeds title, description, keywords, author and rights metadata with extensible schemas.
- [SQLite: Transactions](https://sqlite.org/lang_transaction.html) — `BEGIN IMMEDIATE` takes the write transaction immediately; one writer; rollback on error.

**Takeaway:** Separate immutable versioned content from mutable discovery metadata, reference assets by id plus version, and make publishing previewable and atomic.

**Applied here:** `server/library.mjs` uses `node:sqlite`: key `(id,version)`, `STRICT` tables, `BEGIN IMMEDIATE`, `synchronous=FULL`, triggers blocking edits/deletes of published/deprecated rows. Items carry a SHA-256 `hash` of canonical `{type,data}`, exact `{id,version}` dependency pins, and draft → review → published → deprecated states; `preview:true` rolls back, commits bump one library revision, imports resolve dependencies or roll back wholly. `lib/apply-item.mjs` applies exact published pins; `requests` tracks missing assets. Gaps: `license`/`provenance`/`review` optional; no OpenAssetIO-style manager boundary or XMP export. Decisions: require rights/provenance to publish; add `resolve(ref)` facade and manifest export.

## 5. Human–agent collaboration, reversible editing, OTIO and non-destructive workflows

- [OpenTimelineIO: Timeline Structure](https://opentimelineio.readthedocs.io/en/latest/tutorials/otio-timeline-structure.html) — `Timeline` → `Stack` → `Track` → `Clip`/`Gap`/`Transition`; `RationalTime`/`TimeRange`; clips reference external media and trim via `source_range` non-destructively.
- [ProseMirror Guide: Collaborative editing](https://prosemirror.net/docs/guide/#collab) — transform steps, central authority, rebasing, undo, stale submissions.
- [Automerge](https://github.com/automerge/automerge) — JSON-like CRDTs that merge concurrent edits automatically, with a sync protocol, for local-first apps.

**Takeaway:** OTIO is a non-destructive interchange model, not a sync protocol; optimistic concurrency suits one authoritative server; CRDTs pay off only offline or multi-writer.

**Applied here:** `server/rooms.mjs` `createRoomHub` serializes commits per room; a stale `baseRevision` returns 409 `revision_conflict` with the current document; scope-checked batches (`applyValidatedOps`) save once and broadcast one snapshot. Undo/redo is per owner at the stack tip (409 `history_conflict`), 32 entries, in memory. `lib/reducer.mjs` holds pure `applyOp`/`applyOps`; `lib/capabilities.mjs` exposes ops as tool schemas, excludes `patch`/`replace_project`/`new_project` from native discovery, and never takes scope or revision from model arguments. `server/revisions.mjs` adds snapshots and track locks; `lib/tv-timeline.mjs` `editTimeline` copies and ripples cues/markers non-destructively. Decisions: keep optimistic concurrency, persist history/op logs, add an OTIO adapter (tracks for lines, cues, markers; `source_range` trims), defer CRDTs.

## 6. Procedural content generation, declarative specs and review

- [Procedural Content Generation in Games](https://www.pcgbook.com/) — grammars/L-systems, quest and story planning, mixed-initiative creation, generator evaluation.
- [inkle: Writing with ink](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md) — declarative branching, alternatives and `SEED_RANDOM()` reproducibility.
- [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12) — declarative validation of JSON instances.
- [Google Engineering Practices: Code Review](https://google.github.io/eng-practices/review/) — review design, functionality, complexity, tests; small changes; automated checks before human review.

**Takeaway:** Generate from declarative, schema-validated specs with seeded determinism; never execute generated or authored code; review small, previewable batches.

**Applied here:** `lib/season.mjs` `expandSeason(template, plan, inventory)` is pure and synchronous: strict key allowlists, `{{var}}`/`{{a|b}}` substituted once, choices hashed from seed + episode id + field + offset (not a shared stream), 1–100 rows, 1000-episode capacity, no I/O; it returns `{episodes, qa, operations}` with advisory duplicate/timing warnings. Validators in `lib/schema.mjs`, `lib/network.mjs`, `lib/graphics.mjs` and `lib/motions.mjs` bound payloads; `lib/capabilities.mjs` validates agent tool calls; `server/autopilot.mjs` previews against a revision; `server/factory.mjs` appends to playlists only after verified renders; `server/library.mjs` uses preview/commit and review states. Decisions: publish exported JSON Schemas as contract, keep templates expression-free, attach seed/provenance to batches, keep optional LLM output (`server/llm.mjs`) inert.

## 7. Persistent fictional worlds, continuity and branching

- [Emily Short: Storylets: You Want Them](https://emshort.blog/2019/11/29/storylets-you-want-them/) — content plus prerequisites and world-state effects; recombinable, extendable units avoiding combinatorial "time caves".
- [inkle: Writing with ink](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md) — global variables, read counts, weaves/gathers, seeded randomness for stateful branching.
- [W3C PROV-O](https://www.w3.org/TR/prov-o/) — Entity/Activity/Agent provenance (`wasDerivedFrom`, `wasRevisionOf`, `generatedAtTime`, bundles) for attributable canon changes.
- [HbbTV resource library](https://www.hbbtv.org/resource-library/) — interactive TV specs (TS 102 796), DVB-I/OpApps, test suite; broadcast-linked apps need signalling.

**Takeaway:** Model canon as witnessed events with provenance, gate publication, scope character knowledge, avoid unauditable branching.

**Applied here:** `server/universe.mjs` and `public/universe.mjs` persist `universe.json` (characters, directed relationships, events, publications) by temp-file rename. Events are proposals (`witnesses`, optional published `causeId`, reaction); only `publish(episodeId, pollId)`, called by `server/audience.mjs` when a voted poll closes, makes canon, with a replay-blocking receipt. Knowledge/performance views filter by published and witness and overlay changes in publication order; gesture suggestions are advisory. `server/audience.mjs` stores the closed ballot before scheduling, retries the same poll id on failure, breaks ties by ballot order and ignores zero-vote polls. Gaps: free text is not witness-filtered; no story-time/validity interval; no revision, undo or multi-writer protection (`docs/universe.md`). Decisions: per-field redaction, typed valid-time events, a revisioned store; HbbTV-grade interactivity is out of scope.

## 8. Continuous playout: FFmpeg/HLS, timing, supervision, loudness, normalization

- [RFC 8216](https://www.rfc-editor.org/rfc/rfc8216.html) — §3/§4.3.2.3: timestamp breaks need `EXT-X-DISCONTINUITY`; §6.2.1: live playlists update between 0.5× and 1.5× target duration after the prior version; §6.2.2: `EXT-X-MEDIA-SEQUENCE` advances per removed segment and live playlists stay ≥3× target duration. **Correction:** the 1.5× deadline is §6.2.1, not §6.2.3 ("Encrypting Media Segments") as `server/hls.mjs` and `docs/soak.md` cite.
- [EBU R 128](https://tech.ebu.ch/docs/r/r128.pdf) and [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770/en) — −23 LUFS integrated, −1 dBTP true-peak ceiling; BS.1770-5 defines measurement (R 128 page returned 403; PDF not text-extractable).
- [FFmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) — EBU R 128 normalization (dynamic/linear, one/two pass); defaults −24 LUFS/TP −2 dBTP; `dual_mono` for mono.
- [CasparCG Server](https://casparcg.com/docs/wiki/server/) and [OBS Studio overview](https://obsproject.com/kb/obs-studio-overview) — producer → mixer → consumer layers, buffer depth/pipeline tokens trading latency for spike tolerance, AMCP; OBS scenes, Studio Mode, auto-reconnect.

**Takeaway:** Anchor to wall clock, encode inside the playlist window, mark discontinuities, verify loudness/true peak.

**Applied here:** `server/hls.mjs` anchors ≤2 s segments to `current()` and encodes with fixed FFmpeg arguments (protocol whitelist, x264 640×360, AAC 48 kHz mono, 8 s timeout, 1 MiB cap). It advertises 8 of 18 retained segments (`TARGETDURATION:2`, media/discontinuity sequences, independent segments, per-segment `PROGRAM-DATE-TIME`, a discontinuity between every pair); `supervise()` (1 s tick) aborts encoders stalled over 12 s and resumes saved intent (max 2 stations). Decisions: (a) cite §6.2.1, not §6.2.3; (b) size the window by duration (short boundary segments can pull 8 under 6 s); (c) shorten the 8 s encode kill, since lateness re-anchors to `now`, dropping time past the 3 s deadline; (d) derive `PROGRAM-DATE-TIME` from actual first samples, not planned `at`; (e) add `loudnorm`/`ebur128` gating (explicit R 128 −23 LUFS or web target, `dual_mono`) to `server/render.mjs` (48 kHz mono `atrim`/`apad`/`concat`) and HLS; (f) keep fixed arguments and `inventory()` snapshot checks; OBS/CasparCG stay external.

## Gaps still open

- No automated contrast, XMLTV DTD, or HLS duration/sample-time checks.
- RFC 8216 section citation is wrong in `server/hls.mjs` and `docs/soak.md`; only this brief was editable.
- No IK, foot planting, masks or gaze targets; no loudness normalization or true-peak limiting.
- Room undo history is in-memory; universe canon lacks revisions, undo and concurrent-writer safety.
- ATSC A/65 and Adobe AEM DAM guidance unverified (404/403); Adobe XMP used instead.
- Desk research only: `docs/soak.md` runs still show sampling gaps; claim no compliance or 24/7 reliability until load tests pass.
