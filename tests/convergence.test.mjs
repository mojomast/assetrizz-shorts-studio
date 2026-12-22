import test from 'node:test';
import assert from 'node:assert/strict';
import { episode, seed, transact } from '../lib/network.mjs';
import { repairProject, validateProject, SCHEMA } from '../lib/schema.mjs';
import {
  normalizeSoundCues, normalizeTransitions, editTimeline, copyItems, pasteItems, deleteSelection,
  moveSelection, applyTimeline, trackSlice, restoreTrack, changedTracks, timelineCapabilities, spans,
} from '../lib/tv-timeline.mjs';

function stageEpisode() {
  return episode({
    id: 'conv-test', title: 'Convergence', kind: 'talk', cast: ['Ada', 'Ben'],
    stage: {
      version: 1,
      actors: [{ id: 'ada', name: 'Ada' }, { id: 'ben', name: 'Ben' }],
      scenes: [
        { id: 's1', name: 'One', location: 'studio', lighting: 'day', placements: [{ actorId: 'ada', x: 400, y: 560 }, { actorId: 'ben', x: 800, y: 560 }], props: [] },
        { id: 's2', name: 'Two', location: 'cafe', lighting: 'dusk', placements: [{ actorId: 'ada', x: 500, y: 560 }, { actorId: 'ben', x: 760, y: 560 }], props: [] },
      ],
    },
    lines: [
      { speaker: 0, actorId: 'ada', sceneId: 's1', text: 'First line here.', duration: 3 },
      { speaker: 1, actorId: 'ben', sceneId: 's1', text: 'Second line here.', duration: 3 },
      { speaker: 0, actorId: 'ada', sceneId: 's2', text: 'Third line here.', duration: 3 },
    ],
    soundCues: [{ id: 'amb1', kind: 'ambience', label: 'Room tone', start: 0, duration: 9, gain: 0.6 }],
    transitions: [{ sceneId: 's2', type: 'fade', duration: 0.6 }],
  });
}

test('episode schema accepts sound cues, transitions and parallel dialogue with validation', () => {
  const ep = stageEpisode();
  assert.equal(ep.soundCues.length, 1);
  assert.equal(ep.transitions[0].type, 'fade');
  const parallel = episode({ ...ep, lines: [...ep.lines, { speaker: 1, actorId: 'ben', sceneId: 's2', text: 'Overlapping reply.', duration: 2, parallel: { after: 2, at: 0.5 } }] });
  assert.deepEqual(parallel.lines[3].parallel, { after: 2, at: 0.5 });
  assert.equal(spans(parallel).length, 4);
  assert.throws(() => episode({ ...ep, soundCues: [{ id: 'x', kind: 'sfx', label: 'Bad', start: 0, duration: 1, gain: 9 }] }), /gain/);
  assert.throws(() => episode({ ...ep, transitions: [{ sceneId: 'missing', type: 'fade', duration: 1 }] }), /scene/);
  assert.throws(() => episode({ ...ep, lines: [...ep.lines, { ...ep.lines[0], parallel: { after: 5, at: 0 } }] }), /parallel|overlap/i);
  assert.equal(normalizeSoundCues(undefined), undefined);
  assert.equal(normalizeTransitions(undefined, ep.stage.scenes), undefined);
});

test('timeline edits audio, transitions and parallel lines without mutating the source', () => {
  const ep = stageEpisode();
  const before = JSON.stringify(ep);
  let next = editTimeline(ep, { track: 'audio', type: 'add', value: { kind: 'sfx', label: 'Door', start: 2, duration: 1.5, gain: 0.8 } });
  assert.equal(next.soundCues.length, 2);
  assert.match(next.soundCues[1].id, /^cue/);
  next = editTimeline(next, { track: 'audio', index: 1, type: 'move', value: 4 });
  assert.equal(next.soundCues[1].start, 4);
  next = editTimeline(next, { track: 'audio', index: 1, type: 'gain', value: 0.4 });
  assert.equal(next.soundCues[1].gain, 0.4);
  next = editTimeline(next, { track: 'transitions', type: 'add', value: { sceneId: 's1', type: 'wipe', duration: 0.4 } });
  assert.equal(next.transitions.length, 2);
  next = editTimeline(next, { track: 'transitions', index: 1, type: 'type', value: 'iris' });
  assert.equal(next.transitions[1].type, 'iris');
  next = editTimeline(next, { track: 'lines', type: 'add', value: { speaker: 1, text: 'Overlap now.', duration: 2 } });
  const added = next.lines.length - 1;
  next = editTimeline(next, { track: 'lines', index: added, type: 'parallel', value: { after: 0, at: 0.5 } });
  assert.deepEqual(next.lines[added].parallel, { after: 0, at: 0.5 });
  assert.throws(() => editTimeline(next, { track: 'lines', index: 0, type: 'delete' }), /overlap/i);
  next = editTimeline(next, { track: 'lines', index: added, type: 'parallel', value: null });
  assert.equal(next.lines[added].parallel, undefined);
  assert.equal(JSON.stringify(ep), before);
});

