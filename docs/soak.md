# Live TV soak

Run from the repository root against an already running watcher. The first argument is the viewer URL; the second is real playout seconds (integer ≥12, default 120). Use `0` for schedule checks alone, which need Node 20+ but no browser.

```sh
node scripts/soak.mjs http://127.0.0.1:17896/ 0

TMPDIR="$PWD/data/tmp" \
PLAYWRIGHT_MODULE="$PWD/data/verify/node_modules/playwright-core/index.mjs" \
CHROMIUM_PATH="$HOME/.cache/wi-browser/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell" \
node scripts/soak.mjs http://127.0.0.1:17896/ 120
```

Use an existing writable temporary directory. The browser command shows the verification installation; omit the two path overrides if Node resolves `playwright-core` and Playwright has its matching Chromium installed.

## What passes

1. **Accelerated schedule.** Fetch one `/api/tv` snapshot. For each enabled station, walk seven days from its anchor using playlist order and summed dialogue durations. Check off-air before the anchor and compare the local scheduler's episode, start and end at the first, middle and last millisecond of each slot. Repeat on an in-memory playlist of all episodes to exercise changes between titles. This simulates time in lookups only.
2. **Real playout.** Keep one Chromium page open with normal motion and an unmodified clock. Click Next at roughly one-third and two-thirds of the requested duration. The station must change on each click and remain stable between clicks. At least two live stations are required. Sample every 500 ms, from the first live sample through at least the requested elapsed time. Check for live state, a visible canvas, dialogue, no text-only fallback and no connection warning. Fail on page exceptions, HTTP responses ≥400, sampling gaps over two seconds or no dialogue changes across the run.
3. **Animation.** Hash a 160×58 copy of the top 65% of the actual player canvas, including the masthead but excluding the subtitle strip and DOM clock. Require changes within every station segment and no interval over five seconds since the last sampled change. Switches themselves count toward neither pixel nor dialogue changes. `progressWraps` counts decreases in the progress bar within a station; a repeated episode can cause a wrap without a new title.

The script prints JSON summaries and exits nonzero on assertion failure. Sampled changes cannot establish frame rate, detect every brief stall, or demonstrate multi-viewer capacity.

## Local measurements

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
