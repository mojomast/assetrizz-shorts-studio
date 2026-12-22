import test from 'node:test';
import assert from 'node:assert/strict';
import { episode } from '../lib/network.mjs';
import { getRecipe } from '../lib/sound-library.mjs';
import { episodeDuration } from '../lib/sound-cues.mjs';
import { buildEpisode, blockingForScene, applyCamera, applyGraphicsAndTransitions, planCamera } from '../lib/conv-scene.mjs';
import { applyPerformance, baselineEmotion } from '../lib/conv-performance.mjs';
import { applySound, planSound, selectRecipe, EVENT_RULES, AMBIENCE_BY_LOCATION, AMBIENCE_RULES, MUSIC_BEDS, JINGLE_RULES } from '../lib/conv-sound.mjs';

// ---- fixtures ---------------------------------------------------------------

function art(base, accent, glow) {
  return {
    version: 1, width: 1280, height: 720,
    items: [
      { kind: 'rect', x: 0, y: 0, w: 1280, h: 720, fill: base },
      { kind: 'circle', cx: 1040, cy: 150, r: 82, fill: glow, opacity: 0.85 },
      { kind: 'rect', x: 0, y: 520, w: 1280, h: 200, fill: accent, opacity: 0.6 },
      { kind: 'rect', x: 140, y: 240, w: 220, h: 280, fill: accent, opacity: 0.35 },
      { kind: 'rect', x: 920, y: 240, w: 220, h: 280, fill: accent, opacity: 0.35 },
    ],
  };
}

function scifiProject() {
  return {
    id: 'cp-lunar-cafeteria',
    title: 'The Lunar Cafeteria Incident',
    brief: { raw: 'A retro synth jingle sci-fi comedy about a toaster that sets off the ship alarm. 45 seconds.', structured: { genre: 'sci-fi comedy', tone: 'witty', durationSeconds: 43.5, artDirection: 'science-fiction' } },
    creative: {
      concept: { title: 'The Lunar Cafeteria Incident', logline: 'A nervous ensign wires the galley toaster into the bridge alarm.', genre: 'sci-fi comedy', tone: 'witty', setting: 'starship Reliant bridge and galley' },
      outline: { title: 'The Lunar Cafeteria Incident', scenes: [{ id: 'bridge' }, { id: 'galley' }, { id: 'cargo' }] },
      characters: [
        { id: 'vespa', name: 'Captain Vespa', role: 'Captain', rig: null, emotion: 'triumphant', description: 'Heroic but easily exasperated commander.' },
        { id: 'gx9', name: 'GX-9', role: 'Deadpan android', rig: null, emotion: 'deadpan', description: 'Literal-minded ship android.' },
        { id: 'milo', name: 'Ensign Milo', role: 'Nervous intern', rig: null, emotion: 'nervous', description: 'Jittery rookie engineer.' },
        { id: 'orla', name: 'Dr. Orla', role: 'Suspicious science officer', rig: null, emotion: 'suspicious', description: 'Guarded keeper of secrets.' },
      ],
      visual: { look: 'science-fiction', palette: ['#0b1630', '#56efdb', '#ff8a4c'], era: 'retro-futurist', transitions: ['whip', 'fade', 'wipe'], lighting: 'neon' },
      screenplay: {
        scenes: [
          {
            id: 'bridge', title: 'Bridge at Red Alert', location: 'Starship bridge', lighting: 'night', cast: ['vespa', 'gx9', 'milo'],
            props: [{ kind: 'sign', label: 'RED ALERT', x: 1120, y: 470, scale: 0.7 }],
            lines: [
              { speaker: 'vespa', text: 'Report! Why is the galley alarm louder than the warp core?', duration: 4, action: 'Captain Vespa points at the flashing console.', gesture: 'point' },
              { speaker: 'gx9', text: 'Because the toast is ready, Captain.', duration: 3, action: 'GX-9 deadpans while the console beeps.', gesture: 'deadpan' },
              { speaker: 'milo', text: 'I may have wired the alarm to the toaster. It seemed efficient!', duration: 4, emotion: 'nervous', action: 'Milo winces as the alarm blares and holds his clipboard like a shield.', prop: 'clipboard' },
              { speaker: 'vespa', text: 'Ensign, that is the third appliance incident this week.', duration: 4, action: 'Captain Vespa sighs and rubs her temples.', gesture: 'skeptical' },
            ],
          },
          {
            id: 'galley', title: 'Galley of Doom', location: 'Ship galley kitchen', lighting: 'day', cast: ['gx9', 'milo', 'orla'],
            props: [{ kind: 'cake', label: 'EVIDENCE CAKE', x: 700, y: 505, scale: 0.55 }],
            lines: [
              { speaker: 'orla', text: 'Nobody touches the smuggling hatch. I mean, the oven.', duration: 4, emotion: 'suspicious', action: 'Dr. Orla slides in front of the oven as the kettle whistles and the door creaks open behind her.', prop: 'cup' },
              { speaker: 'gx9', text: 'I have already opened the hatch.', duration: 3, action: 'GX-9 opens the hatch door with a clank.', gesture: 'deadpan' },
              { speaker: null, text: '', duration: 2.5, silent: true, action: 'A mystery crate drops onto the counter with a thud. A door slams.' },
              { speaker: 'milo', text: 'Is that... a cake?', duration: 2.5, gesture: 'surprised', action: 'Milo gasps.' },
              { speaker: 'orla', text: 'It is evidence. And it is mine.', duration: 3, gesture: 'present', action: 'Dr. Orla sighs. Awkward silence.' },
            ],
          },
          {
            id: 'cargo', title: 'Cargo Hold', location: 'Cargo bay', lighting: 'dusk', cast: ['vespa', 'gx9', 'orla'],
            props: [{ kind: 'box', label: 'CAKE CRATE', x: 170, y: 612, scale: 0.7 }],
            lines: [
              { speaker: 'vespa', text: 'So the secret cargo is a birthday cake for the crew?', duration: 4, gesture: 'surprised', action: 'Captain Vespa steps out of the lift; footsteps echo across the hold.' },
              { speaker: 'orla', text: 'It was supposed to be a surprise. Applause not required.', duration: 4, emotion: 'shy', action: 'Everyone laughs and someone starts a round of applause. Awkward silence.' },
              { speaker: 'gx9', text: 'I will bring the forks.', duration: 2.5, gesture: 'deadpan', action: 'GX-9 raises one hand.' },
            ],
          },
        ],
      },
      sceneDirections: {
        bridge: {
          backdrop: art('#0b1630', '#1d3a6e', '#56efdb'),
          props: [{ kind: 'sign', label: 'RED ALERT', x: 1120, y: 470, scale: 0.7 }],
          camera: { format: 'comedy', shots: [{ line: 0, shot: 'establishing' }, { line: 2, shot: 'close' }, { line: 1, shot: 'reaction' }] },
          performance: { energy: 1.1, actions: { vespa: 'point' } },
          soundEvents: [{ type: 'louder alarm', at: 0.4, label: 'Red alert klaxon' }, { type: 'console beeps', line: 1, offset: 1.0 }],
          transition: { type: 'cut', duration: 0 },
        },
        galley: {
          backdrop: art('#12241f', '#245e4a', '#ffcf6b'),
          props: [{ kind: 'cake', label: 'EVIDENCE CAKE', x: 700, y: 505, scale: 0.55 }, { kind: 'cup', label: 'ORLA MUG' }],
          soundEvents: [{ type: 'kettle whistle', line: 0, offset: 1.4 }, 'door creak'],
          transition: { type: 'wipe', duration: 0.4 },
        },
        cargo: {
          backdrop: art('#1b1230', '#3a2b66', '#ff8a4c'),
          props: [{ kind: 'box', label: 'CAKE CRATE', x: 170, y: 612, scale: 0.7 }],
          soundEvents: [{ type: 'crowd applause', line: 0, offset: 1.2 }],
          transition: { type: 'iris', duration: 0.5 },
        },
      },
      resources: { items: [] },
      graphics: { title: 'The Lunar Cafeteria Incident', lowerThird: { detail: 'Starring the crew of the Reliant' } },
      sound: { music: true, addJingle: true, louder: ['alarm'], levels: { alarm: 1.6 } },
    },
  };
}

