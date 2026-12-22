# Conversational Director release — independent acceptance report

Status: **acceptance run completed; not a clean pass**. The core workspace, production
pipeline, revisions, persistence and short/medium exports work end to end in
mock mode, but there are blocking-quality defects on the headline 5-minute prompt and
several revision/lock/chat behaviours that should be fixed before release.

- Worktree: `C:\Users\kyle\projects\studio\worktrees\conv-acceptance`
- Branch: `studio/conv-acceptance` (not pushed/merged)
- Base at assignment: `b8bbcb9`
- HEAD actually tested: **`a9ce3bd32eb42a152cc36210ad28f5d353729605`** (`a9ce3bd`, "Support silent action lines and role-aware mock casting for long briefs"); identical at start and end of the final run (`report.headAtStart === report.headAtEnd`).
- Test date: 2026-12-22. Harness: `scripts/accept-conversational.mjs` (final full run: `cache/conversation-acceptance/full-run.log`, 6 min 21 s for A–H + UI).
- No production source was modified by this work. New files only: `scripts/accept-conversational.mjs`, `docs/conversation-acceptance.md`, and evidence under `docs/evidence/conversation-acceptance/`.

> **Provider disclaimer (read first).** Every production, revision, chat turn and export
> below used `provider.kind = "mock"` — the deterministic built-in demo writer that ships
> with the product. It is explicitly selected in the UI setup modal and via the API. It is
> **not real model inference**: `project.provider.model = "mock:builtin-demo"`, every model
> request in `usage` is a mock call, and `usage.costUsd = 0`, `inputTokens = 0`,
> `outputTokens = 0`. **Real-provider acceptance was not run** (no paid or network model
> calls were made; no API keys were sent anywhere). Two provider keys were present in the
> operator shell environment, which is why the fresh-server `/api/creative/status` probe
> reports `configured:true` (see Observation O3); no `/api/creative` production in this
> run ever used `kind:"model"`.

## 1. How the acceptance was run

PowerShell (from the worktree root; ports are auto-picked free ports, `DATA_DIR` is a fresh
temp directory per scenario under `TMPDIR`, live soak ports/data `18960/18961` and
`data/soak-24h-2` are never touched):

```powershell
$env:TMPDIR='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\tmp'
$env:ASSETRIZZ_ROOT='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\real-rigs'
$env:PLAYWRIGHT_MODULE='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify\node_modules\playwright-core\index.mjs'
$env:CHROMIUM_PATH='C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\browsers\chromium_headless_shell-1260\chrome-headless-shell-win64\chrome-headless-shell.exe'
node scripts/accept-conversational.mjs                       # everything (~6.5 min)
node scripts/accept-conversational.mjs --only=A,B --skip-ui  # subsets
node scripts/accept-conversational.mjs --skip-long-export     # same run; Test A's export is refused before queueing anyway
```

- The harness starts a real `node server.mjs` child per isolation group, calls real
  `/api/creative/*`, real `/api/tv` and real `/api/tv/revisions`, and drives real
  `/create.html` in headless Chromium (Playwright). Only `/api/creative` and `/api/tv`
  traffic is used; external URLs in the browser are blocked and reported.
- **Environment prerequisite:** a fresh worktree has no `node_modules`. Rendering needs
  the optional dependency `@napi-rs/canvas`; without it preview renders, `/frame.png`,
  `/storyboard.png` and exports all fail with `Cannot find package '@napi-rs/canvas'`
  (reproduced at the start of this session). For this run `node_modules` (37 MB) was copied
  from the sibling worktree `conv-core` (gitignored, no source change). Anyone re-running
  the harness must run `npm install` (or copy `node_modules`) in the worktree first.
- **Branch moved during the session.** While this acceptance was starting, the worktree
  branch advanced from `b8bbcb9` to `a9ce3bd` (commits `4d0e55a`, `6a2889b`, `a9ce3bd`
  appeared). At `b8bbcb9` the 180 s and 300 s mock briefs failed at `screenplay.write`
  with `$.scene.lines[0].speaker must be of type string` (silent action beats emitted
  `speaker:null` while the engine schema required a string). `a9ce3bd` fixes that. All
  results in this report were re-run against `a9ce3bd`; treat the `b8bbcb9` failure as
  historical context, not as a current defect.
- Metrics are taken from `report.json` (full copy in `cache/conversation-acceptance/report.json`;
  compact committed copy in `docs/evidence/conversation-acceptance/report.json`).

## 2. Headline result

| Scenario | Verdict (pass / fail / partial) | One-line outcome |
| --- | --- | --- |
| A — 5-minute astronaut comedy | **14 pass / 2 fail** | 304 s, 8 scenes, 3 relevant characters, full craft bundle, storyboard OK. **No preview clip and no MP4 export: render refused with `invalid_render` (sound-cue duration 304 s > 300 s).** |
| B — 3-minute library mystery | **10 pass / 1 partial** | 184 s, 8 scenes, valid episode, distinct noir mystery cast/locations, preview + verified 184 s MP4. Prompt's "every book ends with the same sentence" hook is not reflected in the story. |
| C — "funny cartoon, surprise me" | **9 pass / 0 fail** | 0 questions, sensible defaults (comedy, 60 s, 5 scenes), preview, frames, storyboard, verified 60 s MP4. |
| D — exact revision request on a 120 s mystery | **7 pass / 3 partial** | Ending preserved (hash), 7/8 scenes untouched, new preview, version + undo/redo, revised 120 s MP4. Scene 2 only relabelled/re-skinned (dialogue reused); villain "intimidation" = raw prompt pasted into `appearance` + emotion/acting tweak; one music-recipe sting survives. |
| E — manual edit, locks, "improve", return to chat | **7 pass / 1 fail / 1 partial** | Dialogue lock protects the manual line and is reported; protected creative characters survive. **Manually edited actor name/rig in the episode is silently reverted.** Follow-up chat question gets an unrelated canned reply. |
| F — variation / continuation | **5 pass / 1 fail / 1 partial** | Variation and "make a sequel" both create a new project/episode with the same character ids and rigs, original untouched. **Regenerated loglines name people who are not in the cast**; sequel ignores the requested beach; original transcript keeps a dangling user message. |
| G — kill mid-production, restart, resume | **5 pass / 0 fail** | SIGKILL with 2 scenes persisted → restart marks `interrupted` and keeps scenes byte-identical → `POST /resume` completes. Cancel → resume also completes. |
| H — novel prompt (mockumentary, yodelling sea lions) | **6 pass / 1 fail** | Complete, valid, 70 s, 5 scenes, preview done. **0/4 prompt subject terms appear anywhere in the output** (generic cafe story titled "The Mockumentary Dilemma"). |
| UI journey (real `/` → `/create.html` → mock → produce → revise → undo/redo → manual edit → chat → export → reload) | **12 pass / 1 partial** | No console/page errors, no failed requests, no horizontal overflow at 1366×768 or 1024×768, persistence OK, UI MP4 verified (44 s, 3.43 MB). Manual edit is not picked up by a chat question; chat reply unrelated. |

