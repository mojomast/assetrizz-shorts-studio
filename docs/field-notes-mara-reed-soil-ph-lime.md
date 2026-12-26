# Field Notes with Mara Reed: Soil pH & Liming

This 600-second fictional RizzTV special follows [The Nitrogen Episode](field-notes-mara-reed.md). Mara compares two soils with the same pH to show why they can need different amounts of lime. She explains where acidity comes from, how to read the lab report and product tag, and when to apply lime and retest. The advice is general; use local recommendations for your crop and field.

Mara and her notebook return in six farm settings. The distant, pixel-censored runner is never acknowledged. The original procedural score and effects accompany captioned dialogue; there is no voice track or external artwork.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film field-notes-mara-reed-soil-ph-lime --check
node scripts/produce-film.mjs --film field-notes-mara-reed-soil-ph-lime --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film field-notes-mara-reed-soil-ph-lime --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film field-notes-mara-reed-soil-ph-lime --at 7.8,8,13.8,14,19.6,20.1,20.3,20.5,23.8,24.1,573.8,574,588 --tile 640 --name cuts
node --test tests/field-notes-mara-reed-soil-ph-lime.test.mjs
npm test
```

Contact sheets go in the ignored `data/originals/` directory. For a later export, the producer also supports `node scripts/produce-film.mjs --film field-notes-mara-reed-soil-ph-lime --render` (requires FFmpeg).

### Further reading

- Penn State Extension: [Soil Acidity and Aglime](https://extension.psu.edu/soil-acidity-and-aglime).
- University of Minnesota Extension: [Understanding nitrogen in soils](https://extension.umn.edu/nitrogen/understanding-nitrogen-soils).
- Iowa State University Extension: [Gypsum: an old product with a new use](https://crops.extension.iastate.edu/encyclopedia/gypsum-old-product-new-use).