function mysteryProject() {
  return {
    id: 'cp-whispering-stacks',
    title: 'The Whispering Stacks',
    brief: { raw: 'A cosy library mystery about a book that was never missing. 45 seconds.', structured: { genre: 'mystery', tone: 'cosy', durationSeconds: 45, artDirection: '' } },
    creative: {
      concept: { title: 'The Whispering Stacks', logline: 'A head librarian and a rookie archivist chase a missing ledger through a locked archive.', genre: 'mystery', tone: 'cosy', setting: 'old university library at night' },
      outline: { scenes: [{ id: 'reading-room' }, { id: 'archive' }, { id: 'street' }] },
      characters: [
        { id: 'quill', name: 'Agatha Quill', role: 'Head Librarian', rig: null, description: 'Warm, sharp-eyed keeper of the reading room.' },
        { id: 'theo', name: 'Theo Park', role: 'Rookie Archivist', rig: null, description: 'Anxious new archivist who drops things.' },
        { id: 'voss', name: 'Dr. Voss', role: 'Rare Books Collector', rig: null, description: 'Suspicious collector with a guarded smile.' },
      ],
      visual: { look: 'noir', palette: ['#0c0f14', '#d9b26f', '#5b6c8a'], era: '1940s', transitions: ['crossfade', 'fade'], lighting: 'dusk' },
      screenplay: {
        scenes: [
          {
            id: 'reading-room', title: 'The Reading Room', location: 'Library reading room', lighting: 'dusk', cast: ['quill', 'theo', 'voss'],
            props: [{ kind: 'lamp', x: 1180, y: 600, scale: 0.8 }],
            lines: [
              { speaker: 'quill', text: 'The reading room closes in ten minutes, and someone has been moving the books.', duration: 4, action: 'She points at an empty shelf. Papers rustle on the desk.', gesture: 'present', prop: 'clipboard' },
              { speaker: 'theo', text: 'I shelved everything myself. Twice!', duration: 3, emotion: 'nervous', action: 'Theo drops a heavy book on the table.' },
              { speaker: 'voss', text: 'How curious. A misplaced volume.', duration: 3, gesture: 'skeptical', action: 'Dr. Voss raises an eyebrow and taps the table.' },
              { speaker: 'quill', text: 'Nobody leaves until the ledger is found.', duration: 4, action: 'Awkward silence. Everyone stares at the empty shelf.' },
            ],
          },
          {
            id: 'archive', title: 'The Locked Archive', location: 'Library archive', lighting: 'night', cast: ['theo', 'voss'],
            props: [{ kind: 'box', label: 'LEDGER BOX', x: 170, y: 612, scale: 0.7 }, { kind: 'table', x: 640, y: 512, scale: 0.9 }],
            lines: [
              { speaker: 'theo', text: 'The archive door was locked from the inside. I knocked twice!', duration: 4, action: 'Theo rattles the locked door handle. A phone rings.' },
              { speaker: 'voss', text: 'Then the missing book must have walked.', duration: 3, gesture: 'deadpan', action: 'Dr. Voss shrugs.' },
              { speaker: null, text: '', duration: 2.5, silent: true, action: 'A box lands on the table with a thud.' },
              { speaker: 'theo', text: 'Wait. This ledger says the book was never returned!', duration: 4, gesture: 'surprised', action: 'Theo flips through the ledger; papers rustle.' },
              { speaker: 'voss', text: 'How terribly careless of it.', duration: 3, gesture: 'deadpan', action: 'Dr. Voss laughs softly.' },
            ],
          },
          {
            id: 'street', title: 'Outside the Library', location: 'Rainy street', lighting: 'night', cast: ['quill', 'theo'],
            lines: [
              { speaker: 'quill', text: 'Case closed. The overdue book was in the returns bin all along.', duration: 4, action: 'They step outside as rain begins to fall.', gesture: 'warm' },
              { speaker: 'theo', text: 'So we stayed late for a book that was never missing?', duration: 3.5, gesture: 'deadpan' },
              { speaker: 'quill', text: 'Mystery is just paperwork with better lighting.', duration: 4, gesture: 'present' },
            ],
          },
        ],
      },
      sceneDirections: {
        'reading-room': {
          backdrop: art('#14100c', '#3a2a1b', '#d9b26f'),
          props: [{ kind: 'box', label: 'LEDGER BOX', x: 170, y: 612, scale: 0.7 }],
          camera: { format: 'mystery' },
          soundEvents: [{ type: 'paper rustle', line: 0, offset: 1.1 }],
          transition: { type: 'fade', duration: 0.6 },
        },
        archive: {
          backdrop: art('#0d1018', '#1f2a3f', '#5b6c8a'),
          performance: { energy: 0.9 },
          transition: { type: 'crossfade', duration: 0.5 },
        },
        street: {
          backdrop: art('#0a0d14', '#1c2433', '#8fa3c8'),
          soundEvents: ['rain light'],
          transition: { type: 'fade', duration: 0.7 },
        },
      },
      resources: { items: [] },
      graphics: { title: 'The Whispering Stacks', tagline: 'A cosy library mystery' },
      sound: { music: 'mystery' },
    },
  };
}

