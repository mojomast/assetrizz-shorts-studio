// Scheduling, live assembly and granular edits, at the runner level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { episode as validateEpisode } from '../lib/network.mjs';
import { createLimiter } from '../lib/swarm/limiter.mjs';
import { currentEpisode } from '../lib/swarm/live.mjs';
import { buildEpisodePlan, criticalChain, rankReady } from '../lib/swarm/plan.mjs';
import { createSwarmRunner } from '../lib/swarm/runner.mjs';
import { mergeModelLines, mergeRevision, revertLines } from '../lib/swarm/scene-doc.mjs';
import { createFixtureProvider, fixturePayload } from '../lib/swarm/specialists.mjs';

const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five scenes before the ferry leaves.';
const LAYERS = ['script', 'blocking', 'animation', 'camera', 'sound', 'graphics'];

/** A provider whose calls wait until the test lets them go. */
function gatedProvider({ hold = () => false, reply = null } = {}) {
  const waiting = [];
  const calls = [];
  return {
    kind: 'mock', live: false, calls, waiting,
    release(match = () => true) {
      const go = waiting.filter(match);
      for (const item of go) { waiting.splice(waiting.indexOf(item), 1); item.go(); }
      return go.length;
    },
    async complete(request) {
      calls.push({ taskId: request.taskId, role: request.role, mode: request.inputs?.mode });
      if (hold(request)) await new Promise(go => waiting.push({ taskId: request.taskId, role: request.role, go }));
      const payload = reply?.(request) || fixturePayload(request.role, request);
      return { json: payload, text: JSON.stringify(payload), usage: { inputTokens: 1, outputTokens: 1 } };
    },
  };
}
const runnerWith = (provider, extra = {}) => createSwarmRunner({ swarmEnabled: true, concurrency: 6, delayMs: 0, provider, ...extra });
const until = async (check, label = 'condition') => {
  for (let i = 0; i < 1000; i++) { const value = check(); if (value) return value; await new Promise(r => setTimeout(r, 5)); }
  throw new Error(`timed out waiting for ${label}`);
};
async function finished(extra = {}, provider = createFixtureProvider({ delayMs: 0 })) {
  const runner = runnerWith(provider, extra);
  await runner.startProduction(BRIEF, { productionId: 'p1', profile: extra.profile || { name: 'fast' } });
  return { runner, production: runner.production('p1'), live: () => runner.live('p1'), scene: n => runner.live('p1').scenes[n - 1] };
}
const checkCut = cut => { validateEpisode(structuredClone(cut.episode)); return cut; };

test('a scene is finished while another is still being written', async () => {
  const provider = gatedProvider({ hold: r => r.taskId === 'scene-05-script' });
  const runner = runnerWith(provider);
  runner.startProduction(BRIEF, { productionId: 'p1' });
  await until(() => runner.live('p1')?.scenes[0].status === 'approved', 'scene 1 approval');
  const live = runner.live('p1');
  assert.equal(live.scenes[4].status, 'building');
  assert.equal(live.scenes[4].lines.length, 0);
  assert.equal(live.status, 'running');
  const cut = checkCut(runner.episode('p1'));
  assert.ok(!cut.sceneRevs['scene-05'] && cut.sceneRevs['scene-01'] > 0);
  provider.release();
  await runner.waitForIdle('p1');
  assert.equal(runner.live('p1').status, 'completed');
  assert.equal(checkCut(runner.episode('p1')).episode.stage.scenes.length, 5);
});

test('every cut on the way is playable, and revisions only go up', async () => {
  const runner = runnerWith(createFixtureProvider({ delayMs: 3 }));
  runner.startProduction(BRIEF, { productionId: 'p1' });
  assert.equal(runner.episode('p1'), null);
  let last = 0;
  let cuts = 0;
  while (runner.isBusy('p1')) {
    const cut = runner.episode('p1');
    if (cut) { checkCut(cut); assert.ok(cut.rev >= last); if (cut.rev > last) cuts += 1; last = cut.rev; }
    await new Promise(r => setTimeout(r, 2));
  }
  assert.ok(cuts >= 5, `saw ${cuts} different cuts`);
  const one = checkCut(runner.episode('p1', 'scene-03'));
  assert.deepEqual(Object.keys(one.sceneRevs), ['scene-03']);
  assert.ok(one.episode.lines.every(line => line.sceneId === 'scene-03' && line.lineId));
});

