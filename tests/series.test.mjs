import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createSeries } from '../server/series.mjs';
import { seriesMembers } from '../public/series.mjs';

async function setup(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'series-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const network = JSON.stringify({ network: { episodes: [{ id: 'one' }, { id: 'two' }] } });
  const networkFile = path.join(dir, 'network.json');
  await writeFile(networkFile, network);
  function restart() {
    const serve = createSeries(dir, {
      send: (_, status, data) => ({ status, data }), readBody: async req => req.body,
      writeJson: (file, data) => writeFile(file, JSON.stringify(data)),
    });
    return body => serve({ method: body ? 'POST' : 'GET', body }, null, { pathname: '/api/series' });
  }
  return { restart, request: restart(), networkFile, network, file: path.join(dir, 'series.json') };
}

const create = { revision: 0, action: 'create', title: ' Test series ', description: 'Premise' };

test('series identity and metadata survive restart, rename, ordering and unassignment', async t => {
  const { request, restart, networkFile, network } = await setup(t);
  assert.equal((await request()).data.revision, 0);
  const { id } = (await request(create)).data.series[0];
  const first = { action: 'assign', episodeId: 'one', seriesId: id, seasonNumber: 2, episodeNumber: 1,
    description: 'A story', tags: ['short', 'short', ' fun '] };
  await request({ ...first, revision: 1 });
  await request({ ...first, episodeId: 'two', seasonNumber: 1, revision: 2 });
  const updated = await request({ action: 'update', revision: 3, id, title: 'Renamed' });
  const saved = (await restart()()).data;
  assert.equal(saved.revision, 4);
  assert.deepEqual(saved, updated.data);
  assert.equal(saved.series[0].description, 'Premise');
  assert.equal(saved.series[0].title, 'Renamed');
  assert.deepEqual(seriesMembers(saved, id).map(e => e.episodeId), ['two', 'one']);
  const detached = (await request({ action: 'assign', revision: 4, episodeId: 'one', seriesId: null })).data;
  assert.equal(seriesMembers(detached, id).length, 1);
  assert.equal(detached.episodes[0].seasonNumber, null);
  assert.equal(detached.episodes[0].description, 'A story');
  assert.deepEqual(detached.episodes[0].tags, ['short', 'fun']);
  assert.equal(await readFile(networkFile, 'utf8'), network);
});

test('concurrent writers, bad references and duplicate slots cannot overwrite a saved record', async t => {
  const { request } = await setup(t);
  const results = await Promise.all([request(create), request({ ...create, title: 'Different' })]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const { id, title } = (await request()).data.series[0];
  assert.equal((await request({ ...create, title: title.toUpperCase(), revision: 1 })).status, 409);
  const entry = { action: 'assign', episodeId: 'one', seriesId: id, seasonNumber: 1, episodeNumber: 1 };
  const saved = await request({ ...entry, revision: 1 });
  for (const [patch, status] of [
    [{ episodeId: 'two' }, 409], [{ episodeId: 'unknown' }, 404], [{ seriesId: 'fake' }, 404],
    [{ seasonNumber: 0 }, 400], [{ episodeNumber: 1.1 }, 400], [{ tags: 'bad' }, 400],
    [{ description: 'x'.repeat(2001) }, 400], [{ revision: 1 }, 409],
  ]) assert.equal((await request({ ...entry, revision: 2, ...patch })).status, status);
  assert.deepEqual(await request(), saved);
});

test('unreadable catalog is not replaced by a fresh catalog', async t => {
  const { request, file } = await setup(t);
  await writeFile(file, '{broken');
  assert.equal((await request(create)).status, 500);
  assert.equal(await readFile(file, 'utf8'), '{broken');
});
