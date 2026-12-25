// The live swarm contract over real HTTP and SSE, against the real server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episode as validateEpisode } from '../lib/network.mjs';

const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five scenes before the ferry leaves.';

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}
async function startServer(t, { dir = mkdtempSync(join(tmpdir(), 'swarm-live-')), env = {} } = {}) {
  const port = await freePort();
  let errors = '';
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: tmpdir(), DATA_DIR: dir, HOSTS: '127.0.0.1', PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-3000); });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', chunk => { if (String(chunk).includes(`listening on 127.0.0.1:${port}`)) resolve(); });
    child.once('exit', code => reject(new Error(`server exited ${code}: ${errors}`)));
  });
  const stop = async (signal = 'SIGTERM') => {
    if (child.exitCode !== null || child.signalCode) return;
    const gone = once(child, 'exit');
    child.kill(signal);
    await gone;
  };
  t.after(async () => { await stop(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
  const base = `http://127.0.0.1:${port}/api/swarm/productions`;
  const call = async (path, body) => {
    const res = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    return { status: res.status, body: await res.json() };
  };
  return {
    dir, base, stop, call,
    async start(options = {}) {
      const res = await call('', { brief: BRIEF, delayMs: 5, ...options });
      assert.equal(res.status, 201, JSON.stringify(res.body));
      return res.body.production.productionId;
    },
    live: async id => (await call(`/${id}/live`)).body.live,
    control: (id, body) => call(`/${id}/control`, body),
    async until(id, check, label = 'state') {
      for (let i = 0; i < 1500; i++) {
        const live = (await call(`/${id}/live`)).body.live;
        if (check(live)) return live;
        await new Promise(r => setTimeout(r, 15));
      }
      throw new Error(`timed out waiting for ${label}`);
    },
  };
}
const completed = live => live.status === 'completed';

async function listen(url, until, timeoutMs = 20000) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  const events = [];
  try {
    const res = await fetch(url, { signal: stop.signal });
    let buffer = '';
    for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
      buffer += chunk;
      const parts = buffer.split('\n\n');
      buffer = parts.pop();
      for (const part of parts) {
        const data = /^data: (.*)$/m.exec(part)?.[1];
        if (data) events.push(JSON.parse(data));
      }
      if (until(events)) break;
    }
  } catch (error) { if (error.name !== 'AbortError') throw error; } finally { clearTimeout(timer); stop.abort(); }
  return events;
}

const shape = (value, keys, label) => { for (const key of keys) assert.ok(Object.hasOwn(value, key), `${label} is missing ${key}`); };

test('reads: the live snapshot, the playable episode and the event stream follow the contract', { timeout: 60000 }, async t => {
  const server = await startServer(t);
  const id = await server.start({ delayMs: 40, concurrency: 5 });
  const early = await server.call(`/${id}/episode`);
  assert.deepEqual([early.status, early.body.error], [404, 'not_ready']);
  const listening = listen(`${server.base}/${id}/events?cursor=0`, events => events.some(e => e.type === 'production.completed'));

  const live = await server.until(id, l => l.episodeReady && l.status === 'running', 'a first cut');
  shape(live, ['productionId', 'title', 'brief', 'status', 'rev', 'cursor', 'provider', 'progress', 'elapsedMs', 'etaMs', 'concurrency', 'usage', 'episodeRev', 'episodeReady', 'tasks', 'scenes', 'cast', 'assets', 'findings', 'edits'], 'live');
  assert.deepEqual(live.provider, { kind: 'demo', model: null, fallbackReason: null });
  assert.deepEqual(live.usage, { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 });
  assert.equal(live.concurrency.limit, 5);
  for (const task of live.tasks) shape(task, ['taskId', 'role', 'department', 'title', 'sceneId', 'layer', 'status', 'attempts', 'dependsOn', 'critical', 'startedAt', 'endedAt', 'durationMs', 'excerpt', 'error'], 'task');
  assert.ok(live.tasks.some(task => task.critical) && live.tasks.some(task => task.excerpt));
  for (const scene of live.scenes) {
    shape(scene, ['sceneId', 'index', 'title', 'location', 'locked', 'rev', 'durationSeconds', 'status', 'canUndo', 'layers', 'lines', 'cues'], 'scene');
    assert.deepEqual(Object.keys(scene.layers), ['script', 'blocking', 'animation', 'camera', 'sound', 'graphics']);
    for (const line of scene.lines) shape(line, ['lineId', 'actorId', 'speaker', 'text', 'duration', 'silent'], 'line');
  }
  const partial = await server.call(`/${id}/episode`);
  assert.equal(partial.status, 200);
  shape(partial.body, ['rev', 'episode', 'station', 'sceneRevs'], 'episode');
  validateEpisode(structuredClone(partial.body.episode));

  const events = await listening;
  assert.ok(events.every((e, i) => !i || e.seq > events[i - 1].seq));
  const scene = events.find(e => e.type === 'scene.updated');
  shape(scene.metrics, ['sceneId', 'layer', 'rev'], 'scene.updated');
  assert.ok(Number.isInteger(events.find(e => e.type === 'episode.updated').metrics.rev));
  const done = await server.live(id);
  assert.equal(done.progress, 1);
  assert.equal(done.cursor, events.at(-1).seq);
  assert.ok(new Set(done.scenes.map(s => s.location)).size >= 4, 'scenes play in different places');
  const one = await server.call(`/${id}/episode?scene=scene-02`);
  assert.deepEqual(Object.keys(one.body.sceneRevs), ['scene-02']);
  assert.equal(one.body.episode.stage.scenes.length, 1);
  assert.equal((await server.call('/prod-nope/live')).status, 404);
  assert.equal((await server.call('')).body.productions.length, 1);
});

