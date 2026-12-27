# Last Fry — Matthew vs. Kyle

![Matthew and Kyle above the city](backdrop.webp)

One rooftop. One fry. Two very different interpretations of “I'm full.” A 120-second animated RizzTV Original, built as a pure function of the theater clock. The words are timed for subtitles; the two voices and stereo master are separate release media.

## Preview

With the repository dependencies installed, from its root:

```sh
node --test tests/last-fry.test.mjs
node scripts/produce-film.mjs --film last-fry --at 1,7,10,12.38,15.24,31.42,47.21,73,90,107 --tile 400
node scripts/last-fry-posters.mjs data/last-fry
```

`lib/originals/films/last-fry-clock.mjs` holds the dialogue, contact times and audio cues. The flurries, aerial reversal and beam tug-of-war use a common timeline. The blue fighter is Matthew, the red fighter is Kyle. `last-fry-art.mjs` has the cel poses, and `last-fry-world.mjs` has the rooftop, energy effects and bird. Hit poses are held at the contact point before recoil. The smear and anticipation timing follows [Mariel Cartwright’s animation talk](https://media.gdcvault.com/GDC2014/Presentations/Cartwright_Muriel_Animation_Bootcamp_Fluid.pdf) and [Animation Mentor’s battle blocking advice](https://www.animationmentor.com/blog/tutorial-animate-sword-fights-battle-sequences).

## Audio

In the production runtime, export `cues` as a JSON array, then feed it to `last-fry-score.py` on stdin. Its stdout is the original 44.1 kHz stereo score and effects, ready for dialogue ducking and final mastering. It requires NumPy and SoundFile. The Studio kit also has a stand-alone sound-effects pass. Both use the same hit times.
