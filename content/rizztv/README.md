# RizzTV theater catalog

This directory is the source catalog for the Netflix-style RizzTV theater.

- `movies/manifest.json` lists every live title, including holiday films, Matthew & Kyle originals and the commercials reel.
- `movies/<id>/chapters/*.json` is the playable Canvas2D episode data.
- `movies/<id>/cover.webp` and `backdrop.webp` are the browse artwork.
- `ads/manifest.json` is the mid-roll commercial deck.

Voiced audio, cast sheets and the large published artwork bundle are optional. Fetch them with `npm run fetch:rizztv-media` into `data/rizztv-media/`, which git ignores.

See [docs/rizztv-theater.md](../../docs/rizztv-theater.md).