test('watch pace: varied, visible work with progress, and scripted work is never called live', { timeout: 60000 }, async t => {
  const server = await startServer(t, { env: { TV_SWARM_FIXTURE: '1' } });
  const id = await server.start({ delayMs: undefined, pace: 'watch', paceScale: 0.06, live: true });
  const events = await listen(`${server.base}/${id}/events`, list => list.some(e => e.type === 'production.completed'));
  const live = await server.live(id);
  assert.equal(live.provider.kind, 'demo');
  assert.match(live.provider.fallbackReason, /no live model was used/);
  const durations = live.tasks.filter(task => task.durationMs > 0).map(task => task.durationMs);
  assert.ok(Math.max(...durations) > 3 * Math.min(...durations));
  const spans = live.tasks.map(task => [Date.parse(task.startedAt), Date.parse(task.endedAt)]);
  assert.ok(Math.max(...spans.map(([at]) => spans.filter(([a, b]) => a <= at && b > at).length)) >= 4, 'work overlaps');
  void events;
  const unavailable = await startServer(t);
  const other = await unavailable.start({ live: true });
  const fallen = await unavailable.live(other);
  assert.equal(fallen.provider.kind, 'demo');
  assert.ok(fallen.provider.fallbackReason.length > 20);
});

test('every edit works while the floor is busy, answers at once and pauses nothing', { timeout: 90000 }, async t => {
  const server = await startServer(t);
  const id = await server.start({ delayMs: 220, concurrency: 3 });
  const live = await server.until(id, l => l.scenes[0].lines.length > 3 && l.status === 'running', 'scene 1 lines');
  const [a, b, c] = live.scenes[0].lines;
  const running = live.tasks.filter(task => task.status === 'running' && task.sceneId !== 'scene-01').map(task => task.taskId);
  const act = async (body, scene = 'scene-01') => {
    const at = Date.now();
    const res = await server.control(id, { sceneId: scene, ...body });
    assert.equal(res.status, 200, `${body.action}: ${JSON.stringify(res.body).slice(0, 300)}`);
    assert.ok(Date.now() - at < 700, `${body.action} took ${Date.now() - at} ms`);
    shape(res.body, ['live', 'edit', 'production'], body.action);
    assert.match(res.body.edit.editId, /^edit-/);
    assert.ok(Array.isArray(res.body.edit.affectedTasks));
    assert.equal(res.body.live.edits.at(-1).action, body.action);
    return res.body.live.scenes.find(s => s.sceneId === scene);
  };
  assert.equal((await act({ action: 'edit_line', lineId: a.lineId, text: 'Said exactly like this.' })).lines[0].text, 'Said exactly like this.');
  assert.equal((await act({ action: 'add_line', afterLineId: a.lineId, text: 'And then this.', actorId: 'pim' })).lines[1].actorId, 'pim');
  assert.equal((await act({ action: 'move_line', lineId: b.lineId, to: 0 })).lines[0].lineId, b.lineId);
  assert.ok(!(await act({ action: 'delete_line', lineId: c.lineId })).lines.some(line => line.lineId === c.lineId));
  assert.ok((await act({ action: 'undo' })).lines.some(line => line.lineId === c.lineId));
  await act({ action: 'rewrite_line', lineId: c.lineId, instruction: 'make it shorter' });
  await act({ action: 'note_scene', instruction: 'Slower camera, please', layer: 'camera' });
  await act({ action: 'redo_layer', layer: 'sound' });
  assert.equal((await act({ action: 'set_cue', cue: { type: 'lower-third', start: 1, duration: 3, title: 'Mara', detail: 'Hand made' } })).cues.at(-1).title, 'Mara');
  await act({ action: 'prioritize_scene' }, 'scene-05');
  assert.equal((await act({ action: 'lock_layer', layer: 'script' })).layers.script, 'locked');
  assert.equal((await server.control(id, { action: 'edit_line', sceneId: 'scene-01', lineId: a.lineId, text: 'x' })).status, 409);
  await act({ action: 'unlock_layer', layer: 'script' });
  assert.equal((await act({ action: 'lock_scene' })).locked, true);
  const refused = await server.control(id, { action: 'redo_layer', sceneId: 'scene-01', layer: 'camera' });
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, /locked/);
  await act({ action: 'unlock_scene' });
  const wider = await server.control(id, { action: 'set_concurrency', n: 9 });
  assert.deepEqual([wider.body.live.concurrency.limit, wider.body.live.concurrency.max], [9, 9]);
  assert.equal(wider.body.live.status, 'running');
  const others = wider.body.live.tasks.filter(task => running.includes(task.taskId));
  assert.ok(others.every(task => ['running', 'completed'].includes(task.status) && task.attempts === 1), 'work on other scenes was not disturbed');

  const end = await server.until(id, completed, 'completion');
  assert.ok(end.edits.every(edit => ['done', 'failed'].includes(edit.status)));
  assert.equal(end.scenes[0].lines.find(line => line.lineId === a.lineId).text, 'Said exactly like this.');
  assert.ok(end.scenes[0].cues.some(cue => cue.detail === 'Hand made'));

  const index = end.scenes[0].cues.findIndex(cue => cue.detail === 'Hand made');
  const after = await server.control(id, { action: 'remove_cue', sceneId: 'scene-01', cueIndex: index });
  assert.ok(!after.body.live.scenes[0].cues.some(cue => cue.detail === 'Hand made'));
  await server.control(id, { action: 'edit_line', sceneId: 'scene-04', lineId: end.scenes[3].lines[0].lineId, text: 'After the end.' });
  const again = await server.until(id, l => completed(l) && l.rev > end.rev, 'the finished episode to settle');
  assert.equal(again.scenes[3].lines[0].text, 'After the end.');
  assert.ok((await server.call(`/${id}/episode`)).body.episode.lines.some(line => line.text === 'After the end.'));

  const seen = await listen(`${server.base}/${id}/events`, list => list.at(-1).seq >= again.cursor);
  for (const type of ['edit.queued', 'edit.applied', 'task.invalidated']) assert.ok(seen.some(e => e.type === type), type);
  shape(seen.find(e => e.type === 'edit.applied').metrics, ['editId', 'sceneId', 'action'], 'edit.applied');
});

