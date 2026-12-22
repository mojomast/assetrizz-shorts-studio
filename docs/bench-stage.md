# E15 · 720p stage benchmark

Run from the repository root on Linux with the existing `scripts/snapshot-rigs.mjs` snapshot (AssetRizz `7450b582938bf871902fa9e8e73acd597b3296a7`) and `data/tmp` present:

```sh
TMPDIR=$PWD/data/tmp ASSETRIZZ_ROOT=$PWD/data/real-rigs \
  MALLOC_ARENA_MAX=2 UV_THREADPOOL_SIZE=1 \
  node --expose-gc --max-old-space-size=96 scripts/bench-stage.mjs
```

One Node 22.19.0 process, sequential casts, GC between cases. The script checks the pinned `selection.json` digest, cycles its six bases in order and checks prepared geometry at every seat. `prepareRenderCast` uses local assets. Each fresh episode uses `syncStage` and a silent wide studio shot, idle actors, up to eight columns. `drawFrame` renders at 1280×720 with a one-pixel readback. After five warmup frames, 40 frames at 1/30 s timeline intervals give wall-clock mean, nearest-rank p95 and reciprocal mean throughput. Preparation, memory checks and sheet generation are outside frame timing. No encoding or browser playback is measured.

| Cast | Prep ms | Mean ms | p95 ms | Frames/s | End RSS MB | Peak so far MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 0.07 | 15.13 | 31.09 | 66.11 | 87.27 | 87.61 |
| 1 | 147.33 | 42.32 | 96.41 | 23.63 | 118.19 | 118.60 |
| 2 | 435.29 | 30.86 | 52.64 | 32.40 | 138.56 | 139.03 |
| 4 | 320.93 | 31.31 | 41.49 | 31.94 | 161.50 | 162.11 |
| 8 | 304.29 | 49.91 | 91.38 | 20.04 | 174.88 | 176.37 |
| 16 | 220.77 | 66.39 | 119.27 | 15.06 | 186.00 | 188.04 |
| 32 | 284.06 | 71.04 | 98.17 | 14.08 | 198.46 | 199.01 |

Peak including PNG output: **201.49 MB** (Linux `VmHWM`, decimal MB). End RSS precedes forced GC. Repeated bases share decoded assets within a cast; these numbers do not predict memory for 32 unique rigs.

**Frame time was the constraint.** Even the empty studio and overlays averaged 15 ms of a 33.3 ms budget. Every populated case exceeded that budget at p95. At 32 seats the additional work averaged 56 ms over the empty stage. Profile static scenery caching and per-seat drawing first. Preload casts before cuts: preparation alone took 147–435 ms. This single shared-host run has visible timing variability (one seat slower than two); actor scale also shrinks to fit, so avoid inferring a constant per-seat cost.

**Visual check:** inspected `data/tmp/bench-stage.png` (720×810, left to right in table order, final tile unused). Empty stage retained the studio and masthead. All seven counts matched, with full bodies inside frame and no obvious fallback figures. The bright NEWS sign competes with faces; at 16 and 32 the upper rows appear suspended against the wall. The grid is useful for counting, but a production crowd shot needs risers or staggered blocking and a quieter backdrop.
