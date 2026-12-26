# Field Notes with Mara Reed: Phosphorus

**The Phosphorus Episode** is a 600-second illustrated farm-show special, a sequel to [Field Notes with Mara Reed](field-notes-mara-reed.md). Mara Reed is fictional; the ten lessons cover practical phosphorus agronomy, not a field-specific fertilizer prescription. The score and effects are original and procedural, and Mara’s dialogue is captioned rather than voiced. No external artwork is needed.

Mara walks through phosphorus immobility, orthophosphate forms (`H₂PO₄⁻` / `HPO₄²⁻`), fixation by Fe/Al in acid soils and Ca in alkaline soils, dry sources (MAP 11-52-0, DAP 18-46-0, TSP 0-46-0), liquid ammonium polyphosphate (APP 10-34-0), banding vs. broadcast placement, Bray P1 / Olsen / Mehlich-3 soil tests, arbuscular mycorrhizal fungi, and runoff prevention under 4R stewardship. Her notebook follows her across six locations — planter headland, soil sample bench, fertilizer shed, liquid nurse tank, root house, and creek buffer strip — while a tiny, distant, pixel-censored streaker cycles through the farm buildings and equipment without Mara ever reacting.

The film uses `format: 'special'` to opt in to the 600-second duration limit.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film field-notes-mara-reed-phosphorus --check
node scripts/produce-film.mjs --film field-notes-mara-reed-phosphorus --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film field-notes-mara-reed-phosphorus --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film field-notes-mara-reed-phosphorus --at 7.8,8,13.8,14,19.6,20.1,20.3,20.5,23.8,24.1,573.8,574,588 --tile 640 --name cuts
npm test
```

The contact sheets are written to the ignored `data/originals/` directory. If an export is ever needed, that same producer accepts `--render` (FFmpeg required); no movie or audio archive is included with the source.

### Further reading

- University of Minnesota Extension: [Understanding phosphorus fertilizers](https://extension.umn.edu/phosphorus-and-potassium/understanding-phosphorus-fertilizers).
- Iowa State University Extension: [Phosphorus Management](https://www.agronext.iastate.edu/soilfertility/nutrienttopics/phosphorus.html).
- North Dakota State University Extension: [Soil Testing Labs and Phosphorus Extractants (Olsen vs. Bray)](https://www.ndsu.edu/agriculture/extension/publications/soil-testing-unmasked).
- NRCS / 4R Nutrient Stewardship: [4R Phosphorus Management Practices](https://nutrientstewardship.org/4rs/).