test('selection copy/paste, batch apply and selective track restore work', () => {
  const ep = stageEpisode();
  const clip = copyItems(ep, [{ track: 'audio', index: 0 }, { track: 'markers', index: 0 }].slice(0, 1));
  assert.equal(clip.entries.length, 1);
  const pasted = pasteItems(ep, clip, { at: 5 });
  assert.equal(pasted.soundCues.length, 2);
  assert.equal(pasted.soundCues[1].start, 5);
  assert.notEqual(pasted.soundCues[1].id, pasted.soundCues[0].id);
  const moved = moveSelection(ep, [{ track: 'audio', index: 0 }], 2);
  assert.equal(moved.soundCues[0].start, 2);
  const deleted = deleteSelection(ep, [{ track: 'audio', index: 0 }]);
  assert.equal(deleted.soundCues.length, 0);
  const batch = applyTimeline(ep, [
    { track: 'audio', type: 'add', value: { kind: 'music', label: 'Bed', start: 0, duration: 5, gain: 0.5 } },
    { track: 'markers', type: 'add', value: { time: 1, label: 'Cue' } },
  ]);
  assert.equal(batch.soundCues.length, 2);
  assert.equal(batch.markers.length, 1);
  assert.deepEqual(changedTracks(ep, batch).sort(), ['audio', 'markers']);
  const slice = trackSlice(ep, 'audio');
  assert.equal(slice.length, 1);
  const stripped = restoreTrack(batch, ep, 'audio');
  assert.deepEqual(stripped.soundCues, ep.soundCues);
  assert.equal(stripped.markers.length, 1);
  assert.ok(timelineCapabilities.tracks.includes('audio') && timelineCapabilities.tracks.includes('transitions'));
});

test('Studio schema preserves versioned TV extension and TV path keys through repair', () => {
  const { project } = repairProject({
    schema: SCHEMA, id: 'tv-roundtrip', title: 'TV roundtrip', stage: { width: 1280, height: 720, aspect: '16:9' },
    cast: { ada: { name: 'Ada' } },
    scenes: [{
      id: 's1', name: 'Scene', background: 'studio',
      actors: [{ id: 'a1', cast: 'ada', x: 100, y: 200, tvPath: [{ at: 1, x: 300, y: 200, scale: 1.1 }] }],
      props: [{ id: 'p1', kind: 'cup', x: 10, y: 20, path: [{ at: 0.5, x: 30, y: 20 }], start: 0, end: 4 }],
      beats: [{ id: 'b1', duration: 2, actions: [] }],
    }],
    tv: { version: 1, episodeId: 'ep-1', soundCues: [{ id: 'c1' }], transitions: [{ sceneId: 's1', type: 'fade', duration: 0.5 }] },
  });
  assert.equal(project.tv.version, 1);
  assert.equal(project.tv.episodeId, 'ep-1');
  assert.deepEqual(project.scenes[0].actors[0].tvPath, [{ at: 1, x: 300, y: 200, scale: 1.1 }]);
  assert.deepEqual(project.scenes[0].props[0].path, [{ at: 0.5, x: 30, y: 20 }]);
  assert.equal(validateProject(project).ok, true);
  const { project: bad } = repairProject({ schema: SCHEMA, id: 'bad', title: 'Bad', stage: { width: 1280, height: 720, aspect: '16:9' }, cast: {}, scenes: [{ id: 's', beats: [{ id: 'b', duration: 1, actions: [] }] }], tv: 'nope' });
  assert.equal(bad.tv, undefined);
  assert.equal(validateProject({ ...project, tv: { version: 2 } }).ok, false);
  const network = seed([{ id: 'p', kind: 'news', title: 'P', cast: ['A'], lines: [{ duration: 3, speaker: 0, text: 'Hi' }] }]);
  const saved = transact(network, { revision: network.revision, operations: [{ type: 'episode.save', episode: { ...stageEpisode(), id: 'p2' } }] }, ['edit']);
  assert.equal(saved.episodes.find(e => e.id === 'p2').soundCues.length, 1);
});