## 3. Per-test criteria

Status key: **P** pass, **F** fail, **P~** partial, **B** blocked/not applicable.

### TEST A — 5-minute animated sci-fi comedy (mock)

Prompt: `Make a five-minute animated comedy about two incompetent astronauts who accidentally sell Earth's moon to an intergalactic real estate agent. Give it a retro science-fiction aesthetic and dry humor.`

| Criterion | Result | Evidence |
| --- | --- | --- |
| 0 clarification questions | P | 0 assistant question messages; 1 user message only. |
| Production completes, valid episode | P | Completed in 2,943 ms; episode `ce-mxyx4r3e830193cd`, network revision 1; script review `accept`; QA `ok:true` (26 checks, 15 non-blocking warnings: 1 floating prop + 14 `camera.framing.*`). |
| Original characters | P | Rafael (astronaut), Dante (astronaut), Noor (real estate agent); three distinct rigs (`rigchar_002_athletic_tailored`, `rigchar_003_plussize_academic`, `rigchar_001_average_workwear`). Role-aware mock casting from `a9ce3bd`. |
| Multiple scenes / locations / backdrops | P (quality caveat) | 8 scenes, 8/8 generated backdrops, 16 placements, 32 props. Stage locations: studio, library, apartment, classroom — varied but several are not moon/space settings (see Defect/Gap G4). |
| Dialogue / action / silent beats | P | 48 spoken lines + 24 silent beats, all 24 with explicit action text; avg 4.2 s/line, 9 lines/scene. |
| Object interactions | P | 32 props, 13 attached to an actor (`ownerId`), kinds include mic, lamp, table, sign, chair, box, phone, cup, clipboard. |
| Deliberate camera coverage | P (caveat) | Shots `[auto, wide]`, 63/72 lines carry camera keyframes; QA flags 14 framing warnings that do not block. |
| Sound cues | P | 37 non-speech cues (ambience 5, sfx 31, music 1), 0 voice lines; longest cue 304 s (this is also the cause of the render failure). |
| Opening/closing graphics | P | cues: bumper, lower-third, 7× location, credits ("THE END"). |
| Retro sci-fi aesthetic | P~ | Brief structured `artDirection` is only `"cartoon"`; visual style "Expressive 2D cartoon…", era "near-future orbital frontier", mood "sci-fi", palette "Neon Orbit". Sci-fi palette/era present, "retro" and "dry humor" not distinctly expressed (mock writer). |
| 5-minute duration | P | 304 s vs 300 s target (within ±30 s tolerance; 1.3% over). |
| Preview render | **F** | Automatic preview skipped: `Preview render skipped: Sound cue 2: duration must be 0.1–300 seconds for a looping cue when mixing`. `project.preview` stays null, no preview render recorded. |
| Storyboard / frames | P | `project.storyboard.frames = 72` for 8 scenes; `/frame.png?t=2` 200 PNG 628,550 B (`frame-A.png`); `/storyboard.png` 200 PNG 2,728,832 B (`storyboard-A.png`). |
| Full 300 s export (12 fps, 720p) | **F** | `POST /api/creative/projects/:id/render {kind:"export",preset:"720p",fps:12}` → **HTTP 400** `{"error":"Sound cue 2: duration must be 0.1–300 seconds for a looping cue when mixing","code":"invalid_render"}`. Nothing was queued, so the 300 s hard timeout/cancel path was never reached. |

### TEST B — 3-minute library mystery (mock)

Prompt: `Make a three-minute mystery about a librarian who discovers that every book in the building ends with the same sentence.`

| Criterion | Result | Evidence |
| --- | --- | --- |
| 0 clarification questions | P | 0. |
| Duration ~180 s, valid episode | P | 184 s (target 180, +2.2%), 8 scenes, episode `ce-mxyx4zu04c31eb78`, review `accept`, QA `ok:true` (13 checks, 1 floating-prop warning). |
| Genuinely different genre / story / cast | P | `genre="mystery"`, tone suspenseful, art `noir`, style "Lamplit noir mystery"; cast Sable (librarian), Owen (amateur detective), Ada (prime suspect) — none shared with Test A; different scene titles/locations; 5.1 lines/scene vs A's 9 (pacing differs). |
| Locations / pacing | P | library ×5, street, apartment, restaurant; avg 4.49 s/line vs A 4.22 s; 41 lines vs 72. |
| Story reflects the prompt hook | **P~** | Librarian and library are present, but the "every book ends with the same sentence" idea appears nowhere in concept, outline or dialogue (`false`); logline is the generic template "When the librarian goes badly wrong in the library…" (Gap G4). |
| Preview clip | P | Automatic preview 12 s / 144 frames done in 6,852 ms (1,171,836 B); first useful preview at 9,896 ms; written to `preview-B.mp4`. |
| Frames / storyboard | P | 41 storyboard frames; `frame-B.png` 562,797 B; `storyboard-B.png` 2,503,741 B. |
| Export verified | P | Full 184 s MP4 at 720p/12 fps done in 91,952 ms (`export-B.mp4`, 15,439,337 B, sha256 `af20a028f6f1e009…`), ffprobe: 184.0 s, h264 1280×720 @ 12/1, aac 48 kHz stereo; manifest bytes and sha match. |

