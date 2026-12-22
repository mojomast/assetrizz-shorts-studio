# Creative library scale benchmark

`scripts/bench-library.mjs [count]` fills a disposable SQLite library with deterministic synthetic
catalogue rows (type `other`, generated names/tags/descriptions) using the normal library `import`
transaction, then measures browse, filters and search after two warm-up calls. It does not exercise
the browser UI, thumbnails or network transfer. It prints JSON and writes `cache/library-bench.json`.

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
node scripts/bench-library.mjs 20000
```

## Measured result — 2026-12-22, Windows 11, Node 26.8.1, bundled SQLite

20,099 total rows (99 starter publications + 20,000 synthetic rows), 40 import batches of 500:

- Import: 2,476 ms total, ~8,078 rows/s.
- Memory/disk: temporary database under `data/tmp`, removed after the run.

| Operation | Rows returned | Mean ms | p95 ms |
| --- | ---: | ---: | ---: |
| Browse first page (`limit=24&offset=0`) | 24 | 14.30 | 14.96 |
| Browse middle (`limit=24&offset=2500`) | 24 | 37.62 | 40.65 |
| Browse last page (`limit=24&offset=20075`) | 24 | 52.81 | 57.27 |
| Type filter (`type=prop`) | 23 | 0.14 | 0.18 |
| Search common word (`q=lantern`) | 9 | 31.53 | 32.70 |
| Search two words (`q=brass+lamp`) | 24 | 39.58 | 57.13 |
| Selective term (`q=zebracorn`) | 24 | 29.83 | 32.19 |
| Tag + type (`q=featured+bench&type=other`) | 24 | 33.82 | 35.86 |
| All statuses + selective term | 24 | 26.96 | 28.88 |

## Interpretation and limits

- For this local-first scale (tens of thousands of records), SQLite table scans with an indexed
  status/type filter and folded substring search remain under ~60 ms p95 in this single run.
  No full-text index was added; adding one would be justified by measured regressions at larger
  sizes or richer relevance ranking.
- Offset pagination naturally costs more near the end of a large result set. The UI requests small
  pages (24 items) and does not need random access to tens of thousands of pages.
- These timings are a single synthetic run, not a service-level guarantee. Search text and row
  shapes are not a real community library. Re-run on an idle machine before comparing changes.
- Starter seeding and additive upgrades are separate from this benchmark; see
  `tests/expansion-foundation.test.mjs` and `tests/library.test.mjs`.
