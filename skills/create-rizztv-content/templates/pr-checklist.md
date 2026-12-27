# Content pull request checklist

Copy this into the pull request body and tick every line that applies.

- [ ] Format chosen: standalone short / two-performer show / staged feature / episodic series / commercial
- [ ] Story bible and script are original fiction, or factual lines are sourced and reviewed
- [ ] Disclosure is set (`fiction`, `satire`, or reviewed `factual`) and the matching synthetic label is expected on screen
- [ ] Commercials use invented products and read as fake ads
- [ ] Captions are readable; staged dialogue stays near 15 characters/second
- [ ] Spoken lines do not overlap on the default clock
- [ ] Subtitles come from the line clock (0.0 s drift)
- [ ] Rig, wardrobe, prop, backdrop, and graphic ids resolve; missing sprites are fixed
- [ ] New reusable assets are exported, registered and searchable; include preset names where known. Release handoff includes the episode-index refresh in `lib/assets/README.md`.
- [ ] Sound uses library recipes or the PR states the export is silent
- [ ] Scored audio targets −16.0 LUFS, 0 clipped samples, −1 dBTP ceiling
- [ ] Previewed with review, storyboard, contact sheet, or browser playback
- [ ] `npm test` passed
- [ ] Diff contains scripts, manifests, code, tests, docs, and lightweight assets only
- [ ] No `.mp4`, `.wav`, `.mkv`, `.env`, API keys, or `data/` renders
- [ ] Commands to check, preview, and render are in the PR body