### TEST C — "Make me a funny cartoon. Surprise me." (mock)

| Criterion | Result | Evidence |
| --- | --- | --- |
| 0 unnecessary questions | P | 0 questions; 3-character cast (Inez, Priya, Owen), title "The Plot Twist Watch". |
| Sensible defaults | P | `{genre:"comedy", tone:"witty", targetDuration:60, scenes:5}`; 60 s episode, 14 lines (11 spoken, 3 silent), 5 backdrops, 20 props, 9/14 camera-keyframed lines, shots `[wide, auto]`, cues `[bumper, lower-third, location, credits]`, sound `{ambience:3, sfx:12, music:1}`, 0 voice lines. |
| Complete production + preview | P | Production 1,828 ms; preview 11 s / 132 frames done 5,217 ms later (first useful preview at 7,045 ms, 1,089,173 B); `frame-C.png` 643,129 B; `storyboard.png` 791,800 B; 14 storyboard frames. |
| Full verified export | P | 26,142 ms, `export-C.mp4` 4,690,786 B, sha256 `f01ba307dc9d7691…`; ffprobe 60.0 s, h264 1280×720 @ 12/1, aac 48 kHz stereo; manifest bytes + sha match; sound buses ambience 3 / sfx 12 / music 1. |

### TEST D — targeted revision (mock)

Request (exact): `Replace the second scene with a press conference, make the villain more intimidating, remove the background music and preserve the original ending.`

Base: a completed **120 s** two-minute mystery ("Make a two-minute mystery about a librarian who discovers that every book in the building ends with the same sentence.", title "Librarian & Discovers", cast Mina the librarian, Felix the amateur detective, **Lena the prime suspect**). This base was chosen over the 180 s Test B brief so revision + preview + export stay short; it exercises the same suspect/villain path. Revision job completed in 340 ms.

| Criterion | Result | Evidence |
| --- | --- | --- |
| Second scene becomes a press conference (setting + content) | **P~** | Title `The Second Key` → `Press Conference`, location `street` → `studio`, scene backdrop regenerated (hash differs), cue updated. **Script not rewritten as a press conference:** 2/3 lines are byte-identical to the replaced scene; line 1 is a mechanical slot substitution: "You asked for my help with the librarian, Felix." → "You asked for my help with the scene, Lena."; no press/reporter/microphone vocabulary in dialogue. |
| Villain more intimidating | **P~** | Only antagonist is Lena (prime suspect). Costume/rig unchanged (`rigchar_003_plussize_academic`), personality unchanged, emotion `triumphant` → `deadpan`, acting/direction changed. `appearance` "changed" only because the **raw user request was appended verbatim**: `"bright jacket, high ponytail and scuffed boots; Replace the second scene with a press conference, make the villain more intimidating, remove the background music and preserve the original ending."` |
| Background music removed | **P~** | 2 music cues before (`mus-1` kind `music` recipe `music_mystery_pizzicato`, and `sfx-1` kind `sfx` recipe `music_suspense_stab` "Opening sting") → 1 after: `music_suspense_stab` ("Opening sting", kind `sfx`) at t=0 still present. Exported mix has no music bus (ambience 1 / sfx 17), so the bed is gone but the music-recipe opening sting still plays in the sfx bus. |
| Original ending preserved | P | Ending hash `bce8ef1b85e14675` identical before/after (last scene `s8` lines + last 6 episode lines + credits cue). |
| Unaffected material preserved | P | Scenes 1 and 3–8: identical dialogue hashes and locations. |
| Updated preview | P | New preview `rr-mxyxhb8n9aaa6352` (13 s, 1,175,872 B) done in 6,058 ms, replaces `rr-mxyxh68y62d2e83b`; saved as `preview-D-updated.mp4`. |
| New version + undo restores (+ redo) | P | Versions 1 → 2, index 1; new version label `Revision: Preservation constraint recorded; Removed background music; music disa…` (truncated mid-word, see G3). `POST /undo` 200 restores the full original episode and creative (index 0); `POST /redo` 200 restores the revision (index 1). |
| Updated export verified | P | Revised episode exported: 52,759 ms, `export-D-revised.mp4` 9,109,393 B, sha256 `1014b6b354aed071…`; ffprobe 120.0 s h264 1280×720 @ 12/1 + aac 48 kHz stereo; manifest bytes + sha match; music bus absent. |

### TEST E — manual edit, locks, Director "improve", return to chat (mock)

Base: empty project created, then a 60 s comedy started **via chat** (`POST /messages`): "Make a one-minute comedy about a nervous trapeze artist who accidentally becomes a baker." → "The Trapeze Muddle", completed in 1,869 ms.

| Step / criterion | Result | Evidence |
| --- | --- | --- |
| Manual edit via real network API (`POST /api/tv`, `episode.save`) | P | HTTP 200 (network revision 9): line 0 text replaced with `MANUAL EDIT: I have swapped the trapeze for a sourdough starter and I am not coming back.`; actor `hugo` renamed `Hugo (Chef)` and rig outfit changed to `outfit_manual_chef_hat` (`manualEdit:"chef-hat"`). |
| Lock character/track | P | `POST /api/tv/revisions {kind:"episode", id, action:"lock", track:"dialogue"}` → 200, locks `[episode:<id>:dialogue]`; `PATCH /api/creative/projects/:id {protected:{characters:["hugo","inez"]}}` → 200. |
| Ask Director to improve | P | "Make the episode funnier and rewrite the dialogue to be sharper. Also give the lead a brand new intimidating look and a new costume." completed in 217 ms; new version index 2; `protectedReport.tracks = ["dialogue"]`; reply explicitly lists character.update skipped (protected), "Locked/protected tracks kept as they were: dialogue". |
| Manual dialogue line survives | P | Manual line is still line 0 in `project.episode` and on the network. No other dialogue line changed (because the whole dialogue track is locked, the "funnier/sharpier dialogue" request could not change anything — reported honestly). |
| Protected creative characters survive | P | `hugo`, `inez` appearance/rig in `creative.characters` unchanged. |
| Manually edited actor name/rig survives | **F** | Network actor reverted to `Hugo` with the original rig/outfit. Because only `dialogue` was locked, the cast track was free; `project.protected.characters` covers creative character fields, not episode actor rigs, and `mergeManualEdits` does not carry `stage.actors`. Nothing in `protectedReport` or the reply mentions the lost cast edit. |
| Lock actually blocks manual API edits | P | While dialogue is locked, a second `episode.save` → HTTP 409 `The Trapeze Muddle: dialogue locked`; operator unlock → 200; retry save → 200. |
| Continue manual editing, return to conversation | **P~** | Second manual edit saved (HTTP 200, network rev 12), still on network after a `chat` question. But the reply to "What changed in the last version, and which scenes should I look at?" is `I can work with that. I will treat "What changed…" as the brief and start with a short original episode…` — unrelated canned text, and the engine routed it as `chat` (no production started). |

