import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPack, compilePack, buildLibraryPlan, buildUniversePayloads, episodeStats, round3 } from '../content/moose-crossing/tools/compiler.mjs';

const ROOT = fileURLToPath(new URL('../content/moose-crossing/', import.meta.url));
const json = rel => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));

test('Moose Crossing preproduction bible meets the universe requirements', () => {
  const manifest = json('manifest.json');
  const characters = readdirSync(join(ROOT, 'world/characters')).filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(join(ROOT, 'world/characters', name), 'utf8')));
  const locations = json('world/locations.json').locations;
  const businesses = json('world/businesses.json').businesses;
  const storylines = json('world/storylines.json').storylines;
  const relationships = json('world/relationships.json').relationships;
  const seed = json('world/universe-seed.json');
  const identity = json('station/identity.json');
  const graphics = json('station/graphics.json');
  assert.equal(manifest.id, 'moose-crossing');
  assert.equal(manifest.fictional, true);
  assert.equal(characters.length >= 16, true);
  assert.equal(characters.length, 20);
  assert.equal(locations.length >= 8, true);
  assert.equal(locations.length, 8);
  assert.equal(businesses.length >= 3, true);
  assert.equal(businesses.length, 13);
  assert.equal(storylines.length, 9);
  assert.equal(manifest.flagshipPrograms.length, 7);
  assert.deepEqual(manifest.flagshipPrograms.map(program => program.id), ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  const commercialProgram = manifest.flagshipPrograms.find(program => program.id === 'E');
  assert.equal(commercialProgram.episodeIds.length, 3);
  const interactive = manifest.flagshipPrograms.find(program => program.id === 'G');
  assert.equal(interactive.branchEpisodeIds.length, 3);
  assert.equal(interactive.followUpEpisodeIds.length, 3);
  assert.equal(identity.callLetters, 'CKMC-TV');
  assert.equal(identity.channel, '9');
  assert.equal(identity.founded, '6 September 1982');
  assert.equal(identity.timeZone, 'America/Toronto');
  assert.equal(identity.accent, '#e8752a');
  assert.ok(identity.announcer.signOn.includes('1994') || identity.announcer.signOn.includes('six o'));
  assert.ok(Array.isArray(graphics.packages) && graphics.packages.length >= 1);
  const ids = new Set(characters.map(character => character.id));
  assert.equal(ids.size, characters.length);
  for (const character of characters) {
    assert.ok(character.name && character.role && character.bio && character.personality);
    assert.ok(Array.isArray(character.storylines));
  }
  for (const rel of relationships) {
    assert.ok(ids.has(rel.from) && ids.has(rel.to), `${rel.id}: unknown character`);
    assert.notEqual(rel.from, rel.to);
  }
  assert.ok(seed.events.length >= 8);
  for (const event of seed.events) {
    assert.ok(event.summary && event.episodeId);
    for (const witness of event.witnesses) assert.ok(ids.has(witness), `${event.key}: unknown witness ${witness}`);
  }
  assert.equal(seed.events.some(event => event.status === 'published'), false, 'baseline events must stay proposed');
});

test('Moose Crossing compiler exports the declarative pack pipeline', () => {
  assert.equal(typeof loadPack, 'function');
  assert.equal(typeof compilePack, 'function');
  assert.equal(typeof buildLibraryPlan, 'function');
  assert.equal(typeof buildUniversePayloads, 'function');
  assert.equal(typeof episodeStats, 'function');
  assert.equal(round3(1.23456), 1.235);
  assert.throws(() => loadPack(ROOT), /missing pack file/);
});
