# Resume instructions

## Current Wave 2 integration state

- Base: `main` at `fd4aa636f0569d82085111ee6c005446a36c64c1` (PR #9 merged).
- Working branch: `cursor/wave2-integration-verification-f1d4`.
- Do not merge this branch to `main` from the agent. Open a reviewable PR.
- `npm test`: 588 pass, 0 fail, 0 skipped, including Wave 3 renderer and Swarm regressions.
- Wave 1 live DeepSeek sequential baseline: Prod A 281.7s gen / 236.6s render / $0.035; Prod B 646.9s gen / 244.9s render / $0.042; Prod C 343.6s gen / 177.4s render / $0.034.
- Swarm acceptance A–L and N: 13/13 pass on the wired server.

## Current Team A state

- Base: `main` at `fd4aa636f0569d82085111ee6c005446a36c64c1` (PR #9 merged).
- Working branch: `cursor/director-intelligence-quality-76af`.
- Do not merge this branch to `main` from the agent. Open a reviewable PR.

## What landed in the library

1. `lib/creative-intent.mjs` extracts and traces creative requirements.
2. Suggest-mode `planDirector` returns a creative-intent report for long production briefs.
3. `lib/providers.mjs` has task budgets and attempt telemetry.
4. `lib/conv-writing.mjs` scales writing stages and detects originality defects.
5. `lib/conv-revise.mjs` handles more natural compound revisions and refuses false success.

## Next integration steps

Wave 2 completed items 1–3 and the Team B–E engine seams. Remaining:

1. Run live DeepSeek Flash productions only with the existing authorized provider and no paid voice (Acceptance Test M).
2. Produce Flagship Productions D / E and the holdout episode.
3. Keep ordinary CI on fixture providers; do not require paid inference.

## Verification

```bash
npm test
gitleaks detect
node --test test/creative-intent.test.mjs test/director-writing-quality.test.mjs test/director-revision-intelligence.test.mjs
```

Latest Wave 2 integration run:

- `npm test`: 575 tests, 575 pass, 0 fail, 0 skipped.
- Swarm acceptance A–L and N: 13 pass, 0 fail, 0 skipped.
- Fixture sequential vs parallel numbers are recorded in `docs/production-swarm/ledger.md` and are not real-model measurements.

Ordinary CI must not require paid inference.

## Do not

- Enable paid voice generation.
- Publish external streams.
- Commit secrets or large rendered videos.
- Hardcode flagship episodes into application source.