### TEST F — variation / continuation (mock)

Base: Test C project `cp-mxyxgffyc48115eb` ("The Plot Twist Watch", cast Inez / Priya / Owen with rigs `rigchar_002_athletic_tailored`, `rigchar_003_plussize_academic`, `rigchar_001_average_workwear`).

| Criterion | Result | Evidence |
| --- | --- | --- |
| Variation creates a new project + episode | P | `POST /duplicate {variation:true}` → 202; new project `cp-mxyxin1d45c30f10`, new episode `ce-mxyxin1d45c30f10`, completed in 1,822 ms, title "The Plot Twist Watch — variation", 5 scenes / 15 lines / 60 s. |
| Same character identities and rigs | P | All three character ids present with identical rig bases and appearance. |
| New story | P | Logline and scene text differ from original (new scene order/titles "The Plan / Damage Control / What Matters Most / The Reveal / Loose Ends"). |
| Original untouched | P | Original episode line hash unchanged. |
| Variation story matches preserved cast | **F** | Concept title "Fresh & Variation", logline "When the fresh goes badly wrong in the cafe, **Lena and Otis** have until the deadline to fix it…" while the actual stars are Inez, Priya, Owen. |
| Chat sequel phrasing creates a continuation | P | "Make a sequel episode where the same characters go on a brand new adventure at the beach." routed as `kind:"sequel"`, `job:"produce"` → **new project** `cp-mxyxiojc99a243f5` and new episode `ce-mxyxiojc99a243f5` ("The Plot Twist Watch — Sequel"), completed in 1,873 ms, 5 scenes / 15 lines / 60 s, same character ids and rigs; original episode lines intact. |
| Continuity context | **P~** | Copied cast/creative + `conversationSummary` carry continuity; no explicit parent-project/episode pointer or previous-story field exists on the sequel project. Its logline again names people not in the cast ("**Wren and Sable**"). The requested beach appears nowhere (locations: park, cafe — mock writer limitation). The original project's transcript now ends with an unanswered user message (the sequel request was appended there before routing to the new project). |

### TEST G — interrupt mid-production, restart with same data dir, resume (mock)

| Criterion | Result | Evidence |
| --- | --- | --- |
| Kill server mid-production | P | Fresh data dir; 120 s mystery brief started via `POST /messages`; the harness watched the atomically written project file and sent SIGKILL at 75 ms while `screenplay.write` was `running` with 2 of 8 scenes persisted on disk and `episode:null`. |
| Restart marks interrupted, completed work kept | P | Same data dir, new server process: `status:"interrupted"`, `job.status:"interrupted"`, last activity "Production was interrupted by a restart. Resume to continue from the last completed stage."; all 5 succeeded stages kept (`brief.interpret, concept, cast, visual, outline`); 2 scenes persisted at kill → 2 after restart, byte-identical hashes; `screenplay.write` back to `pending`. |
| Resume from last successful stage/scene, episode completes | P | `POST /resume` → 202; completed in 2,281 ms → episode `ce-mxyxjbdc357bf708`, valid. No already-succeeded stage was re-run (attempts stayed 1). Pre-restart scenes: "The Register" was changed later in the run by the normal `script.review` repair pass ("1 repair pass"), "Small Print" stayed byte-identical — not re-written by resume. |
| Cancel + resume sub-case | P | Fresh project; `POST /cancel` during `cast` (2 stages kept) → `status:"cancelled"`; `POST /resume` → completed in 2,699 ms, episode `ce-mxyxjdjf2fd10aa9`. |

### TEST H — novel prompt (mock)

Prompt: `Make a 70-second mockumentary about a retired lighthouse keeper who teaches competitive yodelling to a choir of nervous sea lions.`

| Criterion | Result | Evidence |
| --- | --- | --- |
| 0 clarification questions | P | 0. |
| Complete, valid, duration | P | Completed in 2,358 ms; 70 s vs 70 s target; 5 scenes; 16 lines (12 spoken, 4 silent); title "The Mockumentary Dilemma"; episode `ce-mxyx9nd00fe767af`; review `accept`; QA `ok:true` 13 checks, 0 warnings; 5 backdrops, 24 props, 7 cues, 16 sound cues (3 ambience, 12 sfx, 1 music). |
| Preview / frames | P | Automatic preview done; `frame.png` 200, 746,987 B (`frame-H.png`). |
| General handling / content relevance | **F** | Structural pipeline handles the unusual brief generically (drama/comedy templates, valid cast, art, camera, sound, valid episode) — but **0 of 4 subject terms** (lighthouse, keeper, yodel, sea lion) appear anywhere in title, concept, cast, outline or screenplay. Result: "When the mockumentary goes badly wrong in the cafe, Dante and Rafael have until the deadline to fix it…", cast Dante/Rafael/Theo, cafe setting. Genre was classified as `comedy` (not documentary/mockumentary). This is the deterministic mock writer, not a language model, and it is labelled mock — but as the no-key demo experience it delivers a structurally complete yet unrelated story. |

### UI JOURNEY (real browser, mock)

