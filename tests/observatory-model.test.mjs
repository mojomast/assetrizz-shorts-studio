import test from 'node:test';
import assert from 'node:assert/strict';
import { addEvents, applyEdit, beginEdit, createModel, endEdit, pictureState, replayAt, setLive, viewOf } from '../public/observatory/model.mjs';
import { buildRuns, heldBy, layoutLanes, pacedBy, peakParallel, slowestChain, timeScale } from '../public/observatory/timeline.mjs';
import { chooseCut, indexEpisode, remapPlayhead } from '../public/observatory/playback.mjs';

const at = s => new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + s * 1000).toISOString();
const scene = (id, extra = {}) => ({ sceneId: id, index: 0, title: 'T', location: 'cafe', locked: false, rev: 1, status: 'building', canUndo: false,
  layers: { script: 'done', blocking: 'none', animation: 'none', camera: 'none', sound: 'none', graphics: 'none' },
  lines: [{ lineId: 'a', actorId: 'mara', speaker: 'Mara', text: 'One.', duration: 2 }, { lineId: 'b', actorId: 'jo', speaker: 'Jo', text: 'Two.', duration: 3 }], cues: [], ...extra });
const live = (extra = {}) => ({ productionId: 'p', rev: 1, cursor: 10, status: 'running', progress: 0, episodeRev: 1, concurrency: { running: 0, limit: 4 }, edits: [], cast: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
  tasks: [{ taskId: 'write', role: 'head_writer', dependsOn: [], status: 'completed' }, { taskId: 's1-blocking', role: 'blocking_director', sceneId: 's1', layer: 'blocking', dependsOn: ['write'], status: 'pending' }, { taskId: 's1-camera', role: 'cinematographer', sceneId: 's1', layer: 'camera', dependsOn: ['s1-blocking'], status: 'pending' }],
  scenes: [scene('s1'), scene('s2')], ...extra });
const event = (seq, type, taskId, s, metrics = {}) => ({ seq, type, taskId, ts: at(s), metrics });

test('events move the page between snapshots and an older snapshot cannot move it back', () => {
  const model = createModel(); setLive(model, live());
  addEvents(model, [event(11, 'task.started', 's1-blocking', 1)]);
  assert.equal(model.live.tasks[1].status, 'running'); assert.equal(model.live.scenes[0].layers.blocking, 'working');
  addEvents(model, [event(12, 'task.completed', 's1-blocking', 3), event(13, 'scene.updated', null, 3, { sceneId: 's1', layer: 'blocking', rev: 2 }), event(12, 'task.completed', 's1-blocking', 3)]);
  assert.equal(model.events.length, 3, 'a replayed event is not counted twice');
  setLive(model, live({ cursor: 11 }));
  assert.equal(model.live.scenes[0].layers.blocking, 'done'); assert.equal(model.live.scenes[0].rev, 2);
  setLive(model, live({ rev: 5, cursor: 20 })); setLive(model, live({ rev: 4, cursor: 19 }));
  assert.equal(model.live.rev, 5, 'a response older than your last edit is dropped');
});

test('an edit shows at once, leaves the snapshot alone and rolls back cleanly', () => {
  const model = createModel(); setLive(model, live());
  const id = beginEdit(model, { action: 'edit_line', sceneId: 's1', lineId: 'a', text: 'New.', actorId: 'jo' });
  assert.deepEqual([viewOf(model).scenes[0].lines[0].text, viewOf(model).scenes[0].lines[0].speaker, viewOf(model).scenes[0].lines[0].pending], ['New.', 'Jo', true]);
  assert.equal(model.live.scenes[0].lines[0].text, 'One.');
  endEdit(model, id);
  assert.equal(viewOf(model).scenes[0].lines[0].text, 'One.');
  const [moved] = applyEdit([scene('s1')], { action: 'move_line', sceneId: 's1', lineId: 'a', to: 1 });
  assert.deepEqual(moved.lines.map(l => l.lineId), ['b', 'a']);
  const [added] = applyEdit([scene('s1')], { action: 'add_line', sceneId: 's1', afterLineId: 'a', text: 'Mid.', actorId: 'mara', localId: 'local-1' });
  assert.deepEqual(added.lines.map(l => l.lineId), ['a', 'local-1', 'b']);
});

test('pictures develop from empty to finished and do not regress while a layer is redone', () => {
  assert.equal(pictureState(scene('x', { lines: [] })), 'empty');
  assert.equal(pictureState(scene('x')), 'sketch');
  const layers = { script: 'done', blocking: 'done', animation: 'none', camera: 'none' };
  assert.equal(pictureState(scene('x', { layers })), 'staged');
  assert.equal(pictureState(scene('x', { layers: { ...layers, animation: 'working', camera: 'done' } })), 'staged', 'first take is not on screen yet');
  const model = createModel(); setLive(model, live());
  addEvents(model, ['blocking', 'animation', 'camera'].map((layer, i) => event(20 + i, 'scene.updated', null, i, { sceneId: 's1', layer, rev: 2 + i })));
  setLive(model, live({ cursor: 30, scenes: [scene('s1', { layers: { ...layers, animation: 'working', camera: 'done' } }), scene('s2')] }));
  assert.equal(pictureState(model.live.scenes[0]), 'finished', 'a second take keeps the finished look');
  assert.equal(pictureState(scene('x', { layers: { ...layers, animation: 'stale', camera: 'done' } })), 'finished');
});