test('bad input is refused with a reason and changes nothing', { timeout: 60000 }, async t => {
  const server = await startServer(t);
  const id = await server.start({ delayMs: 1 });
  const live = await server.until(id, completed);
  const lineId = live.scenes[0].lines[0].lineId;
  for (const [body, pattern] of [
    [{ action: 'edit_line', sceneId: 'scene-99', lineId, text: 'x' }, /no scene/],
    [{ action: 'edit_line', lineId, text: 'x' }, /sceneId is required/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId: 'nope', text: 'x' }, /no longer/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId }, /Nothing to change/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId, text: '   ' }, /text is required/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId, text: 'x'.repeat(241) }, /240/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId, duration: 0 }, /1 to 30/],
    [{ action: 'edit_line', sceneId: 'scene-01', lineId, actorId: 'ghost' }, /not in the cast/],
    [{ action: 'add_line', sceneId: 'scene-01' }, /text is required/],
    [{ action: 'move_line', sceneId: 'scene-01', lineId, to: 99 }, /whole number/],
    [{ action: 'rewrite_line', sceneId: 'scene-01', lineId }, /instruction/],
    [{ action: 'redo_layer', sceneId: 'scene-01', layer: 'smell' }, /layer must be/],
    [{ action: 'set_cue', sceneId: 'scene-01', cue: { type: 'nope', start: 0, duration: 1, title: 'x' } }, /Overlay: /],
    [{ action: 'set_cue', sceneId: 'scene-01', cue: { type: 'ticker', start: 9999, duration: 1, title: 'x' } }, /before the scene ends/],
    [{ action: 'remove_cue', sceneId: 'scene-01' }, /cueIndex/],
    [{ action: 'undo', sceneId: 'scene-01' }, /nothing to undo/],
    [{ action: 'set_concurrency', n: 40 }, /1 to 12/],
    [{ action: 'dance' }, /unknown control action/],
  ]) {
    const res = await server.control(id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.match(res.body.error, pattern);
  }
  assert.equal((await server.live(id)).edits.length, 0);
});

