import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveCast, selectCastRig, auditionCast, recastCharacter} from '../lib/conv-cast.mjs';
import {editSceneCast} from '../lib/scene-cast.mjs';
import {findRealRigsRoot} from './helpers/real-rigs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtureRoot = path.join(ROOT, 'tests', 'fixtures', 'real-rigs');
const catalog = JSON.parse(fs.readFileSync(path.join(fixtureRoot, 'data', 'catalog.json'), 'utf8'));
for (const character of catalog.characters) {
  const rigJson = path.join(fixtureRoot, 'assets', 'characters', character.id, 'rig.json');
  character.available = fs.existsSync(rigJson);
}
void findRealRigsRoot;

const mixed = {
  characters: [
    ...catalog.characters,
    {id: 'monster_undead', name: 'Undead monster', group: 'monster', theme: 'lich', tags: ['monster', 'undead', 'lich'], available: true},
    {id: 'human_barista_young', name: '23-year-old barista', group: 'human', theme: 'barista', body_type: 'average', tags: ['human', 'barista', '23-year-old', 'woman'], available: true},
    {id: 'human_barista_elder', name: '87-year-old barista', group: 'human', theme: 'barista', body_type: 'average', tags: ['human', 'barista', '87-year-old', 'man'], available: true},
    {id: 'human_aviation', name: 'aviation flight suit', group: 'human', theme: 'aviation', tags: ['human', 'aviation', 'pilot', '29-year-old'], available: true},
    {id: 'fantasy_witch', name: 'bog witch', group: 'monster', theme: 'bog witch', tags: ['monster', 'witch', 'bog', 'fantasy'], available: true},
    {id: 'alien_cyclops', name: 'single-eyed alien', group: 'alien', theme: 'cyclops', tags: ['alien', 'cyclops'], available: true},
  ],
  clothing: catalog.clothing ?? [],
  accessories: catalog.accessories ?? [],
};

test('ordinary humans never fall back onto monsters, undead or aliens', () => {
  for (const brief of [
    {id: 'b', name: 'Bea', role: 'barista', description: 'ordinary barista, early 20s'},
    {id: 'c', name: 'Cam', role: 'chef', description: 'restaurant chef'},
    {id: 'w', name: 'Wes', role: 'waiter', description: 'terrified waiter'},
    {id: 'd', name: 'Dee', role: 'detective', description: 'human detective'},
    {id: 'r', name: 'Rae', role: 'resident', description: 'local resident'},
  ]) {
    const rig = selectCastRig(brief, mixed, {varyFlip: false, seed: brief.id});
    assert.ok(rig?.base, brief.role);
    assert.doesNotMatch(rig.base, /monster|alien|undead|lich|witch|cyclops|robot/i, `${brief.role} -> ${rig.base}`);
  }
});

test('age, occupation, species and fantasy roles ground to matching rigs', () => {
  const young = selectCastRig({id: 'pip', name: 'Pip', role: 'trainee barista', description: 'trainee barista, early 20s'}, mixed, {varyFlip: false, seed: 'age'});
  assert.match(young.base, /barista/);
  assert.doesNotMatch(young.base, /87-year|elder/i);
  const wizard = selectCastRig({id: 'wiz', name: 'Wiz', role: 'wizard', description: 'a dramatic wizard in robes'}, mixed, {varyFlip: false, seed: 'wiz'});
  assert.match(wizard.base, /witch|fantasy|lich|wizard/i);
  const astronaut = selectCastRig({id: 'ash', name: 'Ash', role: 'astronaut', description: 'human astronaut in a flight suit'}, mixed, {varyFlip: false, seed: 'astro'});
  assert.match(astronaut.base, /aviation|retrofuturist|techwear|cyberpunk/i);
  const alien = selectCastRig({id: 'vex', name: 'Vex', role: 'alien', description: 'single-eyed alien visitor'}, mixed, {varyFlip: false, seed: 'alien'});
  assert.match(alien.base, /alien|cyclops/i);
});

test('audition shortlists and recasts preserve character identity', () => {
  const brief = {id: 'victor', actorId: 'victor', name: 'Victor Hale', role: 'wizard', description: 'recognizably magical wizard'};
  const shortlist = auditionCast(brief, mixed, {limit: 4, seed: 'audition'});
  assert.ok(shortlist.length >= 2);
  assert.ok(shortlist[0].score >= shortlist.at(-1).score);
  const recast = recastCharacter({...brief, description: 'human astronaut'}, mixed, {varyFlip: false, seed: 'recast'});
  assert.equal(recast.id, 'victor');
  assert.equal(recast.actorId, 'victor');
  assert.equal(recast.name, 'Victor Hale');
  assert.ok(recast.rig?.base);
  const cast = resolveCast([brief, {id: 'vex', name: 'Vex', description: 'alien envoy'}], {catalog: mixed, seed: 'keep'});
  const again = resolveCast([brief, {id: 'vex', name: 'Vex', description: 'alien envoy'}], {catalog: mixed, existingCharacters: cast, seed: 'keep-2'});
  assert.equal(again[0].id, cast[0].id);
  assert.deepEqual(again[0].rig, cast[0].rig);
});

test('scene cast recast accepts natural-language appearance without changing actor id', () => {
  const project = {
    episode: {
      stage: {
        version: 1,
        actors: [{id: 'actor-1', name: 'Mara', characterId: 'char-1', rig: {base: 'human_barista_elder', fullBody: true}}],
        scenes: [{id: 'scene-1', name: 'Cafe', location: 'studio', placements: [{actorId: 'actor-1', x: 640, y: 560}], props: []}],
      },
      lines: [{sceneId: 'scene-1', actorId: 'actor-1', text: 'Hello.', duration: 2}],
    },
    creative: {characters: [{id: 'char-1', actorId: 'actor-1', name: 'Mara', role: 'barista', description: 'barista', rig: {base: 'human_barista_elder', fullBody: true}}]},
  };
  const result = editSceneCast(project, {action: 'recast', actorId: 'actor-1', sceneId: 'scene-1', base: 'young trainee barista, early 20s'}, mixed);
  assert.equal(result.actorId, 'actor-1');
  const actor = result.episode.stage.actors.find(a => a.id === 'actor-1');
  assert.match(actor.rig.base, /barista/);
  assert.doesNotMatch(actor.rig.base, /elder|87/);
  assert.equal(result.creative.characters[0].id, 'char-1');
});
