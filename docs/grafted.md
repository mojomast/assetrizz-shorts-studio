# Grafted with Silas Vance

**Grafted** is a 600-second illustrated RizzTV special. Fictional orchardist Silas Vance teaches ten captioned lessons, from lining up cambium to training a young tree and caring for the graft in its first season. Behind him a tiny, pixel-censored streaker makes the rounds from the orchard ladder to the harvest tractor. Silas never reacts.

The orchard, notebook drawings, score, and effects are procedural. There is no voice track or external artwork. The film uses `format: 'special'` to opt in to the 600-second duration limit.

From the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film grafted --check
node scripts/produce-film.mjs --film grafted --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film grafted --sheet --from 300 --to 600 --count 15 --name second-half
node --test tests/grafted.test.mjs
```

Contact sheets go to the gitignored `data/originals/` directory. If an export is needed later, the producer accepts `--render` (FFmpeg required). No rendered media is included.

### Further reading

- University of Missouri Extension: [Grafting](https://extension.missouri.edu/publications/g6971).
- University of Minnesota Extension: [Growing apples in the home garden](https://extension.umn.edu/fruit/growing-apples).
- NC State Extension: [Training and Pruning Fruit Trees in North Carolina](https://content.ces.ncsu.edu/training-and-pruning-fruit-trees-in-north-carolina).
- University of Minnesota Extension: [Fire blight](https://extension.umn.edu/plant-diseases/fire-blight).