| Criterion | Result | Evidence |
| --- | --- | --- |
| `/` has "Create with Director" and opens `/create.html` | P | Link text `Create with Director`, href `/create.html`, click → `http://127.0.0.1:<port>/create.html`, title "Create with Director · AssetRizz RizzTV". |
| No configured model → setup modal → explicit mock demo writer | P | Banner shown ("No AI model is configured yet…"); `Configure model` opens modal; status text "Current: no ready AI model configured…"; clicking **Try with built-in demo writer (no AI model)** closes modal, header becomes "Writer: built-in demo writer (mock, no AI model)", `DEMO WRITER · MOCK` badge visible, usage "Calls: 0 · Est. cost: $0.0000". Screenshot `ui-01-setup-modal.png`. |
| Short prompt produces a mock episode with live progress | P | "Make a 45-second cartoon about a nervous robot who learns to dance at a wedding." → project `cp-mxyxjgzica336e3c`, `provider.kind = "mock"`, completed in 2,964 ms (pill COMPLETED), 4 scenes / 12 lines / 44 s, title "Robot Vector". A 40 ms in-page poll captured 6 distinct progress messages across 21 distinct stage statuses (e.g. "Understanding your brief…", "Rendering the storyboard…", "Episode ready…", "Preview ready — 720p · 12 fps"). |
| Preview canvas / storyboard / cast cards | P | Canvas 1280×720 non-blank (luma 0–765, mean 356), time label "0:00 / 0:44", 4 scene cards with 4 loaded thumbnails, 2 cast cards (Ada — robot, rig `rigchar_2001_tall_robot_service_butler`; Tess — chief engineer), 4 timeline scenes; automatic preview render 11 s done (918,548 B, ~7.2 s render). Screenshot `ui-02-episode-ready-1366.png`. |
| Send a revision; updated preview; version history; undo/redo | P | Revision "Make the ending funnier and add a drum roll before the final line." → version list shows Original draft + Revision, preview updated `rr-mxyxjhyhad569b3c` → `rr-mxyxlhlc7e12b012` (done), reply lists ending.rewrite + tone changes. **Undo** button → API `versionIndex` 0/1, toast "Restored “Original draft” and saved it to the network.", redo enabled; **Redo** → index 1. Screenshot `ui-03-after-revision-versions.png`. |
| Manual edit while workspace is open, then resume chat | **P~** | Manual `episode.save` (line changed to "MANUAL EDIT: The robot tripped over the wedding cake, and the DJ has never been happier.") → 200, network revision 5. Composer question "What changed in the latest version, and is the new ending line good?" routed as `chat`; network keeps the manual line, but `project.episode` does not pick it up (project `episodeRevision` 4, no `Manual edits` / `manual-sync` version, UI versions unchanged) and the reply is the unrelated `Got it. 1. Rewrite the ending with a new final beat and closing line.` |
| Export MP4 button (short) | P | `Render MP4` (720p, 12 fps) → done in 19,058 ms; UI item "MP4 Export DONE 720p · 12 fps · just now Download MP4 Show live preview ✓ duration 44.0s · audio aac · sha256 d1439e56290e…", download link `Robot-Vector-export-rr-mxyxlopr65b5b569.mp4`. Downloaded file `export-UI.mp4` 3,425,372 B, sha256 `d1439e56290e45ac…`; ffprobe 44.0 s h264 1280×720 @ 12/1, aac 48 kHz stereo. Screenshot `ui-04-export-done-1366.png`. |
| Reload browser → persistence | P | Reload restores project `cp-mxyxjgzica336e3c`, status Completed, 4 scene cards, 2 cast cards, 2 versions, 3 render items, 1,635-char transcript, mock badge visible, title "Robot Vector". |
| No horizontal overflow at 1366×768 and 1024×768 | P | 1366×768: `scrollWidth 1366 <= 1366`, 0 offenders; 1024×768: `scrollWidth 1024 <= 1024`, 0 offenders. Screenshot `ui-05-1024x768.png`. |
| No console/page errors, no failed requests, no external calls | P | 0 console errors, 0 page errors, 0 HTTP ≥ 400 responses, 0 external requests attempted/blocked. |

## 4. Metrics per production (mock: calls are zero-cost; tokens 0; cost $0)

"Assets" = `creative.resources` (items resolved / created / failed / warnings). "Ops" = project+render+artifact activity events. "Repairs" = below-threshold stage attempts plus review/QA repair passes.

| Test | Title | Provider/model | Requests (usage.calls) | Cost | Assets | Ops | Scenes / lines | Validation | Repairs | First useful preview | Total prod time | Export |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | Incompetent Astronauts (304 s) | mock / mock:builtin-demo | 21 (7 stages) | $0 | 8 items / 0 created / 0 failed | 19 | 8 / 72 (48 spoken, 24 silent) | review accept; QA ok, 26 checks, 15 non-blocking warnings | none | **none (skipped)** | 2,943 ms | **refused HTTP 400** (`invalid_render`) |
| B | The Librarian Keyhole (184 s) | mock | 21 | $0 | 8 / 0 / 0 | 20 | 8 / 41 (25 / 16) | review accept; QA ok, 13 checks, 1 warning | none | 9,896 ms (preview render 6,852 ms) | 3,044 ms | done 91,952 ms, 15,439,337 B, sha256 `af20a028f6f1e009…`, ffprobe 184.0 s h264 1280×720@12 aac 48k/2ch, manifest bytes+sha match |
| C | The Plot Twist Watch (60 s) | mock | 15 | $0 | 5 / 0 / 0 | 20 | 5 / 14 (11 / 3) | review accept; QA ok, 14 checks, 3 warnings | 1 review/QA repair activity | 7,045 ms (preview render 5,217 ms, 11 s/132 fr) | 1,828 ms | done 26,142 ms, 4,690,786 B, sha256 `f01ba307dc9d7691…`, ffprobe 60.0 s h264 1280×720@12 aac 48k/2ch, manifest match |
| D base | Librarian & Discovers (120 s) | mock | — | $0 | — | — | 8 / 27 | review accept | — | auto preview (base) | 1,453 ms (+340 ms revision) | — |
| D revised | Librarian & Discovers rev 2 (120 s) | mock | mock revision | $0 | — | — | 8 / 27 | completed, new version | — | updated preview 6,058 ms (13 s) | 340 ms revision | done 52,759 ms, 9,109,393 B, sha256 `1014b6b354aed071…`, 120.0 s h264 1280×720 aac; music bus absent |
| E | The Trapeze Muddle (60 s) | mock | mock | $0 | — | — | 5 scenes | completed | — | — | 1,869 ms (+217 ms improve) | not requested |
| F variation | The Plot Twist Watch — variation (60 s) | mock | mock | $0 | — | — | 5 / 15 | completed | — | (queued) | 1,822 ms | not requested |
| F sequel | The Plot Twist Watch — Sequel (60 s) | mock | mock | $0 | — | — | 5 / 15 | completed | — | (queued) | 1,873 ms | not requested |
| G kill/resume | Lighthouse Keeper-style mystery (120 s) | mock | mock | $0 | — | — | 8 / 27 | completed | 1 script review repair pass | preview running at end | 2,281 ms after resume | not requested |
| H | The Mockumentary Dilemma (70 s) | mock | 15 | $0 | 5 / 0 / 0 | 20 | 5 / 16 (12 / 4) | review accept; QA ok, 13 checks, 0 warnings | 1 | preview done | 2,358 ms | not requested |
| UI | Robot Vector (44 s) | mock | mock (UI shows Calls: 0) | $0 | — | — | 4 / 12 | completed, revision applied | — | ~7.2 s preview render after 2.96 s production | 2,964 ms | done 19,058 ms, 3,425,372 B, sha256 `d1439e56290e45acc8af481b445c377d03a871e472232b50c487d2145664d4b4`, ffprobe 44.0 s h264 1280×720@12 aac 48k/2ch |

