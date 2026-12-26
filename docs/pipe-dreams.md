# Pipe Dreams with Dale Kovacs

An illustrated, ten-minute RizzTV special about knowing what you can fix and when to call a licensed plumber. Dale Kovacs is fictional. He covers shutoffs, traps and vents, running toilets, pipe materials, leak diagnosis, tank heaters, relief valves, clogs, and jobs that need a professional. Follow local code and the equipment manufacturer’s instructions.

Dale teaches from the lawn, garage, shed, curb, utility closet window, and service van. A tiny, pixel-censored figure runs through the background and gets inappropriately friendly with the property. Dale never reacts. The film uses original vector scenery, a procedural score and effects, and captioned dialogue instead of voice synthesis.

The film uses `format: 'special'` for the 600-second validator opt-in. From the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film pipe-dreams --check
node scripts/produce-film.mjs --film pipe-dreams --sheet --from 0 --to 300 --count 15 --name first-half
node scripts/produce-film.mjs --film pipe-dreams --sheet --from 300 --to 600 --count 15 --name second-half
node scripts/produce-film.mjs --film pipe-dreams --at 7.8,8,13.8,14,19.6,20.1,20.5,573.8,574,588 --tile 640 --name cuts
node --test tests/pipe-dreams.test.mjs
npm test
```

The sheets go to the ignored `data/originals/` directory. For a future export, the same producer accepts `--render` (FFmpeg required); this contribution includes no render or audio archive.

Further reading: [EPA WaterSense: Fix a Leak Week](https://www.epa.gov/watersense/fix-leak-week), including meter and toilet dye tests.
