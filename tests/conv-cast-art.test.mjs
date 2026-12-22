// Targeted tests for automatic casting, procedural vector art and creative
// resource resolution (conv-cast-art ownership).
//
// Run: node --test tests/conv-cast-art.test.mjs
// The rig tests use local real-rigs metadata from ASSETRIZZ_ROOT (default
// data/real-rigs, as in the release contract) and skip cleanly if that local
// snapshot is absent. No network, no slow renders.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {createAssetService} from '../server/assets.mjs';
import {createLibrary} from '../server/library.mjs';
import {createForge} from '../server/asset-forge.mjs';
import {resolveResources, saveReusable, forgeSpecForNeed, forgeIdempotencyKey} from '../server/conv-resources.mjs';
import {resolveCast, selectCastRig, characterLibraryItem, normalizeCatalog, detectCues} from '../lib/conv-cast.mjs';
import {
  createBackdrop, backdropForScene, suggestSceneProps, createPropArt, detectBackdropSet, detectEra, parseLighting
} from '../lib/conv-art.mjs';
import {normalizeVectorArt, inspectVectorArt, drawVectorBackdrop} from '../lib/vector-art.mjs';
import {normalizeStage} from '../lib/stage.mjs';
import {normalizeRig} from '../lib/motions.mjs';
import {propKinds, locations} from '../lib/scenery-vocabulary.mjs';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TEST_DIR, '..');

// Resolve the local real-rigs snapshot: prefer the contract path
// ASSETRIZZ_ROOT=data/real-rigs (present in the worktree's ignored data/),
// then the sibling checkout used during development.
function findRealRigs() {
  const candidates = [];
  const cwdDefault = path.resolve(process.cwd(), 'data', 'real-rigs');
  candidates.push(cwdDefault, path.join(ROOT, 'data', 'real-rigs'));
  if (process.env.ASSETRIZZ_ROOT) candidates.unshift(path.resolve(process.env.ASSETRIZZ_ROOT));
  candidates.push(path.resolve(ROOT, '..', '..', 'assetrizz-shorts-studio', 'data', 'real-rigs'));
  for (const dir of new Set(candidates)) {
    if (fs.existsSync(path.join(dir, 'data', 'catalog.json')) && fs.existsSync(path.join(dir, 'assets', 'characters'))) return dir;
  }
  return null;
}
const REAL_RIGS = findRealRigs();
if (REAL_RIGS && !process.env.ASSETRIZZ_ROOT) process.env.ASSETRIZZ_ROOT = 'data/real-rigs';

let createCanvas = null;
try { ({createCanvas} = await import('@napi-rs/canvas')); } catch { createCanvas = null; }

function tmpDir(prefix) {
  const base = process.env.TMPDIR && fs.existsSync(process.env.TMPDIR) ? process.env.TMPDIR : os.tmpdir();
  return fs.mkdtempSync(path.join(base, prefix));
}
function withLibrary(t, options = {}) {
  const dir = tmpDir('conv-cast-art-');
  const library = createLibrary(dir);
  let clock = 1_700_000_000_000;
  const forge = createForge(library, {now: () => ++clock, ...options});
  t.after(() => { try { library.close(); } catch {} fs.rmSync(dir, {recursive: true, force: true}); });
  return {dir, library, forge};
}
function readLibrary(library, params) { return library(new URLSearchParams(params)); }
function libraryItem(library, id, version) {
  return readLibrary(library, {status: 'all', id, version, limit: 5}).items.find(i => i.id === id && i.version === version) ?? null;
}

// ---------------------------------------------------------------------------
// Casting
// ---------------------------------------------------------------------------
const sampleCatalog = {
  characters: [{id: 'host', name: 'Host', group: 'human'}, {id: 'bot', name: 'Bot', group: 'robot'}],
  clothing: [{id: 'suit', name: 'Suit', slot: 'outfit'}],
  accessories: [{id: 'coffee', name: 'Coffee', slot: 'hand'}]
};
const brief = {id: 'sam', name: 'Sam', appearance: 'formal suit with coffee'};
const layers = {parts: {hair: 'bob'}, clothing: {outfit: 'suit'}, accessories: {hand: {id: 'coffee'}}};

test('initial casting and alternate picks use stock looks unless explicitly enabled', () => {
  const stock = {base: 'host', fullBody: true};
  assert.deepEqual(selectCastRig(brief, sampleCatalog, {varyFlip: false}), stock);
  const [actor] = resolveCast([brief], {catalog: sampleCatalog});
  assert.deepEqual({...actor.rig, flip: false}, {...stock, flip: false});
  assert.deepEqual(actor.card.wardrobe, []);
  assert.deepEqual(actor.card.accessories, []);
  const [custom] = resolveCast([brief], {catalog: sampleCatalog, allowCustomLooks: true});
  assert.deepEqual(custom.rig.clothing, layers.clothing);
  assert.deepEqual(custom.rig.accessories, layers.accessories);
});

