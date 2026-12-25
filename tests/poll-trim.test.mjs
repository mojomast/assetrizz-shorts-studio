import test from 'node:test';
import assert from 'node:assert/strict';
import { isProgressPoll, slimPoll } from '../server/poll-trim.mjs';

const url = path => new URL(path, 'http://local');

test('only progress polls of one project are trimmed', () => {
  assert.equal(isProgressPoll({ method: 'GET' }, url('/api/creative/projects/cp-1?sinceActivity=3')), true);
  assert.equal(isProgressPoll({ method: 'GET' }, url('/api/creative/projects/cp-1')), false);
  assert.equal(isProgressPoll({ method: 'GET' }, url('/api/creative/projects/cp-1/package?sinceActivity=3')), false);
});

test('version snapshots are dropped and labels kept', () => {
  let sent, headers;
  const res = slimPoll({ writeHead: (code, h) => { headers = h; }, end: body => { sent = body; } });
  const raw = JSON.stringify({ project: { id: 'cp-1', versions: [{ id: 'v1', label: 'Original draft', at: 5, reason: 'produce', episode: { lines: [] }, creative: {}, creativeSummary: {} }] }, activity: [] });
  res.writeHead(200, { 'Content-Length': raw.length });
  res.end(raw);
  assert.deepEqual(JSON.parse(sent).project.versions, [{ id: 'v1', label: 'Original draft', at: 5, reason: 'produce' }]);
  assert.equal(headers['Content-Length'], Buffer.byteLength(sent));
});