const dialogueOf = ep => ep.lines.map(l => ({ speaker: l.speaker, actorId: l.actorId, text: l.text, duration: l.duration, sceneId: l.sceneId, silent: l.silent ?? false }));

// ---- tests ------------------------------------------------------------------

test('sci-fi comedy: three scenes build into a valid, editable stage episode', () => {
  const project = scifiProject();
  const snapshot = structuredClone(project);
  const { episode: ep, report } = buildEpisode(project);
  assert.deepEqual(project, snapshot, 'buildEpisode must not mutate project');
  assert.doesNotThrow(() => episode(ep));
  assert.equal(ep.id, 'cp-lunar-cafeteria');
  assert.equal(ep.title, 'The Lunar Cafeteria Incident');
  assert.equal(ep.kind, 'comedy');
  assert.equal(ep.editorial.mode, 'fiction');
  assert.equal(ep.stage.scenes.length, 3);
  assert.equal(ep.lines.length, 12);
  assert.equal(report.scenes, 3);
  assert.equal(report.actors, 4);
  assert.equal(report.lineCount, 12);
  // Backdrops preserved from sceneDirections.
  assert.equal(report.backdropCount, 3);
  assert.equal(ep.stage.scenes.every(s => s.backdrop?.items?.length >= 3), true);
  // Locations/lighting resolved to the allowed vocabulary.
  assert.deepEqual(ep.stage.scenes.map(s => s.location), ['studio', 'kitchen', 'studio']);
  assert.deepEqual(ep.stage.scenes.map(s => s.lighting), ['night', 'day', 'dusk']);
  // Props with valid owners and stage-safe coordinates.
  assert.ok(report.props >= 4, `expected props, got ${report.props}`);
  for (const scene of ep.stage.scenes) {
    const actorIds = new Set(ep.stage.actors.map(a => a.id));
    for (const prop of scene.props) {
      assert.ok(prop.x >= -4000 && prop.x <= 4000 && prop.y >= -4000 && prop.y <= 4000);
      if (prop.ownerId) {
        assert.ok(actorIds.has(prop.ownerId));
        assert.ok(scene.placements.some(p => p.actorId === prop.ownerId), `${prop.id} owner must be on stage`);
      }
    }
  }
  assert.ok(ep.stage.scenes[0].props.some(p => p.kind === 'sign' && p.label === 'RED ALERT'));
  assert.ok(ep.stage.scenes[1].props.some(p => p.label === 'EVIDENCE CAKE'));
  // Durations match the screenplay exactly (no silent mutation of valid values).
  const expected = project.creative.screenplay.scenes.flatMap(s => s.lines).reduce((sum, l) => sum + l.duration, 0);
  assert.equal(report.duration, Math.round(expected * 1000) / 1000);
  assert.equal(episodeDuration(ep), expected);
  // A silent action beat survived as a silent, caption-less line.
  const silent = ep.lines.filter(l => l.silent);
  assert.equal(silent.length, 1);
  assert.equal(silent[0].text, '');
  assert.equal(silent[0].actorId, null);
  assert.equal(silent[0].duration, 2.5);
  // Movement came from entrances/exits rather than teleporting.
  assert.ok(report.blocking.entrances.length + report.blocking.exits.length >= 1, 'expected entrance or exit movement cues');
  for (const scene of ep.stage.scenes) for (const p of scene.placements) {
    if (p.path) {
      for (let i = 1; i < p.path.length; i++) assert.ok(p.path[i].at > p.path[i - 1].at);
    }
  }

  // ---- camera coverage ----
  const shots = report.shotCounts;
  const distinct = Object.keys(shots);
  assert.ok(distinct.length >= 3, `expected varied coverage, got ${JSON.stringify(shots)}`);
  assert.notEqual(report.camera.format, 'interview');
  assert.notEqual(report.camera.format, 'late-night');
  assert.equal(report.camera.presenterDesk, false);
  assert.ok(['establishing', 'wide', 'group'].some(k => (shots[k] ?? 0) > 0), 'opening should establish the stage');
  assert.ok((shots['speaker-close-up'] ?? 0) + (shots.medium ?? 0) + (shots['reaction-cutaway'] ?? 0) + (shots['two-shot'] ?? 0) > 0);
  assert.equal(new Set(ep.stage.scenes.flatMap(s => s.placements.map(p => p.actorId))).size, 4, 'all four actors should appear');
  // Every spoken line either frames its speaker (or a prop insert) or is a
  // deliberate wide / authored reaction shot on a co-present listener.
  const sceneOfLine = i => ep.stage.scenes.find(s => s.id === ep.lines[i].sceneId);
  const presentAt = (scene, actorId) => scene.placements.some(p => p.actorId === actorId);
  ep.lines.forEach((line, i) => {
    if (line.silent || line.actorId === null) return;
    const focus = line.focus ?? [];
    const scene = sceneOfLine(i);
    const propIds = new Set(ep.stage.scenes.flatMap(s => s.props.map(p => p.id)));
    const ok = focus.length === 0 ? line.shot === 'wide'
      : focus.includes(line.actorId) || focus.some(id => propIds.has(id)) || focus.every(id => presentAt(scene, id));
    assert.ok(ok, `line ${i + 1} framing ${JSON.stringify({ shot: line.shot, focus, zoom: line.zoom })} hides speaker ${line.actorId}`);
  });
  // Authored camera hint on line 0 was preserved as an establishing wide.
  assert.equal(ep.lines[0].shot, 'wide');
  assert.deepEqual(ep.lines[0].focus, []);

  // ---- performance ----
  assert.equal(ep.stage.actors.find(a => a.id === 'gx9').emotion, 'deadpan');
  assert.equal(ep.stage.actors.find(a => a.id === 'vespa').emotion, 'triumphant');
  const spoken = ep.lines.filter(l => !l.silent && l.actorId);
  assert.equal(spoken.every(l => l.acting && l.acting.action && l.acting.reaction && Number.isFinite(l.acting.intensity)), true);
  const actions = spoken.map(l => l.acting.action);
  assert.ok(new Set(actions).size >= 4, `expected varied acting presets, got ${actions.join(',')}`);
  // Explicit gesture hints from the screenplay are honoured.
  assert.equal(ep.lines[0].acting.action, 'point');
  assert.equal(ep.lines[1].acting.action, 'deadpan');
  assert.equal(ep.lines[3].acting.action, 'skeptical');
  // Same actor does not repeat the identical gesture motion on consecutive lines.
  const vespaLines = ep.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.actorId === 'vespa' && !l.silent);
  const vespaMotions = vespaLines.map(({ l }) => l.performances.vespa).filter(c => c?.startsWith('conv-'));
  for (let i = 1; i < vespaMotions.length; i++) assert.notEqual(vespaMotions[i], vespaMotions[i - 1]);
  assert.ok(ep.motions.length >= 10 && ep.motions.length <= 64);
  const motionIds = new Set(ep.motions.map(m => m.id));
  for (const line of ep.lines) {
    for (const [actorId, clip] of Object.entries(line.performances ?? {})) {
      assert.ok(ep.stage.actors.some(a => a.id === actorId));
      assert.ok(['auto', 'idle', 'speaking', 'typing', 'walk', 'wave', 'apose'].includes(clip) || motionIds.has(clip), `unknown clip ${clip}`);
    }
    for (const [actorId, cue] of Object.entries(line.direction ?? {})) {
      assert.ok(ep.stage.actors.some(a => a.id === actorId));
      assert.ok(['neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy'].includes(cue.emotion));
    }
  }
  // Listener reactions + direction cues exist.
  const lineWithListener = ep.lines[0];
  const listeners = Object.keys(lineWithListener.direction ?? {}).filter(id => id !== 'vespa');
  assert.ok(listeners.length >= 2);
  assert.ok(listeners.every(id => ['speaker', 'partner', 'audience', 'listener'].includes(lineWithListener.direction[id].gaze)));
  assert.ok(listeners.some(id => lineWithListener.direction[id].listening === 'skeptical' || lineWithListener.direction[id].listening === 'none' || lineWithListener.direction[id].listening === 'attentive'));
  // Hand target on prop hint line: Milo holds the clipboard.
  const miloPropLine = ep.lines[2];
  const clipboard = ep.stage.scenes[0].props.find(p => p.kind === 'clipboard');
  assert.ok(clipboard, 'clipboard prop should be attached to Milo');
  assert.equal(clipboard.ownerId, 'milo');
  assert.ok(miloPropLine.direction.milo.handTarget?.prop === clipboard.id || miloPropLine.direction.milo.handTarget?.prop === ep.stage.scenes[0].props.find(p => p.ownerId === 'milo')?.id);

  // ---- graphics / transitions / markers ----
  const types = ep.cues.map(c => c.type);
  assert.ok(types.includes('bumper') && types.includes('lower-third') && types.includes('credits'), types.join(','));
  for (const cue of ep.cues) assert.ok(cue.start >= 0 && cue.start + cue.duration <= report.duration + 1e-6, `cue ${cue.type} exceeds episode`);
  assert.ok(ep.markers.length >= 3);
  assert.deepEqual(ep.markers.slice(0, 3).map(m => m.label), ['Scene: Bridge at Red Alert', 'Scene: Galley of Doom', 'Scene: Cargo Hold']);
  assert.equal(ep.transitions.length, 3);
  assert.deepEqual(ep.transitions.map(t => t.type), ['cut', 'wipe', 'iris']);
  assert.equal(ep.artDirection, 'science-fiction');
  assert.equal(report.artDirection, 'science-fiction');

  // ---- sound ----
  const cues = ep.soundCues;
  assert.ok(cues.length >= 6);
  const ids = new Set();
  for (const cue of cues) {
    assert.ok(!ids.has(cue.id)); ids.add(cue.id);
    assert.notEqual(cue.kind, 'voice');
    assert.ok(['ambience', 'music', 'sfx'].includes(cue.kind));
    assert.ok(getRecipe(cue.recipe));
    assert.ok(cue.start >= 0 && cue.start < report.duration);
    assert.ok(cue.duration >= 0.1 && cue.start + cue.duration <= report.duration + 1e-6, `${cue.label} exceeds duration`);
    assert.ok(cue.gain >= 0 && cue.gain <= 2);
  }
  const recipes = cues.map(c => c.recipe);
  assert.ok(recipes.includes('station_offair_hum'), 'space hum ambience');
  assert.ok(recipes.includes('music_suspense_pulse'), 'sci-fi music bed');
  assert.ok(recipes.includes('commercial_jingle_sting'), 'retro synth jingle');
  assert.ok(recipes.includes('gameshow_time_up'), 'alarm event');
  assert.ok(recipes.includes('oven_timer_beep'), 'console beeps');
  assert.ok(recipes.includes('crowd_applause_small'), 'applause from sceneEvents');
  // Louder alarm: boost applied versus the same project without the louder hint.
  const alarmGain = cues.find(c => c.recipe === 'gameshow_time_up').gain;
  const quietProject = scifiProject();
  quietProject.creative.sound = { music: true, addJingle: true };
  const quietAlarmGain = planSound(ep, quietProject).cues.find(c => c.recipe === 'gameshow_time_up').gain;
  assert.ok(alarmGain > quietAlarmGain, `alarm gain ${alarmGain} should exceed baseline ${quietAlarmGain}`);
  assert.equal(alarmGain, 2, 'boost is clamped to the 0–2 lane limit');
  // Music off respected.
  const offProject = scifiProject();
  offProject.creative.sound = { ...offProject.creative.sound, music: false };
  const offPlan = planSound(ep, offProject);
  assert.equal(offPlan.cues.some(c => c.kind === 'music'), false);
  // Awkward silence line (galley line 5 / cargo line 2) suppresses ambience and cues.
  assert.ok(report.sound.summary.silenceWindows >= 1);
  const orlaCargoStart = ep.lines.slice(0, 10).reduce((s, l) => s + l.duration, 0);
  for (const win of [ep.lines.slice(0, 8).reduce((s, l) => s + l.duration, 0), orlaCargoStart]) {
    const inside = cues.filter(c => c.start < win + 2.99 && c.start + c.duration > win + 0.05);
    assert.equal(inside.length, 0, `cues overlap awkward silence at ${win}: ${inside.map(c => c.label).join(', ')}`);
  }
  for (const [key, value] of Object.entries({ actors: report.actors, scenes: report.scenes, props: report.props, backdropCount: report.backdropCount, duration: report.duration, cues: report.cues, soundCues: report.soundCues, warnings: report.warnings })) {
    assert.ok(value !== undefined, `report.${key} missing`);
  }
  assert.ok(Array.isArray(report.warnings));
});

