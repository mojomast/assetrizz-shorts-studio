import test from 'node:test';
import assert from 'node:assert/strict';
import { productionSummary, placeholderCopy } from '../public/production-summary.mjs';

const stages = [{ status: 'succeeded' }, { status: 'running', title: 'Write screenplay' }, { status: 'pending' }];

test('counts finished steps and elapsed time for a first production', () => {
  assert.deepEqual(productionSummary(stages, { kind: 'produce', startedAt: 1000 }, 13000), { total: 3, done: 1, current: 'Write screenplay', elapsed: 12 });
});

test('a revision does not report the previous run as progress', () => {
  const s = productionSummary([{ status: 'succeeded' }], { kind: 'revise', startedAt: 1000 }, 2000);
  assert.equal(s.total, 0);
  assert.equal(s.current, 'Applying your revision');
});

test('preview placeholder says what happened instead of claiming work continues', () => {
  assert.equal(placeholderCopy({ status: 'failed' }, { error: 'Could not reach OpenAI.' })[0], 'Production stopped');
  assert.match(placeholderCopy({ status: 'failed' }, { error: 'Could not reach OpenAI.' })[1], /Could not reach OpenAI/);
  assert.equal(placeholderCopy({ status: 'running' }, { latest: 'Casting…' })[1], 'Casting…');
  assert.equal(placeholderCopy(null)[0], 'Your preview stage');
});
