# Remaining work / honest limitations

Updated 2026-12-22 after integration and verification.

## Deliberate scope boundaries

- **No framework rewrite / no SPA migration.** Existing multi-page vanilla
  controllers are preserved under one shared shell/context/design system. New
  workspaces use the full design system; legacy advanced editors keep their
  own skins below the shared bar. This avoids losing working controls but means
  their visual language is not yet pixel-identical to the new workspaces.
- **No paid model or speech calls in automation.** Real provider setup, model
  selection and the model adapter were previously verified only against a local
  fake endpoint. The mock demo writer was used for every automated UI journey.
  A real configured provider must be exercised by the owner with their key.
- **Viewer stays separate.** `watch.html` never loads the operator shell; the
  viewer-only listener still allowlists only viewer files and audience APIs.
  New authoring pages are deliberately absent from the viewer listener.

## Data-model constraints made explicit in the UI

- **Series has no server entity.** Publish and Universe do not invent a series
  table/field; Publish offers an explicit episode-title prefix helper and
  explains that grouping uses title/programming blocks.
- **Episode description has no network schema field.** Publish edits the title
  only and links to Create/Producer for storytelling metadata.
- **No immutable published cut.** RizzTV schedules the live network episode id;
  later edits change future airings. Publish makes this explicit, shows the
  creative-project copy vs live network copy, and links exports/versions as the
  frozen artifacts; a full publish-pin/revision split remains future work.
- **Audience moderation mutations** stay in the existing Control room Audience
  module. Network's Audience area gives real read-only summaries and deep links.
- **Ops destructive actions** stay in the existing `/ops.html` (dry-run/confirm)
  and are linked from Network > Operations; they are not duplicated in the hub.
- **Export defaults / persisted audio prefs** in Settings are documentation/
  read-only because existing Create/Producer playback does not consume browser
  preferences for them yet. Appearance density applies to Settings itself.

## Visual-review follow-ups (post-review fixes noted)

- **Fixed after review:** Create preview overlay badges now share one
  token-coloured row, mobile Create places preview before chat and fixes the
  secondary-header wrap, disabled primaries use a neutral surface, and shell
  project anchors are wider across breakpoints (verified with a long-title
  stress check at 390/640/1024/1366/1920).
- **Remaining visual follow-up:** Library/Producer/Stage still show their own
  legacy header/nav and save chrome plus teal/blue accents under the shared bar;
  Publish confirm-rail typography/blocked-state hierarchy and mobile stepper
  could be tighter; action link colour should converge on one `.rz-link` token;
  Create mock revision summaries concatenate labels in the chat text; some
  legacy overlays use ~10px labels. See `docs/unification/visual-review.md` for
  exact screenshots and recommendations.

## Known limitations inherited/preserved

- Camera/framing, motion/acting, graphics and sound have overlapping editors
  (documented in `audit-creative.md`); consolidation into single data models was
  not attempted in this release.
- Legacy dirty-state coverage remains uneven (e.g. some Control tabs have
  unsaved drafts with existing confirmations, others autosave). Shell shows save
  status for pages that expose it.
- selected actor/prop/track/playhead context is reported live by legacy tools to
  the Director drawer; sceneId, playhead and time range are shareable through
  the URL, while multi-actor selection is recoverable per active session rather
  than encoded as a list in every URL.
- Conversational release visual limitations remain: camera metadata vs decoded
  framing, prop label mirroring/clipping, limited local human rig pool, and
  generic deterministic mock prose.
- Browser screenshot visual review is sampled across required viewports; it is
  not a human art-direction sign-off of every legacy editor state.
- 24-hour soak remains independent on ports 18960/18961; no 24 h completion
  claim is made in this release.