Additional per-production facts: clarifications = 0 in every scenario; user interventions = 1 for each initial production; voice lines = 0 everywhere; `editorial.mode = "fiction"`; Test A/B/C/H `usage.inputTokens = usage.outputTokens = 0`, `usage.costUsd = 0`. Export files (MP4s) live under the gitignored `cache/conversation-acceptance/`.

## 5. Prioritized defects and gaps

### P1 — should block release

**D1. Episodes longer than 300 s cannot be previewed or exported (Test A fails).**
- Repro: produce Test A (5-minute brief) with mock; wait for `completed` (304 s episode). Observe `render.preview` stage succeeded with activity `Preview render skipped: Sound cue 2: duration must be 0.1–300 seconds for a looping cue when mixing`. Then `POST /api/creative/projects/:id/render {"kind":"export","preset":"720p","fps":12}` → HTTP 400 `{"code":"invalid_render","error":"Sound cue 2: duration must be 0.1–300 seconds for a looping cue when mixing"}`.
- Evidence: `report.scenarios.A.preview`, `.export`, `checks.preview_render`, `.checks.export_verified`, `frame-A.png`, `storyboard-A.png`.
- Expected: the flagship 5-minute prompt produces a playable preview and MP4 (the requested 300 s ± tolerance). Actual: episode is valid and storyboard/frames work, but no preview clip and no export is possible. Likely cause: the ambience loop cue spans the whole 304 s episode (mock writer overshoot of +4 s, 1.3%), exceeding the mixer's 300 s per-loop limit; any overshoot over 300 s is enough to break preview and export.

**D2. "Replace the second scene with a press conference" only relabels the scene; the dialogue is reused (Test D).**
- Evidence: `report.scenarios.D.secondScene`: before `The Second Key@street` → after `Press Conference@studio` (backdrop regenerated) but 2/3 lines are byte-identical and line 1 is a slot substitution: "You asked for my help with the librarian, Felix." → "You asked for my help with the scene, Lena."; no press-conference vocabulary in the dialogue.
- Expected: recognisable press-conference content. Actual: title/location/backdrop change only.

**D3. "Make the villain more intimidating" pastes the raw user request into `appearance` and changes nothing visual (Test D).**
- Evidence: `report.scenarios.D.villain`: `appearance` becomes `"bright jacket, high ponytail and scuffed boots; Replace the second scene with a press conference, make the villain more intimidating, remove the background music and preserve the original ending."`; rig/costume unchanged; personality unchanged; only emotion (`triumphant`→`deadpan`) and acting/direction changed.
- Expected: meaningful intimidation change (costume/rig/wardrobe, posture/acting, description) without leaking the raw instruction text into character data.

**D4. "Remove the background music" leaves a music-recipe opening sting (Test D).**
- Evidence: `music_suspense_stab` (kind `sfx`, label "Opening sting") remains in `episode.soundCues` at t=0; exported manifest has no `music` bus but the sfx bus includes it (17 cues, energy 14,193). Before: `music_mystery_pizzicato` + `music_suspense_stab`.
- Expected: no music cues when the user asks to remove background music (at minimum the request should be reported as partially applied).

**D5. Manually edited episode actor name/rig is silently reverted by a Director revision (Test E).**
- Repro: `episode.save` with a changed line, renamed/rig-changed actor (`Hugo (Chef)`, outfit `outfit_manual_chef_hat`), lock only the `dialogue` track, protect `hugo`/`inez` via `project.protected.characters`, then ask Director to improve. Manual line survives and dialogue lock is reported; the actor edit is lost on the network and in `project.episode` with no mention. `protectedReport = {tracks:["dialogue"]}` only.
- Expected: either preserve manual cast edits in unaffected/unlocked fields or lock/report the cast track; `protected.characters` should not give a false sense that episode actor rigs are protected.

**D6. Chat questions get unrelated canned replies (Test E and UI journey).**
- E: "What changed in the last version, and which scenes should I look at?" → "I can work with that. I will treat "What changed in the last version, and which scenes should I look at?" as the brief and start with a short original episode: a concept, cast, outline and screenplay…" (routed as `chat`, completed in 66 ms, nothing produced).
- UI: "What changed in the latest version, and is the new ending line good?" → "Got it. 1. Rewrite the ending with a new final beat and closing line."
- Expected: an answer about the latest changes/scenes (the mock `assistant.reply` path appears to ignore the message intent).

