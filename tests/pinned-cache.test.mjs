import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createAssetService } from '../server/assets.mjs';

test('pinned catalog and character layers use the same revision, never another revision’s cache', async t => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'rizz-cache-'));
  t.after(() => rm(cacheDir, {recursive:true,force:true}));
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    return new Response(JSON.stringify({url}));
  });
  for (const pinSha of ['a'.repeat(40), 'b'.repeat(40), 'a'.repeat(40)]) {
    const assets = createAssetService({cacheDir, root:null, pinSha});
    const base = `https://raw.githubusercontent.com/mojomast/assetrizz/${pinSha}/`;
    assert.equal((await assets.loadCatalog()).url, base+'data/catalog.json');
    const path = 'assets/characters/example/base.webp';
    const {file} = await assets.fetchCached(path);
    assert.equal(JSON.parse(await readFile(file,'utf8')).url, base+path);
  }
  assert.equal(requests.length, 4);
});