test('a note or a resume answers at once, and a pause keeps edits waiting', { timeout: 60000 }, async t => {
  const server = await startServer(t);
  const id = await server.start({ delayMs: 60 });
  await server.until(id, l => l.scenes.every(s => s.lines.length));
  await server.control(id, { action: 'pause' });
  const paused = await server.until(id, l => l.status === 'paused' && !l.concurrency.running, 'the floor to stop');
  const line = paused.scenes[1].lines[0];
  const edited = await server.control(id, { action: 'edit_line', sceneId: 'scene-02', lineId: line.lineId, text: 'Changed while paused.' });
  assert.equal(edited.body.live.scenes[1].lines[0].text, 'Changed while paused.');
  assert.equal(edited.body.live.status, 'paused');
  const at = Date.now();
  const resumed = await server.control(id, { action: 'resume' });
  assert.ok(Date.now() - at < 700 && resumed.body.live.status === 'running');
  const note = await server.control(id, { action: 'intervene', instruction: 'In scene 3, hold the camera wide' });
  assert.equal(note.status, 200);
  assert.equal(note.body.live.status, 'running');
  const end = await server.until(id, completed);
  assert.equal(end.scenes[1].lines[0].text, 'Changed while paused.');
  assert.ok(end.edits.some(edit => edit.action === 'note_scene' && edit.sceneId === 'scene-03'));
});

test('a crash loses no human edit, and the production resumes with its own options', { timeout: 60000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-crash-'));
  const first = await startServer(t, { dir });
  const id = await first.start({ delayMs: 90, concurrency: 5 });
  const live = await first.until(id, l => l.scenes[0].lines.length);
  await first.control(id, { action: 'edit_line', sceneId: 'scene-01', lineId: live.scenes[0].lines[0].lineId, text: 'Written before the crash.' });
  await first.control(id, { action: 'lock_layer', sceneId: 'scene-01', layer: 'script' });
  await first.stop('SIGKILL');

  const second = await startServer(t, { dir });
  const back = await second.live(id);
  assert.equal(back.status, 'paused');
  assert.equal(back.scenes[0].lines[0].text, 'Written before the crash.');
  assert.equal(back.scenes[0].layers.script, 'locked');
  assert.deepEqual(back.tasks.filter(task => task.status === 'running'), []);
  assert.equal((await second.call(`/${id}/episode`)).status, 200, 'the cut plays before anything resumes');
  await second.control(id, { action: 'resume' });
  assert.equal((await second.live(id)).concurrency.limit, 5);
  const end = await second.until(id, completed);
  assert.equal(end.scenes[0].lines[0].text, 'Written before the crash.');
  assert.equal(end.scenes[0].canUndo, true);
});
