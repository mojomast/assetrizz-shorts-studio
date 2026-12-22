# Art direction and broadcast graphics quality

`public/core/tv-art.mjs` (re-exported by `lib/art-direction.mjs` for Node/server/tests) adds selectable visual
looks, WCAG contrast utilities, broadcast safe areas, graphics auditing and environment/grade helpers.

## Looks

Twelve profiles: `illustrated-sitcom`, `stylized-sitcom`, `retro-1990s-tv`, `detailed-illustrated`, `cartoon`,
`minimal-vector`, `graphic-novel`, `educational`, `noir`, `cinematic-drama`, `science-fiction`, `documentary`.
`default`/`none`/unset keeps the legacy rendering path unchanged.

Set `artDirection` on an episode or station (validated by `lib/network.mjs`), or pass an explicit option to
rendering/audit helpers. Precedence: explicit option → episode → station → legacy default. Unknown ids are
rejected by `normalizeArtDirection()` and ignored safely by `resolveArtDirection()` inside draw loops.

## Graphics tokens and auditing

`cueTheme(look, station)` derives panel/paper/block/text tokens with every text pair contrast-checked to at
least 4.5:1; `frameTheme(look, station)` adds masthead/lower-third typography and chip tokens. `SAFE_AREAS`
defines action, graphics, masthead, face, caption and cue-strip rectangles. `auditGraphics(episode, station,
options)` reports per-cue contrast pairs, text-fit boxes, safe-area containment, reserved-region intersections
and simultaneous cue collisions (same keyer layer = last active wins). `artDirectionPack()` exposes the 12
profiles as publishable `other` library records.

## Rendering and limits

`public/core/tv-frame.mjs` and `tv-cues.mjs` consume the resolved look for set grading, overlays, masthead and
cue styling; legacy output is preserved when no look is set. Tests: `tests/art-direction.test.mjs`. Visual
review of rendered frames remains part of the QA workstream; contrast checks are deterministic, while
subjective art-direction quality still requires human/QA review.
