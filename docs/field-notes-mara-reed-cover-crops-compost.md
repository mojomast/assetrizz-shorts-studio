# Field Notes with Mara Reed: Cover Crops & Compost

The second **Field Notes** episode is a 600-second illustrated RizzTV special. Mara Reed is fictional. Her lessons are practical agronomy, not a substitute for a local nutrient management plan. Dialogue is captioned rather than voiced, with original procedural music and effects.

Mara compares the jobs a living cover and finished compost can do, then works backward from the next cash crop to build a rotation trial. The notebook follows her to the cover trial plot, straw yard, seed drill, roller-crimper, compost pad and manure spreader. The same distant, pixel-censored runner turns up at each stop; Mara never notices.

The film reuses Mara and the series title-card art from [The Nitrogen Episode](field-notes-mara-reed.md) and opts into the same 600-second limit with `format: 'special'`. No external artwork is needed.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film field-notes-mara-reed-cover-crops-compost --check
node scripts/produce-film.mjs --film field-notes-mara-reed-cover-crops-compost --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film field-notes-mara-reed-cover-crops-compost --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film field-notes-mara-reed-cover-crops-compost --at 10,22,76.8,131.5,186.3,368.6,423.4,580,596 --tile 640 --name overview
node --test tests/field-notes-mara-reed-cover-crops-compost.test.mjs
npm test
```

The sheets go under the gitignored `data/originals/` directory. For a separate export, the producer accepts `--render` instead of `--sheet` (FFmpeg required). No exported media is included with the source.

### Further reading

- SARE: [Managing Cover Crops Profitably](https://www.sare.org/resources/managing-cover-crops-profitably-3rd-edition/) for species, mixes and termination.
- USDA NRCS: [Soil Health](https://www.nrcs.usda.gov/conservation-basics/natural-resource-concerns/soils/soil-health) for living roots, soil cover and aggregation.
- Cornell Waste Management Institute: [Cornell Composting](https://compost.css.cornell.edu/) for compost process and management.
- University of Minnesota Extension: [Manure characteristics](https://extension.umn.edu/manure-management/manure-characteristics) for sampling and plant-available nutrient estimates.
