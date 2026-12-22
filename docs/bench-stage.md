# E15 · 720p stage benchmark

`scripts/bench-stage.mjs` runs natively on Linux and Windows. It checks the pinned `selection.json` digest, cycles its six bases in order, checks prepared geometry at every seat, and renders casts of 0, 1, 2, 4, 8, 16 and 32 actors into a 720×810 contact sheet of 720p frames. `prepareRenderCast` uses local assets. Each fresh episode uses `syncStage` and a silent wide studio shot, idle actors, up to eight columns. `drawFrame` renders at 1280×720 with a one-pixel readback. After five warmup frames, 40 frames at 1/30 s timeline intervals give wall-clock mean, nearest-rank p95 and reciprocal mean throughput. Preparation, memory checks and sheet generation are outside frame timing. No encoding or browser playback is measured.

Peak memory is portable: `max(process.resourceUsage().maxRSS, live rss)`, where `maxRSS` is the OS high-water mark (`ru_maxrss` in KiB on Windows and Linux, bytes on Darwin) and the live RSS sample is a lower bound on platforms without a high-water mark. `TMPDIR` is honoured on every platform and the sheet is written to `$TMPDIR/bench-stage.png` (Windows `os.tmpdir()` ignores `TMPDIR`).

Linux reference command (original E15 run, Node 22.19.0):

```sh
TMPDIR=$PWD/data/tmp ASSETRIZZ_ROOT=$PWD/data/real-rigs \
  MALLOC_ARENA_MAX=2 UV_THREADPOOL_SIZE=1 \
  node --expose-gc --max-old-space-size=96 scripts/bench-stage.mjs
```

Windows PowerShell command:

```powershell
$env:TMPDIR = "$PWD\data\tmp"
$env:ASSETRIZZ_ROOT = "C:\path\to\real-rigs"
node --expose-gc --max-old-space-size=96 scripts/bench-stage.mjs
```

## Linux reference (before optimization)

Original E15 run, one Node 22.19.0 process, sequential casts, GC between cases. Peak at the time was read from Linux `/proc/self/status` `VmHWM` (equivalent to `ru_maxrss`, which the portable measurement now uses).

| Cast | Prep ms | Mean ms | p95 ms | Frames/s | End RSS MB | Peak so far MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 0.07 | 15.13 | 31.09 | 66.11 | 87.27 | 87.61 |
| 1 | 147.33 | 42.32 | 96.41 | 23.63 | 118.19 | 118.60 |
| 2 | 435.29 | 30.86 | 52.64 | 32.40 | 138.56 | 139.03 |
| 4 | 320.93 | 31.31 | 41.49 | 31.94 | 161.50 | 162.11 |
| 8 | 304.29 | 49.91 | 91.38 | 20.04 | 174.88 | 176.37 |
| 16 | 220.77 | 66.39 | 119.27 | 15.06 | 186.00 | 188.04 |
| 32 | 284.06 | 71.04 | 98.17 | 14.08 | 198.46 | 199.01 |

Peak including PNG output: **201.49 MB**. These Linux numbers were not re-run after optimization; the Windows numbers below are a separate machine and Node version.

## Windows baseline (before optimization)

Fresh run of the portable script against the unmodified renderer (`89be5f1`), before any renderer or cache changes. Intel Core i7-14650HX, Windows 11 (10.0.26300), Node v26.8.1. Saved to the gitignored `cache/perf-before.json`.

| Cast | Prep ms | Mean ms | p95 ms | Frames/s | End RSS MB | Peak so far MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 0.05 | 5.41 | 5.84 | 185.01 | 109.33 | 112.98 |
| 1 | 20.79 | 7.17 | 7.73 | 139.56 | 137.19 | 140.92 |
| 2 | 26.87 | 8.77 | 9.35 | 114.00 | 155.93 | 159.63 |
| 4 | 46.72 | 11.90 | 12.49 | 84.06 | 178.85 | 182.54 |
| 8 | 67.24 | 13.54 | 14.51 | 73.83 | 204.38 | 209.60 |
| 16 | 65.45 | 22.07 | 23.18 | 45.32 | 206.73 | 213.26 |
| 32 | 65.92 | 29.56 | 33.54 | 33.83 | 211.71 | 217.69 |

