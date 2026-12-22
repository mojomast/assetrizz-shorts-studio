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

test('rich persistent character fields, reactions and performance direction survive restart', t => {
  const { call, publish, restart } = fixture(t);
  const profile = { name: 'May', bio: 'Pilot', personality: 'Bold and dramatic', emotion: 'Calm',
    motivations: 'Keep the ferry running', ambitions: 'Buy the marina', quirks: 'Taps three times before speaking',
    habits: 'Checks the tide chart', employment: 'Harbor pilot', skills: 'Navigation, negotiation',
    family: 'Sister Jo', secrets: 'Owes the bank', reputation: 'Reliable in a storm', possessions: 'Brass compass',
    preferences: 'Slow entrances, warm lighting', conflicts: 'Feud with the council', arcs: 'Earn the town trust',
    appearance: 'Yellow coat', direction: 'Pause before answering', history: 'Grew up on the pier' };
  call('characters', profile);
  const proposal = call('events', { episodeId: 'a', witnesses: ['May'], summary: 'Saved the ferry',
    reaction: { name: 'May', emotion: 'Proud', reputation: 'Town hero', possessions: 'Ferry keys', arcs: 'Choose between town and marina' } });
  publish('a', 'rich-poll');
  restart();
  const read = call('performance?name=May');
  assert.equal(read.current.bio, 'Pilot');
  assert.equal(read.current.motivations, 'Keep the ferry running');
  assert.equal(read.current.reputation, 'Town hero');
  assert.equal(read.current.arcs, 'Choose between town and marina');
  assert.equal(read.sources.reputation, proposal.id);
  assert.equal(read.suggestion.pace, 'brisk');
  assert.equal(read.suggestion.posture, 'open');
  const knowledge = call('knowledge?name=May').events;
  assert.equal(knowledge[0].reaction.possessions, 'Ferry keys');
  call('characters', { name: 'May', secrets: '', conflicts: '' });
  assert.equal(call('state').revision > 0, true);
  assert.equal(call('context?names=May').characters[0].current.secrets, '');
});

test('revision conflicts and bounded undo protect universe history across restart', t => {
  const { call, restart } = fixture(t);
  const initial = call('state').revision;
  call('characters', { name: 'May', bio: 'First' });
  const first = call('state');
  assert.equal(first.revision, initial + 1);
  call('characters', { name: 'May', bio: 'Second', revision: first.revision });
  const second = call('state');
  assert.equal(second.revision, initial + 2);
  call('characters', { name: 'May', bio: 'Stale', revision: first.revision }, 409);
  call('characters', { name: 'May', bio: 'Stale', expectedRevision: initial }, 409);
  const history = call('history');
  assert.equal(history.history.length, 2);
  assert.deepEqual(history.history.map(h => h.action), ['character.save', 'character.save']);
  const undone = call('undo', { revision: second.revision, steps: 1 });
  assert.equal(undone.revision, second.revision + 1);
  assert.equal(call('state').characters[0].bio, 'First');
  restart();
  assert.equal(call('state').characters[0].bio, 'First');
  assert.equal(call('state').revision, undone.revision);
  call('relationships', { from: 'May', to: 'Jo', label: 'trusts' });
  call('undo', { revision: call('state').revision, steps: 3 }, 409);
  call('undo', { revision: call('state').revision, steps: 0 }, 400);
  call('undo', { revision: call('state').revision, steps: 2 });
  assert.equal(call('state').characters.find(c => c.name === 'May').bio, '');
  assert.equal(call('state').relationships.length, 0);
});

test('agent context and analysis expose continuity without publishing drafts or leaking private reactions', t => {
  const { call, publish } = fixture(t);
  call('characters', { name: 'May', arcs: 'Find the missing topper', secrets: 'Hid the spoon' });
  const proposed = call('events', { episodeId: 'a', witnesses: ['May'], summary: 'May confesses',
    reaction: { name: 'May', emotion: 'Relieved' } });
  let report = call('analysis');
  assert.equal(report.counts.proposedEvents, 1);
  assert.equal(report.pendingProposals.length, 1);
  assert.ok(report.unresolved.some(u => u.name === 'May' && u.fields.arcs));
  assert.ok(report.suggestions.length > 0);
  const before = call('context?names=May');
  assert.equal(before.characters[0].current.arcs, 'Find the missing topper');
  assert.equal(before.proposedEvents[0].summary, 'May confesses');
  assert.equal(before.knownEvents.May.length, 0);
  publish('a', 'context-poll');
  const after = call('context?names=May');
  assert.equal(after.knownEvents.May.length, 1);
  assert.equal(after.knownEvents.May[0].id, proposed.id);
  assert.equal(after.characters[0].current.emotion, 'Relieved');
  report = call('analysis');
  assert.equal(report.counts.publishedEvents, 1);
  assert.ok(report.publishedWithoutConsequence.some(e => e.id === proposed.id));
  call('context?names=Nobody', undefined, 400);
});


test('world tags isolate independent fictional universes while preserving shared-cast queries', t => {
  const { call, publish, restart } = fixture(t);
  call('characters', { name: 'May', bio: 'Harbor pilot', world: 'lantern-bay' });
  call('characters', { name: 'Jo', bio: 'Moose Crossing mayor', world: 'moose-crossing' });
  call('relationships', { from: 'May', to: 'Jo', label: 'old friends', world: 'lantern-bay' });
  const lbEvent = call('events', { episodeId: 'a', witnesses: ['May'], summary: 'Ferry launches', world: 'lantern-bay' });
  const mcEvent = call('events', { episodeId: 'b', witnesses: ['Jo'], summary: 'Casino vote called', world: 'moose-crossing' });
  assert.equal(lbEvent.world, 'lantern-bay');
  assert.equal(mcEvent.world, 'moose-crossing');
  const moose = call('state?world=moose-crossing');
  assert.deepEqual(moose.characters.map(c => c.name), ['Jo']);
  assert.equal(moose.events.length, 1);
  assert.equal(moose.events[0].summary, 'Casino vote called');
  assert.deepEqual(moose.relationships, []);
  assert.deepEqual(moose.worlds.sort(), ['lantern-bay', 'moose-crossing']);
  assert.equal(call('context?world=moose-crossing&names=Jo').knownEvents.Jo.length, 0);
  publish('b', 'moose-poll');
  restart();
  assert.equal(call('state?world=moose-crossing').events[0].status, 'published');
  assert.equal(call('state?world=lantern-bay').events[0].status, 'proposed');
  call('world' in { world: 1 } ? 'characters' : 'characters', { name: 'Jo', world: 'Bad World', bio: 'x' }, 400);
  call('context?world=bad%20world', undefined, 400);
});
