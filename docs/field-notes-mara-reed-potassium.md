# Field Notes with Mara Reed: The Potassium Episode

The 600-second sequel to [The Nitrogen Episode](field-notes-mara-reed.md) follows potassium from clay and soil water to the crop and out the gate with the harvest. Mara Reed is fictional; the agronomy is general guidance, not a field-specific fertilizer recommendation. The score and effects are procedural and the dialogue is captioned, not voiced.

Mara works through ten notebook lessons across the hayfield, greenhouse lane, windmill paddock, spreader yard, potash shed and corn crib. A tiny, pixel-censored streaker repeats his distant farm-equipment gag without any reaction from Mara. The sequel reuses Mara’s illustration, the printed title cards and the ten-minute special format.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film field-notes-mara-reed-potassium --check
node scripts/produce-film.mjs --film field-notes-mara-reed-potassium --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film field-notes-mara-reed-potassium --sheet --from 300 --to 600 --count 15 --name second-half
node --test tests/field-notes-mara-reed-potassium.test.mjs
npm test
```

Contact sheets go to the ignored `data/originals/` directory. If an export is ever needed, the same producer accepts `--render` (FFmpeg required); no movie or audio archive is included with the source.

### Further reading

- University of Minnesota Extension: [Potassium for crop production](https://extension.umn.edu/agriculture/crop-production/nutrient-management-for-minnesota-crops/potassium-for-crop-production) covers soil K pools, deficiency symptoms, testing, sources and crop removal.
- University of Minnesota Extension: [Fertilizing corn in Minnesota](https://extension.umn.edu/agriculture/crop-production/nutrient-management-for-minnesota-crops/fertilizing-corn-in-minnesota) provides examples of locally calibrated soil-test guidance.
