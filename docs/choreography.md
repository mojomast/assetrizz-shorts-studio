# Choreography

Open `/choreography.html?episodeId=YOUR_ID`. Choose a line and a recipe. Check performers in the order they should act; uncheck and recheck to move someone to the end. The preview opens at the beat. Press **Play** to see the whole line, or scrub across the handoff. Controls rebuild from the saved episode each time. **Save to episode** writes one `episode.save` operation using the network revision. If the revision changed, reload and reapply the recipe.

Saving converts a legacy desk episode to a stage. The selected line gets a wide shot and loses its focus and zoom overrides. An explicit camera remains authoritative. Edit the resulting paths and props in Stage, and the generated clips in Motion editor. Each save adds one motion per participant; old clips remain available to other lines. The episode limit is 64 motions.

## Compiler contract

```js
import { choreograph } from './lib/choreography.mjs';

const preview = choreograph(episode, {
  recipe: 'pass-cup', lineIndex: 0, actorIds: ['eli', 'flo'],
  propId: 'tea', beat: 0.5, intensity: 1
});
```

Returns a new episode synchronously. Throws on invalid selections. There is no write or additional playback format. For the agent request and save envelope see [Creative API](creative-api.md).

| `recipe` | Participants and timing |
| --- | --- |
| `walk-to-table` | Staggered departure, shared arrival at the beat. Preserve left-to-right order behind a table. |
| `pass-cup` | Giver then receiver. Both approach; ownership switches exactly at the beat. |
| `greeting` | First actor waves; others nod in sequence. |
| `celebration` | A ripple of raised hands through the ordered group. |
| `missed-handshake` | First actor withdraws at the beat and shrugs as the second reaches out. |
| `handshake` | Two performers step in, offer the facing hand, pump twice on the beat and release together. |
| `high-five` | Wind up low, slap high on the beat, follow through and shake out the hand. |
| `hug` | Open both arms, close to a tight interval on the beat, share two slightly staggered pats and release. |

`lineIndex` is zero-based (default 0). The line selects the scene. Omit `actorIds` for all visible actors present for the entire line, or the first two for paired recipes. Explicit lists must contain distinct IDs; paired recipes (`pass-cup`, `missed-handshake`, `handshake`, `high-five`, `hug`) require exactly two. Handshake, high-five and hug close the performers to contact distance at the beat through editable placement paths and return generated joint motion; the hug interval is tighter than the handshake interval. Omit `propId` to use the first matching table or cup active throughout the line, creating one if needed. Other recipes reject a prop. `beat` is a fraction of the line (0.2–0.8, default 0.5). `intensity` scales expressive gestures (0–1, default 1); it does not shorten stage travel or break the cup grip.

## Timing and contact constraints

As described in the [integration ledger](expansion.md), paths use absolute episode seconds, while motion keys use normalized line time. A four-second line beginning at second 3 with beat 0.75 transfers the cup at second 6. Finish timing the script before blocking. Approaches replace path keys during the line and hold their destination through its end. Earlier motion and later destination keys survive. Recheck spacing for crowded stages; paths do not avoid obstacles.

The renderer transforms owned props in the owner's local coordinates. A pass splits a cup into distinct, adjacent records: any earlier appearance, the giver's `[start, transfer)` interval, then the receiver's `[transfer, original end)` interval. The receiver keeps the cup after the line. The cup's prior path from the start of the pass onward is replaced. Select the receiver's segment for a subsequent pass. To retime a saved transfer, edit the matching end/start boundaries, paths and motion keys together.

Both grip targets meet at one world point. Grip offsets are estimates for the standing rig and built-in presenter silhouettes, not tracked joints. Check the beat with the intended wardrobe, scale and camera. The compiler compensates for placement rotation, scale and mirroring at contact. `node --test tests/choreography.test.mjs` checks the handoff through the shared stage evaluator as well as script preservation, timing and recipe validation.
