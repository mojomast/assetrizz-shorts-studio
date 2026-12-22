# Starter performances and staging

`lib/starter.mjs` exports `starterItems`: 47 editable clips, 23 stage props, 13 camera choices, 8 Lantern Bay character records, 4 complete stage sets and 4 graphics packages (99 publications). Each original item is published at `1.0.0` under MIT. The library seeds a new database on creation; existing databases receive missing starter items in one additive upgrade without overwriting user drafts, publications or pins. Copy an item's `data` into the project to customize it; keep the original `{id,version}` in the project's resource references.

## Directing a beat

- **Nervous tie adjustment** (`nervous-tie`, 2.8 s): cut in before the first grab at 0.87 s. The second tug lands at 1.43 s; allow the hand to slide away. Choose a costume and adjust the right wrist at 31%, 46% and 65% for its collar.
- **Carrying a cup** (`carry-cup`, 1.6 s loop): use a full-body rig. Start an unflipped fixture at (640, 640), scale 1. Place `house-cup` near (702, 399) and above the actor in draw order. Match the cup's path to the actor's travel. The wrist stays nearly level through the steps. Adjust its offset for other arm lengths and reverse the horizontal offset for a flipped actor.
- **Sit and settle** (`sit-down`, 1.9 s): put `guest-chair` behind the actor. The clip bends the legs; use a placement path to lower the hips and keep feet near the floor. For scale 1, start at y=600, hold until 0.29 s, then key y=631 at 0.93 s, 641 at 1.10 s and 637 at 1.31 s. Add the line's episode start time to those path times. Leave the clip running to hold the seat.
- **Double take** (`double-take`, 1.85 s): let a partner finish during the stillness from 25–42%, then cut to the response. Try `right-reaction` for a right-seat listener. For `prop-insert`, set the line focus to the actual prop ID after placing it.

Clips animate head tilt, wrists and ankles relative to the rig. Props, wardrobe and travel are separate stage choices. For precise contacts, preview on the intended rig: differences in shoulder width, hand art and reach change the silhouette. Use `quiet-listen` under a partner's line and save the wider `banana-save` or `sneak` for shots showing both feet.

## Animation research and pose design

Reference: Adobe, [Understanding the 12 principles of animation](https://www.adobe.com/uk/creativecloud/animation/discover/principles-of-animation.html), summarizing the principles described by Frank Thomas and Ollie Johnston in *The Illusion of Life* (1981). The keys were drawn up pose by pose for this rig format. Examples of the principles in the collection:

| Principle | Application |
| --- | --- |
| Anticipation and timing | `missed-sneeze` builds two windups and sustains the second pose for 14% of the clip before the anticlimax. |
| Arcs and overlap | In `pass-baton`, the hand rises above its destination before sweeping out. The other arm follows later and travels less. |
| Secondary action | `carry-cup` gives the free arm a larger swing while the working hand moves only six vertical rig units. |
| Follow-through | `banana-save` lets the arms keep turning after foot contact, then uses a smaller counter-kick and a broad landing. |
| Ease and staging | Smooth interpolation eases into key poses. Closely spaced keys create the snap in `double-take`; repeated poses leave a readable pause. |

## Verification

Run `TMPDIR=$PWD/data/tmp node --test tests/starter.test.mjs` on Node 22. Tests check new-library publication, normalized data, loop closure, held seating, hand stability, tug timing and the reaction pause.

Offline visual check: rendered three phases each of `nervous-tie`, `carry-cup`, `sit-down`, `double-take`, `banana-save` and `slow-clap` through `RigInstance.draw` with `apose` plus `sampleMotion` on the generated fixture and local `rigchar_002_athletic_tailored`. Compared 36 poses, adjusted the collar reach and clap spacing, then rendered again. The contact sheet (`data/tmp/starter-sheet.png`) shows isolated rigs; props and camera framing were not part of this check. The tailored rig's wider rest pose leaves more space between hands on the clap than the fixture's gloves.