Peak including PNG output: **217.69 MB** (Windows `ru_maxrss`, decimal MB). The empty stage is dominated by the studio location (about 4.3–5.4 ms of the 5.4 ms frame in isolated profiling); rig drawing dominates with actors.

## After optimization (Windows)

Scenery static-prefix cache, path/gradient caches and overlay caches enabled. Same machine, script, Node version and command as the Windows baseline; one clean run from a shared host (`cache/perf-after.json`).

| Cast | Mean before ms | Mean after ms | Speedup | p95 after ms | End RSS MB | Peak so far MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 5.41 | 3.58 | 1.51× | 3.93 | 110.72 | 114.41 |
| 1 | 7.17 | 5.07 | 1.41× | 5.54 | 140.39 | 144.08 |
| 2 | 8.77 | 7.87 | 1.11× | 14.82 | 154.64 | 158.36 |
| 4 | 11.90 | 10.67 | 1.12× | 13.12 | 182.82 | 187.89 |
| 8 | 13.54 | 11.41 | 1.19× | 12.18 | 206.48 | 213.53 |
| 16 | 22.07 | 20.82 | 1.06× | 24.36 | 210.11 | 216.32 |
| 32 | 29.56 | 25.57 | 1.16× | 26.57 | 219.55 | 223.24 |

Peak including PNG output: **223.24 MB** (+5.55 MB over baseline; the studio prefix layer is 3.69 MB at 720p, plus small path/gradient caches and normal run-to-run RSS variance). All runs stayed far below the script's 345 MB cap. Preparation time is unchanged (rig loading was not modified). p95 at cast 2 was an outlier in this run; another run measured p95 7.40 ms at cast 2, and clean runs measured cast 32 p95 of 26.57–27.83 ms.

**Run-to-run variability:** the benchmark host was shared with other concurrent work, so wall-clock runs swung by 10–30% at higher cast counts. In quiet runs the baseline measured 5.25–5.72 ms at cast 0 and 27.25–29.56 ms at cast 32; the optimized build measured 3.42–3.58 ms at cast 0 and 25.57–26.21 ms at cast 32. Under load, repeats reached 43–63 ms (baseline) and 36–51 ms (optimized) at cast 32, and loaded runs were treated as outliers. To separate the change from host noise, a paired A/B harness alternated pristine `89be5f1` module instances and the optimized modules frame-by-frame on separate 1280×720 canvases (30 rounds × 5 frames after warmup, medians shown; kept in gitignored `cache/paired-frame-ab.txt` and embedded in `cache/perf-after.json`):

| Cast | Baseline median ms | After median ms | Median speedup |
| ---: | ---: | ---: | ---: |
| 0 | 5.46 | 3.40 | 1.61× |
| 1 | 7.20 | 5.16 | 1.40× |
| 2 | 8.78 | 6.78 | 1.29× |
| 4 | 11.98 | 10.08 | 1.19× |
| 8 | 15.08 | 12.79 | 1.18× |
| 16 | 22.06 | 20.49 | 1.08× |
| 32 | 29.15 | 27.67 | 1.05× |

The paired A/B confirms the benchmark's shape: the win is large on the empty and small-cast stages (scenery is the bulk of the work) and shrinks toward ~5–7% at 32 actors because rig drawing dominates. Do not attribute the occasional larger wall-clock speedup at cast 32 to the cache alone.

## What changed, what was dropped, and limits

