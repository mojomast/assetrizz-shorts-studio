# Independent QA review — Wave 2 baseline

**Scope:** independent capture of the browser surfaces and rendered flagship media at integration base
`77f842b`/`fa90980` (before Wave 2 feature branches were merged). Artifacts are in `cache/qa-wave2/`
(gitignored): `browser-audit.txt/.json`, `browser-flows.json`, `control-tabs.json`, `static-holds.json`,
`episode-timelines.json`, 729 captured frame images under `frames/`, and extracted dialogue files. This
review is evidence-based but sampled: browser checks covered 7 pages at 390/1024/1366 widths; video checks
sampled frames/static holds rather than a full real-time 24-hour viewing.

## Prioritized defects

### P0 — release-blocking for a polished public product

1. **Studio demo projects load with broken artwork.** `/?room=demo_coffee` reports **80/80 images broken**
   and repeated 404s for `/assets/rizz/assets/cozy_cartoon/backgrounds/parallax/*`, `rigchar_004_petite_streetwear/rig.json`,
   `barrel_plain.png`, and accessories. The Studio canvas is therefore not a reliable first impression even
   though the TV/Producer pages work. Fix demo project asset paths or ship the referenced local assets.
2. **Moose Crossing is not production-ready.** Preproduction bible/compiler exist, but the pack cannot
   compile (`loadPack()` fails on missing shows/commercials/schedule/interactive/fallback/library files) and
   no Moose episodes, station install, interactive decision or 7-day schedule have been produced. See
   `docs/moose-crossing.md`.

### P1 — high-impact quality/usability issues

3. **Static holds in flagship animation.** 4 fps frame-difference analysis (`static-holds.json`) found:
   - Behind the Kitchen Door: **41% static samples**, 22 runs ≥1.5 s, longest **4.0 s** (125–129 s, 179.25–183.25 s).
   - Signal News: **35.5% static**, 17 runs ≥1.5 s, longest **3.75 s** (38.25–42 s).
   - The Dishwasher Incident: **21.2% static**, 22 runs ≥1.5 s, longest **3.75 s** (169.75–173.5 s).
   - After Hours 8.4%, interactive open 15.6%, interactive Nana 10.8%, interactive Gideon 4.2%, stinger 0%.
   The new animation layer improves listening/breathing/IK, but long holds still read as frozen in the
   rendered MP4s; verify after re-rendering with the animation branch.
4. **Crowded group framing and overlap.** Inspected `frames/det-A-1.jpg` (The Dishwasher Incident, 04:14–04:36):
   six characters are packed across the frame with overlapping bodies/arms and prop clutter; the robot/alien
   rigs read as visually inconsistent with the human cast. The camera director/art-direction work should be
   re-rendered and reviewed against these frames.
5. **Timeline horizontal overflow.** `browser-audit.txt` reports timeline ruler/board overflowers at 390,
   1024 and 1366 widths (`div#board`, `div#ruler`, `span` ticks extending past viewport). The timeline is
   usable on desktop but not contained at 1024; mobile requires horizontal scrolling by design or a
   responsive layout.
6. **Producer workflow gaps.** `browser-flows.json` shows Producer has no render control/mention and no
   sound mention; performance selects expose only auto/present/point/wave/nod while acting presets include
   skeptical/surprised/laugh/think/concerned/cheer/deadpan. Users must leave Producer/Stage for rendering and
   cannot select the richer acting vocabulary from the Producer line controls.
7. **Control-room tab semantics.** The flow script could not find the 14 control tabs (Schedules, Local HLS,
   Seasons, Camera, Graphics, Editorial, Automation, Autopilot, Audience, Continuity, Sound, Versions,
   Presets, Shorts bridge) as buttons by name, although their controls exist in the DOM. Verify tab roles,
   names and keyboard activation; this is an accessibility/discoverability risk.
8. **Watch page guide/search exposure.** Watch flow found 0 channel buttons, empty guide text and 0 search
   results in the tested path, while the poll UI and sound toggle work. The guide may be rendered elsewhere
   or hidden at these widths; verify discoverability of channels/guide/search.

### P2 — polish and accessibility

9. **Small touch targets.** Studio reports 41 controls below the target size at 390/1024/1366; Producer 6;
   Watch 1. Increase hit areas without changing visual density.
10. **Unnamed controls.** Control room has an unnamed `a#frame.` link at all widths; Watch has an unnamed
    `button#.eg-now`. Add accessible names.
11. **Mobile scene-chip overflow.** Studio at 390 has scene chip/name/tools extending to x≈538; make the
    scene bar wrap or scroll intentionally.
12. **Library card selection text.** After clicking a card, the flow's captured inspector text mixed
    multiple unrelated records (dishwasher, wedding planner, technician); verify selection state and
    inspector scoping. Search itself works (e.g., dishwasher 3 of 3, fist bump 1 of 1, no-match message).
13. **No voice controls** in Producer (good, voice remains disabled); sound is not yet exposed in Producer
    despite the new mixer library.

## Verified strengths

- No unlabeled form controls or missing image alt attributes on the audited pages; keyboard focus rings are
  present on Watch, Producer, Timeline, Stage, Library and Control; tab sequences are logical.
- Watch: sound toggle works, next-channel changes titles, poll UI present, no console errors; canvas is
  832×468 in the tested viewport.
- Producer/Stage/Timeline/Library/Control load without console errors (except Studio demo 404s); Control
  exposes all 14 feature panels' controls; Library search/filter/show-more works.
- Flagship captions and mastheads are legible in inspected frames; interactive stinger has 0% static.
- One-hour detached browser soak passed with 0 errors, 72,012 draws, max draw gap 75 ms, max static 521 ms
  (`docs/soak-long.md`).

## Release recommendation

**Not yet a polished public release.** The integrated Wave 2 branches add substantial capability (showrunner,
IK/animation, camera/art direction, library, Forge vector, sound mixer, ops, timeline convergence), but
this review's defects must be re-checked after integration and re-rendering: Studio demo assets, static
holds/group framing, timeline overflow, Producer render/sound/acting controls, Control tab semantics, and
Moose Crossing production completion. Do not claim 24-hour broadcast verification; only a one-hour soak has
been measured.