test('explicit base and staging survive while model layers require opt-in', () => {
  const stock = {base: 'bot', fullBody: false, flip: true, scale: 1.1};
  const input = {...brief, ...layers, rig: {...stock, ...layers}};
  const [actor] = resolveCast([input], {catalog: sampleCatalog});
  assert.deepEqual(actor.rig, stock);
  for (const field of Object.keys(layers)) assert.ok(!Object.hasOwn(actor, field));
  const [custom] = resolveCast([input], {catalog: sampleCatalog, allowCustomLooks: true});
  assert.deepEqual(custom.rig, {...stock, ...layers});
});

test('only unchanged saved looks retain manual layers during stock recasting', () => {
  const saved = {...brief, rig: {base: 'host', fullBody: true, ...layers}};
  const options = {catalog: sampleCatalog, existingCharacters: [saved]};
  for (const input of [brief, saved, {...brief, rig: {base: 'host', parts: {hair: 'other'}}}]) {
    assert.deepEqual(resolveCast([input], options)[0].rig, saved.rig);
  }
  const [changed] = resolveCast([{...brief, appearance: 'tall barista with coffee'}], options);
  assert.deepEqual({...changed.rig, flip: false}, {base: 'host', fullBody: true, scale: 1.06, flip: false});
  const [switched] = resolveCast([{...brief, rig: {...saved.rig, base: 'bot'}}], options);
  assert.deepEqual(switched.rig, {base: 'bot', fullBody: true});
});

