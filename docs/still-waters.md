# Still Waters with Owen Halvorsen

A 600-second illustrated RizzTV special about the chemistry of farm and backyard ponds. Fictional pond specialist Owen Halvorsen follows the water from a timber dock to an aerator, boathouse, paddle boat berth, and test bench. The pond logbook keeps pace with ten captioned lessons: dissolved oxygen, aeration, temperature layers and turnover, the nitrogen cycle, pH and buffering, runoff and blooms, fish load, sampling, and seasonal checks. In the distance a pixel-censored streaker makes his own rounds. Owen never reacts.

The illustrations, music, and effects are procedural. There is no voiced dialogue or external artwork. The film uses the existing `format: 'special'` opt-in; the advice is general, not a treatment plan for an individual pond.

From the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film still-waters --check
node scripts/produce-film.mjs --film still-waters --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film still-waters --sheet --from 300 --to 600 --count 15 --name second-half
node --test tests/still-waters.test.mjs
npm test
```

Sheets go in the ignored `data/originals/` directory. For a future export, use `node scripts/produce-film.mjs --film still-waters --render` (requires FFmpeg); do not commit exports.

### Further reading

- Penn State Extension: [Water Quality Concerns for Ponds](https://extension.psu.edu/water-quality-concerns-for-ponds).
- University of Florida IFAS Extension: [Ammonia in Aquatic Systems](https://edis.ifas.ufl.edu/publication/FA031).
- U.S. Environmental Protection Agency: [Harmful Algal Blooms](https://www.epa.gov/habs).