test('a layer the renderer cannot use never breaks the cut', async () => {
  const { runner, production } = await finished();
  production.scenes['scene-02'].blocking = { positions: [{ characterId: 'mara', x: 1e9, y: 'nope', scale: 9999 }] };
  production.episodeRev += 1;
  const cut = checkCut(runner.episode('p1'));
  assert.equal(cut.episode.stage.scenes.length, 5);
  const good = cut;
  production.bible.approvedScreenplay.scenes.forEach(scene => { scene.lines = scene.lines.map(() => ({ get text() { throw new Error('broken'); } })); });
  production.episodeRev += 1;
  assert.equal(currentEpisode(production), good, 'the last good cut stays up');
});

test('ready work is ranked by the longest path left, with a boost for a chosen scene', () => {
  const plan = buildEpisodePlan(BRIEF, { name: 'fast' });
  const by = id => plan.tasks.find(t => t.taskId === id);
  const production = { tasks: plan.tasks, metrics: { firstSceneAt: 1 }, priorityScenes: [] };
  for (const id of ['brief-lock', 'showrunner-plan', 'write-screenplay', 'cast-approved']) by(id).status = 'completed';
  const ready = ['sound-palette', 'scene-04-script', 'scene-02-script', 'sets-plan'].map(by);
  const order = () => rankReady(ready, production).map(t => t.taskId);
  assert.deepEqual(order().slice(0, 2), ['scene-02-script', 'scene-04-script']);
  production.priorityScenes = ['scene-04'];
  assert.equal(order()[0], 'scene-04-script');
  const { chain } = criticalChain(plan.tasks);
  assert.ok(chain.has('assemble-episode') && chain.has('final-technical'));
  assert.ok(!chain.has('sound-palette'));
});

test('a scene waits only for the props it uses, and look and sound never hold it back', async () => {
  const brief = 'A five-minute comedy where Mara and Jo guard a lantern and a clipboard.';
  const provider = gatedProvider({ hold: r => ['art-style', 'sound-palette', 'sets-plan', 'asset-clipboard'].includes(r.taskId) });
  const runner = runnerWith(provider, { concurrency: 12 });
  runner.startProduction(brief, { productionId: 'p1' });
  await until(() => runner.live('p1')?.scenes[0].status === 'approved');
  const task = id => runner.production('p1').tasks.find(t => t.taskId === id);
  assert.ok(task('scene-01-preview').dependsOn.includes('asset-lantern'));
  assert.ok(!task('scene-01-preview').dependsOn.includes('asset-clipboard'));
  assert.equal(task('asset-clipboard').status, 'running');
  assert.equal(runner.live('p1').status, 'running');
  provider.release();
  await runner.waitForIdle('p1');
  assert.equal(runner.live('p1').status, 'completed');
});

test('the limiter halves on a rate limit, waits, and climbs back after success', () => {
  let clock = 1000;
  const limiter = createLimiter({ limit: 8, max: 8, now: () => clock });
  limiter.throttled({ baseMs: 100 });
  limiter.throttled({ baseMs: 100 });
  assert.equal(limiter.limit, 4, 'one burst counts once');
  assert.ok(limiter.cooldownMs > 0);
  limiter.throttled({ retryAfterMs: 700, baseMs: 100 });
  assert.equal(limiter.cooldownMs, 700);
  clock += 1000;
  limiter.throttled({ baseMs: 1 });
  assert.equal(limiter.limit, 2);
  clock += 1000;
  for (let i = 0; i < 12; i++) limiter.success();
  assert.equal(limiter.limit, 3, 'past the level that worked it probes slowly');
  limiter.throttled({ baseMs: 1 });
  assert.equal(limiter.limit, 2, 'a failed probe costs one step');
  clock += 1000;
  for (let i = 0; i < 400; i++) limiter.success();
  assert.equal(limiter.limit, 8, 'and it still gets back to the ceiling');
  limiter.set(3);
  assert.deepEqual([limiter.limit, limiter.max], [3, 3]);
});

