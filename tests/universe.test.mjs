import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createUniverse } from '../server/universe.mjs';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'universe-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const episodes = ['a', 'b'].map(id => ({ id, title: `Episode ${id}`, cast: ['May', 'Jo'] }));
  const open = () => createUniverse(dir, () => ({ episodes }));
  let service = open();
  function call(route, body, expected = 200) {
    let response;
    const url = new URL(route, 'http://localhost/api/universe/');
    const handled = service.handle({ method: body ? 'POST' : 'GET' }, {
      writeHead(status) { assert.equal(status, expected); },
      end(json) { response = JSON.parse(json); },
    }, url, body);
    assert.equal(handled, true);
    return response;
  }
  return { call, episodes, restart() { service = open(); }, publish: (...args) => service.publish(...args) };
}

test('cast profiles and directional relationships survive episode removal and restart', t => {
  const { call, episodes, restart } = fixture(t);
  call('characters', { name: 'May', bio: 'Pilot' });
  call('characters', { name: ' May ', bio: 'Captain' });
  call('characters', { name: 'Lou' });
  call('relationships', { from: 'May', to: 'Jo', label: 'trusts' });
  call('relationships', { from: 'Jo', to: 'May', label: 'doubts' });
  call('relationships', { from: 'May', to: 'Jo', label: 'mentors' });
  episodes.length = 0;
  restart();
  const state = call('state');
  assert.deepEqual(state.characters.map(c => c.name).sort(), ['Jo', 'Lou', 'May']);
  assert.equal(state.characters.find(c => c.name === 'May').bio, 'Captain');
  assert.deepEqual(state.relationships.map(r => r.label), ['mentors', 'doubts']);
});

test('only winning proposals publish and only explicit witnesses acquire knowledge', t => {
  const { call, publish, restart } = fixture(t);
  const proposal = { episodeId: 'a', witnesses: ['May', 'May'], summary: 'Found a key', status: 'published' };
  assert.equal(call('events', proposal).status, 'proposed');
  call('events', { ...proposal, witnesses: [], summary: 'A door opens' });
  call('events', { ...proposal, episodeId: 'b', summary: 'Lost the key' });
  assert.deepEqual(call('knowledge?name=May').events, []);
  assert.equal(publish('a', 'p1'), 2);
  restart();
  assert.deepEqual(call('knowledge?name=Jo').events, []);
  assert.deepEqual(call('knowledge?name=May').events.map(e => e.summary), ['Found a key']);
  assert.deepEqual(call('state').events.map(e => e.status), ['published', 'published', 'proposed']);
  call('events', { ...proposal, summary: 'Later draft' });
  assert.equal(publish('a', 'p1'), 0);
  assert.equal(publish('b', 'p1'), 0);
  assert.equal(publish('a', 'p2'), 1);
  assert.deepEqual(call('state').events.map(e => e.pollId), ['p1', 'p1', undefined, 'p2']);
});

test('even an empty poll result cannot publish a later draft on replay', t => {
  const { call, publish, restart } = fixture(t);
  assert.equal(publish('b', 'p0'), 0);
  restart();
  call('events', { episodeId: 'b', witnesses: ['Jo'], summary: 'Late' });
  assert.equal(publish('b', 'p0'), 0);
  assert.equal(call('state').events[0].status, 'proposed');
});

test('reject invalid references and direct publication without mutating state', t => {
  const { call } = fixture(t);
  const before = call('state');
  const event = { episodeId: 'a', summary: 'Hidden' };
  call('events', event, 400);
  call('events', { ...event, witnesses: ['Jo', 'Nobody'] }, 400);
  call('events', { ...event, episodeId: 'missing', witnesses: [] }, 400);
  call('relationships', { from: 'Jo', to: 'Jo', label: 'friend' }, 400);
  call('knowledge?name=Nobody', undefined, 400);
  call('publish', event, 404);
  assert.deepEqual(call('state'), before);
});
