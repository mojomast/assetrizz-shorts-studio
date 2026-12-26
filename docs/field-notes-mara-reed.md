# Field Notes with Mara Reed

**The Nitrogen Episode** is a 600-second illustrated farm-show special. Mara Reed is fictional; the lesson is practical agronomy, not a field-specific fertilizer prescription. The score and effects are original and procedural, and Mara’s dialogue is captioned rather than voiced. No external artwork is needed.

Mara treats the field like a budget: find the crop’s nitrogen needs, subtract what’s already there, then choose how and when to make up the difference. Her notebook follows her from the field and sample bench to the barn, tractor yard, silo, and rotation strip. A distant, pixel-censored streaker cycles through the farm equipment; Mara never reacts or shares his frame of reference.

The film uses `format: 'special'` to opt in to the 600-second duration limit. Films without this opt-in retain the regular 180-second maximum.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film field-notes-mara-reed --check
node scripts/produce-film.mjs --film field-notes-mara-reed --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film field-notes-mara-reed --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film field-notes-mara-reed --at 7.8,8,13.8,14,19.6,20.1,20.3,20.5,23.8,24.1,573.8,574,588 --tile 640 --name cuts
npm test
```

The contact sheets are written to the ignored `data/originals/` directory. If an export is ever needed, that same producer accepts `--render` (FFmpeg required); no movie or audio archive is included with the source.

### Further reading

- University of Minnesota Extension: [Understanding nitrogen in soils](https://extension.umn.edu/nitrogen/understanding-nitrogen-soils) and [Fertilizer urea](https://extension.umn.edu/nitrogen/fertilizer-urea).
- Iowa State University: [Site-Specific Nutrient Management: Nitrogen Management](https://www.agronext.iastate.edu/soilfertility/4r/chapters/Chapter_2_NitrogenManagement_Ver12.pdf).
- Montana State University Extension: [Management to Minimize Nitrogen Fertilizer Volatilization](https://www.montana.edu/extension/Full_HTML_Pubs/EB0209-ManagementtoMinimizeNitrogenFertilizerVolatilization/EB0209-ManagementtoMinimizeNitrogenFertilizerVolatilization.html).
- SARE: [Managing Cover Crops Profitably](https://www.sare.org/resources/managing-cover-crops-profitably-3rd-edition/).
