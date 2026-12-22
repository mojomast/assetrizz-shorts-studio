import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFactory } from '../server/factory.mjs';

function setup(t, append) {
  const dir = mkdtempSync(join(tmpdir(), 'factory-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const station = { id: 'one', enabled: true, playlist: ['first'] };
  const episode = { id: 'next', title: 'Next' };
  const network = { stations: [station], episodes: [episode] };
  const selection = { stationId: station.id, episodeId: episode.id };
  const render = { ...selection, status: 'queued', id: 'job' };
  const renderer = {
    submit: t.mock.fn(() => render), list: () => [render], file: () => 'good.mp4',
    cancel: t.mock.fn(() => false)
  };
  const publish = t.mock.fn(append || ((id, key) => station.playlist.push(key)));
  let route;
  function restart() {
    const now = Date.now();
    t.mock.timers.reset();
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now });
    route = createFactory(dir, () => network, renderer, publish);
  }
  restart();
  async function call(action, body, expected = 200) {
    let data;
    const res = { writeHead: code => assert.equal(code, expected), end: text => { data = JSON.parse(text); } };
    await route({ method: body ? 'POST' : 'GET' }, res, { pathname: '/api/factory/' + action }, body);
    return data;
  }
  return { station, episode, renderer, render, publish, restart, call, selection,
    queue: () => call('queue', selection, 202), status: async () => (await call('status'))[0],
    tick: () => t.mock.timers.tick(1000) };
}

test('accepted job survives restart; append only after successful render, once', async t => {
  const f = setup(t);
  await f.call('queue', {}, 400);
  await f.queue();
  await f.call('queue', f.selection, 409);
  f.tick();
  f.restart();
  f.render.status = 'running';
  f.tick();
  assert.equal(f.publish.mock.callCount(), 0);
  f.render.status = 'done';
  f.tick();
  f.restart();
  f.tick();
  assert.equal((await f.status()).status, 'done');
  assert.deepEqual(f.station.playlist, ['first', 'next']);
  assert.equal(f.renderer.submit.mock.callCount(), 1);
  await f.call('queue', f.selection, 409);
});

for (const scenario of ['failed', 'cancelled', 'missing MP4', 'edited episode', 'disabled']) {
  test(`no publication: ${scenario}`, async t => {
    const f = setup(t);
    await f.queue();
    f.render.status = ['failed', 'cancelled'].includes(scenario) ? scenario : 'done';
    if (scenario === 'missing MP4') f.renderer.file = () => null;
    if (scenario === 'edited episode') f.episode.title = 'Rewrite';
    if (scenario === 'disabled') f.station.enabled = false;
    f.tick();
    assert.equal((await f.status()).status, scenario === 'cancelled' ? scenario : 'failed');
    assert.equal(f.publish.mock.callCount(), 0);
  });
}

test('cancel veto survives even when renderer already finished', async t => {
  const f = setup(t);
  const { id } = await f.queue();
  f.render.status = 'done';
  await f.call('cancel', { id });
  f.restart();
  f.tick();
  assert.equal(f.renderer.cancel.mock.callCount(), 1);
  assert.equal(f.publish.mock.callCount(), 0);
  assert.equal((await f.status()).status, 'cancelled');
});

test('publication retry budget persists across restarts', async t => {
  const f = setup(t, () => { throw new Error('busy'); });
  await f.queue();
  f.render.status = 'done';
  f.tick();
  f.tick();
  f.restart();
  f.tick();
  assert.equal(f.publish.mock.callCount(), 2);
  f.tick();
  f.tick();
  assert.equal(f.publish.mock.callCount(), 3);
  assert.equal((await f.status()).status, 'failed');
});

test('recovery observes previous network commit without duplicating it', async t => {
  const f = setup(t, () => { f.station.playlist.push('next'); throw new Error('lost acknowledgement'); });
  await f.queue();
  f.render.status = 'done';
  f.tick();
  f.restart();
  f.tick();
  assert.equal(f.publish.mock.callCount(), 1);
  assert.equal((await f.status()).status, 'done');
});
