// Contextual guided walkthroughs shared by the Director API, the Director page
// and the coach overlay on Producer/Control/Stage/Timeline/Coverage/Library.
// Pure data + helpers: no I/O, safe in Node and browsers. Every selector below
// points at a real control rendered by that page.

const step = (id, page, selector, title, text, extra = {}) => ({id, page, selector, title, text, ...extra});
const doc = (label, href) => ({label, href});

export const guides = Object.freeze([
  {
    id: 'format', title: 'Format: choose a show and start', estimatedMinutes: 3,
    summary: 'Start from a recipe, pick the show format and name the episode.',
    docs: [doc('Producer notes', '/docs/editor.md'), doc('Network contract', '/docs/network.md')],
    steps: [
      step('new', 'produce', '#new', 'Create a new episode', 'Producer starts from saved recipes. Press + New episode to open the recipe chooser.', {href: '/produce.html', tip: 'Recipes carry cast, timing and sample dialogue you can edit.'}),
      step('recipe', 'produce', '#recipe', 'Pick a recipe that fits your show', 'The recipe list shows the format kind and working title. The beats below explain the shape of the episode.', {href: '/produce.html', opener: '#new', tip: 'The recipe chooser is a dialog: press + New episode first.'}),
      step('create', 'produce', '#create', 'Create from recipe', 'This adds an independent draft. Nothing is on air until you save.', {href: '/produce.html', opener: '#new', tip: 'Create from recipe lives inside the New episode dialog.'}),
      step('kind', 'produce', '#kind', 'Set the show format', 'Format changes the backdrop, pacing defaults and automatic camera grammar.', {href: '/produce.html'}),
      step('title', 'produce', '#title', 'Name the episode', 'The title appears in playlists, the guide and renders.', {href: '/produce.html'}),
      step('save', 'produce', '#save', 'Save changes', 'Save publishes the edited episode to the network using the loaded revision. Conflicts keep your draft on screen.', {href: '/produce.html', tip: 'Ctrl/⌘ S is not bound here; use the Save changes button.'}),
    ],
  },
  {
    id: 'cast', title: 'Cast: actors and artwork', estimatedMinutes: 4,
    summary: 'Rename speakers, attach AssetRizz rigs and choose a backdrop or stage actors.',
    docs: [doc('Rigs', '/docs/rigs.md'), doc('Stage', '/docs/stage-acceptance.md')],
    steps: [
      step('actors', 'produce', '#actors', 'Name the cast', 'Each field is a speaker in the screenplay. Names are shared across episodes for continuity.', {href: '/produce.html'}),
      step('casting', 'produce', '#castingBtn', 'Attach rig artwork', 'AssetRizz cast opens the rig picker for each speaker. Without a rig the presenter fallback artwork is used.', {href: '/produce.html'}),
      step('backdrop', 'produce', '#backdrop', 'Choose a presenter backdrop', 'Presenter-format episodes pick a backdrop here. Stage episodes hide this and use scene locations instead.', {href: '/produce.html', tip: 'Hidden for stage episodes: that is expected.'}),
      step('add-actor', 'stage', '#addActor', 'Add a stage actor', 'Stage episodes have movable actors. Add one here, then set its name and rig.', {href: '/stage.html', tip: 'Stage saves independently with Save episode.'}),
      step('rig', 'stage', '#rig', 'Pick the rig base', 'The rig base selects the character artwork for this actor.', {href: '/stage.html'}),
    ],
  },
  {
    id: 'dialogue', title: 'Dialogue: write and time lines', estimatedMinutes: 4,
    summary: 'Write dialogue, set speakers and durations, then fine-tune on the Timeline.',
    docs: [doc('Timeline', '/docs/timeline.md'), doc('Producer notes', '/docs/editor.md')],
    steps: [
      step('text', 'produce', '#lines article:first-child textarea', 'Write the first line', 'Dialogue is capped at 240 characters. Line 1 starts at 00:00.', {href: '/produce.html'}),
      step('speaker', 'produce', '#lines article:first-child select', 'Choose the speaker', 'The speaker decides the caption colour, default side and which performer acts.', {href: '/produce.html'}),
      step('seconds', 'produce', '#lines article:first-child input[type=number]', 'Set the duration', 'Durations are 1–30 seconds per line. Later lines shift automatically.', {href: '/produce.html'}),
      step('add', 'produce', '#add', 'Add another line', 'New lines copy the previous scene and cycle the speaker.', {href: '/produce.html'}),
      step('timeline', 'timeline', '#lines', 'Fine-tune on the Timeline', 'Reorder or trim clips, keep recordings and graphics in sync, and use Ripple for overlays.', {href: '/timeline.html'}),
      step('save', 'timeline', '#save', 'Save episode', 'Timeline saves the complete episode with the loaded revision. Undo/redo is local until saved.', {href: '/timeline.html'}),
    ],
  },
  {
    id: 'performance', title: 'Performance: direct the acting', estimatedMinutes: 4,
    summary: 'Choose speaker/listener actions, intensity and preview the result. Voice stays disabled.',
    docs: [doc('Animation quality', '/docs/animation-quality.md'), doc('Writing', '/docs/writing.md')],
    steps: [
      step('open', 'produce', '#lines details summary', 'Open Performance on a line', 'Every line has a collapsible Performance section with speaker action, listener reaction and intensity.', {href: '/produce.html'}),
      step('action', 'produce', '#lines details select', 'Pick the speaker action', 'Presets include present, point, wave, nod, skeptical, surprised, laugh, think, concerned, cheer and deadpan.', {href: '/produce.html', opener: '#lines details summary', tip: 'Open the Performance section first; its header is highlighted.'}),
      step('intensity', 'produce', '#lines details input[type=range]', 'Shape the intensity', 'Intensity scales the gesture and reaction from 0 to 1.', {href: '/produce.html', opener: '#lines details summary', tip: 'Inside the Performance section.'}),
      step('preview', 'produce', '#play', 'Preview the beat', 'Playback stops at the end of the episode. Use the shot buttons to jump to a line.', {href: '/produce.html', tip: 'Voice synthesis is disabled; performances are non-speech.'}),
    ],
  },
  {
    id: 'camera', title: 'Camera: coverage and shots', estimatedMinutes: 5,
    summary: 'Plan coverage with the camera director, pin shots and save them to the episode.',
    docs: [doc('Coverage', '/docs/coverage.md'), doc('Camera intelligence', '/docs/camera-intelligence.md')],
    steps: [
      step('strategy', 'coverage', '#strategy', 'Choose a coverage strategy', 'Strategies include balanced, dialogue, ensemble, reaction and 14 camera-director formats such as sitcom, news, drama and mystery.', {href: '/coverage.html'}),
      step('preserve', 'coverage', '#preserve', 'Protect authorial shots', 'Keep existing shots retains authored focus, zoom and camera paths when replanning.', {href: '/coverage.html'}),
      step('board', 'coverage', '#board', 'Review the storyboard', 'Each card shows the frame halfway through a line. Pin a shot, actor or prop per card if needed.', {href: '/coverage.html'}),
      step('shot', 'stage', '#shot', 'Override a single line on Stage', 'Shot, zoom and camera focus set an explicit override for this line.', {href: '/stage.html'}),
      step('save', 'coverage', '#save', 'Save to episode', 'Saving uses the loaded revision and validates the episode. A conflict leaves the preview visible.', {href: '/coverage.html'}),
    ],
  },
  {
    id: 'graphics', title: 'Graphics: lower thirds and idents', estimatedMinutes: 3,
    summary: 'Add graphics on the Timeline or tune cue packages in the Control room.',
    docs: [doc('Graphics', '/docs/cues.md'), doc('Graphics library', '/docs/graphics.md')],
    steps: [
      step('add', 'timeline', '#addCue', 'Add a graphic at the playhead', 'A lower third is inserted at the playhead position and selected for editing.', {href: '/timeline.html'}),
      step('title', 'timeline', '#cueTitle', 'Write the graphic text', 'Graphic title and detail are edited in the inspector and saved with the episode.', {href: '/timeline.html'}),
      step('cues', 'control', '#cues [name="program"]', 'Open the cue designer', 'Control room → Graphics edits cue packages, timing, metrics and score fields.', {href: '/control.html#cues'}),
      step('save', 'timeline', '#save', 'Save episode', 'Graphics travel with the episode everywhere it airs.', {href: '/timeline.html'}),
    ],
  },
  {
    id: 'sound', title: 'Sound: audio with voice disabled', estimatedMinutes: 3,
    summary: 'Inspect attached recordings and the sound panel. Voice synthesis stays disabled.',
    docs: [doc('Sound design', '/docs/sound-design.md'), doc('Audio API', '/docs/audio.md')],
    steps: [
      step('source', 'control', '#sound [name="source"]', 'Voice is disabled', 'The Source control only offers disabled/recording options in this build. No paid voice provider is called.', {href: '/control.html#sound'}),
      step('episode', 'control', '#sound [name="episode"]', 'Choose an episode and line', 'Attached recordings are stored per line and count toward the server audio budget.', {href: '/control.html#sound'}),
      step('wav', 'timeline', '#sound', 'Mute or audition WAV playback', 'The Timeline WAV toggle auditions attached recordings in sync with the preview. Music, ambience and SFX cue mixing is library-only so far.', {href: '/timeline.html'}),
    ],
  },
  {
    id: 'preview', title: 'Preview: watch before publishing', estimatedMinutes: 2,
    summary: 'Preview with station branding, scrub to a beat and inspect storyboard frames.',
    docs: [doc('Editor notes', '/docs/editor.md'), doc('Storyboard and render', '/docs/render.md')],
    steps: [
      step('station', 'produce', '#station', 'Pick the preview station', 'Preview uses the selected station branding even if the episode is not scheduled.', {href: '/produce.html'}),
      step('play', 'produce', '#play', 'Play the preview', 'The canvas uses the same episode clock as rendering and the Watch page.', {href: '/produce.html'}),
      step('seek', 'produce', '#seek', 'Scrub to any beat', 'The range input supports arrow, Home and End keys and announces elapsed and total time.', {href: '/produce.html'}),
      step('frame', 'control', '#frame', 'Inspect the start frame', 'Opens a PNG frame for the selected episode, station and range. Rendering requires the render scope.', {href: '/control.html#output'}),
    ],
  },
  {
    id: 'render', title: 'Render: export an MP4', estimatedMinutes: 4,
    summary: 'Choose size, frame rate and range, then render and download the MP4.',
    docs: [doc('Render', '/docs/render.md'), doc('Stage render', '/docs/stage-render.md')],
    steps: [
      step('program', 'control', '#program', 'Select the program and station', 'Rendering captures the saved episode with the selected station branding.', {href: '/control.html#output'}),
      step('settings', 'control', '#exportSize', 'Set size and frame rate', 'Open Export settings for 720p, 1080p, vertical or square output and 12–30 fps.', {href: '/control.html#output'}),
      step('range', 'control', '#rangeFrom', 'Limit the range (optional)', 'Leave Until blank to render the whole episode. Exports run independently of the station clock.', {href: '/control.html#output'}),
      step('export', 'control', '#export', 'Render MP4', 'The job appears under the button. When ready, download the MP4 and inspect its manifest.', {href: '/control.html#output', tip: 'A revised episode must be re-exported.'}),
      step('captions', 'control', '#captions', 'Download captions', 'Captions are generated from the same timing as the render.', {href: '/control.html#output'}),
    ],
  },
  {
    id: 'schedule', title: 'Schedule: put an episode on a station', estimatedMinutes: 4,
    summary: 'Add an episode to a station loop and plan weekly slots.',
    docs: [doc('Programming', '/docs/programming.md'), doc('Timeline', '/docs/timeline.md')],
    steps: [
      step('manage', 'produce', '#manage', 'Open Stations & playlists', 'A station loop plays its playlist in order from the station start clock.', {href: '/produce.html'}),
      step('add', 'produce', '#enqueue', 'Add the episode to the loop', 'Pick an episode and add it to the selected station playlist. Keep the order with the up/down buttons.', {href: '/produce.html', tip: 'Changes are only saved when you press Save changes.'}),
      step('programming', 'control', '#programming [data-add="slots"]', 'Add a weekly slot', 'Control room → Schedules edits weekly programming and overrides for the selected station.', {href: '/control.html#programming'}),
      step('save', 'control', '#programming button[type="submit"]', 'Save programming', 'Programming validates time zones, overrides and locked slots before saving.', {href: '/control.html#programming'}),
    ],
  },
  {
    id: 'publish', title: 'Publish: editorial review and take', estimatedMinutes: 4,
    summary: 'Review factual programming, save the review and take an episode to air.',
    docs: [doc('Editorial', '/docs/editorial.md'), doc('Playout', '/docs/playout.md')],
    steps: [
      step('mode', 'control', '#editorial [name="mode"]', 'Choose the on-air label', 'Fiction and satire can auto-approve when broadcastable. Factual mode requires a human editorial review.', {href: '/control.html#editorial'}),
      step('review', 'control', '#editorial [type="submit"]', 'Save editorial review', 'Unreviewed factual programmes cannot be added to enabled channels.', {href: '/control.html#editorial', tip: 'Agents need the editorial scope to change editorial policy.'}),
      step('take', 'control', '#take', 'Take now', 'Take moves the selected episode to the front of the station loop and restarts the clock.', {href: '/control.html#output'}),
      step('history', 'control', '#history', 'Check recent changes', 'Every network write is recorded with revision, actor and operations.', {href: '/control.html#output'}),
    ],
  },
  {
    id: 'reuse', title: 'Reuse: templates, harvest and library', estimatedMinutes: 5,
    summary: 'Capture a scene as a reusable template, search the library and save drafts.',
    docs: [doc('Library API', '/docs/library-api.md'), doc('Director', '/docs/director.md')],
    steps: [
      step('director', 'director', '#director-intent', 'Describe the reuse request', 'Ask the Director to turn this scene into a reusable template. Preview the draft items before anything is saved.', {href: '/director.html'}),
      step('search', 'library', '#search', 'Search the creative library', 'Search names, tags, IDs, sources and rights to find related reusable scenes, props, motions and graphics.', {href: '/library.html'}),
      step('harvest', 'library', '#harvest', 'Harvest an episode', 'Harvest builds an editable review pack of reusable pieces from saved stage episodes. Review items before importing.', {href: '/library.html'}),
      step('capture', 'library', '#capture', 'Capture a new draft', 'Drafts are private until published. Published versions are immutable; use a new version to edit.', {href: '/library.html'}),
    ],
  },
]);

