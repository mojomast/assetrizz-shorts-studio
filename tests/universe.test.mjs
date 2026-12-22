import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createUniverse } from '../server/universe.mjs';
import { normalizeMotion } from '../lib/motions.mjs';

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

test('only the selected outcome changes a relationship and retains causal evidence',t=>{
  const {call,restart,publish}=fixture(t);
  const event={episodeId:'a',summary:'The cup changed hands.',witnesses:['May','Jo'],relationship:{from:'May',to:'Jo',label:'Trusted colleague'}};
  call('events',{...event,witnesses:['Jo']},400);
  const win=call('events',event);
  call('events',{...event,episodeId:'b',relationship:{...event.relationship,label:'Rival'}});
  assert.deepEqual(call('state').relationships,[]);
  publish('a','poll');restart();
  assert.deepEqual(call('state').relationships,[{...event.relationship,eventId:win.id}]);
});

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

test('cast-name direction survives partial updates and returns a reusable clip without creating facts', t => {
  const { call, episodes, restart } = fixture(t);
  episodes[0].cast.push(' Lou ');
  const profile = { name: 'Lou', bio: 'Pilot', personality: 'Reserved', emotion: 'Happy', goals: 'Land',
    appearance: 'Cap', history: 'Flew solo', direction: 'Hold eye contact' };
  call('characters', profile);
  assert.deepEqual(call('characters', { name: 'Lou', bio: 'Captain' }), { ...profile, bio: 'Captain' });
  episodes.length = 0;
  restart();
  const { current, events, suggestion } = call('performance?name=Lou');
  assert.deepEqual(current, { ...profile, bio: 'Captain' });
  assert.deepEqual(events, []);
  assert.equal(suggestion.gesture, 'celebrate');
  assert.equal(suggestion.intensity, 0.4);
  assert.deepEqual(normalizeMotion(suggestion.motion), suggestion.motion);
  call('characters', { name: 'Lou', gesture: 'step', history: '' });
  assert.equal(call('performance?name=Lou').suggestion.gesture, 'step');
  assert.equal(call('state').characters[0].history, '');
});

test('only published reactions drive continuity, in poll order, without leaking private causes', t => {
  const { call, publish, restart } = fixture(t);
  call('characters', { name: 'May', emotion: 'Calm' });
  const cause = call('events', { episodeId: 'a', summary: 'Lock broken', witnesses: ['May'] });
  publish('a', 'first');
  const draft = { witnesses: ['May', 'Jo'], causeId: cause.id, summary: 'Key returned', episodeId: 'b',
    reaction: { name: 'May', emotion: 'Excited' } };
  const late = call('events', draft);
  const early = call('events', { ...draft, episodeId: 'a', summary: 'Door opens',
    reaction: { name: 'May', emotion: 'Confused', goals: 'Investigate' } });
  const read = () => call('performance?name=May');
  assert.equal(read().current.emotion, 'Calm');
  publish('a', 'second');
  assert.equal(read().suggestion.gesture, 'shrug');
  assert.equal(read().events.at(-1).causeId, cause.id);
  const other = call('knowledge?name=Jo').events;
  assert.equal(other.length, 1);
  assert.equal(other[0].causeId, undefined);
  assert.equal(other[0].reaction, undefined);
  publish('b', 'third');
  restart();
  assert.deepEqual(read().sources, { emotion: late.id, goals: early.id });
  assert.equal(read().current.emotion, 'Excited');
  assert.equal(read().current.goals, 'Investigate');
  assert.equal(call('state').characters[0].emotion, 'Calm');
});

test('rejects draft or unknown causes, invalid changes and bad profiles atomically', t => {
  const { call } = fixture(t);
  const event = { episodeId: 'a', witnesses: ['May'], summary: 'Door opens' };
  const draft = call('events', event);
  const before = call('state');
  for (const causeId of [draft.id, 'missing']) call('events', { ...event, causeId }, 400);
  for (const reaction of [null, { name: 'Jo', emotion: 'Sad' }, { name: 'May' }, { name: 'May', goals: [] }]) {
    call('events', { ...event, reaction }, 400);
  }
  call('characters', { name: 'Jo', gesture: 'invalid' }, 400);
  call('characters', { name: 'Jo', appearance: 'x'.repeat(501) }, 400);
  assert.deepEqual(call('state'), before);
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
