# Rise & Grind with Tomas Vega

A 600-second illustrated RizzTV special about the chemistry of a sourdough loaf. Fictional baker Tomas Vega teaches ten lessons, from starter microbes and baker’s math to oven spring, crust and cooling. Six locations put the lessons among the deck ovens, spiral mixer, flour silo, delivery van, loading dock and proofing racks. A distant, pixel-censored streaker pursues his own business; Tomas never notices.

Tomas demonstrates with a levain jar, bench scraper and dough thermometer. On-screen notebook highlights follow his captions. All artwork is procedural, and the original score and bakery ambience play without a voice track. Fermentation temperatures, times, volume and pH are starting points to compare against your own dough, not universal endpoints.

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film rise-and-grind --check
node scripts/produce-film.mjs --film rise-and-grind --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film rise-and-grind --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film rise-and-grind --at 4,11,45,150,320,480,580,594 --tile 640 --name spot-check
node --test tests/rise-and-grind.test.mjs
npm test
```

Preview PNGs go under ignored `data/originals/`. The film uses `format: 'special'` to opt in to the 600-second cap. For a future export, `node scripts/produce-film.mjs --film rise-and-grind --render` requires FFmpeg; no render or media is included here.

### Further reading

- Landis et al., [The diversity and function of sourdough starter microbiomes](https://doi.org/10.7554/eLife.61644), for starter ecology.
- King Arthur Baking, [Using the autolyse method](https://www.kingarthurbaking.com/blog/2017/09/29/using-the-autolyse-method), for the flour-and-water rest.
- Emily Buehler, *Bread Science: The Chemistry and Craft of Making Bread*, for dough structure, fermentation and baking chemistry.
