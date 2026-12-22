# Moose Crossing production pack

Fictional 1994 northern-Ontario universe and television pack for **CKMC-TV Channel 9** ("The Little Signal That Could"), Moose Crossing, Ontario — broadcast week **Monday 28 February – Sunday 6 March 1994** (Decision Week), recurring weekly in `America/Toronto`.

Everything here is fiction (`editorial.mode: "fiction"`). No real brands, broadcasters, teams, politicians or living people are depicted. Voice is disabled; dialogue is carried by captions and rendered performance.

## Layout

| Path | Contents |
| --- | --- |
| `manifest.json` | Pack manifest: 7 flagship programs A–G, showrunner briefs, engine contract, file index |
| `world/setting.json`, `history.json`, `businesses.json`, `locations.json`, `characters/*.json` (20 characters), `relationships.json`, `storylines.json`, `universe-seed.json` | Preproduction bible and 13 proposed-only canon events |
| `station/identity.json`, `graphics.json` | CKMC 9 station identity, palette, announcer copy and 9 graphics packages (20 scene blueprints come from `world/locations.json`) |
| `shows/*.json` | Declarative episode recipes: `hard-water.json` (A, 7:00), `under-the-headframe.json` (B, 5:00), `ckmc-news-at-six.json` (C, 6:00), `crossing-line.json` (D, 6:00), `midnight-signal.json` (F, 5:00), `casino-night.json` (G: 5:00 entry with `house-edge` decision, 3 × 5:00 branches, 3 × 3:00 follow-ups), `interstitials.json` (11 × 1:00 idents, promos, sign-on, sign-off and standby cards) |
| `commercials/*.json` | E: three 60-second fictional commercials (Prospector's Rest, Quill's Hardware & Feed, Northern Pines Credit Union) |
| `schedule.json` | Compact dayparts → 189 weekly slots (whole-minute, non-overlapping, ≤ 200), sign-on 06:00, sign-off 00:05, standby 00:06, encore/ads/promos/idents/fallback; engine day 0 = Sunday … 6 = Saturday |
| `interactive.json` | House Edge decision manifest, branches, winner-aware Friday 21:05 follow-up slot and the 4-voter evidence ballot |
| `fallback.json` | Standby policy, default loop (playlist excludes interactive episodes) |
| `library/resources.json` | 8 reusable graphics/camera/motion/reference resources (37 library items total with the 20 scenes and 9 graphics packages) |
| `library/forge-requests.json` | 6 Asset Forge requests routed through submit → run → approve |
| `tools/compiler.mjs` | Generic declarative recipe compiler (`loadPack`, `compilePack`, `validateRigs`, `episodeStats`) |

## Commands

```bash
node scripts/moose-crossing.mjs --check
node scripts/moose-crossing.mjs --compile --out data/moose-crossing
node scripts/moose-crossing.mjs --install http://127.0.0.1:8795 --viewer-url http://127.0.0.1:8796
node scripts/moose-crossing.mjs --verify --base http://127.0.0.1:8795 --receipt cache/moose-crossing/install-receipt.json
node scripts/moose-crossing.mjs --render cache/moose-crossing/render --jobs 4
node scripts/moose-crossing.mjs --verify-media cache/moose-crossing/render
```

Use `TMPDIR=<worktree>/data/tmp` and `ASSETRIZZ_ROOT=<path to real-rigs>` for checks/install. Rendering needs the real rig asset cache (`DATA_DIR=<worktree>/data/moose-crossing`, without `ASSETRIZZ_ROOT`, so missing wardrobe files are fetched once from the public AssetRizz rig library into `data/moose-crossing/asset-cache`). See `docs/moose-crossing.md` and `docs/moose-crossing-production.md`.