**D7. Manual edits are not adopted when the user returns to chat with a question (UI journey).**
- Evidence: after a manual `episode.save` (network rev 5) and a `chat` message, `networkHasManualLine=true` but `projectHasManualLine=false`, `manualSyncVersion=false`, project `episodeRevision` still 4, versions/UI unchanged. Manual sync (`manual-sync` version) is only performed by a `revision` job (it did work in Test E). The live preview/history therefore stays stale until the next revision.

### P2 — quality / consistency gaps

**G1. Variation and sequel concepts name characters who are not in the cast (Test F).**
- Variation logline: "…Lena and Otis…" vs actual cast Inez, Priya, Owen. Sequel logline: "…Wren and Sable…" vs the same Inez, Priya, Owen. Concept is regenerated without role-aware casting while the cast is preserved. `variation_story_matches_cast` fails.

**G2. Sequel continuity is implicit only (Test F).**
- "Make a sequel episode…" correctly routes (`kind:"sequel"`) to a new project + new episode with the same character ids/rigs and a "— Sequel" title. But the new project has no parent/previous-episode pointer or structured previous-story field (continuity = copied creative + conversationSummary); the mock concept again ignores the preserved cast names and the requested "beach" (scenes are park/cafe); the original project keeps the user's sequel message as an unanswered trailing turn. UI "Variation" button was not clicked in the browser (API `POST /duplicate {variation:true}` exercised instead).

**G3. Revision UX text is machine-like and inconsistent.**
- Version labels are truncated mid-word summaries (e.g. `Revision: Preservation constraint recorded; Removed background music; music disa`, `…Rewriting the ending: Rewrite the ending: Make the ending funn`).
- Summaries list contradictions: "Affected scenes: scene-2, scene-1, s4, s6, s8 … Preserved: scene:scene-1 (not targeted); scene:scene-3 (not targeted); scene:s4 (not targeted); scene:s5 (not targeted); scene:s6 (not targeted)" (a scene cannot be both affected and "not targeted"), plus "Needs writing: scene-2; rewrote 1 scene".

**G4. Deterministic mock writer content is structurally solid but often unrelated to the prompt (affects the no-key demo experience).**
- A: astronauts/real-estate agent cast and 8 backdrops are right, but 3 of 8 scenes are set in `library`/`classroom`/`apartment`; logline "When the incompetent goes badly wrong in the studio…"; premise contains "the the incompetent".
- B: the "every book ends with the same sentence" hook is absent; logline "When the librarian goes badly wrong in the library…".
- H: 0/4 subject terms (lighthouse, keeper, yodel, sea lion); "The Mockumentary Dilemma" in a cafe with Dante/Rafael/Theo.
- The brief's `artDirection` is reduced to "cartoon"/"noir" (retro/dry humor not captured in the structured brief).
- This is explicitly the mock demo writer and is labelled everywhere; it is not representative of a real LLM. Still, the acceptance briefs are the shipped example-chip style prompts, so the demo writer's relevance gap is visible to a first-time user without keys.

**G5. QA warnings are non-blocking and numerous on long episodes.**
- A: 26 checks, 15 flagged (`props.floating.scene-4.prop-clipboard`, 14 `camera.framing.*`), `ok:true`. C: 3 flagged (`props.floating.s4.prop-cup`, 2 camera framing). B: 1 floating prop. Fine if warnings are intentional, but a "quality checks passed" message hides 15 framing issues on the flagship episode.

**G6. Music-recipe cue classification (Test D).** `music_suspense_stab` is recorded as `kind:"sfx"` but its recipe is music; any "remove music" logic keyed on `kind` misses it (see D4).

### P3 — minor observations

- **O1. Loudness mismatch on the UI preview manifest:** the 11 s preview manifest reports mixer estimate `-19.31 LUFS` vs measured `-7.7 LUFS` (true peak -0.9 dB, target -16). Short-clip measurement may explain it; the exported UI MP4 itself plays and has audio.
- **O2. `QA undefined` was a harness read path issue in an earlier run; fixed** (QA is stored at `creative.qa.review`). Final metrics show QA check counts.
- **O3. Setup banner can be misleading when some providers are configured via environment:** with operator-env keys, `/api/creative/status` and `/api/creative/providers` report `configured:true`, 40 models, 8+ configured models (OpenAI/Anthropic) and `default:"opencode-go:deepseek-v4.1-flash"`. The workspace instead showed "No AI model is configured yet…" because it evaluates the unconfigured default rather than any configured model. Evidence: `docs/evidence/conversation-acceptance/provider-config-probe.txt`, `report.ui.workspace`, `report.ui.setup`. (This also gave us the "no configured model" UI state the acceptance asked for; we still selected the demo writer explicitly.)
- **O4. Environment:** fresh worktrees need `npm install` (or `node_modules`) for `@napi-rs/canvas` before rendering; otherwise previews/exports fail. The harness assumes rendering dependencies are installed.

## 6. What works well (candid positives)

- The three-pane `/create.html` workspace is coherent, attractive, responsive (no overflow at 1366 and 1024) and genuinely live: canvas preview, storyboard thumbnails, cast cards, timeline, progress stage list, activity feed, version list, export panel, mock labelling.
- Mock productions are fast (2–3 s for 44–304 s episodes) with meaningful persisted stages and activity messages; zero clarification questions across all prompts; "Surprise me" gets sensible defaults.
- Storyboard frames, contact sheets, preview clips, exports and ffprobe verification are real: 44 s, 60 s, 120 s and 184 s MP4s all decode as h264 1280×720@12 + aac 48 kHz stereo with manifest byte counts and SHA-256 matching the served bytes.
- Targeted revisions preserve the ending (hash) and 7/8 unaffected scenes, update the preview, add a version, and undo/redo restore both episode and creative state.
- Dialogue lock works on both automatic revisions and manual API edits and is reported in `protectedReport` and the assistant reply; protected creative characters were untouched.
- Durability is solid: SIGKILL mid-screenplay lost nothing persisted, restart reconciled to `interrupted`, and resume completed without re-running succeeded stages. Cancel/resume also works.
- The browser journey had zero console errors, zero page errors, zero HTTP ≥ 400 responses and zero external requests.