export const WRITING_QUALITY_GUIDES = Object.freeze({
  stagesByRuntime: {
    15: ['brief.interpret', 'scene.write'],
    30: ['brief.interpret', 'concept', 'scene.write', 'script.review'],
    60: ['brief.interpret', 'concept', 'cast', 'scene.write', 'script.review'],
    120: ['brief.interpret', 'concept', 'cast', 'outline', 'scene.write', 'script.review', 'polish'],
    300: ['brief.interpret', 'concept', 'cast', 'outline', 'scene.write', 'script.review', 'polish'],
    600: ['brief.interpret', 'concept', 'cast', 'outline', 'scene.write', 'script.review', 'polish'],
  },
  detectors: [
    'generic filler dialogue',
    'excessive exposition',
    'repetitive jokes',
    'characters repeating the previous line',
    'unnecessary agreement',
    'identical speaking styles',
    'dialogue describing visible actions',
    'jokes followed by explanations',
    'stock concluding phrases',
    'abrupt or payoff-less endings',
  ],
  rules: [
    'Give each character a distinct want, flaw and speaking pattern.',
    'Put visible action in silent beats rather than narrating it.',
    'Preserve setups and payoffs when runtime changes; never swap authored lines for stock filler.',
    'End scenes on a turn, joke or visual payoff rather than a stock closer.',
  ],
});

