# Animation quality: IK, grounding, gaze and layered performance

This workstream adds a directed performance layer over the existing rig runtime while preserving legacy
clips and deterministic seekability. It is opt-in through optional actor/line metadata; episodes without
direction metadata keep the legacy path.

## Modules

- `lib/performance.mjs` — emotion presets (neutral, warm, impatient, nervous, deadpan, triumphant,
  suspicious, shy), listening styles, gaze targets, hand-target validation, deterministic blink/breath/sway/
  speech-beat helpers, personality signature motifs, additive layer composition and gesture scaling.
- `public/core/rig-animation.mjs` — rig-aware two-bone IK with reach clamping, grounded foot planting,
  aligned stepping synchronized to placement paths, world/rig transforms, prop grips, articulated sleeve
  drawing and contact reporting.
- `public/core/tv-rigs.mjs` / `tv-stage.mjs` — integrates the layers into `rigPerformance()`: authored
  gesture + procedural breath/sway/speech + signature + listening + gaze + grounding + hand targets, then
  IK resolution. Existing `setAnimationQuality(false)`/legacy mode remains available for before/after tests.
- `lib/choreography.mjs` — handshake contact anchor adjusted to a reachable shared point; pass-cup,
  handshake, high-five and hug recipes carry contact metadata.

## Acceptance evidence

`node scripts/accept-animation.mjs --mode both --out docs/evidence/animation` renders before/after contact
sheets from the pinned real-rig snapshot and checks 42 assertions across rest/listen, talk/gesture,
walk/stop, cup handoff, handshake, 8-person ensemble, personas and sleeves. Latest run: **40/42 passed**.
Artifacts: `docs/evidence/animation/*-compare.png`, `metrics.json`.

Verified strengths include: IK reach envelopes respected, zero ground penetration, planted feet in
standing scenes, deterministic blinks/breathing/sway, listener gaze tracking, deadpan audience gaze,
8 distinct personas, cup handoff receiver error 0 px, handshake shared contact point, sleeve pixels moving
with wide gestures, and large before/after pixel differences.

Known remaining failures (documented, not hidden):

1. `walk-stop` planted-foot slide is **0.76 px** (limit <0.5 px; legacy was 556.5 px). The residual is a
   small foot-roll artifact at step boundaries.
2. `walk-stop` stop ankle pop is **12.73 px** (legacy 5.71 px). The linear placement path stops abruptly
   at 2.2 s while the closing step is still finishing; a decelerating path or post-stop settle blend is
   needed for a fully clean stop.

## Tests

`tests/animation-quality.test.mjs` covers presets/validation, deterministic layers, masks, IK clamping,
grounding, aligned stepping and world/rig transforms. Full existing suite remains green; the acceptance
script is the visual/numerical gate and is intentionally strict about the two remaining walk-stop issues.