test('library mystery: scene locations, mystery music, silence cut and derived events', () => {
  const project = mysteryProject();
  const { episode: ep, report } = buildEpisode(project);
  assert.doesNotThrow(() => episode(ep));
  assert.equal(ep.stage.scenes.length, 3);
  assert.equal(ep.lines.length, 12);
  assert.equal(report.backdropCount, 3);
  assert.deepEqual(ep.stage.scenes.map(s => s.location), ['library', 'library', 'street']);
  assert.deepEqual(ep.stage.scenes.map(s => s.lighting), ['dusk', 'night', 'night']);
  assert.equal(report.camera.format, 'mystery');
  assert.ok(Object.keys(report.shotCounts).length >= 3, JSON.stringify(report.shotCounts));
  assert.ok((report.shotCounts.insert ?? 0) >= 1, 'clue props should earn inserts in a mystery');
  assert.equal(ep.artDirection, 'noir');
  const recipes = ep.soundCues.map(c => c.recipe);
  assert.ok(recipes.includes('music_mystery_pizzicato'), 'mystery music bed');
  assert.equal(ep.soundCues.some(c => c.kind === 'music' && c.recipe === 'commercial_jingle_sting'), false);
  assert.ok(recipes.includes('amb_studio_room'), 'library ambience');
  assert.ok(recipes.includes('amb_outdoor_street'), 'street ambience');
  assert.ok(recipes.includes('rain_light'), 'rain ambience hint');
  assert.ok(recipes.includes('door_locked_rattle'), 'rattles the locked door handle');
  assert.ok(recipes.includes('phone_ring_classic'), 'phone rings');
  assert.ok(recipes.includes('impact_thud'), 'box lands with a thud');
  assert.ok(recipes.includes('paper_rustle'), 'papers rustle');
  assert.equal(ep.soundCues.some(c => c.kind === 'voice'), false);
  // Awkward silence beat (reading room line 4) cuts ambience and adds no cue.
  const total = report.duration;
  for (const cue of ep.soundCues) assert.ok(cue.start + cue.duration <= total + 1e-6);
  assert.ok(report.sound.summary.silenceWindows >= 1);
  const dur0 = 4 + 3 + 3; // silence window at 10..14s
  const overlapping = ep.soundCues.filter(c => c.start < dur0 + 4 - 0.01 && c.start + c.duration > dur0 + 0.01);
  assert.equal(overlapping.length, 0, `expected ambience cut during awkward silence: ${overlapping.map(c => `${c.label}@${c.start}+${c.duration}`).join(', ')}`);
  // Ambience resumes after the silence window.
  assert.ok(ep.soundCues.some(c => c.kind === 'ambience' && c.start >= dur0 + 4 - 0.01), 'ambience should resume after the silent beat');
  // Music off via creative.sound: no music lanes at all.
  const noMusic = mysteryProject();
  noMusic.creative.sound = { music: false };
  assert.equal(planSound(ep, noMusic).cues.some(c => c.kind === 'music'), false);
  // Explicit jingle request adds a jingle lane.
  const withJingle = mysteryProject();
  withJingle.creative.sound = { music: 'mystery', addJingle: 'retro synth jingle' };
  const jingles = planSound(ep, withJingle).cues.filter(c => c.recipe === 'commercial_jingle_sting');
  assert.equal(jingles.length, 1);
  assert.match(jingles[0].label, /jingle/i);
});

