# Contributing content

RizzTV shows, shorts, series, features, and commercials ship as source files in this repository. Humans and coding agents should follow the same skill:

**[`skills/create-rizztv-content/SKILL.md`](skills/create-rizztv-content/SKILL.md)**

Cursor loads it from `.cursor/skills/create-rizztv-content/`. Claude Code loads `.claude/skills/create-rizztv-content/`. Other Agent Skills clients can use `skills/create-rizztv-content/` or `.agents/skills/create-rizztv-content/`. Those discovery folders point at the canonical skill so the instructions stay in one place.

## Quick path

1. Read the skill and pick a format: standalone short, two-performer show, staged feature, episodic series, or commercial.
2. Write a story bible, then the script, captions, casting, graphics, and sound.
3. Keep programmes fictional unless every factual line is sourced and reviewed. The default on-screen label is `FICTION · SYNTHETIC`.
4. Preview locally. Write renders under `data/` or `cache/`.
5. Run `npm test`.
6. Open a pull request against `main` with the checklist in [`skills/create-rizztv-content/templates/pr-checklist.md`](skills/create-rizztv-content/templates/pr-checklist.md).

## What belongs in a content pull request

Commit scripts, recipes, pack JSON, source modules, tests, docs, and lightweight original assets.

Do not commit rendered `.mp4`, `.wav`, or `.mkv` files, `data/`, `cache/`, `.env`, API keys, or a downloaded AssetRizz artwork snapshot. Reviewers regenerate media from the source.

## Tests

```sh
npm ci
npm test
```

Add a test that loads the new content and runs the network or Shorts Studio validator. Existing examples: `tests/flagships.test.mjs`, `tests/dizzy.test.mjs`, `tests/moose-crossing.test.mjs`.

## Studio code

Engine, UI, and renderer changes are welcome too. Keep them separate from a content drop when you can, and still run `npm test` before opening the pull request.
