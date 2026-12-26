# Hive Minded with Augie Penrose

A 600-second illustrated beekeeping special. Augie Penrose is fictional; the lessons are general, practical beekeeping, not a diagnosis or a treatment prescription. Thresholds, registered treatments and rules differ by region and change over time, so check with your local extension service or apiary inspector and follow each product label. The score and effects are original and procedural, and Augie’s dialogue is captioned rather than voiced. No external artwork is needed.

Ten lessons move around the bee yard: colony biology, inspections, varroa sampling, thresholds, integrated mite control, swarm prevention, forage and feeding, ripe honey, extraction, and moving and wintering. A tiny, distant, pixel-censored naked man attends to the hives, buildings and equipment throughout. Augie never notices or mentions him.

The film uses `format: 'special'` to opt in to the 600-second duration limit.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film hive-minded --check
node scripts/produce-film.mjs --film hive-minded --sheet --from 0 --to 300 --count 20 --name first-half
node scripts/produce-film.mjs --film hive-minded --sheet --from 300 --to 600 --count 20 --name second-half
node --test tests/hive-minded.test.mjs
```

The contact sheets are written to the ignored `data/originals/` directory. If an export is ever needed, that same producer accepts `--render` (FFmpeg required); no movie or audio archive is included with the source.

### Further reading

- Honey Bee Health Coalition: [Tools for Varroa Management](https://honeybeehealthcoalition.org/resource/tools-for-varroa-management/).
- Penn State Extension: [Methods to control varroa mites](https://extension.psu.edu/methods-to-control-varroa-mites-an-integrated-pest-management-approach).
- University of Minnesota Extension: [Beekeeping](https://extension.umn.edu/animals-and-livestock/beekeeping).
- USDA: [United States standards for grades of extracted honey](https://www.ams.usda.gov/grades-standards/extracted-honey-grades-and-standards).