export const guideById = new Map(guides.map(guide => [guide.id, guide]));
export function getGuide(id) { return guideById.get(id) || null; }

const guideKeywords = {
  format: ['format', 'recipe', 'new episode', 'start', 'kind'],
  cast: ['cast', 'actor', 'character', 'rig', 'backdrop', 'artwork'],
  dialogue: ['dialogue', 'script', 'line', 'screenplay', 'timing'],
  performance: ['performance', 'acting', 'act', 'emotion', 'gesture', 'impatient'],
  camera: ['camera', 'coverage', 'shot', 'framing', 'cinematograph'],
  graphics: ['graphic', 'lower third', 'lower-third', 'cue', 'caption'] ,
  sound: ['sound', 'audio', 'wav', 'music', 'voice'],
  preview: ['preview', 'watch', 'storyboard', 'frame'],
  render: ['render', 'export', 'mp4', 'video', 'download'],
  schedule: ['schedule', 'playlist', 'station', 'programming', 'slot'],
  publish: ['publish', 'editorial', 'take', 'on air', 'air', 'review'],
  reuse: ['reuse', 'template', 'library', 'harvest', 'capture', 'restaurant'],
};

export function guideForText(text = '', page = '') {
  const value = String(text || '').toLowerCase();
  if (value.trim()) {
    let best = null, bestScore = 0;
    for (const [id, words] of Object.entries(guideKeywords)) {
      let score = 0;
      for (const word of words) if (value.includes(word)) score += word.includes(' ') ? 2 : 1;
      if (score > bestScore) { best = id; bestScore = score; }
    }
    if (best) return getGuide(best);
  }
  const byPage = { produce: 'dialogue', stage: 'camera', timeline: 'dialogue', coverage: 'camera', library: 'reuse', director: 'format', control: 'render' };
  return getGuide(byPage[page] || 'format') || guides[0];
}