test('pure helpers preserve dialogue and never mutate their inputs', () => {
  for (const project of [scifiProject(), mysteryProject()]) {
    const { episode: built } = buildEpisode(project);
    const before = dialogueOf(built);
    const frozen = JSON.stringify(built);

    const projected = applyPerformance(built, project);
    assert.deepEqual(dialogueOf(projected), before);
    assert.doesNotThrow(() => episode(projected));
    assert.equal(built.cues.length, JSON.parse(frozen).cues.length);

    const camera = applyCamera(built, project);
    assert.deepEqual(dialogueOf(camera), before);
    assert.equal(JSON.stringify(built), frozen, 'applyCamera mutated its input');
    assert.doesNotThrow(() => episode(camera));

    const gfxd = applyGraphicsAndTransitions(built, project);
    assert.deepEqual(dialogueOf(gfxd), before);
    assert.equal(JSON.stringify(built), frozen);
    assert.doesNotThrow(() => episode(gfxd));

    const sounded = applySound(built, project);
    assert.deepEqual(dialogueOf(sounded), before);
    assert.equal(JSON.stringify(built), frozen);
    assert.doesNotThrow(() => episode(sounded));

    // applyPerformance is safe to call twice on an already directed episode.
    const twice = applyPerformance(projected, project);
    assert.deepEqual(dialogueOf(twice), before);
    assert.doesNotThrow(() => episode(twice));
  }
});