test('a task waiting to retry gives its slot away', async () => {
  let failures = 0;
  const provider = createFixtureProvider({ delayMs: 1 });
  const inner = provider.complete;
  provider.complete = request => {
    if (request.taskId === 'cast-approved' && failures++ < 1) throw new Error('dropped connection');
    return inner(request);
  };
  const runner = createSwarmRunner({ swarmEnabled: true, concurrency: 1, delayMs: 1, provider });
  await runner.startProduction(BRIEF, { productionId: 'p1' });
  const production = runner.production('p1');
  assert.equal(production.status, 'completed');
  assert.equal(production.modelUsage.retries, 1);
  const events = runner.journal.all();
  const from = events.findIndex(e => e.type === 'task.retrying' && e.taskId === 'cast-approved');
  const again = events.findIndex((e, i) => i > from && e.type === 'task.started' && e.taskId === 'cast-approved');
  assert.ok(events.slice(from, again).some(e => e.type === 'task.started'), 'other work ran while it waited');
});

test('exact edits change the words at once and call no model', async () => {
  const provider = gatedProvider();
  const { runner, production, scene } = await finished({}, provider);
  const before = provider.calls.length;
  const [first, second] = scene(2).lines;
  const { edit } = runner.edit('p1', { action: 'edit_line', sceneId: 'scene-02', lineId: first.lineId, text: 'Exactly  these words, please.', duration: 4 });
  assert.equal(scene(2).lines[0].text, 'Exactly these words, please.');
  assert.equal(scene(2).lines[0].duration, 4);
  assert.ok(runner.episode('p1').episode.lines.some(line => line.text === 'Exactly these words, please.'));
  assert.ok(edit.affectedTasks.every(id => /^scene-02-(preview|tech-review|approved)$|^assemble-episode$|^final-technical$/.test(id)), edit.affectedTasks.join());
  runner.edit('p1', { action: 'edit_line', sceneId: 'scene-02', lineId: second.lineId, actorId: 'pim' });
  runner.edit('p1', { action: 'move_line', sceneId: 'scene-02', lineId: first.lineId, to: 2 });
  runner.edit('p1', { action: 'delete_line', sceneId: 'scene-02', lineId: scene(2).lines[4].lineId });
  await runner.waitForIdle('p1');
  assert.equal(provider.calls.length, before, 'no model call was made');
  assert.equal(scene(2).lines[2].lineId, first.lineId);
  assert.equal(scene(2).lines.find(l => l.lineId === second.lineId).speaker, 'Pim');
  assert.equal(production.status, 'completed');
  assert.ok(production.episode.lines.some(line => line.text === 'Exactly these words, please.'));
  assert.equal(production.edits.every(e => e.status === 'done'), true);
});

test('adding a line keeps every other shot on its line and only restages that scene', async () => {
  const provider = gatedProvider();
  const { runner, production, scene } = await finished({}, provider);
  provider.calls.length = 0;
  const shots = Object.fromEntries(production.scenes['scene-01'].cameraPlan.shots.map(s => [s.lineId, s.zoom]));
  const anchor = scene(1).lines[1].lineId;
  runner.edit('p1', { action: 'add_line', sceneId: 'scene-01', afterLineId: anchor, text: 'Wait. Who is holding the box?', actorId: 'jo' });
  assert.equal(scene(1).lines[2].text, 'Wait. Who is holding the box?');
  assert.equal(scene(1).layers.camera, 'stale');
  for (const shot of production.scenes['scene-01'].cameraPlan.shots) assert.equal(shot.zoom, shots[shot.lineId]);
  await runner.waitForIdle('p1');
  assert.deepEqual(provider.calls.map(c => c.taskId).sort(), ['scene-01-animation', 'scene-01-camera', 'scene-01-visual-review']);
  assert.ok(production.scenes['scene-01'].cameraPlan.shots.some(s => s.lineId === scene(1).lines[2].lineId));
});

