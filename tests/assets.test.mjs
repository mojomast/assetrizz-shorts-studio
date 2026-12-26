import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {assets,asset,find} from '../lib/assets/index.mjs';

test('asset ids are unique and records are complete',()=>{
  assert.equal(new Set(assets.map(a=>a.id)).size,assets.length);
  for(const a of assets){assert.match(a.id,new RegExp(`^${a.kind}\\.[a-z0-9-]+$`));assert.ok(a.name&&a.description&&a.source&&a.tags.length,a.id)}
  assert.equal(asset(assets[0].id),assets[0]);assert.ok(find(assets[0].name).includes(assets[0]));
});
test('every asset draws or sequences',()=>{
  assert.match(execFileSync(process.execPath,['scripts/asset-catalog.mjs'],{encoding:'utf8',maxBuffer:1e7}),/no problems/);
});