test('buildEpisode is deterministic and accepts injected backdrops without conv-art', () => {
  const project = mysteryProject();
  delete project.creative.sceneDirections['archive'].backdrop; // one scene without art
  delete project.creative.sceneDirections['reading-room'].backdrop;
  project.creative.sceneDirections.street.backdrop = { broken: true }; // invalid art is skipped, not fatal
  const injected = art('#101820', '#30425a', '#ffd27a');
  const first = buildEpisode(project, { art: { archive: injected } });
  const second = buildEpisode(project, { art: scene => scene.id === 'archive' ? injected : undefined });
  assert.deepEqual(first.episode, second.episode);
  assert.equal(first.report.backdropCount, 1);
  assert.equal(first.episode.stage.scenes[1].backdrop.items.length, injected.items.length);
  assert.equal(first.episode.stage.scenes[2].backdrop, undefined, 'base location scenery renders when no backdrop is provided');
  assert.ok(first.report.warnings.some(w => /invalid backdrop/i.test(w)));
  // Without art at all, scenes simply carry no backdrop.
  const bare = buildEpisode(project);
  assert.equal(bare.report.backdropCount, 0);
  assert.equal(bare.episode.stage.scenes.every(s => s.backdrop === undefined), true);
  assert.doesNotThrow(() => episode(bare.episode));
});

