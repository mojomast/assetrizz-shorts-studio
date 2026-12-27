# The Moon Job

![A getaway train streaks past the moon](backdrop.webp)

Two minutes. Matthew, Kyle and Pip have to bring back the moon before the tide goes all the way out. The one thing between them and an easy heist is an enormous sleeping goose.

## Production notes

* `lib/originals/films/the-moon-job.mjs` directs 38 shots. The crew, train and backgrounds share a single absolute clock so scrubbing is deterministic.
* `the-moon-job-clock.mjs` contains the dialogue, casting presets, score and effects. Pip uses the same reference as in **Night Mail**. Matthew and Kyle use their **Last Fry** voices. The procedural music and effects run in the film kit. The voiced release is mastered on Colab.
* Reused: **The Big Honk** (goose and muffin), **The Gravy Job** (vault, blueprint and caper themes), **The Left Sock** (orbital exteriors), **Tape Four** (security camera), **Night Mail** (Pip, cockpit, flying train, sky whale), **Last Fry** (cel characters and action effects), **Carry On**, **Dead Weight**, **Sub-Standard**, **One Continuous Package** and the **Real Human** commercial.
* New: the illuminated moon, nest, gosling, ringed planet and sparkle pass are registered in `lib/assets/packs/the-moon-job.mjs`. Example: `place(k,'prop.the-moon-job-moon',640,440,{fracture:.55})`.

## Check and preview (Node 20+, after npm ci)

```sh
node --test tests/the-moon-job.test.mjs tests/episode-assets.test.mjs
node scripts/produce-film.mjs --film the-moon-job --at 1.3,5.7,16.4,25.6,40.9,46.6,59,81,99.8,115.9 --tile 440
node scripts/moon-job-posters.mjs data/the-moon-job
```

In a production runtime, `node scripts/produce-film.mjs --film the-moon-job --render` exports the captioned film with its procedural soundtrack.
