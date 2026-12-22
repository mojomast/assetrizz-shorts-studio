# Live TV soak

Run from the repository root against an already running watcher. The first argument is the viewer URL; the second is real playout seconds (integer â‰¥12, default 120). Use `0` for schedule checks alone, which need Node 20+ but no browser.

```sh
node scripts/soak.mjs http://127.0.0.1:17896/ 0

TMPDIR="$PWD/data/tmp" \
PLAYWRIGHT_MODULE="$PWD/data/verify/node_modules/playwright-core/index.mjs" \
CHROMIUM_PATH="$HOME/.cache/wi-browser/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell" \
node scripts/soak.mjs http://127.0.0.1:17896/ 120
```

Use an existing writable temporary directory. The browser command shows the verification installation; omit the two path overrides if Node resolves `playwright-core` and Playwright has its matching Chromium installed.

## What passes

1. **Accelerated fallback schedule.** Fetch one `/api/tv` snapshot. For each enabled station, walk seven days from its anchor using playlist order and summed dialogue durations. Check off-air before the anchor and compare the local scheduler's episode, start and end at the first, middle and last millisecond of each slot. Repeat on an in-memory playlist of all episodes to exercise changes between titles. This simulates time in lookups only. Weekly blocks and overrides are excluded from this independent loop check; real playout follows the served programming.
2. **Real playout.** Keep one Chromium page open with normal motion and an unmodified clock. Click Next at roughly one-third and two-thirds of the requested duration. The station must change on each click and remain stable between clicks. At least two live stations are required. Sample every 500 ms, from the first live sample through at least the requested elapsed time. Check for live state, a visible canvas, dialogue, no text-only fallback and no connection warning. Fail on page exceptions, HTTP responses â‰¥400, sampling gaps over two seconds or no dialogue changes across the run.
3. **Animation.** Hash a 160Ã—58 copy of the top 65% of the actual player canvas, including the masthead but excluding the subtitle strip and DOM clock. Require changes within every station segment and no interval over five seconds since the last sampled change. Switches themselves count toward neither pixel nor dialogue changes. `progressWraps` counts decreases in the progress bar within a station; a repeated episode can cause a wrap without a new title.

The script prints JSON summaries and exits nonzero on assertion failure. Sampled changes cannot establish frame rate, detect every brief stall, or demonstrate multi-viewer capacity.

## Reading a continuity failure

Run the updated viewer and script together. The probe is opt-in (`data-soak` on the player canvas); a missing probe fails the draw check. Missed 500 ms observations are no longer replayed in bursts. The following are independent checks, both required alongside the content assertions:

- `samplingOK`: both the longest interval between Node responses (`maxGapMs`) and between in-page sample starts (`maxPageGapMs`) must be â‰¤2 s. `worstGap` breaks down the longest Node interval into waiting (including the requested sleep), clicking and evaluation. Readback and hashing are **inside** evaluation; `maxReadbackMs` is the run maximum. A long evaluation may include browser scheduling or transport delays.
- `drawingOK`: successful viewer draws must be observed with no gap over 2 s, including the leading and trailing intervals, and no observed context loss. `playback.maxDrawGapMs` is measured after successful drawing, independently of pixel sampling. `worstGap.draws` counts draws between the corresponding page observations. When sampling fails but drawing passes, report missed observations; those intervals still lack pixel evidence.

If drawing fails, compare `playback.maxRafGapMs` and `hidden`. Long gaps in animation callbacks suggest checking tab visibility, main-thread contention and host scheduling; timely callbacks with missing draws suggest checking viewer state and canvas errors. Run maxima may occur at different times. A readback can itself block the page. None of these counters establishes compositor presentation, audio continuity or the cause of a historical gap.

### Primary references and recovery behavior