## 7. Real-model status

**Not run.** No paid or network model was called at any point; all generations/revisions/chat
replies were the deterministic built-in mock writer (`provider.kind:"mock"`, zero cost).
Consequently nothing in this report validates real-LLM structured-output reliability,
latency, cost, provider routing, key handling, or how well a real model would handle the
Test A/B/D/H prompts. The defects reported here are on the engine/product path that a real
model would also exercise (render sound-cue validation, revision application/merge,
lock handling, chat routing/replies, variation/sequel concept generation, manual-edit
sync) plus mock-writer-specific content gaps.

## 8. Evidence index

Committed (small) evidence in `docs/evidence/conversation-acceptance/`:
- `report.json` — compact machine-readable report (flags, head SHA, verdicts, per-scenario `metrics`, `checks`, exports, UI data).
- `full-run.log` — console log of the final full run.
- `ui-01-setup-modal.png`, `ui-02-episode-ready-1366.png`, `ui-03-after-revision-versions.png`, `ui-04-export-done-1366.png`, `ui-05-1024x768.png` — UI journey screenshots.
- `frame-A.png`, `frame-B.png`, `frame-C.png`, `frame-H.png` — rendered frames from `/frame.png`.
- `provider-config-probe.txt` — output of the provider-configuration probe (Observation O3).

Gitignored `cache/conversation-acceptance/` (regenerated by the harness):
- `report.json` (full, ~1.3 MB), `full-run.log`
- Videos: `export-B.mp4`, `export-C.mp4`, `export-D-revised.mp4`, `export-UI.mp4`, `preview-B.mp4`, `preview-C.mp4`, `preview-D-updated.mp4`
- Images: `frame-A/B/C/H.png`, `storyboard-A/B/C.png`, `ui-01…ui-05*.png`

SHA-256 of exported MP4s (from `report.exports`):
- B (184 s): `af20a028f6f1e009bcc62f0da3d9f95a81274123bacdefbdbfa448eb8d42d45a`
- C (60 s): `f01ba307dc9d7691d83cd4a1ba53d0415b44aa721b66eeb8688b8080d4f39fb4`
- D revised (120 s): `1014b6b354aed071b19af274825bb535c811ca5ac07549f6ecf6ddefed93989f`
- UI (44 s): `d1439e56290e45acc8af481b445c377d03a871e472232b50c487d2145664d4b4`
- A: none (export refused, HTTP 400).

## Coordinator resolution and focused re-runs (after the baseline run)

The baseline full run above was executed independently against `a9ce3bd`. The
coordinator fixed the blocking defects on the release integration branch and
re-ran the affected scenarios with the same harness (`scripts/accept-conversational.mjs`):

| Scenario | Baseline | Final focused result | Fixes verified |
| --- | --- | --- | --- |
| A � 5-minute astronaut comedy | 14 pass / 2 fail (no preview/export) | **16 pass / 0 fail / 0 partial** | Looping ambience/music lanes are split into <=300 s chunks (`lib/conv-sound.mjs`); auto preview 12 s done in 4.5 s; **full 304 s MP4 export verified** (H.264 1280�720@12 + AAC, 21,218,121 bytes, 105.8 s render, ffprobe duration 304 s, byte/SHA checks passed). |
| D � revision request | 7 pass / 3 partial | **10 pass / 0 fail / 0 partial** | Scene 2 replaced as a real press-conference script (press/statement/reporters vocabulary) with Press Conference title/backdrop/props; villain/suspect matched, appearance sanitized, pose/wardrobe + emotion/acting refreshed while keeping distinct cast rigs; all music cues (including the music-recipe opening sting) removed when music is disabled; ending hash and 7/8 unaffected scenes preserved; updated preview and 120 s MP4 export verified; undo/redo restored both. |
| E � manual edit, locks, improve | 7 pass / 1 fail / 1 partial | **9 pass / 0 fail / 0 partial** | Manual actor name + valid rig/wardrobe edit preserved through revision (`mergeManualEdits` with only non-skipped character targets); manual line preserved + reported under dialogue lock; `manual-sync` version; follow-up chat question adopts manual edits and answers from the current episode/version. Note: the harness now compares the schema-defined rig fields; an arbitrary test-only `manualEdit` marker is intentionally stripped by the episode schema (`normalizeRig`). |
| F � variation / sequel | 5 pass / 1 fail / 1 partial | **6 pass / 0 fail / 1 partial** | Variation/sequel concept+outline now use the preserved cast (logline names match cast); chat sequel creates a new project/episode with identical character ids/rigs; original untouched. Remaining partial: the deterministic mock writer does not literally place the requested "beach" (park/kitchen/cafe) and continuity is carried by brief/summary rather than a typed parent pointer � mock-writer limitation, not a production blocker. |
| UI journey | 12 pass / 1 partial | **13 pass / 0 fail / 0 partial** | Home link ? setup modal ? explicit mock ? live progress ? canvas/storyboard/cast ? chat revision ? undo/redo ? manual edit + chat question (adopts manual version and answers from current state) ? UI Render MP4 (44 s verified, 3.5 MB) ? reload persistence; no console/page/HTTP errors or overflow at 1366�768/1024�768. |
| B / C / G / H | B 10P/1~, C 9P, G 5P, H 6P/1F | unchanged (not re-run end-to-end except C base used for F) | B missing book-sentence hook + H off-topic content are deterministic mock-writer prose limitations (real model path is the intended creative writer; real provider acceptance not run); G restart/resume and C surprise-me passed. |

Other fixes from this acceptance pass: project-aware chat replies for mock mode; manual edits synced on chat questions; model-path usage/fixture fixes are covered in `docs/conversation-model-e2e.md`. The real-provider acceptance remains explicitly **not run** (no paid/network model calls); local fake-endpoint model path passed 50 local requests.

No production source was changed by the independent harness author. Coordinator fixes are commit-tied on `studio/conversational-release`: `8797521`, `782e04e` (plus earlier `b853a13` and `64c3342`).
