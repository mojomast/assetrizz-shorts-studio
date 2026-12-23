# Resume instructions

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

1. Point `server/conversation-engine.mjs` `maxTokensForTask` at `lib/providers.mjs`.
2. Persist `creative.creativeIntent` and `requirementReport` during `brief.interpret` and after `script.review`.
3. After repair, call `correctLostRequirements` and re-verify.
4. Run live DeepSeek Flash productions only with the existing authorized provider and no paid voice.
5. Hand remaining animation, camera, set, sound and QA work to Teams B–E without editing their files from Team A.

## Verification

```bash
npm test
gitleaks detect
node --test test/creative-intent.test.mjs test/director-writing-quality.test.mjs test/director-revision-intelligence.test.mjs
```

Latest Team A run:

- `npm test`: 502 tests, 497 pass, 0 fail, 5 skipped.
- Skips are all real-rig snapshot tests: `data/real-rigs` was not present (`ASSETRIZZ_ROOT=data/real-rigs`).
- `gitleaks detect`: no leaks in the working tree or git history.

Ordinary CI must not require paid inference.

## Do not

- Enable paid voice generation.
- Publish external streams.
- Commit secrets or large rendered videos.
- Hardcode flagship episodes into application source.