- [High Resolution Time Â§4](https://www.w3.org/TR/hr-time-3/#sec-performance) and [HTML animation frame processing](https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames): use monotonic `performance.now()` intervals within each process, never subtract raw Node and page timestamps. A callback is a rendering opportunity. The station still derives its position from wall time, including on visibility recovery.
- [HTML Canvas 2D state](https://html.spec.whatwg.org/multipage/canvas.html#dom-context-2d-iscontextlost): context loss can follow resource exhaustion. Show timed dialogue while lost, redraw on restoration, and retry thrown draw failures after 1, 2, 4 then 8 seconds (capped). Recovery does not erase measured gaps.
- [RFC 8216 ?6.2.1](https://www.rfc-editor.org/rfc/rfc8216#section-6.2.1): the live playlist update deadline is 1.5 times the target duration after the previous version; ?6.2.2 requires a live window of at least three target durations. Separately from canvas playback, `/api/hls/status` reports `publicationAgeMs` since the last segment was published and `stale` after 3 s for the 2 s target. Check `error` for an encoder failure. Previously published media remains available during retry; the next publication resets age. The playlist advertises the latest eight segments and extends back toward the retained eighteen when short boundary segments would total under 6 s. This is a late-update diagnostic, not a full HLS compliance check.

## Historical local measurements (before separate draw instrumentation)

The expanded 35-episode station pack passed a seven-day accelerated sweep (85,194 station slots and 8,495 mixed slots). An initial 90 s Chromium run ended in a page crash. After adaptive canvas sizing and sampler reuse, a 120 s request ended after 133.105 s with no observed HTTP or page errors but a 35.607 s sample gap. This also fails continuity. During troubleshooting `/tmp` was 100% allocated, swap nearly full and the runner experienced transport interruptions. Their causal contribution has not been isolated. Re-test on an uncongested host with measured frame timestamps before increasing the duration.

Second integration trial (2026-12-22, Chromium 160.0.8195.19, port 17906): 240.508 s, 482 samples across three channels, 459 observed within-channel frame changes, 54 dialogue changes, 11 program wraps, two channel switches, no reported page or HTTP errors. **Continuity failed**: 26.660 s maximum sample gap, above the 2 s threshold. A gap can reflect a stalled renderer or an unscheduled host/test driver. The samples cannot disambiguate the two. Do not extrapolate a 24-hour uptime claim.

At `http://127.0.0.1:17896/`, revision 0, the accelerated check passed **311,700 slots across 10 enabled stations** plus **30,546 slots** on the separate five-episode in-memory playlist. The served stations each had one episode on repeat.

**Browser continuity check failed.** The first attempt logged a 21.286 s sample gap around a runner restart. On a fresh run, Chromium 160.0.8195.19 stayed on the page for 120.456 s between first and last samples. Both Next clicks worked, with no observed page exceptions or HTTP errors. The largest gap was 5.003 s on Signal News, exceeding the 2 s limit. The command exited 1.

| Station | Samples | Pixel changes | Dialogue changes | Progress wraps |
| --- | ---: | ---: | ---: | ---: |
| Harbor One | 80 | 79 | 11 | 2 |
| Signal News | 80 | 79 | 10 | 2 |
| Field Notes | 82 | 81 | 9 | 2 |

All 239 within-station sample pairs had different pixels. The sampler catches up after delays, so the sample count does not imply even spacing. `maxStaticMs` includes the interval up to the next detected change, including time without observations. The gap neither confirms a freeze nor rules one out.

## Fresh-machine Windows browser playout run ? 2026-12-22

Candidate commit `54d6912` (browser playout code unchanged by the later HLS-only edits), Node 26.8.1, Windows 11, Chromium 161.0.8219.4 (workspace-local headless shell), isolated `DATA_DIR=data/soak-baseline`, operator port 18920 and viewer port 18921. No provider keys, no external stream.

```powershell
node scripts/soak.mjs http://127.0.0.1:18921/ 300
```

- Accelerated seven-day schedule sweep: **85,109 slots across 10 enabled stations**, plus **8,490 slots** on the separate 35-episode in-memory playlist.
- Real browser playout: **300.220 s**, three stations (Harbor One ? Signal News ? Field Notes), two channel switches.
- Continuity: `samplingOK: true`, `drawingOK: true`, max Node/page sample gap **560 ms**, worst-gap evaluation 2 ms, readback 1 ms (limit 2 s).
- Playback: **6,007 successful draws**, 0 hidden periods, 0 context losses, max draw gap **64 ms**, max animation-frame gap **30 ms**.
- Station segments: Harbor One 198 samples / 197 pixel changes / 21 dialogue changes / 2 progress wraps; Signal News 197 / 196 / 18 / 2; Field Notes 199 / 198 / 18 / 1. Maximum static interval 521 ms. Page exceptions / HTTP errors: **none**.
- Scope: clocked browser playout only (not HLS transport, audio continuity or 24 hours). Other worktrees were running concurrently, but this run passed. This supersedes the older failing trials as current-machine evidence while historical failures remain documented above for context.

## One-hour detached browser playout run — 2026-12-22 (Wave 2)

Isolated detached processes on `DATA_DIR=data/soak-long-3`, operator port 18950, viewer port 18951, started 07:33:53 local for 3,600 s. Log: `cache/soak-long-3-3600.log` (gitignored); server stopped after completion.

- Elapsed **3,600,337 ms** (60.0 min), `samplingOK: true`, `drawingOK: true`, **errors: []**.
- **72,012 draws**, 0 hidden periods, 0 context losses; max draw gap **75 ms**, max RAF gap **64 ms**; max Node/page sample gap **570 ms**.
- Three station segments (Harbor One, Signal News, Field Notes): 2,366–2,372 samples each, 2,365–2,371 pixel changes, 224–243 dialogue changes, 16–17 progress wraps, max static **521 ms**.
- Initial accelerated schedule sweep: 10 stations, 85,109 slots, 35 mixed episodes / 8,490 slots.
- Scope: clocked browser playout only; not HLS transport, audio continuity or 24 hours. A 24-hour soak remains an open acceptance item.