- **Scenery static-prefix cache** (`public/core/scenery.mjs`): each location's leading time-independent vector scene is rendered once into an opaque offscreen canvas keyed by `location | lighting phase | canvas width × height`, then blitted 1:1 when the current transform maps the 1280×720 stage exactly onto the backing store (float32-rounded canonical scales accepted for Skia-backed canvases). Only the time-dependent remainder runs live, replaying transforms/clips and skipping painting before the first dynamic draw. Camera zooms/other transforms bypass the cache. Layers are LRU-evicted at a bounded 40 MB budget (all ten 720p locations, or four 1080p layers); larger-than-budget canvases bypass. Kitchen and classroom defer their few dynamic details that were verified not to intersect later artwork to the end of their draw lists, so their whole static scene is cacheable.
- **Vector resource caches** (`scenery.mjs`): static path strings reuse a bounded 512-entry `Path2D` cache; static linear/radial gradients reuse a bounded 256-entry per-context cache (WeakMap keyed by context). Paths/gradients generated inside time-dependent blocks bypass the caches so unique t-dependent strings cannot grow or thrash them. Dynamic pieces still execute unchanged.
- **Overlay caches** (`public/core/tv-frame.mjs`): per-context masthead shade gradient (WeakMap), `measureText` widths (64 entries), accent contrast (32 entries) and lower-third line layouts (64 entries). Pure memoization of identical layout/colour values; draw calls and order are unchanged.
- **Dropped after failing pixel parity:** (1) composing a cached foreground/static layer or partial-alpha layer over dynamic pixels — canvas stores unpremultiplied 8-bit pixels, so blitting translucent or antialiased pixels a second time shifts edge channels by 1–2 levels and hashes fail; (2) caching the whole static frame and redrawing only dynamic regions through a clip into a scratch buffer — Skia changed antialiasing of clipped paths by up to 30 levels even inside the clip interior (clipping through a static element's extent alters its rasterization); (3) any `t`-keyed full-location frame cache — every location animates with `t`, which changes every frame in playback and in this benchmark.
- **Residual bottleneck:** at 32 actors, `drawRigSeat` → `RigInstance.draw` in `public/core/rig.mjs` is ~75–80% of frame time (per-seat sleeve triangle clipping, part drawImages, IK/pose evaluation). That file was outside this change's ownership and is untouched. `stageAt` is ~0.01–0.04 ms; overlay and frame overhead are small. Further large gains at high cast counts need rig-level caching/batching (for example, a cheaper sleeve raster path or pose-sprite reuse), not more scenery caching. The 40 MB layer budget is host memory, not V8 heap, and is reported by `sceneryCacheStats()`.

## Visual parity evidence

- `scripts/perf-parity.mjs` hashes full RGBA frames. 354 frames were captured from pristine `89be5f1` before any renderer edit (`cache/perf-hashes-before.json`, gitignored): every location × day/dusk/night × seven times with animated placement paths, owned/free props and real rigs; multi-line camera/focus/keyframe/silent stage shots; classic talk/news/comedy/game/documentary frames with ticker cues; and eight canvas sizes from 480×270 to 1080×1920. After all optimizations `node --expose-gc scripts/perf-parity.mjs --compare cache/perf-hashes-before.json` reported `{ compared: 354, changed: 0, missing: 0 }`.
- `tests/perf-render.test.mjs` is part of `npm test` and checks cached-vs-uncached SHA-256 equality for 195 scenery cases (all ten locations, all three lightings, four times, plus 480×270, 500×281, 640×360, 960×540 and 1920×1080), full `drawFrame` parity with camera shots and odd sizes, cache keying, size invalidation, zoom bypass, LRU eviction under the byte budget, and disabled-cache bypass. All 186 repository tests pass with `TMPDIR` and `ASSETRIZZ_ROOT` set.

**Visual check (original Linux run):** inspected `data/tmp/bench-stage.png` (720×810, left to right in table order, final tile unused). Empty stage retained the studio and masthead. All seven counts matched, with full bodies inside frame and no obvious fallback figures. The bright NEWS sign competes with faces; at 16 and 32 the upper rows appear suspended against the wall. The grid is useful for counting, but a production crowd shot needs risers or staggered blocking and a quieter backdrop. The Windows runs write the same contact sheet to `data\tmp\bench-stage.png`; the frame-hash comparisons above cover the same renderer paths.