test('selectRecipe maps common sound phrases to verified recipes', () => {
  const cases = [
    ['a door slams', 'door_slam'], ['footsteps in the corridor', 'footsteps_walk'], ['the alarm blares', 'gameshow_time_up'],
    ['console beeps', 'oven_timer_beep'], ['the phone rings', 'phone_ring_classic'], ['a tray drops', 'tray_drop'],
    ['thunder claps', 'thunder_roll'], ['crowd applause', 'crowd_applause_small'], ['book drops', 'book_drop'],
  ];
  for (const [phrase, recipe] of cases) {
    const pick = selectRecipe(phrase);
    assert.ok(pick, `no recipe for "${phrase}"`);
    assert.equal(pick.recipe, recipe, phrase);
    assert.ok(getRecipe(pick.recipe));
    assert.notEqual(pick.kind, 'voice');
  }
  assert.equal(selectRecipe('restaurant ambience', { kind: 'ambience' }).recipe, 'amb_restaurant');
  assert.equal(selectRecipe('space hum', { kind: 'ambience' }).recipe, 'station_offair_hum');
  assert.equal(selectRecipe('retro synth jingle').recipe, 'commercial_jingle_sting');
  assert.equal(selectRecipe('awkward silence'), null);
  assert.equal(selectRecipe('crickets'), null);
  assert.equal(baselineEmotion({ role: 'Deadpan android' }), 'deadpan');
  assert.equal(baselineEmotion({ role: 'Nervous intern' }), 'nervous');
  assert.equal(baselineEmotion({ emotion: 'shy', role: 'Detective' }), 'shy');
  // Every recipe referenced by the mapping tables exists in the sound library.
  const referenced = [
    ...EVENT_RULES.map(r => r.recipe).filter(Boolean), ...Object.values(AMBIENCE_BY_LOCATION),
    ...AMBIENCE_RULES.map(([, r]) => r).filter(Boolean), ...Object.values(MUSIC_BEDS).map(b => b.recipe),
    ...JINGLE_RULES.map(([, r]) => r),
  ];
  for (const id of referenced) assert.ok(getRecipe(id), `missing sound recipe ${id}`);
  assert.equal(selectRecipe('rain light').recipe, 'rain_light');
  assert.equal(selectRecipe('rain light').kind, 'ambience');
});

test('screenplay scene ids with spaces keep their sceneDirections hints and camera hints', () => {
  const project = {
    id: 'cp-raw-ids', title: 'Raw Ids',
    creative: {
      brief: { structured: { genre: 'comedy', durationSeconds: 9 } },
      characters: [{ id: 'ann', name: 'Ann', role: 'Host', emotion: 'warm' }, { id: 'bo', name: 'Bo', role: 'Chef', emotion: 'deadpan' }],
      screenplay: { scenes: [{ id: 'Scene One: Kitchen!', title: 'Kitchen', location: 'kitchen', lines: [
        { speaker: 'ann', text: 'Welcome to the galley!', duration: 3, action: 'A door opens. Footsteps approach.', gesture: 'wave' },
        { speaker: 'bo', text: 'The kettle whistles for no one.', duration: 3, action: 'The kettle whistles.', gesture: 'deadpan' },
        { speaker: 'ann', text: 'That is my cue to leave.', duration: 3, action: 'The door slams shut.' },
      ] }] },
      sceneDirections: { 'Scene One: Kitchen!': {
        backdrop: art('#20140e', '#503222', '#ffb26b'),
        camera: { format: 'comedy', shots: [{ line: 0, shot: 'establishing' }] },
        soundEvents: [{ type: 'kettle whistle', line: 1, offset: 0.5 }],
        props: [{ kind: 'pot', label: 'SOUP', x: 1130, y: 600, scale: 0.8 }],
      } },
      sound: { music: false },
    },
  };
  const { episode: ep, report } = buildEpisode(project);
  assert.doesNotThrow(() => episode(ep));
  assert.equal(report.backdropCount, 1);
  assert.equal(ep.stage.scenes[0].props.some(p => p.label === 'SOUP'), true);
  assert.equal(ep.lines[0].shot, 'wide');
  assert.equal(ep.lines[0].acting.action, 'wave');
  assert.equal(ep.lines[1].acting.action, 'deadpan');
  const recipes = ep.soundCues.map(c => c.recipe);
  assert.ok(recipes.includes('door_open_creak'));
  assert.ok(recipes.includes('footsteps_walk'));
  assert.ok(recipes.includes('kettle_whistle'));
  assert.ok(recipes.includes('door_slam'));
  assert.equal(ep.soundCues.some(c => c.kind === 'music'), false, 'music:false respected');
});