test('playhead stays on the same line when the episode changes under it', () => {
  const ep = lines => indexEpisode({ lines: lines.map(([sceneId, lineId, text, duration]) => ({ sceneId, lineId, text, duration })) });
  const before = ep([['s1', 'a', 'One', 2], ['s1', 'b', 'Two', 3], ['s2', 'c', 'Three', 2]]);
  assert.equal(remapPlayhead(before, ep([['s1', 'a', 'One', 5], ['s1', 'x', 'New', 1], ['s1', 'b', 'Two', 3], ['s2', 'c', 'Three', 2]]), 3), 7);
  assert.equal(remapPlayhead(before, ep([['s1', 'a', 'One', 2], ['s1', 'b', 'Two', 1], ['s2', 'c', 'Three', 2]]), 4.5), 2.99, 'clamped inside a shorter line');
  const gone = remapPlayhead(before, ep([['s1', 'a', 'One', 2], ['s2', 'c', 'Three', 2]]), 3);
  assert.ok(gone < 2, 'a deleted line stays in its scene');
});

test('lanes stack parallel work, count reruns and trace what each task waited for', () => {
  const tasks = live().tasks;
  const runs = buildRuns([event(1, 'task.started', 'write', 0), event(2, 'task.completed', 'write', 4), event(3, 'task.started', 's1-blocking', 4), event(4, 'task.completed', 's1-blocking', 6),
    event(5, 'task.started', 's1-camera', 6), event(6, 'task.invalidated', 's1-camera', 7), event(7, 'task.started', 's1-camera', 100), event(8, 'task.completed', 's1-camera', 103)], tasks);
  assert.deepEqual(runs.map(r => [r.taskId, r.attempt, r.outcome]), [['write', 1, 'done'], ['s1-blocking', 1, 'done'], ['s1-camera', 1, 'dropped'], ['s1-camera', 2, 'done']]);
  assert.equal(heldBy(runs[2], runs).taskId, 's1-blocking');
  assert.equal(heldBy(runs[3], runs), null, 'a rerun was started by a change, not by old work');
  assert.deepEqual(slowestChain(runs.slice(0, 3)).map(r => r.taskId), ['write', 's1-blocking', 's1-camera']);
  assert.equal(peakParallel(runs), 1);
  const scale = timeScale(runs, 0);
  assert.equal(scale.breaks.length, 1); assert.equal(scale.breaks[0].ms, 93000); assert.ok(scale.span < 13000, 'an idle gap is folded');
  assert.equal(layoutLanes(runs, 0).find(l => l.id === 'camera').rows, 1);
  const crowded = buildRuns([event(1, 'task.started', 'write', 0), event(2, 'task.completed', 'write', 1), event(3, 'task.started', 's1-camera', 1), event(4, 'task.completed', 's1-camera', 9), event(5, 'task.started', 's1-blocking', 9)], tasks);
  assert.deepEqual([pacedBy(crowded[2], crowded).from.taskId, pacedBy(crowded[2], crowded).reason], ['s1-camera', 'crew'], 'work that was ready but unstaffed is not blamed on its dependency');
  const both = buildRuns([event(1, 'task.started', 's1-blocking', 0), event(2, 'task.started', 's1-camera', 1)], tasks);
  assert.equal(peakParallel(both, Date.parse(at(2))), 2);
});

test('follow mode cuts only to real landings and lets a picture breathe', () => {
  const playable = new Set(['s1', 's2']), landings = [{ sceneId: 's2', at: 9000 }];
  assert.equal(chooseCut({ landings, current: 's1', lastCutAt: 6000, now: 10000, playable }), null);
  assert.equal(chooseCut({ landings, current: 's1', lastCutAt: 6000, now: 11500, playable }), 's2');
  assert.equal(chooseCut({ landings: [], current: 's1', lastCutAt: 0, now: 11500, playable }), null);
  assert.equal(chooseCut({ landings: [{ sceneId: 's9', at: 9000 }], current: 's1', lastCutAt: 6000, now: 11500, playable }), null);
});

test('replay starts from nothing and shows words only after the writer finished', () => {
  const events = [event(1, 'task.started', 'write', 0), { ...event(2, 'task.completed', 'write', 4), role: 'head_writer' }, event(3, 'task.started', 's1-blocking', 4), event(4, 'task.completed', 's1-blocking', 6)];
  const start = replayAt(live(), events, 1), later = replayAt(live(), events, 4);
  assert.deepEqual([start.scenes[0].lines.length, start.scenes[0].status, start.progress], [0, 'empty', 0]);
  assert.equal(later.scenes[0].lines.length, 2); assert.equal(pictureState(later.scenes[0]), 'staged');
});