test('redo and notes rerun one layer and what is built on it, and undo puts it back', async () => {
  const provider = gatedProvider();
  const { runner, production, scene } = await finished({}, provider);
  for (const [command, expected] of [
    [{ action: 'redo_layer', layer: 'sound' }, ['scene-03-sound']],
    [{ action: 'note_scene', instruction: 'Hold the camera wide' }, ['scene-03-camera', 'scene-03-visual-review']],
    [{ action: 'redo_layer', layer: 'blocking' }, ['scene-03-animation', 'scene-03-blocking', 'scene-03-camera', 'scene-03-visual-review']],
  ]) {
    provider.calls.length = 0;
    const sound = JSON.stringify(production.scenes['scene-03'].soundCues);
    runner.edit('p1', { sceneId: 'scene-03', ...command });
    await runner.waitForIdle('p1');
    assert.deepEqual(provider.calls.map(c => c.taskId).sort(), expected, JSON.stringify(command));
    if (command.layer === 'sound') {
      assert.notEqual(JSON.stringify(production.scenes['scene-03'].soundCues), sound);
      provider.calls.length = 0;
      runner.edit('p1', { action: 'undo', sceneId: 'scene-03' });
      await runner.waitForIdle('p1');
      assert.equal(JSON.stringify(production.scenes['scene-03'].soundCues), sound);
      assert.equal(provider.calls.length, 0, 'undo needs no model');
    }
  }
  assert.equal(scene(3).status, 'approved');
});

test('a script redo keeps the lines a person wrote', async () => {
  const { runner, scene } = await finished();
  const mine = scene(1).lines[1].lineId;
  runner.edit('p1', { action: 'edit_line', sceneId: 'scene-01', lineId: mine, text: 'My words stay.' });
  const other = scene(1).lines[2].speaker;
  runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-01', layer: 'script' });
  await runner.waitForIdle('p1');
  assert.equal(scene(1).lines.find(l => l.lineId === mine).text, 'My words stay.');
  assert.notEqual(scene(1).lines[2].speaker, other, 'the rest was written again');
  assert.equal(scene(1).status, 'approved');
});

test('a person editing a line beats a model rewriting it', async () => {
  const provider = gatedProvider({ hold: r => r.inputs?.mode === 'rewrite-line' });
  const { runner, production, scene } = await finished({}, provider);
  const [one, two] = scene(4).lines;
  const { edit: lost } = runner.edit('p1', { action: 'rewrite_line', sceneId: 'scene-04', lineId: one.lineId, instruction: 'shorter' });
  const { edit: kept } = runner.edit('p1', { action: 'rewrite_line', sceneId: 'scene-04', lineId: two.lineId, instruction: 'make it a question' });
  await until(() => provider.waiting.length === 2, 'both rewrites in the air');
  assert.equal(scene(4).layers.script, 'working');
  runner.edit('p1', { action: 'edit_line', sceneId: 'scene-04', lineId: one.lineId, text: 'I got here first.' });
  provider.release();
  await runner.waitForIdle('p1');
  assert.equal(scene(4).lines[0].text, 'I got here first.');
  assert.match(scene(4).lines[1].text, /\?$/);
  const edits = Object.fromEntries(production.edits.map(e => [e.editId, e]));
  assert.equal(edits[lost.editId].status, 'failed');
  assert.match(edits[lost.editId].error, /newer text was kept/);
  assert.equal(edits[kept.editId].status, 'done');
  assert.equal(production.status, 'completed');
});