test('casting picks distinct available rigs, preserves identity and falls back safely', async t => {
  if (!REAL_RIGS) { t.skip('local real-rigs snapshot not found (set ASSETRIZZ_ROOT=data/real-rigs)'); return; }
  const assets = createAssetService({cacheDir: path.join(tmpDir('conv-assets-'), 'cache'), root: REAL_RIGS});
  const catalog = await assets.catalogWithAvailability();
  const available = catalog.characters.filter(c => c.available);
  assert.ok(available.length >= 3, `expected several locally available rigs, got ${available.length}`);
  assert.ok(catalog.characters.some(c => c.available === false), 'catalog should flag unavailable rigs when files are missing');

  const characters = [
    {id: 'maya', name: 'Maya Chen', role: 'Host', description: 'young energetic host, casual with a coffee'},
    {id: 'victor', name: 'Victor Hale', role: 'Villain', description: 'tall intimidating villain in a formal dark suit'},
    {id: 'ada', name: 'Prof. Ada', role: 'Librarian', description: 'older scholarly librarian'},
    {id: 'vex', name: 'Vex', role: 'Alien Envoy', description: 'single-eyed alien visitor from a distant moon'}
  ];
  const cast = resolveCast(characters, {catalog, seed: 'cast-a', allowCustomLooks: true});
  assert.equal(cast.length, 4);
  const bases = cast.map(c => c.rig?.base);
  assert.ok(bases.every(Boolean), 'every character should get an available rig');
  assert.equal(new Set(bases).size, 4, 'cast should use four distinct rig bases');
  const availableIds = new Set(available.map(c => c.id));
  const unavailableIds = new Set(catalog.characters.filter(c => c.available === false).map(c => c.id));
  for (const c of cast) {
    assert.ok(availableIds.has(c.rig.base), `${c.rig.base} must be locally available`);
    assert.ok(!unavailableIds.has(c.rig.base), 'never assign an unavailable rig');
    assert.doesNotThrow(() => normalizeRig(c.rig));
    assert.ok(Array.isArray(c.appearanceNotes) && c.appearanceNotes.length > 0);
    assert.equal(typeof c.card.summary, 'string');
    assert.match(c.card.summary, new RegExp(c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    // Wardrobe / accessory layers must exist locally too.
    for (const slot of Object.values(c.rig.clothing ?? {})) {
      const id = typeof slot === 'string' ? slot : slot.id;
      assert.ok(catalog.clothing.some(cl => cl.id === id && cl.available !== false), `clothing ${id} must be available`);
    }
    for (const slot of Object.values(c.rig.accessories ?? {})) {
      const id = typeof slot === 'string' ? slot : slot.id;
      assert.ok(catalog.accessories.some(ac => ac.id === id && ac.available !== false), `accessory ${id} must be available`);
    }
    // Identity fields are preserved.
    const original = characters.find(ch => ch.id === c.id);
    assert.equal(c.name, original.name);
    assert.equal(c.role, original.role);
    assert.ok(c.actorId);
  }
  // Descriptor support: older -> experienced rig; alien -> alien rig; intimidating -> tall/stocky/other strong rig.
  assert.equal(cast[2].card.rigTheme, 'academic');
  assert.match(cast[3].card.rigTheme ?? '', /cyclops|alien/);
  assert.ok(['tall', 'stocky', 'athletic'].includes(cast[1].card.rigBase.split('_')[2]) || /tailored|academic/.test(cast[1].card.rigBase));

  // Re-resolving with existing characters keeps identity + rigs exactly.
  const again = resolveCast(characters, {catalog, existingCharacters: cast, seed: 'cast-b'});
  for (let i = 0; i < cast.length; i++) {
    assert.equal(again[i].id, cast[i].id);
    assert.equal(again[i].actorId, cast[i].actorId);
    assert.equal(again[i].name, cast[i].name);
    assert.deepEqual(again[i].rig, cast[i].rig);
  }
  // A larger cast stays distinct where rigs exist, then reuses bases with different layers.
  const crowd = Array.from({length: 7}, (_, i) => ({id: `guest-${i + 1}`, name: `Guest ${i + 1}`, role: i === 0 ? 'Captain' : 'Reporter', description: i === 0 ? 'retro 1970s spaceship captain' : `reporter number ${i + 1} with a phone`}));
  const crowdCast = resolveCast(crowd, {catalog, seed: 'crowd', allowCustomLooks: true});
  assert.ok(crowdCast.every(c => c.rig && availableIds.has(c.rig.base)));
  // Regular guests stay on human rigs; the first pass uses every available human rig.
  const humanPool = available.filter(c => c.group === 'human');
  assert.ok(humanPool.length >= 3);
  assert.ok(crowdCast.every(c => humanPool.some(h => h.id === c.rig.base)), 'regular characters should stay on human rigs');
  assert.equal(new Set(crowdCast.slice(0, humanPool.length).map(c => c.rig.base)).size, Math.min(humanPool.length, crowd.length));
  // Explicit non-human character in the same cast gets a non-human rig.
  const withBot = resolveCast([...crowd.slice(0, 2), {id: 'bolt', name: 'Bolt', role: 'Butler', description: 'a tall robot butler serving coffee'}], {catalog, seed: 'crowd-2'});
  assert.equal(withBot[2].card.rigTheme, 'service butler');

  // Fallback: empty catalog, all-unavailable catalog and null catalog all keep rig:null.
  for (const empty of [{characters: []}, {characters: catalog.characters.map(c => ({...c, available: false})), clothing: [], accessories: []}, null]) {
    const fallback = resolveCast(characters.slice(0, 2), {catalog: empty});
    assert.equal(fallback.length, 2);
    for (const c of fallback) {
      assert.equal(c.rig, null);
      assert.match(c.card.summary, /fallback/i);
      assert.ok(c.appearanceNotes.some(n => /fallback/i.test(n)));
      assert.equal(c.id, characters.find(ch => ch.id === c.id).id);
    }
  }
  assert.equal(selectCastRig(characters[0], {characters: []}), null);
  // A requested rig that is not available locally is never kept: the character
  // is cast with another available rig instead (or falls back to null).
  const rejected = resolveCast([{id: 'zed', name: 'Zed', rig: {base: [...unavailableIds][0] ?? 'missing-rig', fullBody: true}}], {catalog});
  assert.ok(rejected[0].rig && availableIds.has(rejected[0].rig.base), 'must not keep a missing-file rig requested by the model');
  assert.ok(!unavailableIds.has(rejected[0].rig.base));
  assert.ok(rejected[0].appearanceNotes.some(n => /unavailable|Requested rig/i.test(n)));
});

test('appearance descriptors update wardrobe/rig while keeping character identity', async t => {
  if (!REAL_RIGS) { t.skip('local real-rigs snapshot not found'); return; }
  const assets = createAssetService({cacheDir: path.join(tmpDir('conv-assets-'), 'cache'), root: REAL_RIGS});
  const catalog = await assets.catalogWithAvailability();
  const original = [{id: 'victor', name: 'Victor Hale', role: 'Villain', actorId: 'victor', description: 'tall intimidating villain', personality: 'sarcastic and cunning'}];
  const first = resolveCast(original, {catalog, seed: 'rev-1', allowCustomLooks: true});
  assert.ok(first[0].rig);
  // Revision: older, more intimidating, formal outfit; personality preserved.
  const revised = resolveCast([{...original[0], description: 'older, more intimidating, formal outfit'}], {catalog, existingCharacters: first, seed: 'rev-2', allowCustomLooks: true});
  assert.equal(revised[0].id, 'victor');
  assert.equal(revised[0].actorId, 'victor');
  assert.equal(revised[0].name, 'Victor Hale');
  assert.equal(revised[0].personality, 'sarcastic and cunning');
  assert.ok(revised[0].appearanceNotes.some(n => /Appearance updated/i.test(n)));
  assert.ok(detectCues({description: 'older, more intimidating, formal outfit'}).keys.includes('older'));
  const age = Number(/(\d{1,2})-year-old/.exec(revised[0].card.rigName ?? '')?.[1] ?? 0);
  assert.ok(age >= 50, `expected an older rig for "older", got ${revised[0].card.rigName}`);
  // Character unchanged re-resolution keeps the rig even if seed changes.
  const stable = resolveCast([{...original[0], description: 'tall intimidating villain'}], {catalog, existingCharacters: first, seed: 'rev-3'});
  assert.deepEqual(stable[0].rig, first[0].rig);
  // characterLibraryItem produces a valid library/stage actor shape.
  const item = characterLibraryItem(first[0], {projectId: 'cp-1'});
  assert.equal(item.type, 'character');
  assert.match(item.id, /^[\w-][\w.-]{0,127}$/);
  assert.equal(item.data.id, first[0].actorId);
  assert.equal(item.data.name, first[0].name);
  assert.equal(item.data.rig.base, first[0].rig.base);
  assert.ok(normalizeCatalog(catalog).characters.length > 0);
});

// ---------------------------------------------------------------------------
// Procedural vector art
// ---------------------------------------------------------------------------
const BACKDROP_CASES = [
  ['spaceship bridge', 'A starship bridge with a glowing viewscreen and side consoles', 'studio'],
  ['moon surface', 'Moon surface outpost with craters and Earth in the sky', 'park'],
  ['real-estate office', 'A busy real-estate office with listing board and big window', 'studio'],
  ['courtroom', 'A wood-paneled courtroom with a judge bench, seal and jury box', 'studio'],
  ['press conference room', 'Press conference room with podium, mic, banner and cameras', 'studio'],
  ['library', 'A quiet library with tall bookshelves, an arched window and a reading table', 'library'],
  ['restaurant', 'A cozy bistro restaurant at night with a bar and round tables', 'restaurant'],
  ['street', 'Main street storefronts with a cafe and bookshop at dusk', 'street'],
  ['generic interior', 'A cozy apartment living room with a sofa and a window', 'apartment'],
  ['generic exterior', 'A generic outdoor street', 'street']
];

test('backdrops validate, inspect and render for every set, lighting and era', t => {
  const expectedSets = ['spaceship', 'moon', 'office', 'courtroom', 'press', 'library', 'restaurant', 'street', 'interior'];
  const detected = new Set();
  for (const [name, description, location] of BACKDROP_CASES) {
    const {set} = detectBackdropSet({description, location});
    detected.add(set);
    for (const lighting of ['day', 'dusk', 'night']) {
      for (const era of ['', 'retro 1970s sci-fi', '1980s neon', 'futuristic cyberpunk']) {
        const art = createBackdrop({description, location, lighting, era, seed: `seed-${name}`});
        assert.equal(art.width, 1280);
        assert.equal(art.height, 720);
        assert.deepEqual(normalizeVectorArt(art), art, 'artwork should already be normalized');
        const info = inspectVectorArt(art);
        assert.equal(info.ok, true, `${name}/${lighting}/${era || 'modern'} failed inspection: ${info.issues.join('; ')}`);
        assert.ok(info.itemCount <= 160, 'item budget');
        assert.ok(info.colors.length <= 48, 'color budget');
        assert.ok(info.gradients <= 24, 'gradient budget');
        if (lighting === 'day' && era === '') {
          // Distinct sets should not collapse to the tiny fallback document.
          assert.ok(info.itemCount > 20, `${name} produced only ${info.itemCount} items (fallback?)`);
        }
      }
    }
  }
  for (const set of expectedSets) assert.ok(detected.has(set), `expected to detect set ${set}`);
  assert.equal(detectEra('retro 1970s sci-fi'), 'retro70s');
  assert.equal(parseLighting('dim'), 'night');

  // Palette overrides apply without breaking validation; invalid overrides are ignored.
  const custom = createBackdrop({description: 'A courtroom drama', lighting: 'night', palette: {accent: '#ff3366', wall: '#223344', bogus: 'not-a-color'}, seed: 'p'});
  assert.equal(inspectVectorArt(custom).ok, true);
  assert.ok(inspectVectorArt(createBackdrop({description: 'spaceship bridge', palette: ['#ff3366', '#22ddaa', '#ffee88']})).ok);

  // Determinism + seed variation + custom size.
  const a = createBackdrop({description: 'A quiet library with tall bookshelves', location: 'library', seed: 'same'});
  const b = createBackdrop({description: 'A quiet library with tall bookshelves', location: 'library', seed: 'same'});
  const c = createBackdrop({description: 'A quiet library with tall bookshelves', location: 'library', seed: 'other'});
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  const small = createBackdrop({description: 'courtroom', width: 640, height: 360});
  assert.equal(small.width, 640); assert.equal(small.height, 360);
  assert.equal(inspectVectorArt(small).ok, true);

  // backdropForScene derives from scene + visual; keeps valid existing art; replaces broken art.
  const sceneArt = backdropForScene({id: 's1', title: 'Locked In', location: 'library', lighting: 'night', description: 'The locked reading room after dark'}, {visual: {artDirection: 'retro 1970s'}, seed: 'scene-seed'});
  assert.equal(inspectVectorArt(sceneArt).ok, true);
  const kept = backdropForScene({id: 's2', location: 'library', backdrop: a}, {});
  assert.deepEqual(kept, a);
  const repaired = backdropForScene({id: 's3', location: 'library', description: 'A library', backdrop: {version: 1, width: 10, height: 10, items: []}}, {});
  assert.equal(inspectVectorArt(repaired).ok, true);

  // Real canvas rendering (skipped if the optional @napi-rs/canvas is unavailable).
  if (!createCanvas) { t.diagnostic('@napi-rs/canvas unavailable; skipping pixel render assertions'); return; }
  const started = Date.now();
  for (const [name, description, location] of BACKDROP_CASES) {
    const art = createBackdrop({description, location, lighting: name === 'restaurant' ? 'night' : 'day', era: name === 'spaceship bridge' ? 'retro 1970s sci-fi' : '', seed: name});
    const canvas = createCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    assert.doesNotThrow(() => drawVectorBackdrop(ctx, art, 0.7, {width: 320, height: 180}));
    const data = ctx.getImageData(0, 0, 320, 180).data;
    let min = 255, max = 0;
    for (let i = 0; i < data.length; i += 4 * 53) {
      const luma = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
      if (luma < min) min = luma; if (luma > max) max = luma;
    }
    assert.ok(max - min > 60, `${name} rendered as a flat/blank frame (luma range ${min.toFixed(0)}–${max.toFixed(0)})`);
  }
  assert.ok(Date.now() - started < 8000, 'backdrop render check should stay fast');
});

test('suggestSceneProps returns valid renderable standard and vector props', () => {
  const scenes = [
    {id: 'press', title: 'Press Conference', location: 'studio', description: 'The mayor holds a press conference at the podium with a microphone', lines: [{text: 'Testing, one two.', action: 'taps the microphone'}]},
    {id: 'bridge', title: 'Bridge', location: 'studio', description: 'The crew argues at the spaceship bridge console'},
    {id: 'library', title: 'Reading Room', location: 'library', description: 'She searches the bookshelf for a hidden manuscript, then sips coffee'},
    {id: 'kitchen', title: 'Kitchen', location: 'kitchen', description: 'The chef stirs a pot and pours coffee near the fridge'},
    {id: 'party', title: 'Surprise Party', location: 'apartment', description: 'A birthday party with cake, balloons and a bouquet of flowers'},
    {id: 'court', title: 'Court', location: 'studio', description: 'The lawyer presents Exhibit A at the podium'}
  ];
  for (const scene of scenes) {
    const props = suggestSceneProps(scene, {artDirection: 'retro'});
    assert.ok(props.length >= 2 && props.length <= 6, `${scene.id}: expected 2–6 props, got ${props.length}`);
    assert.equal(new Set(props.map(p => p.id)).size, props.length, 'prop ids must be unique');
    for (const p of props) {
      assert.ok(propKinds.includes(p.kind), `unknown prop kind ${p.kind}`);
      assert.ok(p.x >= 0 && p.x <= 1280 && p.y >= 0 && p.y <= 720, 'prop inside the stage');
      assert.ok(p.scale > 0 && p.scale <= 20);
      if (p.kind === 'vector') {
        assert.ok(p.art, 'vector props carry art');
        const info = inspectVectorArt(p.art);
        assert.equal(info.ok, true, `vector prop art for ${p.id} failed inspection: ${info.issues.join('; ')}`);
      }
      // Validate through the real stage validator used by episodes/library.
      assert.doesNotThrow(() => normalizeStage({version: 1, actors: [{id: 'actor-1', name: 'Host'}], scenes: [{id: scene.id, name: scene.title, location: locations.includes(scene.location) ? scene.location : 'studio', placements: [], props: [p]}]}));
    }
  }
  const press = suggestSceneProps(scenes[0], {});
  assert.ok(press.some(p => p.kind === 'mic'));
  const bridge = suggestSceneProps(scenes[1], {});
  assert.ok(bridge.some(p => p.kind === 'vector' && p.art));
  const library = suggestSceneProps(scenes[2], {});
  assert.ok(library.some(p => p.kind === 'vector' && p.id.startsWith('prop-bookshelf')));
  // Same scene + seed is deterministic.
  assert.deepEqual(suggestSceneProps(scenes[2], {}), suggestSceneProps(scenes[2], {}));
  // Prop artwork helper is valid for every documented kind.
  for (const kind of ['console', 'coffee-machine', 'bookshelf', 'something-else']) {
    const art = createPropArt(kind);
    assert.equal(inspectVectorArt(art).ok, true);
    assert.ok(art.width <= 2048 && art.height <= 2048);
  }
});

// ---------------------------------------------------------------------------
// Creative resource resolution (in-process library + Forge, no server)
// ---------------------------------------------------------------------------
test('resolveResources searches library, publishes through Forge, reuses and falls back with warnings', async t => {
  const {library, forge} = withLibrary(t, {defaultReviewPolicy: 'review'});
  const project = {id: 'cp-res', creative: {visual: {artDirection: 'retro 1970s sci-fi'}}};
  const needs = [
    {kind: 'prop', sceneId: 's1', description: 'A microphone for the press conference', spec: {kind: 'mic', name: 'Press microphone', label: 'PRESS', color: '#d64545'}},
    {kind: 'vector', sceneId: 's2', description: 'A spaceship navigation console', spec: {name: 'Bridge console'}},
    {kind: 'scene', sceneId: 's3', description: 'A locked library reading room at night', spec: {location: 'library', lighting: 'night', name: 'Locked reading room'}},
    {kind: 'prop', sceneId: 's1', description: 'A coffee machine for the green room'}
  ];
  const startTotal = readLibrary(library, {status: 'all', limit: 1}).total;
  const first = await resolveResources({project, needs, library, forge, env: {actor: 'test-director'}});
  assert.equal(first.created, 4);
  assert.equal(first.reused, 0);
  assert.equal(first.failed, 0);
  assert.deepEqual(first.warnings, []);
  assert.equal(first.applied.length, 4);
  assert.deepEqual(Object.keys(first.appliedByScene).sort(), ['s1', 's2', 's3']);
  assert.ok(first.queries.length >= 4, 'library search queries are recorded');
  assert.ok(first.queries.every(q => typeof q.query === 'string' && q.type));
  assert.equal(first.forgeRequests.length, 4);
  assert.ok(first.forgeRequests.every(r => r.status === 'fulfilled' && r.policy === 'autoPublish'));
  for (const item of first.items) {
    assert.equal(item.status, 'created');
    assert.equal(item.source, 'forge');
    assert.equal(item.applied, true);
    assert.ok(item.pin?.id && item.pin?.version);
    const row = libraryItem(library, item.id, item.version);
    assert.ok(row, 'published row exists in library');
    assert.equal(row.status, 'published', 'review-policy Forge request is approved and published');
    assert.deepEqual(row.data, item.data);
  }
  assert.equal(first.items[0].data.kind, 'mic');
  assert.equal(first.items[1].data.kind, 'vector');
  assert.equal(inspectVectorArt(first.items[1].data.art).ok, true);
  assert.equal(first.items[2].data.location, 'library');
  assert.equal(first.items[2].data.lighting, 'night');
  assert.equal(first.items[2].data.name, 'Locked reading room');
  assert.equal(first.items[3].data.kind, 'vector', 'coffee machine becomes original vector artwork');
  assert.equal(inspectVectorArt(first.items[3].data.art).ok, true);
  assert.equal(readLibrary(library, {status: 'all', limit: 1}).total, startTotal + 4);

  // Second run reuses the published library items without creating new rows.
  const second = await resolveResources({project, needs, library, forge});
  assert.equal(second.created, 0);
  assert.equal(second.reused, 4);
  assert.equal(second.failed, 0);
  assert.equal(second.items[0].source, 'library');
  assert.equal(second.items[0].matchedBy, 'library-search');
  assert.deepEqual(second.items.map(i => [i.id, i.version]), first.items.map(i => [i.id, i.version]));
  assert.equal(readLibrary(library, {status: 'all', limit: 1}).total, startTotal + 4);

  // reviewPolicy 'review' leaves a request in review unless approval is requested.
  const reviewNeeds = [{kind: 'prop', sceneId: 's4', description: 'A velvet rope for the gala entrance', spec: {kind: 'podium', name: 'Gala podium', color: '#7b2d8e'}}];
  const review = await resolveResources({project, needs: reviewNeeds, library, forge, env: {reviewPolicy: 'review'}});
  assert.equal(review.items[0].status, 'review');
  assert.equal(review.items[0].applied, false);
  assert.equal(review.review, 1);
  assert.ok(review.warnings.some(w => /awaiting review/i.test(w)));
  assert.equal(libraryItem(library, review.items[0].id, review.items[0].version).status, 'review');
  const approved = await resolveResources({project, needs: reviewNeeds, library, forge, env: {reviewPolicy: 'review', approveReview: true}});
  assert.equal(approved.items[0].status, 'created');
  assert.equal(approved.items[0].applied, true);
  assert.equal(libraryItem(library, approved.items[0].id, approved.items[0].version).status, 'published');

  // Failure fallback: a failing Forge with an empty library produces inline art + honest warnings.
  const failing = {submit() { throw new Error('forge exploded'); }, run() {}, approve() {}};
  const {library: freshLibrary} = withLibrary(t);
  const fallbackNeeds = [
    {kind: 'prop', sceneId: 's5', description: 'A golden trophy box for the awards gala', spec: {kind: 'box', name: 'Awards trophy box', label: 'AWARDS', color: '#ffcc00'}},
    {kind: 'vector', sceneId: 's5', description: 'A weather console for the moon outpost', spec: {name: 'Moon console'}},
    {kind: 'scene', sceneId: 's6', description: 'A retro 1970s spaceship bridge', spec: {location: 'studio', lighting: 'dusk', name: 'Retro bridge'}},
    {kind: 'graphics', sceneId: 's6', description: 'A breaking news banner'}
  ];
  const failedRun = await resolveResources({project, needs: fallbackNeeds, library: freshLibrary, forge: failing});
  assert.equal(failedRun.created, 0);
  assert.equal(failedRun.reused, 0);
  assert.equal(failedRun.failed, 4);
  assert.equal(failedRun.applied.length, 4);
  assert.ok(failedRun.warnings.some(w => /forge exploded/.test(w)));
  const [fbProp, fbVector, fbScene, fbGraphics] = failedRun.items;
  assert.equal(fbProp.status, 'fallback');
  assert.equal(fbProp.source, 'inline');
  assert.equal(fbProp.applied, true);
  assert.ok(fbProp.warning.includes('forge exploded'));
  assert.equal(fbProp.data.kind, 'box');
  assert.equal(fbProp.data.label, 'AWARDS');
  assert.equal(fbVector.data.kind, 'vector');
  assert.equal(inspectVectorArt(fbVector.data.art).ok, true);
  assert.equal(fbScene.data.location, 'studio');
  assert.equal(fbScene.data.lighting, 'dusk');
  assert.equal(inspectVectorArt(fbScene.data.backdrop).ok, true);
  assert.doesNotThrow(() => normalizeStage({version: 1, actors: [{id: 'actor-1', name: 'Host'}], scenes: [{id: 's6', name: 'Check', location: 'studio', placements: [], props: [fbProp.data, fbVector.data]}]}));
  assert.equal(fbGraphics.status, 'fallback');
  assert.ok(Array.isArray(fbGraphics.data.cues) && fbGraphics.data.cues.length === 1);

  // No library and no forge at all: still resolves with inline fallbacks and warnings.
  const bare = await resolveResources({needs: [{kind: 'prop', sceneId: 's7', description: 'A microphone on a stand'}, {kind: 'scene', sceneId: 's7', description: 'A quiet library'}]});
  assert.equal(bare.failed, 2);
  assert.equal(bare.applied.length, 2);
  assert.ok(bare.warnings.some(w => /library is not available/i.test(w)));
  assert.ok(bare.warnings.some(w => /Asset Forge is not available/i.test(w)));
  assert.ok(bare.items.every(i => i.source === 'inline' && i.fallback === true && i.item));

  // Unsupported needs are reported, not crashed on.
  const bad = await resolveResources({needs: [{kind: 'spaceship', description: '???'}]});
  assert.equal(bad.failed, 1);
  assert.equal(bad.items[0].status, 'failed');

  // Spec shaping respects Forge's declarative field whitelist and the 6 KiB spec cap.
  const shaped = forgeSpecForNeed('prop', {description: 'A microphone', spec: {kind: 'mic', x: 10, y: 20, ownerId: 'nope', label: 'HELLO', color: '#ff0000'}}, 'prop');
  assert.deepEqual(Object.keys(shaped).filter(k => k === 'x' || k === 'y' || k === 'ownerId'), []);
  assert.equal(shaped.kind, 'mic');
  assert.equal(shaped.label, 'HELLO');
  assert.ok(forgeIdempotencyKey({projectId: 'cp-1', sceneId: 's1', need: needs[0], kind: 'prop'}).length <= 128);
  assert.equal(forgeIdempotencyKey({projectId: 'cp-1', sceneId: 's1', need: needs[0], kind: 'prop'}), forgeIdempotencyKey({projectId: 'cp-1', sceneId: 's1', need: needs[0], kind: 'prop'}));
});

test('saveReusable saves published and draft characters, scenes and assets that pass library import', async t => {
  const {library} = withLibrary(t);
  const project = {id: 'cp-save'};
  const cast = resolveCast([{id: 'maya', name: 'Maya Chen', role: 'Host', actorId: 'maya', description: 'young host'}], {catalog: {characters: []}});
  const character = {...cast[0]};
  const savedChar = await saveReusable({kind: 'character', character, library, scopes: ['edit'], project});
  assert.equal(savedChar.ok, true, savedChar.error);
  assert.equal(savedChar.status, 'published');
  assert.equal(savedChar.item.type, 'character');
  assert.equal(savedChar.item.id, 'conv-character-maya');
  assert.equal(savedChar.item.version, '1.0.0');
  assert.equal(savedChar.item.data.rig, null);
  assert.equal(libraryItem(library, savedChar.item.id, '1.0.0').status, 'published');

  // Re-saving identical content reuses the publication; changed content bumps patch.
  const again = await saveReusable({kind: 'character', character, library, scopes: ['edit'], project});
  assert.equal(again.ok, true);
  assert.equal(again.reused, true);
  assert.equal(again.item.version, '1.0.0');
  const changed = await saveReusable({kind: 'character', character: {...character, role: 'Anchor'}, library, scopes: ['edit'], project});
  assert.equal(changed.ok, true, changed.error);
  assert.equal(changed.item.version, '1.0.1');
  assert.equal(changed.item.data.role, 'Anchor');
  // Draft save.
  const draft = await saveReusable({kind: 'character', character: {...character, id: 'maya-draft', actorId: 'maya-draft', name: 'Draft Maya'}, library, scopes: ['edit'], publish: false});
  assert.equal(draft.ok, true, draft.error);
  assert.equal(draft.status, 'draft');
  assert.equal(libraryItem(library, draft.item.id, draft.item.version).status, 'draft');
  // Publishing that draft later via saveReusable promotes it (no duplicate row).
  const promoted = await saveReusable({kind: 'character', character: {...character, id: 'maya-draft', actorId: 'maya-draft', name: 'Draft Maya'}, library, scopes: ['edit'], publish: true});
  assert.equal(promoted.ok, true, promoted.error);
  assert.equal(promoted.status, 'published');
  assert.equal(promoted.item.version, draft.item.version);

  // Scene with generated backdrop + standard and vector props.
  const backdrop = backdropForScene({id: 'press-room', title: 'Press Room', location: 'studio', lighting: 'dusk', description: 'A press conference room with a podium'}, {visual: {artDirection: 'retro'}});
  const props = suggestSceneProps({id: 'press-room', title: 'Press Room', location: 'studio', description: 'Press conference at the podium with a microphone'}, {});
  const scene = {id: 'press-room', name: 'Press Room', location: 'studio', lighting: 'dusk', description: 'A press conference room', backdrop, props};
  const savedScene = await saveReusable({kind: 'scene', scene, library, scopes: ['edit'], project});
  assert.equal(savedScene.ok, true, savedScene.error);
  assert.equal(savedScene.status, 'published');
  assert.equal(savedScene.item.type, 'scene');
  assert.equal(savedScene.item.data.location, 'studio');
  assert.equal(savedScene.item.data.lighting, 'dusk');
  assert.equal(inspectVectorArt(savedScene.item.data.backdrop).ok, true);
  assert.ok(savedScene.item.data.props.length >= 2);
  assert.ok(savedScene.item.data.props.some(p => p.kind === 'mic'));

  // Assets: standard prop, vector prop, motion draft.
  const savedProp = await saveReusable({kind: 'asset', asset: {type: 'prop', id: 'press-mic', name: 'Press mic', data: {kind: 'mic', x: 640, y: 570, z: 640, scale: 1, color: '#d64545', label: 'PRESS'}}, library, scopes: ['edit']});
  assert.equal(savedProp.ok, true, savedProp.error);
  assert.equal(savedProp.item.type, 'prop');
  assert.equal(savedProp.item.data.kind, 'mic');
  const vectorArt = createPropArt('console');
  const savedVector = await saveReusable({kind: 'asset', asset: {type: 'prop', id: 'bridge-console', name: 'Bridge console', data: {kind: 'vector', x: 400, y: 600, scale: 1, art: vectorArt}}, library, scopes: ['edit']});
  assert.equal(savedVector.ok, true, savedVector.error);
  assert.equal(savedVector.item.data.kind, 'vector');
  assert.equal(inspectVectorArt(savedVector.item.data.art).ok, true);
  const savedMotion = await saveReusable({kind: 'asset', asset: {type: 'motion', id: 'conv-wave', name: 'Wave hello', data: {gesture: 'wave', duration: 1.2}}, library, scopes: ['edit'], publish: false});
  assert.equal(savedMotion.ok, true, savedMotion.error);
  assert.equal(savedMotion.status, 'draft');
  assert.equal(savedMotion.item.data.id, 'conv-wave');

  // Every saved shape passes library normalization via a fresh preview import
  // (new id/version avoids touching the saved rows; preview always rolls back).
  const rev0 = readLibrary(library, {status: 'all', limit: 1}).revision;
  for (const [item, name] of [[savedChar.item, 'character'], [savedScene.item, 'scene'], [savedProp.item, 'prop'], [savedVector.item, 'vector prop'], [savedMotion.item, 'motion']]) {
    const probe = {...item, id: `${item.id}-probe`, version: '9.9.9', status: 'published'};
    let preview;
    assert.doesNotThrow(() => { preview = library(new URLSearchParams(), {revision: rev0, action: 'import', items: [probe], preview: true}, ['edit']); }, `${name} shape must pass library preview/import`);
    assert.equal(preview.preview, true);
  }
  assert.equal(readLibrary(library, {status: 'all', limit: 1}).revision, rev0, 'preview imports must not advance the library revision');

  // Graceful failures.
  const noLib = await saveReusable({kind: 'character', character, library: null});
  assert.equal(noLib.ok, false);
  assert.match(noLib.error, /library/i);
  const noScope = await saveReusable({kind: 'character', character, library, scopes: []});
  assert.equal(noScope.ok, false);
  assert.equal(noScope.code, 403);
  const badAsset = await saveReusable({kind: 'asset', asset: {type: 'motion', name: 'Bad motion', data: {keys: 'nope'}}, library, scopes: ['edit']});
  assert.equal(badAsset.ok, false);
  const badVector = await saveReusable({kind: 'asset', asset: {type: 'prop', name: 'Broken vector', data: {kind: 'vector', x: 100, y: 100}}, library, scopes: ['edit']});
  assert.equal(badVector.ok, false);
});
