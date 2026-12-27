# NIGHT MAIL · The Last Address

![The night train flying toward Needle Island](backdrop.webp)

**A five-minute interactive special.** A night pilot and a very literal sorting machine have until sunrise to deliver an envelope addressed to “the one who waves back.” Its destination is the last staffed lighthouse in an archipelago of floating islands.

## The world

Night letters carry real light in their seams. Unopened, it goes out at sunrise. A postmark is binding, even when the cargo has opinions. Our red winged train crosses left to right; the mailroom's amber becomes the sky's mint and apricot. The pilot belongs to the left of the frame, the keeper to the right. Listen for the two dry clicks of the sorter in the final scene.

* **Mira Vale** flies her mother's route in a jacket that still doesn't fit. She signs her waves with a little circle.
* **Pip** is a floating pneumatic stamp. Rules, impeccable diction, absolutely no wrist. Its speaking role is off camera in the stage actor list; the physical performance is the animated `pip` vector prop.
* **Ellis**, 68, switches off his lamp for the last time tonight. He has something to mail.
* **Blue Sleeves** is a memory. Give her the same coat and gesture but a different face.

## Edit, check, preview

Node 20+, installed root dependencies. From the repository root:

```sh
node --test tests/night-mail.test.mjs
node scripts/night-mail.mjs
node lib/shows/night-mail/press.mjs cover backdrop
node scripts/produce-show.mjs --show night-mail --episode 1 --at 2,14,28,52,95,119,160,211,250,291 --tile 480
```

The last command needs an AssetRizz snapshot (`ASSETRIZZ_ROOT`). The builder writes the parent and both replacement episodes as ordinary editable JSON in `data/night-mail/`; `operations.json` has the three `episode.save` operations for a network transaction with the current revision. Use the parent as the scheduled episode. The alternate episodes deliberately omit decisions. Audio is the project's procedural recipe sheet; the source ships with captioned performances and no generated voice files.

At **01:32** the viewer has twelve seconds to choose a route. At **01:44** the clock switches to that same timestamp in the selected episode. The default high route goes through lightning. The low route drops under the islands. Both reach Needle Island at **02:16**. Keep the little circle, the pause before Mira's reply, and the silent answer at the end.

The staging uses consistent screen direction and strong silhouettes ([Animation Mentor](https://www.animationmentor.com/blog/staging-the-12-basic-principles-of-animation/)), and anticipation before the jump, escape and stamp ([Toon Boom](https://helpcentre.toonboom.com/hc/en-ca/articles/57087608774931-About-the-12-Principles-of-Animation)).
