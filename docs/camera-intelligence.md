# Automatic camera director

`lib/camera-director.mjs` adds a deterministic, pure planning layer over the existing stage geometry and
camera runtime. It does not call a model or renderer; it reads blocking, props, line timing and performance
metadata and writes ordinary validated `line.shot/focus/zoom/camera` fields.

## Usage

```js
import { directEpisode, previewDirection, applyDirection, formats } from './lib/camera-director.mjs';

const result = directEpisode(episode, { format: 'sitcom' });
// result.episode      validated episode with camera plan applied
// result.plan         per-line shot type, template, framing, view, composition diagnostics
// result.diagnostics  coverage counts, repetition, safe-area and occlusion checks
// result.storyboard   planned shot sequence for review
```

`previewDirection` is an alias of `directEpisode`; `applyDirection` returns only the episode. Options:
`format`/`strategy` (one of 14 formats), `minHold`, `masterInterval`, `zoom`, `overrides` keyed by line index,
and `preserve: true` to keep authored `focus`/`zoom`/`shot`/`camera` pins. Classic `planCoverage` strategies
(`balanced`, `dialogue`, `ensemble`, `reaction`) keep their original planner; format names route through the
director.

## Formats and coverage library

Formats: sitcom, news, documentary, interview, debate, late-night, educational, reality, action, drama,
mystery, comedy, game-show, product-demo. Each profile defines pacing defaults, shot-type weights, reaction/
insert/OTS biases, static vs push preference, opening strategy and beat-hold behavior.

`coverageTemplates` contains 19 named shot templates (establishing, master, group, two-shot, medium, close,
reaction, OTS, insert, inline cutaway, and a catalogued-but-unsupported split/PIP entry). `coveragePack()`
returns publishable `other` library records; `searchCoverageLibrary(query, {shotType, format})` searches them.

## Diagnostics and limits

The plan reports shot distribution, average shot length, repetition runs, safe-area pass rate, face occlusion
and dense overlap. The 2D stage is an approximation: over-the-shoulder shots place the foreground actor at the
frame edge without true depth blur or camera axis, and split-screen/PIP is intentionally not emitted because
the single-camera line schema carries one viewport. Manual pins and overrides are preserved. Tests:
`tests/camera-director.test.mjs`.
