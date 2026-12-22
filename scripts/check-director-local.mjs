// Owner-run only: one real Ollama recommendation against an isolated pilot.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pilots } from '../lib/pilots.mjs';
import { episode } from '../lib/network.mjs';
import { createDirector } from '../server/director.mjs';

const dir = mkdtempSync(join(tmpdir(), 'director-smoke-'));
try {
  const network = { revision: 1, episodes: [episode(structuredClone(pilots[0]))] };
  const director = createDirector(dir, () => network, assert.fail);
  const operator = { operator: true, scopes: ['edit'] };
  const baseline = await director.plan({ mode: 'suggest' }, operator);
  const { localReview, ...plan } = await director.plan({ mode: 'suggest', options: { localReview: true } }, operator);
  assert.deepEqual(plan, baseline);
  assert.deepEqual(readdirSync(dir), []);
  if (localReview.status !== 'selected') {
    console.error(`Local review failed: ${localReview.status}`);
    process.exitCode = 1;
  } else {
    const suggestion = plan.suggestions.find(s => s.id === localReview.suggestionId);
    assert.ok(suggestion?.intentText && !suggestion.lockedTracks?.length && suggestion.available !== false);
    console.log(`PASS: Ollama selected ${suggestion.id}; deterministic plan preserved, no writes.`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
