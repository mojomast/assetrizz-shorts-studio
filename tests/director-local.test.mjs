import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createDirector } from '../server/director.mjs';
import { recognizeIntent } from '../lib/director.mjs';
import { pilots } from '../lib/pilots.mjs';
import { episode } from '../lib/network.mjs';

const operator = { operator: true, scopes: ['edit'] };
const request = { mode: 'suggest', options: { localReview: true } };
function fixture(t, localFetch, localModel = 'fixture:1b') {
  const dir = mkdtempSync(join(tmpdir(), 'local-review-'));
  t.after(() => {
    try { assert.deepEqual(readdirSync(dir), []); }
    finally { rmSync(dir, { recursive: true, force: true }); }
  });
  const pilot = episode(structuredClone(pilots[0]));
  pilot.title = pilot.lines[0].text = 'private content';
  const network = { episodes: [pilot], revision: 8 };
  const director = createDirector(dir, () => network, assert.fail, {
    localFetch, localModel, getLocks: () => [{ kind: 'episode', id: pilot.id, track: 'camera' }],
  });
  return director;
}

test('operator can opt in to a local pick without changing the deterministic plan', async t => {
  const calls = [];
  const director = fixture(t, async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('/show')) return Response.json({ details: { format: 'gguf' } });
    return Response.json({ done: true, response: '{"id":"acting"}' });
  });
  const baseline = await director.plan({ mode: 'suggest' }, operator);
  await director.plan(request, { ...operator, agent: true });
  await director.plan(request, { scopes: [] });
  assert.equal(calls.length, 0);
  const { localReview, ...reviewed } = await director.plan(request, operator);
  assert.deepEqual(reviewed, baseline);
  assert.deepEqual(localReview, { status: 'selected', provider: 'ollama', suggestionId: 'acting' });
  assert.deepEqual(calls.map(c => c.url), ['http://127.0.0.1:11434/api/show', 'http://127.0.0.1:11434/api/generate']);
  for (const { init } of calls) {
    assert.equal(init.redirect, 'error');
    assert.doesNotMatch(JSON.stringify(init), /private content|authorization/i);
  }
  assert.ok(!JSON.parse(calls[1].init.body).format.properties.id.enum.includes('camera'));
});

test('untrusted picks and provider errors cannot add actions or leak raw responses', async t => {
  let output;
  const director = fixture(t, async url => {
    if (url.endsWith('/show')) return Response.json({ details: { format: 'gguf' } });
    if (!output) throw new Error('private diagnostics');
    return Response.json({ done: true, response: output });
  });
  for (output of ['{"id":"camera"}', '{"id":"acting","operations":[{}]}', 'not-json', null]) {
    const result = await director.plan(request, operator);
    assert.deepEqual(result.localReview, { status: output ? 'invalid' : 'unavailable' });
    assert.equal(result.applyAllowed, false);
    assert.deepEqual(result.operations, []);
  }
});

test('disabled and remote models never reach generation', async t => {
  const calls = [];
  for (const model of ['', 'test:cloud', 'alias']) {
    const director = fixture(t, async url => {
      calls.push(url);
      return Response.json({ remote_model: 'remote', details: { format: 'gguf' } });
    }, model);
    assert.equal((await director.plan(request, operator)).localReview.status, model ? 'not-local' : 'disabled');
  }
  assert.deepEqual(calls, ['http://127.0.0.1:11434/api/show']);
});

test('constraints alone do not imply camera edits and invalid ranges never broaden scope', () => {
  assert.equal(recognizeIntent('Without changing the script'), null);
  const parse = lines => recognizeIntent(`Improve camera work on lines ${lines}`, { lineCount: 5 });
  assert.deepEqual(parse('3-2 and 4').params.lineIndexes, [1, 2, 3]);
  for (const range of ['0', '6', '1-9999999999999999999', '2-3-4']) {
    assert.throws(() => parse(range), { code: 'invalid_line_range' });
  }
});