test('work in flight for an old version is dropped and the slot is free at once', async () => {
  const provider = gatedProvider({ hold: r => r.taskId === 'scene-01-camera' });
  const runner = runnerWith(provider);
  runner.startProduction(BRIEF, { productionId: 'p1' });
  await until(() => provider.waiting.length === 1);
  runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-01', layer: 'camera' });
  await until(() => provider.waiting.length === 2, 'the second run to start while the first hangs');
  const stale = provider.waiting[0];
  provider.release(item => item === stale);
  await new Promise(r => setTimeout(r, 20));
  assert.equal(runner.live('p1').scenes[0].layers.camera, 'working', 'the late answer was not used');
  assert.equal(runner.production('p1').metrics.discardedRuns, 1);
  provider.release();
  await runner.waitForIdle('p1');
  const camera = runner.production('p1').tasks.find(t => t.taskId === 'scene-01-camera');
  assert.equal(camera.status, 'completed');
  assert.ok(runner.journal.all().some(e => e.type === 'artifact.rejected' && e.taskId === 'scene-01-camera'));
});

test('layer and scene locks hold against models and people until unlocked', async () => {
  const { runner, production, scene } = await finished();
  const camera = JSON.stringify(production.scenes['scene-02'].cameraPlan);
  runner.edit('p1', { action: 'lock_layer', sceneId: 'scene-02', layer: 'camera' });
  assert.equal(scene(2).layers.camera, 'locked');
  assert.throws(() => runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-02', layer: 'camera' }), { status: 409 });
  runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-02', layer: 'blocking' });
  await runner.waitForIdle('p1');
  assert.equal(JSON.stringify(production.scenes['scene-02'].cameraPlan), camera);
  runner.edit('p1', { action: 'lock_scene', sceneId: 'scene-02' });
  assert.ok(LAYERS.every(layer => scene(2).layers[layer] === 'locked') && scene(2).locked);
  for (const command of [{ action: 'edit_line', lineId: scene(2).lines[0].lineId, text: 'No.' }, { action: 'undo' }, { action: 'set_cue', cue: { type: 'ticker', start: 0, duration: 2, title: 'A' } }]) {
    assert.throws(() => runner.edit('p1', { sceneId: 'scene-02', ...command }), { status: 409 });
  }
  runner.edit('p1', { action: 'unlock_scene', sceneId: 'scene-02' });
  assert.equal(scene(2).locked, false);
  assert.equal(scene(2).layers.camera, 'locked', 'a layer lock is separate');
});

test('locking a half-built scene lets the rest finish, and unlocking catches up', async () => {
  const provider = gatedProvider({ hold: r => r.taskId === 'scene-02-camera' });
  const runner = runnerWith(provider);
  runner.startProduction(BRIEF, { productionId: 'p1' });
  await until(() => provider.waiting.length === 1);
  runner.edit('p1', { action: 'lock_scene', sceneId: 'scene-02' });
  await runner.waitForIdle('p1');
  assert.equal(runner.live('p1').status, 'completed');
  assert.equal(runner.production('p1').scenes['scene-02'].cameraPlan, undefined);
  runner.edit('p1', { action: 'unlock_scene', sceneId: 'scene-02' });
  await until(() => provider.waiting.length === 2);
  provider.release();
  await runner.waitForIdle('p1');
  assert.equal(runner.live('p1').scenes[1].layers.camera, 'done');
});

test('overlays a person places or removes survive a graphics redo', async () => {
  const { runner, scene } = await finished();
  const old = scene(2).cues;
  runner.edit('p1', { action: 'remove_cue', sceneId: 'scene-02', cueIndex: 0 });
  runner.edit('p1', { action: 'set_cue', sceneId: 'scene-02', cue: { type: 'lower-third', start: 1, duration: 3, title: 'Mine', detail: 'By hand' } });
  runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-02', layer: 'graphics' });
  await runner.waitForIdle('p1');
  assert.ok(scene(2).cues.some(cue => cue.title === 'Mine'));
  assert.ok(!scene(2).cues.some(cue => cue.type === old[0].type && cue.title === old[0].title));
  const cut = runner.episode('p1').episode;
  const offset = cut.lines.filter(l => l.sceneId === 'scene-01').reduce((s, l) => s + l.duration, 0);
  assert.ok(Math.abs(cut.cues.find(cue => cue.title === 'Mine').start - offset - 1) < 0.02, 'scene time became episode time');
});

test('undo steps back through edits without losing later ones', async () => {
  const { runner, scene } = await finished();
  const original = scene(1).lines.map(l => l.text);
  runner.edit('p1', { action: 'edit_line', sceneId: 'scene-01', lineId: scene(1).lines[0].lineId, text: 'First change.' });
  runner.edit('p1', { action: 'delete_line', sceneId: 'scene-01', lineId: scene(1).lines[3].lineId });
  runner.edit('p1', { action: 'undo', sceneId: 'scene-01' });
  assert.deepEqual(scene(1).lines.map(l => l.text), ['First change.', ...original.slice(1)]);
  runner.edit('p1', { action: 'undo', sceneId: 'scene-01' });
  assert.deepEqual(scene(1).lines.map(l => l.text), original);
  assert.equal(scene(1).canUndo, false);
  assert.throws(() => runner.edit('p1', { action: 'undo', sceneId: 'scene-01' }), { status: 400 });
  await runner.waitForIdle('p1');
});

test('a review finding reopens only the scene it changes and never a human line', async () => {
  const fixed = 'Mara hides the lantern under her coat and lies about it.';
  const provider = gatedProvider({
    hold: r => r.inputs?.mode === 'revise',
    reply(request) {
      if (request.role === 'script_editor') {
        const { scenes } = request.screenplay;
        return { reviewFindings: [2, 3].map(n => ({
          findingId: `f${n}`, artifactRef: { sceneId: `scene-0${n}`, turnId: scenes[n - 1].lines[0].turnId }, severity: 'major', confidence: 0.9,
          problem: 'The scene opens without anyone wanting anything.', audienceImpact: 'The viewer has nothing to follow.', proposedCorrection: 'Give the first line a want.',
        })), pacingNotes: '' };
      }
      if (request.inputs?.mode === 'revise') {
        const scenes = structuredClone(request.screenplay.scenes.slice(1, 3));
        for (const scene of scenes) scene.lines[0].text = fixed;
        return { screenplay: { scenes } };
      }
      return null;
    },
  });
  const runner = runnerWith(provider);
  runner.startProduction(BRIEF, { productionId: 'p1' });
  await until(() => provider.waiting.length === 1, 'the revision to be in the air');
  await until(() => runner.live('p1').scenes.every(s => s.status === 'approved'), 'scenes to finish beside the review');
  assert.equal(runner.live('p1').status, 'running', 'the episode waits for the review');
  runner.edit('p1', { action: 'edit_line', sceneId: 'scene-03', lineId: runner.live('p1').scenes[2].lines[0].lineId, text: 'A person wrote this.' });
  provider.calls.length = 0;
  provider.release();
  await runner.waitForIdle('p1');
  const live = runner.live('p1');
  assert.equal(live.status, 'completed');
  assert.equal(live.scenes[1].lines[0].text, fixed);
  assert.equal(live.scenes[2].lines[0].text, 'A person wrote this.');
  assert.deepEqual(runner.production('p1').writersRoom.revisions[0].scenes, ['scene-02']);
  assert.ok(!provider.calls.some(c => /camera|blocking|animation/.test(c.taskId)), 'a wording fix restages nothing');
});

test('the plan follows the outline when a writer returns fewer or more scenes', async () => {
  for (const count of [2, 7]) {
    const provider = gatedProvider({
      reply: request => (request.inputs?.mode === 'outline' ? { screenplay: { scenes: Array.from({ length: count }, (_, i) => ({ id: `s${i + 1}`, title: `Part ${i + 1}`, location: 'cafe', props: ['lantern'] })) } } : null),
    });
    const { runner, production, live } = await finished({}, provider);
    assert.equal(production.status, 'completed');
    assert.equal(live().scenes.length, count);
    assert.ok(live().scenes.every(scene => scene.status === 'approved' && scene.lines.length));
    checkCut(runner.episode('p1'));
  }
});

test('one failing change leaves the finished production as it was', async () => {
  let broken = false;
  const provider = gatedProvider({ reply: request => { if (broken && request.taskId.endsWith('-camera')) throw Object.assign(new Error('no'), { retryable: false }); return null; } });
  const { runner, production, scene } = await finished({}, provider);
  const camera = JSON.stringify(production.scenes['scene-01'].cameraPlan);
  broken = true;
  const { edit } = runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-01', layer: 'camera' });
  await runner.waitForIdle('p1');
  assert.equal(production.status, 'completed');
  assert.equal(JSON.stringify(production.scenes['scene-01'].cameraPlan), camera);
  assert.equal(scene(1).layers.camera, 'done');
  assert.equal(production.edits.find(e => e.editId === edit.editId).status, 'failed');
});

test('live models: transient errors are retried, batched scenes keep calls few, all crafts land', async () => {
  let limited = 0;
  const calls = [];
  const provider = {
    kind: 'model', live: true, model: 'test-model',
    async complete(request) {
      calls.push(request.taskId || request.task);
      if (request.role === 'casting_director' && !limited++) throw new Error('Provider HTTP 429: slow down');
      if (request.task === 'script.review') return { json: { reviewFindings: [] } };
      const payload = request.role === 'script_editor' ? { reviewFindings: [], pacingNotes: 'It holds.' } : fixturePayload(request.role, request);
      return { json: payload, text: JSON.stringify(payload), model: 'test-model', usage: { inputTokens: 10, outputTokens: 10 } };
    },
  };
  const runner = createSwarmRunner({ swarmEnabled: true, concurrency: 6, provider, retryBaseMs: 10 });
  await runner.startProduction(BRIEF, { productionId: 'p1', profile: { name: 'balanced', dag: 'coalesced' } });
  const live = runner.live('p1');
  assert.equal(live.status, 'completed');
  assert.deepEqual(live.provider, { kind: 'live', model: 'test-model', fallbackReason: null });
  assert.equal(live.usage.requests, calls.length - 1);
  assert.ok(calls.length <= 24, `${calls.length} calls`);
  assert.ok(live.scenes.every(s => LAYERS.every(layer => s.layers[layer] === 'done')));
  calls.length = 0;
  runner.edit('p1', { action: 'redo_layer', sceneId: 'scene-02', layer: 'camera' });
  await runner.waitForIdle('p1');
  assert.deepEqual(calls, ['scene-02-camera'], 'a batched scene can still redo one layer');
});

test('saves are batched while work runs and complete when it stops', async () => {
  let saves = 0;
  let last = null;
  const store = { save(p) { saves += 1; last = JSON.stringify(p); }, load: () => null, list: () => [] };
  const { production } = await finished({ store });
  assert.ok(saves < 25, `${saves} saves for ${production.tasks.length} tasks`);
  assert.equal(JSON.parse(last).status, 'completed');
  assert.ok(JSON.parse(last).tasks.every(t => t.status === 'completed'));
});

test('line merges: model text never replaces human text', () => {
  const L = (turnId, text, extra = {}) => ({ turnId, speaker: 'a', text, ...extra });
  const now = [L('1', 'one'), L('2', 'mine', { human: true }), L('9', 'added', { human: true })];
  assert.deepEqual(mergeModelLines(now, [L('1', 'new one'), L('2', 'new two'), L('3', 'three')]).map(l => l.text), ['new one', 'mine', 'added', 'three']);
  const before = [L('1', 'one'), L('2', 'two'), L('3', 'three')];
  const revised = [L('1', 'ONE'), L('2', 'TWO'), L('2b', 'extra'), L('3', 'three')];
  assert.deepEqual(mergeRevision([L('1', 'one'), L('2', 'mine', { human: true })], before, revised).map(l => l.text), ['ONE', 'mine', 'extra'], 'a deleted line stays deleted');
  assert.deepEqual(revertLines([L('1', 'later'), L('2', 'b')], [L('1', 'one'), L('2', 'two')], [L('1', 'one'), L('2', 'b')]).map(l => l.text), ['later', 'two']);
});