test('optional: one 1280x720 frame renders non-blank (skipped without @napi-rs/canvas)', async (t) => {
  let canvas;
  try { canvas = await import('@napi-rs/canvas'); } catch { t.skip('@napi-rs/canvas is not installed in this checkout'); return; }
  const { frame } = await import('../server/render.mjs');
  const station = { id: 'test', name: 'Test Channel', number: '01', logo: 'T', accent: '#56efdb' };
  const { episode: ep, report } = buildEpisode(mysteryProject());
  // Pick a mid-scene, post-opening beat (after the bumper/lower-third window).
  const t0 = ep.lines.slice(0, 5).reduce((s, l) => s + l.duration, 0) + 1.2;
  assert.ok(t0 < report.duration);
  const png = await frame(ep, station, t0, { preset: '720p' });
  assert.ok(Buffer.isBuffer(png) || png instanceof Uint8Array);
  assert.equal(Buffer.from(png.subarray(0, 8)).toString('hex'), '89504e470d0a1a0a', 'PNG signature');
  assert.ok(png.length > 20000, `frame looks empty (${png.length} bytes)`);
  const img = await canvas.loadImage(png);
  assert.equal(img.width, 1280);
  assert.equal(img.height, 720);
  const c = canvas.createCanvas(1280, 720);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, 1280, 720).data;
  let sum = 0, sum2 = 0, n = 0;
  const colors = new Set();
  for (let y = 0; y < 720; y += 8) for (let x = 0; x < 1280; x += 8) {
    const i = (y * 1280 + x) * 4;
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += l; sum2 += l * l; n++;
    colors.add(`${data[i] >> 3},${data[i + 1] >> 3},${data[i + 2] >> 3}`);
  }
  const mean = sum / n, variance = sum2 / n - mean * mean;
  assert.ok(variance > 80, `frame luma variance too low: ${variance.toFixed(1)}`);
  assert.ok(colors.size > 12, `frame has too few colours: ${colors.size}`);
});

test('blockingForScene keeps actors on stage without overlaps and attaches owner props', () => {
  const actors = [{ id: 'a', name: 'A', role: 'Host' }, { id: 'b', name: 'B', role: 'Librarian' }, { id: 'c', name: 'C', role: 'Guest' }];
  const scene = {
    id: 's2', title: 'Desk', location: 'library', props: [{ kind: 'table' }, { kind: 'cup', owner: 'b' }],
    lines: [{ actorId: 'b', duration: 3 }, { actorId: 'c', duration: 3 }, { actorId: 'a', duration: 3 }],
  };
  const res = blockingForScene(scene, ['a', 'b', 'c'], {
    actors, sceneIndex: 1, sceneCount: 3, location: 'library', nextPresentIds: [], presentIds: ['b'], positions: { b: { x: 500, y: 580, scale: 0.9 } },
  });
  const xs = res.placements.map(p => p.x);
  assert.equal(new Set(res.placements.map(p => p.actorId)).size, 3);
  for (const p of res.placements) {
    if (p.path) {
      const end = p.path.at(-1);
      const onStage = Number.isFinite(end.x) && end.x > 100 && end.x < 1180 && Math.abs(end.x - 640) <= 500;
      const inWing = end.x < 0 || end.x > 1280;
      assert.ok(onStage || inWing, `path should end on a stage mark or off in a wing, got x=${end.x}`);
      assert.ok(p.path[0].at > 0);
      for (let i = 1; i < p.path.length; i++) assert.ok(p.path[i].at > p.path[i - 1].at);
    }
    const mark = p.path ? p.path.find(k => k.x > 100 && k.x < 1180) ?? p.path[0] : p;
    assert.ok(p.y >= 500 && p.y <= 640 && mark.y >= 500 && mark.y <= 640);
  }
  const marks = res.placements.map(p => (p.path ? p.path.find(k => k.x > 100 && k.x < 1180) ?? p.path[0] : p).x).sort((a, b) => a - b);
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i] - marks[i - 1] > 150, 'actors should not stack on their marks');
  // b keeps its previous mark (same location continuity).
  assert.equal(res.placements.find(p => p.actorId === 'b').x, 500);
  const cup = res.props.find(p => p.kind === 'cup');
  assert.equal(cup.ownerId, 'b');
  const table = res.props.find(p => p.kind === 'table');
  assert.ok(table && table.x > 300 && table.x < 980);
  // Newcomer a enters from a wing; c exits after their last beat.
  assert.ok(res.entrances.some(e => e.actorId === 'a'), 'expected entrance for a');
  assert.ok(res.placements.find(p => p.actorId === 'a').path?.length >= 1);
  assert.ok(res.exits.some(e => e.actorId === 'c'), 'expected exit for c');
  // Authored placements win.
  const authored = blockingForScene(scene, ['a', 'b'], { actors, sceneIndex: 0, hints: { placements: { a: { x: 500, y: 560, scale: 0.9 } } } });
  assert.equal(authored.placements.find(p => p.actorId === 'a').x, 500);
  // planCamera (via applyCamera) works standalone on a hand-built stage episode.
  const ep = episode({
    id: 'hand-built', title: 'Hand built', kind: 'comedy', cast: ['A', 'B', 'C'],
    stage: { version: 1, actors: actors.map(a => ({ id: a.id, name: a.name })), scenes: [{ id: 's1', name: 'Set', location: 'studio', placements: [{ actorId: 'a', x: 320, y: 582 }, { actorId: 'b', x: 640, y: 582 }, { actorId: 'c', x: 960, y: 582 }], props: [] }] },
    lines: [0, 1, 2, 0, 1, 2].map(i => ({ speaker: i, actorId: actors[i].id, sceneId: 's1', text: `Line ${i + 1} here.`, duration: 3, shot: 'auto' })),
  });
  const planned = planCamera(ep, { creative: { concept: { genre: 'comedy' } } });
  assert.ok(planned.plan.length === 6);
  assert.doesNotThrow(() => episode(planned.episode));
  assert.ok(Object.keys(planned.diagnostics.shots).filter(k => planned.diagnostics.shots[k] > 0).length >= 2);
});