export function guideSummaries() {
  return guides.map(({ id, title, summary, estimatedMinutes, docs, steps }) => ({
    id, title, summary, estimatedMinutes, docs, stepCount: steps.length,
    steps: steps.map(({ id: stepId, page, selector, title: stepTitle, text, href, tip, opener }) =>
      ({ id: stepId, page, selector, title: stepTitle, text, href: href || null, tip: tip || null, opener: opener || null })),
  }));
}

// Build the page URL for a guided step, preserving the episode and activating the coach overlay.
export function stepHref(guide, stepIndex, episodeId = '') {
  const item = guideById.get(guide)?.steps?.[stepIndex];
  if (!item) return null;
  const base = item.href || { produce: '/produce.html', stage: '/stage.html', timeline: '/timeline.html', coverage: '/coverage.html', library: '/library.html', director: '/director.html', control: '/control.html' }[item.page] || '/';
  const [path, hash = ''] = base.split('#');
  const query = new URLSearchParams();
  if (episodeId && item.page !== 'control') query.set('episodeId', episodeId);
  else if (episodeId && item.page === 'control') query.set('episodeId', episodeId);
  query.set('coach', `${guide}:${stepIndex}`);
  return `${path}?${query.toString()}${hash ? '#' + hash : ''}`;
}

// Normalize a coach parameter like "camera:2" or "camera".
export function parseCoach(value) {
  if (!value) return null;
  const [guideId, raw] = String(value).split(':');
  const guide = getGuide(guideId);
  if (!guide) return null;
  const index = Math.max(0, Math.min(guide.steps.length - 1, Number.parseInt(raw ?? '0', 10) || 0));
  return { guide, index, step: guide.steps[index] };
}
