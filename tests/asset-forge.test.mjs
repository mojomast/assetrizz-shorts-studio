import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createLibrary} from '../server/library.mjs';
import {createForge, forgeRequest, forgeKeyTag, listPresets} from '../server/asset-forge.mjs';
import {
  FORGE_VERSION, normalizeSpec, specHashOf, generateAsset, contentHash, candidateIdForSpecHash
} from '../lib/asset-forge.mjs';
import {normalizeMotion, sampleMotion} from '../lib/motions.mjs';
import {applyItem} from '../lib/apply-item.mjs';
import {starterItems} from '../lib/starter.mjs';

const STARTER_COUNT = starterItems.length;

function setup(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'forge-'));
  let clock = 1_700_000_000_000;
  let library = createLibrary(dir);
  const now = () => ++clock;
  let forge = createForge(library, {now, maxAttempts: 3, ...options});
  t.after(() => {
    try { library.close(); } catch {}
    rmSync(dir, {recursive: true, force: true});
  });
  const read = (query = 'status=all&limit=500') => library(new URLSearchParams(query));
  const revision = () => library(new URLSearchParams({limit: 1})).revision;
  const total = () => library(new URLSearchParams('status=all&limit=1')).total;
  const request = id => read().requests.find(entry => entry.id === id);
  const item = (ref) => {
    const page = library(new URLSearchParams({status: 'all', id: ref.id, version: ref.version, limit: 5}));
    return page.items.find(entry => entry.id === ref.id && entry.version === ref.version) ?? null;
  };
  const snapshotOf = () => {
    const state = read();
    return {revision: state.revision, total: state.total, items: JSON.stringify(state.items), requests: JSON.stringify(state.requests)};
  };
  function restart(nextOptions = {}) {
    library.close();
    library = createLibrary(dir);
    forge = createForge(library, {now, maxAttempts: 3, ...options, ...nextOptions});
    return forge;
  }
  return {
    dir, get library() { return library; }, get forge() { return forge; }, setForge(next) { forge = next; },
    now, read, revision, total, request, item, snapshotOf, restart
  };
}

function assertUnchanged(env, snapshot, message) {
  const after = env.snapshotOf();
  assert.equal(after.revision, snapshot.revision, `${message}: revision`);
  assert.equal(after.total, snapshot.total, `${message}: item count`);
  assert.equal(after.items, snapshot.items, `${message}: items`);
  assert.equal(after.requests, snapshot.requests, `${message}: requests`);
}

function rawRequest(env, fields) {
  const {revision} = env.library(new URLSearchParams({limit: 1}));
  return env.library(new URLSearchParams('status=all'), {revision, action: 'request', request: fields}, ['edit']);
}
function rawUpdate(env, request) {
  const {revision} = env.library(new URLSearchParams({limit: 1}));
  return env.library(new URLSearchParams('status=all'), {revision, action: 'update', request}, ['edit']);
}

// ---------------------------------------------------------------------------
test('full prop lifecycle: request -> review draft -> publish -> fulfilled pin -> production use', t => {
  const env = setup(t);
  const submitted = env.forge.submit({
    type: 'prop', description: 'A birthday cake with pink icing',
    spec: {kind: 'cake', color: '#ff66aa', label: 'HAPPY BIRTHDAY', name: 'Birthday cake', scale: 1.15},
    requestedBy: 'mira', priority: 'high', idempotencyKey: 'cake-1'
  });
  assert.equal(submitted.created, true);
  assert.equal(submitted.revision, 1);
  assert.equal(submitted.item, null);
  const queued = submitted.request;
  assert.equal(queued.status, 'open');
  assert.equal(queued.type, 'prop');
  assert.equal(queued.reviewPolicy, 'review');
  assert.equal(queued.requestedBy, 'mira');
  assert.equal(queued.priority, 'high');
  assert.equal(queued.idempotencyKey, 'cake-1');
  assert.equal(queued.attempts, 0);
  assert.deepEqual(queued.diagnostics, []);
  assert.equal(queued.spec.kind, 'cake');
  assert.equal(queued.spec.color, '#ff66aa');
  assert.equal(queued.spec.label, 'HAPPY BIRTHDAY');
  assert.equal(queued.spec.name, 'Birthday cake');
  assert.equal(queued.spec.scale, 1.15);
  assert.equal(queued.specHash, specHashOf(queued.spec));
  assert.equal(queued.generatorVersion, FORGE_VERSION);
  assert.equal(typeof queued.submittedAt, 'number');

  const ran = env.forge.run(queued.id);
  assert.equal(ran.revision, 4, 'claim + review draft save + request review');
  assert.equal(ran.request.status, 'review');
  assert.equal(ran.request.attempts, 1);
  assert.equal(ran.reused, false);
  assert.match(ran.request.candidate.id, /^forge-prop-[0-9a-f]{10}$/);
  assert.equal(ran.request.candidate.version, '1.0.0');
  assert.equal(ran.item.status, 'review');
  assert.equal(ran.item.name, 'Birthday cake');
  assert.equal(ran.item.type, 'prop');
  assert.equal(ran.item.data.kind, 'cake');
  assert.equal(ran.item.data.color, '#ff66aa');
  assert.equal(ran.item.data.label, 'HAPPY BIRTHDAY');
  assert.equal(ran.item.data.scale, 1.15);
  assert.equal(ran.item.provenance.requestId, queued.id);
  assert.equal(ran.item.provenance.generator, 'asset-forge');
  assert.equal(ran.item.provenance.generatorVersion, FORGE_VERSION);
  assert.equal(ran.item.license.name, 'MIT');
  assert.match(ran.item.license.terms, /MIT-compatible/);
  assert.equal(ran.item.review.policy, 'review');
  assert.equal(ran.item.hash, contentHash('prop', ran.item.data));
  assert.ok(ran.item.tags.includes('forge'));
  assert.ok(ran.item.tags.includes(forgeKeyTag(queued.specHash)));
  assert.deepEqual(ran.evidence.candidate, ran.request.candidate);
  assert.equal(ran.evidence.hash, ran.item.hash);
  assert.deepEqual(ran.evidence.validated, ['library:preview', 'library:review-draft']);
  assert.equal(ran.evidence.provenance.requestId, queued.id);
  assert.equal(ran.diagnostics.length, 0);
  assert.equal(env.total(), STARTER_COUNT + 1);
  assert.equal(env.read('status=published&id=' + ran.item.id).total, 0);

  // Replay is idempotent while the draft awaits approval.
  const replay = env.forge.run(queued.id);
  assert.equal(replay.ran, false);
  assert.equal(replay.revision, ran.revision);
  assert.equal(env.request(queued.id).attempts, 1);

  const approved = env.forge.approve(queued.id, {actor: 'editor-pia'});
  assert.equal(approved.revision, ran.revision + 2, 'publish + fulfill');
  assert.equal(approved.request.status, 'fulfilled');
  assert.deepEqual(approved.request.resource, ran.request.candidate);
  assert.deepEqual(approved.resource, ran.request.candidate);
  assert.equal(approved.request.resolution, 'generated');
  assert.equal(approved.request.reused, false);
  assert.equal(approved.request.approvedBy, 'editor-pia');
  assert.equal(typeof approved.request.publishedAt, 'number');
  assert.equal(typeof approved.request.resolvedAt, 'number');
  assert.equal(approved.item.status, 'published');
  assert.ok(approved.evidence.validated.includes('library:published'));
  const published = env.read(`status=published&id=${ran.item.id}&version=1.0.0`);
  assert.equal(published.total, 1);
  assert.equal(published.items[0].hash, ran.item.hash);

  const again = env.forge.approve(queued.id, {actor: 'editor-pia'});
  assert.equal(again.approved, false);
  assert.equal(again.revision, approved.revision);
  assert.equal(again.request.status, 'fulfilled');

  // The fulfilled pin is usable in a production: applyItem embeds the prop and
  // records the exact resource pin in the episode.
  const episode = {
    id: 'forge-production', title: 'Cake scene', kind: 'talk', cast: ['Host'],
    lines: [{speaker: 0, text: 'Bring the cake.', duration: 2}],
    stage: {
      version: 1, actors: [{id: 'actor-1', name: 'Host'}],
      scenes: [{id: 'main', name: 'Main', location: 'kitchen', placements: [{actorId: 'actor-1', x: 640, y: 600}], props: []}]
    }
  };
  const staged = applyItem(published.items[0], episode, {sceneId: 'main', lineIndex: 0});
  assert.deepEqual(staged.resources, [{id: ran.item.id, version: '1.0.0'}]);
  const placed = staged.stage.scenes[0].props[0];
  assert.equal(placed.kind, 'cake');
  assert.equal(placed.color, '#ff66aa');
  assert.equal(placed.label, 'HAPPY BIRTHDAY');
});

// ---------------------------------------------------------------------------
test('motion lifecycle: gesture preset, declarative keyframe template and custom keyframes', t => {
  const env = setup(t);
  const gesture = env.forge.execute({
    type: 'motion', description: 'A celebratory gesture for the winner',
    spec: {gesture: 'celebrate', side: 'left', intensity: 0.6, duration: 1.5, loop: false, name: 'Forge cheer'}
  });
  assert.equal(gesture.request.status, 'review');
  assert.equal(gesture.item.status, 'review');
  assert.equal(gesture.item.type, 'motion');
  assert.equal(gesture.item.name, 'Forge cheer');
  assert.deepEqual(normalizeMotion(gesture.item.data), gesture.item.data);
  assert.equal(gesture.item.data.id, 'forge-celebrate');
  assert.equal(gesture.item.data.duration, 1.5);
  assert.equal(gesture.item.data.loop, false);
  assert.ok(gesture.item.data.keys.length > 3);
  assert.equal(gesture.item.provenance.requestId, gesture.request.id);
  const pose = sampleMotion(gesture.item.data, 0.5);
  assert.ok(Number.isFinite(pose.right_wrist[0]) && Number.isFinite(pose.head_angle));
  // The generated clip is usable inside an episode motion list as-is.
  assert.deepEqual(normalizeMotion(JSON.parse(JSON.stringify(gesture.item.data))), gesture.item.data);

  const approved = env.forge.approve(gesture.request.id);
  assert.equal(approved.request.status, 'fulfilled');
  assert.equal(approved.item.status, 'published');
  assert.deepEqual(approved.request.resource, {id: gesture.item.id, version: '1.0.0'});

  const template = env.forge.execute({type: 'motion', description: 'A curious tilt reaction', preset: 'curious-tilt'});
  assert.equal(template.request.status, 'review');
  assert.equal(template.request.spec.source, 'keyframes');
  assert.equal(template.item.data.id, 'forge-curious-tilt');
  assert.deepEqual(template.item.data, normalizeMotion(template.item.data));
  assert.ok(template.item.data.keys.some(key => key.head_angle >= 12));
  assert.equal(env.forge.approve(template.request.id).request.status, 'fulfilled');

  const custom = env.forge.execute({
    type: 'motion', description: 'A hand-authored nod',
    spec: {
      name: 'Custom nod', duration: 1.5, loop: false,
      keyframes: [{at: 0}, {at: 0.5, head_angle: 10, right_wrist: [-20, -30], ease: 'linear'}, {at: 1}]
    }
  });
  assert.equal(custom.request.status, 'review');
  assert.equal(custom.item.data.keys.length, 3);
  assert.equal(custom.item.data.keys[0].ease, 'smooth');
  assert.equal(custom.item.data.keys[1].ease, 'linear');
  assert.equal(custom.item.data.keys[1].right_wrist[0], -20);
  assert.equal(env.forge.approve(custom.request.id).request.status, 'fulfilled');

  // Reserved stock clip IDs are rejected before any write.
  const before = env.snapshotOf();
  for (const clipId of ['wave', 'auto', 'idle', '../bad']) {
    assert.throws(() => env.forge.submit({type: 'motion', description: 'Reserved clip ' + clipId, spec: {gesture: 'wave', clipId}}), {status: 400});
  }
  assertUnchanged(env, before, 'reserved motion IDs');
});

// ---------------------------------------------------------------------------
test('reuse links existing published assets by hash, forge tag and name+tags; reuse:false forces generation', t => {
  const env = setup(t);
  assert.equal(env.total(), STARTER_COUNT);
  const viaBrief = env.forge.execute({type: 'prop', description: 'We need a refrigerator for the kitchen'});
  assert.equal(viaBrief.request.spec.preset, 'fridge');
  assert.equal(viaBrief.request.status, 'fulfilled');
  assert.equal(viaBrief.reused, true);
  assert.equal(viaBrief.request.resolution, 'reused');
  assert.equal(viaBrief.request.reused, true);
  assert.deepEqual(viaBrief.request.resource, {id: 'fridge', version: '1.0.0'});
  assert.equal(viaBrief.item.name, 'Kitchen refrigerator');
  assert.equal(viaBrief.request.attempts, 1);
  assert.equal(viaBrief.evidence.reuse.matchedBy, 'hash');
  assert.equal(viaBrief.evidence.reuse.resource.id, 'fridge');
  assert.ok(viaBrief.evidence.validated.includes('library:published'));
  assert.equal(env.total(), STARTER_COUNT, 'no duplicate row was generated');
  assert.equal(viaBrief.revision, viaBrief.request.updated, 'claim + fulfill only');

  // Starter-backed presets across the other types resolve to their existing
  // published starter items without adding rows.
  for (const [type, preset, expected] of [
    ['scene', 'kitchen', 'gilded-kitchen'], ['scene', 'classroom', 'room-12'],
    ['camera', 'wide', 'house-wide'], ['camera', 'speaker', 'speaker-close'],
    ['character', 'marnie', 'marnie'], ['character', 'milo', 'milo'],
    ['graphics', 'breaking-news', 'breaking-news-banner'], ['graphics', 'credits', 'rolling-credits']
  ]) {
    const result = env.forge.execute({type, description: `Reuse ${type} ${preset}`, preset});
    assert.equal(result.request.status, 'fulfilled', `${type}/${preset}`);
    assert.equal(result.reused, true, `${type}/${preset} reused`);
    assert.equal(result.resource.id, expected, `${type}/${preset} target`);
    assert.equal(result.evidence.reuse.matchedBy, 'hash');
  }
  assert.equal(env.total(), STARTER_COUNT);

  // Tier 2: a published item carrying the forge spec fingerprint tag is
  // linked even when its stored payload differs (for example an older
  // generator version with a different anchor).
  const tagSpec = normalizeSpec({type: 'prop', preset: 'fridge', color: '#123456'});
  const tagHash = specHashOf(tagSpec);
  const priorData = {id: 'fridge', kind: 'fridge', x: 700, y: 560, z: 640, scale: 1, color: '#654321', label: 'PRIOR'};
  const priorItem = {
    id: 'prior-forge-fridge', version: '1.0.0', type: 'prop', name: 'Previous forge refrigerator',
    description: 'Published before a generator change.', tags: ['forge', forgeKeyTag(tagHash)], data: priorData,
    dependencies: [], provenance: {source: 'Studio original'}, license: {name: 'MIT'}, status: 'published'
  };
  const live = env.library(new URLSearchParams({limit: 1})).revision;
  env.library(new URLSearchParams(), {revision: live, action: 'import', items: [priorItem]}, ['edit']);
  const afterImport = env.total();
  const tagReuse = env.forge.execute({type: 'prop', description: 'A dark red refrigerator', spec: {preset: 'fridge', color: '#123456'}});
  assert.equal(tagReuse.request.status, 'fulfilled');
  assert.equal(tagReuse.reused, true);
  assert.equal(tagReuse.evidence.reuse.matchedBy, 'tag');
  assert.deepEqual(tagReuse.resource, {id: 'prior-forge-fridge', version: '1.0.0'});
  assert.equal(env.total(), afterImport);

  // Tier 3: same type, folded name and signature tags link a published item
  // even when the payload hash differs.
  const nameItem = {
    id: 'name-match-trophy', version: '1.0.0', type: 'prop', name: 'Name Match Widget',
    description: 'Manual publication.', tags: ['chair', 'alpha', 'beta', 'color-123456'],
    data: {id: 'trophy', kind: 'chair', x: 700, y: 560, z: 640, scale: 1, color: '#123456'},
    dependencies: [], provenance: {source: 'Studio original'}, license: {name: 'MIT'}, status: 'published'
  };
  env.library(new URLSearchParams(), {revision: env.revision(), action: 'import', items: [nameItem]}, ['edit']);
  const afterName = env.total();
  const nameReuse = env.forge.execute({
    type: 'prop', description: 'A widget by name', spec: {kind: 'chair', color: '#123456', name: 'Name Match Widget', tags: ['alpha', 'beta']}
  });
  assert.equal(nameReuse.request.status, 'fulfilled');
  assert.equal(nameReuse.reused, true);
  assert.equal(nameReuse.evidence.reuse.matchedBy, 'name');
  assert.deepEqual(nameReuse.resource, {id: 'name-match-trophy', version: '1.0.0'});
  assert.equal(env.total(), afterName);

  // reuse:false bypasses every reuse tier and generates a fresh candidate.
  const forced = env.forge.execute({type: 'prop', description: 'Generate a fresh fridge anyway', spec: {preset: 'fridge', reuse: false}});
  assert.equal(forced.request.status, 'review');
  assert.equal(forced.reused, false);
  assert.notEqual(forced.item.id, 'fridge');
  assert.equal(forced.item.hash, env.item({id: 'fridge', version: '1.0.0'}).hash, 'identical payload under a new asset ID');
  const forcedPublished = env.forge.approve(forced.request.id);
  assert.equal(forcedPublished.request.status, 'fulfilled');
  assert.deepEqual(forcedPublished.request.resource, {id: forced.item.id, version: '1.0.0'});
  assert.equal(env.total(), afterName + 1);

  // A second reuse:false request reuses the deterministic candidate ID and
  // skips the immutable 1.0.0 publication by choosing the next patch version.
  const again = env.forge.execute({type: 'prop', description: 'Another fresh fridge', spec: {preset: 'fridge', reuse: false}});
  assert.equal(again.request.status, 'review');
  assert.equal(again.item.id, forced.item.id);
  assert.equal(again.item.version, '1.0.1');
  assert.equal(again.request.candidate.version, '1.0.1');
});

// ---------------------------------------------------------------------------
test('every supported type generates through declarative specs and library validation', t => {
  const env = setup(t);
  const cases = [
    ['prop', 'A teal serving bowl', {kind: 'bowl', color: '#1f8a8a', label: 'CHOWDER', name: 'Chowder bowl', scale: 1.2}],
    ['camera', 'A left reaction frame', {shot: 'left', zoom: 2.1, focus: ['actor-1', 'cup-1'], name: 'Left focus'}],
    ['scene', 'A dusk kitchen set', {
      location: 'kitchen', lighting: 'night', name: 'Midnight kitchen',
      props: [
        {kind: 'fridge', x: 1050, y: 550, z: 640, scale: 1.05, color: '#d6e0e5', label: 'OPEN'},
        {kind: 'dishwasher', x: 880, y: 560, scale: 0.95},
        {kind: 'cake', x: 500, y: 590, color: '#fff1dc', label: 'SORRY'}
      ]
    }],
    ['character', 'A custom host rig', {
      name: 'Riley Forge', actorId: 'riley', role: 'Host',
      rig: {
        base: 'rigchar_001_average_workwear', fullBody: true, flip: true, scale: 1.1,
        parts: {hair: 'hair_bob'}, accessories: {neck_acc: {id: 'beaded_wooden_necklace_neck_acc', x: 2, y: -3, scale: 0.9}},
        clothing: {outfit: 'outfit_canvas_overalls_average'}
      }
    }],
    ['graphics', 'A custom score and chart package', {
      name: 'Match day graphics',
      cues: [
        {type: 'scoreboard', start: 0, duration: 6, title: 'HOME', detail: 'AWAY', scoreA: 3, scoreB: 2},
        {type: 'chart', start: 6.5, duration: 4, title: 'POSSESSION', detail: 'First half', percent: 57},
        {type: 'weather', start: 11, duration: 4, title: 'HARBOR', detail: 'Clear', celsius: 21},
        {type: 'ticker', start: 15.5, duration: 8, title: 'LIVE', detail: 'Fictional match day updates'}
      ]
    }],
    ['prop', 'A warm kitchen refrigerator', {preset: 'fridge', color: '#e35643', label: 'SNACKS'}],
    ['scene', 'A banquet hall at night', {preset: 'banquet', lighting: 'night'}]
  ];
  for (const [type, description, spec] of cases) {
    const result = env.forge.execute({type, description, spec});
    assert.ok(['review', 'fulfilled'].includes(result.request.status), `${description}: ${result.request.status}`);
    if (type !== 'scene' && type !== 'character') assert.equal(result.reused, false, description);
    assert.equal(result.item.type, type, description);
    assert.equal(result.item.provenance.requestId, result.request.id, description);
    assert.equal(result.item.provenance.generatorVersion, FORGE_VERSION, description);
    assert.equal(result.item.provenance.specHash, result.request.specHash, description);
    assert.equal(result.item.hash, contentHash(type, result.item.data), description);
    assert.ok(result.item.license && (result.item.license.name === 'MIT' || result.item.license === 'MIT'), description);
    assert.equal(result.item.status, 'review', description);
    const approved = env.forge.approve(result.request.id);
    assert.equal(approved.request.status, 'fulfilled', description);
    assert.equal(approved.item.status, 'published', description);
    assert.deepEqual(approved.request.resource, {id: result.item.id, version: result.item.version}, description);
  }
  const dishes = env.read('status=all&type=scene&limit=500').items;
  const customKitchen = dishes.find(entry => entry.name === 'Midnight kitchen');
  assert.equal(customKitchen.data.location, 'kitchen');
  assert.equal(customKitchen.data.lighting, 'night');
  assert.deepEqual(customKitchen.data.props.map(prop => prop.kind), ['fridge', 'dishwasher', 'cake']);
  assert.equal(customKitchen.data.props[0].label, 'OPEN');
  const host = env.read('status=published&type=character&limit=500').items.find(entry => entry.name === 'Riley Forge');
  assert.equal(host.data.rig.base, 'rigchar_001_average_workwear');
  assert.equal(host.data.rig.flip, true);
  assert.equal(host.data.rig.parts.hair, 'hair_bob');
  assert.equal(host.data.rig.accessories.neck_acc.x, 2);
  const graphics = env.read('status=published&type=graphics&limit=500').items.find(entry => entry.name === 'Match day graphics');
  assert.equal(graphics.data.cues.length, 4);
  assert.equal(graphics.data.cues[0].scoreA, 3);
  assert.equal(graphics.data.cues[1].percent, 57);

  // Every preset normalizes idempotently (the stored spec is revalidated on run).
  const presets = listPresets();
  for (const type of Object.keys(presets)) {
    for (const preset of presets[type]) {
      const once = normalizeSpec({type, preset}, {type});
      const twice = normalizeSpec(JSON.parse(JSON.stringify(once)), {type});
      assert.deepEqual(twice, once, `${type}/${preset} idempotent`);
    }
  }
});

// ---------------------------------------------------------------------------
test('invalid and malicious specs are rejected without partial writes', t => {
  const env = setup(t);
  const before = env.snapshotOf();
  const bad = [
    ['unknown type', {type: 'voice', description: 'Voice over'}],
    ['episode type', {type: 'episode', description: 'Whole episode'}],
    ['other type', {type: 'other', description: 'Raw json'}],
    ['unknown top-level field', {type: 'prop', description: 'x', evil: true}],
    ['unsafe spec field', {type: 'prop', description: 'x', spec: {kind: 'cup', eval: 'process.exit(1)'}}],
    ['prototype key', {type: 'prop', description: 'x', spec: JSON.parse('{"kind":"cup","__proto__":{"polluted":true}}')}],
    ['constructor rig slot', {type: 'character', description: 'x', spec: {name: 'X', rig: {base: 'rigchar_001_average_workwear', parts: {constructor: 'bad'}}}}],
    ['code gesture', {type: 'motion', description: 'x', spec: {gesture: 'wave;process.exit(1)'}}],
    ['keyframes out of order', {type: 'motion', description: 'x', spec: {keyframes: [{at: 0.5}, {at: 0.2}, {at: 1}]}}],
    ['keyframes extra key', {type: 'motion', description: 'x', spec: {keyframes: [{at: 0, onload: 'x'}, {at: 1}]}}],
    ['keyframes bad joint', {type: 'motion', description: 'x', spec: {keyframes: [{at: 0, right_wrist: [-20]}, {at: 1}]}}],
    ['keyframes range', {type: 'motion', description: 'x', spec: {keyframes: [{at: 0, head_angle: 999}, {at: 1}]}}],
    ['gesture and keyframes', {type: 'motion', description: 'x', spec: {gesture: 'wave', keyframes: [{at: 0}, {at: 1}]}}],
    ['gesture preset with keyframes', {type: 'motion', description: 'x', spec: {preset: 'wave', keyframes: [{at: 0}, {at: 1}]}}],
    ['keyframes with side', {type: 'motion', description: 'x', spec: {keyframes: [{at: 0}, {at: 1}], side: 'left'}}],
    ['infinity duration', {type: 'motion', description: 'x', spec: {gesture: 'wave', duration: Infinity}}],
    ['too many keyframes', {type: 'motion', description: 'x', spec: {keyframes: Array.from({length: 101}, (_, i) => ({at: i / 100}))}}],
    ['unknown prop kind', {type: 'prop', description: 'x', spec: {kind: 'spaceship'}}],
    ['named color', {type: 'prop', description: 'x', spec: {kind: 'cup', color: 'red'}}],
    ['long label', {type: 'prop', description: 'x', spec: {kind: 'cup', label: 'A'.repeat(41)}}],
    ['scale range', {type: 'prop', description: 'x', spec: {kind: 'cup', scale: 0}}],
    ['unknown prop preset', {type: 'prop', description: 'x', spec: {preset: 'constructor'}}],
    ['preset kind mismatch', {type: 'prop', description: 'x', spec: {preset: 'fridge', kind: 'cup'}}],
    ['no prop hint', {type: 'prop', description: 'Something completely abstract'}],
    ['unknown scene location', {type: 'scene', description: 'x', spec: {location: 'moon'}}],
    ['unknown scene lighting', {type: 'scene', description: 'x', spec: {location: 'kitchen', lighting: 'midnight'}}],
    ['bad scene prop kind', {type: 'scene', description: 'x', spec: {location: 'kitchen', props: [{kind: 'spaceship'}]}}],
    ['too many scene props', {type: 'scene', description: 'x', spec: {location: 'kitchen', props: Array.from({length: 25}, () => ({kind: 'cup'}))}}],
    ['scene preset location conflict', {type: 'scene', description: 'x', spec: {preset: 'kitchen', location: 'banquet'}}],
    ['scene prop bad x', {type: 'scene', description: 'x', spec: {location: 'studio', props: [{kind: 'cup', x: 'left'}]}}],
    ['bad rig base', {type: 'character', description: 'x', spec: {name: 'X', rig: {base: '../bad'}}}],
    ['rig scale range', {type: 'character', description: 'x', spec: {name: 'X', rig: {base: 'rigchar_001_average_workwear', scale: 9}}}],
    ['rig bad slot', {type: 'character', description: 'x', spec: {name: 'X', rig: {base: 'rigchar_001_average_workwear', parts: {'1bad': 'hair'}}}}],
    ['bad actor id', {type: 'character', description: 'x', spec: {name: 'X', actorId: 'bad id'}}],
    ['long character name', {type: 'character', description: 'x', spec: {name: 'N'.repeat(49)}}],
    ['character without name', {type: 'character', description: 'A mysterious stranger'}],
    ['camera zoom range', {type: 'camera', description: 'x', spec: {zoom: 9}}],
    ['camera bad shot', {type: 'camera', description: 'x', spec: {shot: 'zoom'}}],
    ['camera duplicate focus', {type: 'camera', description: 'x', spec: {focus: ['actor-1', 'actor-1']}}],
    ['camera bad focus', {type: 'camera', description: 'x', spec: {focus: ['bad id']}}],
    ['camera too many focus', {type: 'camera', description: 'x', spec: {focus: Array.from({length: 33}, (_, i) => 'actor-' + i)}}],
    ['graphics empty cues', {type: 'graphics', description: 'x', spec: {cues: []}}],
    ['graphics unknown template', {type: 'graphics', description: 'x', spec: {cues: [{type: 'hologram', start: 0, duration: 2, title: 'X'}]}}],
    ['graphics scoreboard fields', {type: 'graphics', description: 'x', spec: {cues: [{type: 'scoreboard', start: 0, duration: 2, title: 'HOME', detail: 'AWAY', scoreA: 1}]}}],
    ['graphics score range', {type: 'graphics', description: 'x', spec: {cues: [{type: 'scoreboard', start: 0, duration: 2, title: 'HOME', detail: 'AWAY', scoreA: 1, scoreB: 1000}]}}],
    ['graphics percent range', {type: 'graphics', description: 'x', spec: {cues: [{type: 'chart', start: 0, duration: 2, title: 'POLL', detail: '', percent: 101}]}}],
    ['graphics celsius range', {type: 'graphics', description: 'x', spec: {cues: [{type: 'weather', start: 0, duration: 2, title: 'TEMP', detail: '', celsius: 200}]}}],
    ['graphics unknown field on cue', {type: 'graphics', description: 'x', spec: {cues: [{type: 'lower-third', start: 0, duration: 2, title: 'HI', detail: '', scoreA: 1}]}}],
    ['graphics long title', {type: 'graphics', description: 'x', spec: {cues: [{type: 'lower-third', start: 0, duration: 2, title: 'T'.repeat(49), detail: ''}]}}],
    ['invalid review policy', {type: 'prop', description: 'x', spec: {kind: 'cup'}, reviewPolicy: 'auto'}],
    ['invalid priority', {type: 'prop', description: 'x', spec: {kind: 'cup'}, priority: {}}],
    ['invalid idempotency key', {type: 'prop', description: 'x', spec: {kind: 'cup'}, idempotencyKey: 'bad key!'}],
    ['invalid request id', {type: 'prop', description: 'x', spec: {kind: 'cup'}, id: 'bad id'}],
    ['long description', {type: 'prop', description: 'x'.repeat(4001), spec: {kind: 'cup'}}],
    ['autoRun type', {type: 'prop', description: 'x', spec: {kind: 'cup'}, autoRun: 'yes'}],
    ['preset type', {type: 'prop', description: 'x', preset: 42}],
    ['spec not object', {type: 'prop', description: 'x', spec: 'cup'}],
    ['spec type mismatch', {type: 'prop', description: 'x', spec: {type: 'camera', shot: 'wide'}}]
  ];
  for (const [label, input] of bad) {
    assert.throws(() => env.forge.submit(input), error => {
      assert.ok([400, 413].includes(error.status), `${label}: expected 400/413, got ${error.status} ${error.message}`);
      return true;
    }, label);
  }
  // Oversized declarative spec (valid syntax, over the 6 KiB spec budget).
  const hugeKeys = Array.from({length: 100}, (_, i) => ({
    at: i / 99, head_angle: 0, left_wrist: [-100, -100], right_wrist: [-100, -100],
    left_ankle: [-100, -100], right_ankle: [-100, -100]
  }));
  assert.throws(() => env.forge.submit({type: 'motion', description: 'Huge keyframe clip', spec: {keyframes: hugeKeys, duration: 10}}), {status: 413});
  // Cyclic input cannot hang or bypass JSON checks.
  const cyclic = {type: 'prop', description: 'Cyclic spec', spec: {kind: 'cup'}};
  cyclic.spec.self = cyclic;
  assert.throws(() => env.forge.submit(cyclic), {status: 400});
  assertUnchanged(env, before, 'all rejected specs');

  // A stored spec tampered with after submission is revalidated on run and
  // rejected without any write.
  const tampered = env.forge.submit({type: 'prop', description: 'A tampered request', spec: {kind: 'cup', color: '#00aa88'}});
  rawUpdate(env, {id: tampered.request.id, spec: {type: 'prop', kind: 'cup', eval: 'process.exit(1)'}});
  const snap = env.snapshotOf();
  assert.throws(() => env.forge.run(tampered.request.id), {status: 400});
  assertUnchanged(env, snap, 'tampered stored spec');
  assert.equal(env.request(tampered.request.id).attempts, 0);
  // Hash drift is rejected as well.
  rawUpdate(env, {id: tampered.request.id, spec: {type: 'prop', kind: 'cup', color: '#00aa88'}, specHash: '0'.repeat(64)});
  const drifted = env.snapshotOf();
  assert.throws(() => env.forge.run(tampered.request.id), {status: 400});
  assertUnchanged(env, drifted, 'spec hash drift');
});

// ---------------------------------------------------------------------------
test('failed generation records diagnostics with bounded retries and no orphan drafts or resource rows', t => {
  const env = setup(t);
  // Transient failure: succeeds on the third attempt (budget is 3).
  let calls = 0;
  env.setForge(createForge(env.library, {
    now: env.now, maxAttempts: 3,
    generate(spec, context) {
      calls += 1;
      if (calls <= 2) throw new Error(`transient generator fault ${calls}`);
      return {
        type: spec.type, name: 'Retried cup',
        data: {id: 'retried-cup', kind: 'cup', x: 640, y: 570, z: 640, scale: 1, color: '#2299ee'},
        tags: ['forge', 'cup']
      };
    }
  }));
  const retried = env.forge.execute({type: 'prop', description: 'A cup that needs three attempts', spec: {kind: 'cup', color: '#2299ee'}});
  assert.equal(retried.request.status, 'review');
  assert.equal(retried.request.attempts, 3);
  assert.equal(calls, 3);
  assert.equal(retried.diagnostics.length, 2);
  assert.deepEqual(retried.diagnostics.map(entry => entry.attempt), [1, 2]);
  assert.deepEqual(retried.diagnostics.map(entry => entry.stage), ['generate', 'generate']);
  assert.match(retried.diagnostics[0].message, /transient generator fault 1/);
  assert.equal(typeof retried.diagnostics[0].at, 'number');
  assert.equal(retried.item.status, 'review');
  assert.equal(retried.item.provenance.requestId, retried.request.id);
  assert.equal(retried.item.provenance.generatorVersion, FORGE_VERSION);

  // Permanent failure: bounded by maxAttempts, terminal, diagnostics kept.
  const failures = [];
  env.setForge(createForge(env.library, {
    now: env.now, maxAttempts: 2,
    generate() { failures.push(1); throw new Error('permanent generator fault'); }
  }));
  const rowsBefore = env.total();
  const revBefore = env.revision();
  const failed = env.forge.execute({type: 'prop', description: 'A prop that always fails', spec: {kind: 'bowl', color: '#ff0000'}, idempotencyKey: 'fail-key'});
  assert.equal(failed.request.status, 'failed');
  assert.equal(failed.request.attempts, 2);
  assert.equal(failed.request.failedAt !== undefined, true);
  assert.equal(failed.request.lastError, 'permanent generator fault');
  assert.equal(failed.request.candidate, undefined);
  assert.equal(failed.request.resource, undefined);
  assert.equal(failed.item, null);
  assert.equal(failed.diagnostics.length, 2);
  assert.deepEqual(failed.diagnostics.map(entry => entry.stage), ['generate', 'generate']);
  assert.equal(failures.length, 2);
  assert.equal(env.total(), rowsBefore, 'no draft or resource row written');
  // submit (1) + claim/fail (2) + claim/fail (2) = 5 revision steps.
  assert.equal(env.revision() - revBefore, 5);
  const settledRev = env.revision();
  assert.throws(() => env.forge.run(failed.request.id), {status: 409});
  assert.throws(() => env.forge.approve(failed.request.id), {status: 409});
  assert.throws(() => env.forge.cancel(failed.request.id), {status: 409});
  assert.equal(env.revision(), settledRev, 'terminal failures never write again');
  assert.equal(failures.length, 2, 'retry budget is hard-bounded');
  const replayFailed = env.forge.execute({type: 'prop', description: 'A prop that always fails', spec: {kind: 'bowl', color: '#ff0000'}, idempotencyKey: 'fail-key'});
  assert.equal(replayFailed.created, false);
  assert.equal(replayFailed.duplicate, true);
  assert.equal(replayFailed.request.id, failed.request.id);
  assert.equal(replayFailed.request.status, 'failed');
  assert.equal(replayFailed.revision, settledRev, 'replaying a failed execute does not write or retry');
  assert.equal(failures.length, 2);

  // Invalid candidate from the generator fails preview validation, records a
  // validate diagnostic, writes no resource row and burns only request writes.
  env.setForge(createForge(env.library, {
    now: env.now, maxAttempts: 1,
    generate() { return {type: 'prop', name: 'Bad candidate', data: {id: 'bad', kind: 'not-a-prop', x: 1, y: 1}}; }
  }));
  const invalidRows = env.total();
  const invalidRev = env.revision();
  const invalid = env.forge.execute({type: 'prop', description: 'A candidate rejected by validators', spec: {kind: 'cup', color: '#00ccff'}});
  assert.equal(invalid.request.status, 'failed');
  assert.equal(invalid.request.attempts, 1);
  assert.equal(invalid.diagnostics.length, 1);
  assert.equal(invalid.diagnostics[0].stage, 'validate');
  assert.match(invalid.diagnostics[0].message, /prop|kind/i);
  assert.equal(env.total(), invalidRows, 'invalid candidate left no draft row');
  assert.equal(env.revision() - invalidRev, 3, 'submit + claim + failed record; rejected validation adds no revision');

  // A publication failure after the review draft was saved cleans the draft
  // up when the attempt budget is spent (no orphan review drafts).
  const base = createLibrary(env.dir);
  const flaky = function (query, body, scopes) {
    if (body && body.action === 'publish') throw Object.assign(new Error('publication store offline'), {status: 503});
    return base(query, body, scopes);
  };
  flaky.close = base.close;
  try {
    env.setForge(createForge(flaky, {now: env.now, maxAttempts: 1}));
    const before = env.total();
    const publishedFailure = env.forge.submit({
      type: 'prop', description: 'A cake whose publish will fail', spec: {kind: 'cake', color: '#aa44cc'},
      reviewPolicy: 'autoPublish'
    });
    const afterSubmit = env.revision();
    const failedPublish = env.forge.run(publishedFailure.request.id);
    assert.equal(failedPublish.request.status, 'failed');
    assert.equal(failedPublish.diagnostics.length, 1);
    assert.equal(failedPublish.diagnostics[0].stage, 'publish');
    assert.match(failedPublish.diagnostics[0].message, /publication store offline/);
    assert.equal(env.total(), before, 'failed publication removed its review draft');
    assert.equal(failedPublish.item, null);
    assert.equal(env.revision() - afterSubmit, 4, 'claim + draft save + failed update + draft delete');
  } finally {
    base.close();
  }
  assert.throws(() => createForge(env.library, {maxAttempts: 0}), RangeError);
  assert.throws(() => createForge(env.library, {maxAttempts: 11}), RangeError);
  assert.throws(() => createForge(env.library, {defaultReviewPolicy: 'later'}), RangeError);
});

// ---------------------------------------------------------------------------
test('cancel stops open and review requests, removes review drafts and is idempotent', t => {
  const env = setup(t);
  const open = env.forge.submit({type: 'prop', description: 'A prop to cancel early', spec: {kind: 'tray'}});
  assert.throws(() => env.forge.cancel(open.request.id, {scopes: ['render']}), {status: 403});
  const staleSnap = env.snapshotOf();
  assert.throws(() => env.forge.cancel(open.request.id, {revision: open.revision - 1}), {status: 409});
  assertUnchanged(env, staleSnap, 'stale cancel');
  const cancelledOpen = env.forge.cancel(open.request.id);
  assert.equal(cancelledOpen.cancelled, true);
  assert.equal(cancelledOpen.request.status, 'cancelled');
  assert.equal(typeof cancelledOpen.request.cancelledAt, 'number');
  assert.equal(cancelledOpen.revision, open.revision + 1);
  const again = env.forge.cancel(open.request.id);
  assert.equal(again.cancelled, false);
  assert.equal(again.revision, cancelledOpen.revision);
  const doneSnap = env.snapshotOf();
  assert.throws(() => env.forge.run(open.request.id), {status: 409});
  assert.throws(() => env.forge.approve(open.request.id), {status: 409});
  assertUnchanged(env, doneSnap, 'terminal cancelled request');

  // Cancellation closes the dedup entry so the brief may be requested again.
  const reopened = env.forge.submit({type: 'prop', description: 'A prop to cancel early', spec: {kind: 'tray'}});
  assert.equal(reopened.created, true);
  assert.notEqual(reopened.request.id, open.request.id);

  // Cancelling during review removes the unpublished review draft.
  const review = env.forge.execute({type: 'prop', description: 'A pot to cancel in review', spec: {kind: 'pot', color: '#22aa44'}});
  const draftPin = review.request.candidate;
  assert.ok(env.item(draftPin));
  const rowsBefore = env.total();
  const cancelledReview = env.forge.cancel(review.request.id);
  assert.equal(cancelledReview.cancelled, true);
  assert.equal(cancelledReview.request.status, 'cancelled');
  assert.deepEqual(cancelledReview.removedDrafts, [draftPin]);
  assert.equal(env.item(draftPin), null, 'review draft deleted');
  assert.equal(cancelledReview.item, null);
  assert.equal(env.total(), rowsBefore - 1);
  assert.equal(cancelledReview.revision, review.revision + 2, 'delete + cancel update');
  assert.throws(() => env.forge.approve(review.request.id), {status: 409});

  // Restart recovery keeps the cancellation and does not resurrect the draft.
  const restarted = env.restart();
  const after = restarted.get(review.request.id);
  assert.equal(after.request.status, 'cancelled');
  assert.equal(after.item, null);
  assert.equal(env.item(draftPin), null);
});

// ---------------------------------------------------------------------------
test('idempotent replay and restart recovery from request entries and candidate rows', t => {
  const env = setup(t);
  const input = {
    type: 'prop', description: 'A blue cake for the replay test',
    spec: {kind: 'cake', color: '#3366ff'}, idempotencyKey: 'replay-1', requestedBy: 'sam'
  };
  const first = env.forge.submit(input);
  const second = env.forge.submit({...input, description: 'Different wording with the same key'});
  assert.equal(second.created, false);
  assert.equal(second.duplicate, true);
  assert.equal(second.matchedBy, 'idempotency');
  assert.equal(second.request.id, first.request.id);
  assert.equal(second.revision, first.revision);
  const ran = env.forge.run(first.request.id);
  assert.equal(ran.request.status, 'review');
  const replay = env.forge.run(first.request.id);
  assert.equal(replay.ran, false);
  assert.equal(replay.revision, ran.revision);

  // Restart: the same durable request is visible and replays without writes.
  const restarted = env.restart();
  const afterRestart = restarted.get(first.request.id);
  assert.equal(afterRestart.request.status, 'review');
  assert.equal(afterRestart.revision, ran.revision);
  assert.equal(afterRestart.item.id, ran.item.id);
  assert.equal(restarted.run(first.request.id).ran, false);
  assert.equal(env.revision(), ran.revision);

  const approved = restarted.approve(first.request.id);
  assert.equal(approved.request.status, 'fulfilled');
  const replayed = restarted.execute(input);
  assert.equal(replayed.created, false);
  assert.equal(replayed.duplicate, true);
  assert.equal(replayed.matchedBy, 'idempotency');
  assert.equal(replayed.request.status, 'fulfilled');
  assert.equal(replayed.revision, approved.revision);
  assert.deepEqual(replayed.request.resource, approved.request.resource);
  assert.equal(restarted.approve(first.request.id).revision, approved.revision);

  // Recovery 1: crash between saving the review draft and updating the request.
  const crash1 = restarted.execute({type: 'prop', description: 'Crash recovery draft', spec: {kind: 'bowl', color: '#10aa88'}});
  const pin1 = crash1.request.candidate;
  rawUpdate(env, {id: crash1.request.id, status: 'generating'});
  const rows1 = env.total();
  const rev1 = env.revision();
  const revAfterCrash = env.restart();
  const rec1 = revAfterCrash.get(crash1.request.id);
  assert.equal(rec1.request.status, 'review');
  assert.deepEqual(rec1.request.candidate, pin1);
  assert.equal(typeof rec1.request.recoveredAt, 'number');
  assert.equal(rec1.item.status, 'review');
  assert.equal(rec1.revision, rev1 + 1, 'one recovery update and no duplicate draft');
  assert.equal(env.total(), rows1);

  // Recovery 2: the candidate was published but the request stayed in review.
  const crash2 = revAfterCrash.execute({type: 'prop', description: 'Crash recovery published', spec: {kind: 'ladle', color: '#cc9900'}});
  const pin2 = crash2.request.candidate;
  env.library(new URLSearchParams(), {revision: env.revision(), action: 'publish', id: pin2.id, version: pin2.version}, ['edit']);
  const revAfterPublish = env.restart();
  const rec2 = revAfterPublish.get(crash2.request.id);
  assert.equal(rec2.request.status, 'fulfilled');
  assert.deepEqual(rec2.request.resource, pin2);
  assert.equal(rec2.request.resolution, 'generated');
  assert.equal(rec2.request.reused, false);
  assert.equal(rec2.item.status, 'published');
  assert.ok(rec2.evidence.validated.includes('library:published'));
  assert.equal(revAfterPublish.approve(crash2.request.id).approved, false);

  // Recovery 3: an autoPublish request interrupted after the draft was saved
  // finishes publication and fulfilment during recovery.
  const autoSub = revAfterPublish.submit({
    type: 'prop', description: 'Crash recovery auto publish',
    spec: {kind: 'bouquet', color: '#aa44cc'}, reviewPolicy: 'autoPublish'
  });
  const autoSpec = normalizeSpec(autoSub.request.spec, {type: 'prop'});
  const autoCand = generateAsset(autoSpec, {requestId: autoSub.request.id, brief: autoSub.request.description});
  const autoDraft = {
    ...autoCand,
    review: {source: 'asset-forge', policy: 'autoPublish', requestId: autoSub.request.id, specHash: specHashOf(autoSpec), generatorVersion: FORGE_VERSION},
    status: 'review'
  };
  env.library(new URLSearchParams(), {revision: env.revision(), action: 'save', item: autoDraft}, ['edit']);
  rawUpdate(env, {id: autoSub.request.id, status: 'generating', attempts: 1, candidate: {id: autoCand.id, version: autoCand.version}});
  const revAuto = env.restart();
  const recAuto = revAuto.get(autoSub.request.id);
  assert.equal(recAuto.request.status, 'fulfilled');
  assert.deepEqual(recAuto.request.resource, {id: autoCand.id, version: '1.0.0'});
  assert.equal(recAuto.item.status, 'published');
  assert.equal(recAuto.request.approvedBy, 'policy:autoPublish');

  // Recovery 4: an interrupted attempt that already spent the budget fails cleanly.
  const budget = revAuto.submit({type: 'prop', description: 'Crash recovery budget spent', spec: {kind: 'clipboard', color: '#556677'}});
  rawUpdate(env, {id: budget.request.id, status: 'generating', attempts: 2});
  const revBudget = env.restart({maxAttempts: 2});
  const recBudget = revBudget.get(budget.request.id);
  assert.equal(recBudget.request.status, 'failed');
  assert.equal(recBudget.diagnostics.at(-1).stage, 'recover');
  assert.equal(recBudget.item, null);

  // Recovery 5: a stray review draft owned by a failed request is removed.
  const orphanSub = revBudget.submit({type: 'prop', description: 'Failed request with stray draft', spec: {kind: 'phone', color: '#112233'}});
  const orphanSpec = normalizeSpec(orphanSub.request.spec, {type: 'prop'});
  const orphanCand = generateAsset(orphanSpec, {requestId: orphanSub.request.id, brief: orphanSub.request.description});
  rawUpdate(env, {id: orphanSub.request.id, status: 'failed', attempts: 1});
  env.library(new URLSearchParams(), {revision: env.revision(), action: 'save', item: {...orphanCand, status: 'review'}}, ['edit']);
  const orphanRows = env.total();
  assert.ok(env.item({id: orphanCand.id, version: '1.0.0'}));
  const revOrphan = env.restart();
  const recOrphan = revOrphan.get(orphanSub.request.id);
  assert.equal(recOrphan.request.status, 'failed');
  assert.equal(env.item({id: orphanCand.id, version: '1.0.0'}), null);
  assert.equal(env.total(), orphanRows - 1);
});

// ---------------------------------------------------------------------------
test('duplicate open request prevention and legacy manual request adoption', t => {
  const env = setup(t);
  const spec = {kind: 'cup', color: '#0000ff', name: 'Blue cup widget'};
  const first = env.forge.submit({type: 'prop', description: 'Blue cup widget', spec, idempotencyKey: 'dup-key'});
  const rev = env.revision();
  const dupBrief = env.forge.submit({type: 'prop', description: '  BLUE   cup widget ', spec: {...spec}});
  assert.equal(dupBrief.created, false);
  assert.equal(dupBrief.duplicate, true);
  assert.equal(dupBrief.matchedBy, 'brief');
  assert.equal(dupBrief.request.id, first.request.id);
  assert.equal(env.revision(), rev);
  const dupSpec = env.forge.submit({type: 'prop', description: 'A differently worded brief with the same spec', spec});
  assert.equal(dupSpec.created, false);
  assert.equal(dupSpec.matchedBy, 'spec');
  assert.equal(dupSpec.request.id, first.request.id);
  assert.equal(env.revision(), rev);
  assert.throws(() => env.forge.submit({type: 'prop', description: 'Blue cup widget', spec: {...spec, color: '#ff0000'}}), {status: 409});
  assert.throws(() => env.forge.submit({type: 'prop', description: 'Blue cup with a reused key', spec: {...spec, color: '#ff0000'}, idempotencyKey: 'dup-key'}), {status: 409});
  assert.equal(env.revision(), rev);

  // Explicit request IDs are idempotent for the same spec and conflict otherwise.
  const explicit = env.forge.submit({type: 'camera', description: 'Explicit camera', spec: {shot: 'wide'}, id: 'explicit-cam'});
  assert.equal(explicit.created, true);
  const explicitAgain = env.forge.submit({type: 'camera', description: 'Explicit camera', spec: {shot: 'wide'}, id: 'explicit-cam'});
  assert.equal(explicitAgain.created, false);
  assert.equal(explicitAgain.matchedBy, 'id');
  assert.throws(() => env.forge.submit({type: 'camera', description: 'Changed camera', spec: {shot: 'left'}, id: 'explicit-cam'}), {status: 409});
  rawRequest(env, {id: 'manual-clash', type: 'prop', description: 'Manual clash request'});
  assert.throws(() => env.forge.submit({type: 'prop', description: 'Forge clash request', spec: {kind: 'cup'}, id: 'manual-clash'}), {status: 409});

  // After fulfilment the brief is free again; the published asset is reused.
  const beforeFulfil = env.revision();
  env.forge.run(first.request.id);
  const approved = env.forge.approve(first.request.id);
  assert.equal(approved.request.status, 'fulfilled');
  const nextInput = {type: 'prop', description: 'Blue cup widget', spec};
  const openNext = env.forge.submit(nextInput);
  assert.equal(openNext.created, true);
  assert.notEqual(openNext.request.id, first.request.id);
  assert.ok(openNext.revision > beforeFulfil);
  const reusedNext = env.forge.run(openNext.request.id);
  assert.equal(reusedNext.request.status, 'fulfilled');
  assert.equal(reusedNext.reused, true);
  assert.deepEqual(reusedNext.request.resource, approved.request.resource);

  // Legacy manual requests in the queue participate in duplicate prevention
  // and can be adopted by the forge on run.
  const manual = rawRequest(env, {id: 'manual-brief', type: 'prop', description: 'A red refrigerator for the kitchen'});
  assert.equal(manual.requests.find(entry => entry.id === 'manual-brief').status, 'open');
  const manualRev = env.revision();
  const manualSnap = env.snapshotOf();
  const duplicateManual = env.forge.submit({type: 'prop', description: ' a red refrigerator for the kitchen ', spec: {preset: 'fridge', color: '#d64545'}});
  assert.equal(duplicateManual.created, false);
  assert.equal(duplicateManual.duplicate, true);
  assert.equal(duplicateManual.matchedBy, 'legacy');
  assert.equal(duplicateManual.request.id, 'manual-brief');
  assertUnchanged(env, manualSnap, 'legacy duplicate return');
  const adopted = env.forge.run('manual-brief');
  assert.equal(adopted.request.status, 'review');
  assert.equal(adopted.request.spec.preset, 'fridge');
  assert.equal(adopted.request.spec.color, '#d64545');
  assert.equal(adopted.request.reviewPolicy, 'review');
  assert.equal(adopted.item.name, 'Kitchen refrigerator · red');
  assert.ok(adopted.request.specHash);
  assert.ok(adopted.revision > manualRev);
  const adoptedApproval = env.forge.approve('manual-brief');
  assert.equal(adoptedApproval.request.status, 'fulfilled');
  assert.equal(adoptedApproval.item.status, 'published');
  assert.deepEqual(adoptedApproval.request.resource, adoptedApproval.request.candidate);
});

// ---------------------------------------------------------------------------
test('autoPublish policy publishes on generation while review policy requires explicit approval', t => {
  const env = setup(t);
  const review = env.forge.submit({type: 'prop', description: 'A reviewed cake', spec: {kind: 'cake', color: '#dd4488'}});
  assert.equal(review.request.reviewPolicy, 'review');
  const openSnap = env.snapshotOf();
  assert.throws(() => env.forge.run(review.request.id, {autoPublish: true}), {status: 403});
  assertUnchanged(env, openSnap, 'autoPublish assertion on open review request');
  assert.equal(env.request(review.request.id).attempts, 0);
  const ran = env.forge.run(review.request.id);
  assert.equal(ran.request.status, 'review');
  assert.equal(ran.item.status, 'review');
  assert.equal(ran.request.resource, undefined);
  const reviewSnap = env.snapshotOf();
  assert.throws(() => env.forge.approve(review.request.id, {autoPublish: true}), {status: 403});
  assertUnchanged(env, reviewSnap, 'autoPublish assertion on review draft');
  const approved = env.forge.approve(review.request.id);
  assert.equal(approved.request.status, 'fulfilled');
  assert.equal(approved.item.status, 'published');

  // autoPublish requests publish straight after validation and fulfil with pin.
  const autoSub = env.forge.submit({
    type: 'prop', description: 'An auto published podium', spec: {preset: 'podium', color: '#8844cc'}, reviewPolicy: 'autoPublish'
  });
  const autoRan = env.forge.run(autoSub.request.id);
  assert.equal(autoRan.request.status, 'fulfilled');
  assert.equal(autoRan.request.resolution, 'generated');
  assert.equal(autoRan.request.reviewPolicy, 'autoPublish');
  assert.equal(autoRan.request.approvedBy, 'policy:autoPublish');
  assert.equal(autoRan.item.status, 'published');
  assert.deepEqual(autoRan.request.resource, {id: autoRan.item.id, version: '1.0.0'});
  assert.equal(typeof autoRan.request.publishedAt, 'number');
  assert.deepEqual(autoRan.evidence.validated, ['library:preview', 'library:review-draft', 'library:published']);
  assert.equal(autoRan.revision, autoSub.revision + 4, 'claim + review draft + publish + fulfil');
  assert.equal(env.forge.approve(autoSub.request.id, {autoPublish: true}).approved, false);

  // submit + autoRun shortcut in a single call.
  const one = env.forge.execute({
    type: 'prop', description: 'One call auto cake', spec: {kind: 'cake', color: '#123abc'}, reviewPolicy: 'autoPublish'
  });
  assert.equal(one.created, true);
  assert.equal(one.request.status, 'fulfilled');
  assert.equal(one.item.status, 'published');

  assert.throws(() => env.forge.submit({
    type: 'prop', description: 'No scope', spec: {kind: 'cup'}, reviewPolicy: 'autoPublish'
  }, {scopes: ['render']}), {status: 403});
});

// ---------------------------------------------------------------------------
test('stale library revisions are rejected before any write', async t => {
  const env = setup(t);
  const a = env.forge.submit({type: 'prop', description: 'Stale revision alpha', spec: {kind: 'cup', color: '#111111'}});
  const staleRev = a.revision;
  const b = env.forge.submit({type: 'prop', description: 'Stale revision beta', spec: {kind: 'bowl', color: '#222222'}});
  assert.equal(b.revision, staleRev + 1);
  const snap = env.snapshotOf();
  assert.throws(() => env.forge.submit({type: 'prop', description: 'Stale submit', spec: {kind: 'tray'}}, {revision: staleRev}), {status: 409});
  assert.throws(() => env.forge.submit({type: 'prop', description: 'Stale submit auto', spec: {kind: 'tray'}, autoRun: true}, {revision: staleRev}), {status: 409});
  assert.throws(() => env.forge.run(a.request.id, {revision: staleRev}), {status: 409});
  assert.throws(() => env.forge.cancel(a.request.id, {revision: staleRev}), {status: 409});
  assert.throws(() => env.forge.approve(a.request.id, {revision: staleRev}), {status: 409});
  assertUnchanged(env, snap, 'stale revision calls');
  assert.equal(env.request(a.request.id).attempts, 0);

  const ran = env.forge.run(a.request.id, {revision: b.revision});
  assert.equal(ran.request.status, 'review');
  const afterRun = env.snapshotOf();
  assert.throws(() => env.forge.approve(a.request.id, {revision: b.revision}), {status: 409});
  assert.throws(() => env.forge.run(a.request.id, {revision: staleRev}), {status: 409});
  assert.throws(() => env.forge.cancel(a.request.id, {revision: staleRev}), {status: 409});
  assertUnchanged(env, afterRun, 'stale after run');
  assert.equal(env.request(a.request.id).status, 'review');
  const approved = env.forge.approve(a.request.id, {revision: ran.revision});
  assert.equal(approved.request.status, 'fulfilled');

  const viaHandle = await env.forge.handle({method: 'POST', url: '/api/tv/forge/run', body: {id: b.request.id, revision: staleRev}, scopes: ['edit']});
  assert.equal(viaHandle.status, 409);
  assert.equal(typeof viaHandle.body.revision, 'number');
  assert.equal(viaHandle.body.revision, env.revision());
  assert.match(viaHandle.body.error, /Stale library revision/);
  assert.throws(() => env.forge.run(b.request.id, {revision: 'latest'}), {status: 400});
  assert.throws(() => env.forge.run(b.request.id, {revision: -1}), {status: 400});
  assert.equal(env.request(b.request.id).status, 'open');
});

// ---------------------------------------------------------------------------
test('rejections never bump the revision; recorded failures write only the request entry', t => {
  const env = setup(t);
  const open = env.forge.submit({type: 'prop', description: 'Rejection target', spec: {kind: 'cup', color: '#00aaee'}});
  const snap = env.snapshotOf();
  for (const [label, call] of [
    ['submit empty scope', () => env.forge.submit({type: 'prop', description: 'No scope', spec: {kind: 'cup'}}, {scopes: []})],
    ['submit render scope', () => env.forge.submit({type: 'prop', description: 'No scope 2', spec: {kind: 'cup'}}, {scopes: ['render']})],
    ['run render scope', () => env.forge.run(open.request.id, {scopes: ['render']})],
    ['approve empty scope', () => env.forge.approve(open.request.id, {scopes: []})],
    ['cancel render scope', () => env.forge.cancel(open.request.id, {scopes: ['render']})]
  ]) assert.throws(call, {status: 403}, label);
  for (const call of [
    () => env.forge.get('missing-id'), () => env.forge.run('missing-id'),
    () => env.forge.approve('missing-id'), () => env.forge.cancel('missing-id')
  ]) assert.throws(call, {status: 404});
  for (const call of [
    () => env.forge.get('bad id'), () => env.forge.run('../etc'), () => env.forge.approve('__proto__')
  ]) assert.throws(call, {status: 400});
  assert.throws(() => env.forge.approve(open.request.id), {status: 409});
  assert.throws(() => env.forge.approve(open.request.id, {autoPublish: true}), {status: 403});
  assert.throws(() => env.forge.submit({type: 'prop', description: 'bad', spec: {kind: 'nope'}}), {status: 400});
  assert.throws(() => env.forge.submit({type: 'voice', description: 'bad'}), {status: 400});
  assert.throws(() => env.forge.submit({type: 'prop', description: 'bad', spec: {kind: 'cup'}}, {autoRun: true, revision: 0}), {status: 409});
  assertUnchanged(env, snap, 'rejected operations');

  // Recorded failed attempts: submit + two attempts, each claim + record.
  let failCalls = 0;
  env.setForge(createForge(env.library, {now: env.now, maxAttempts: 2, generate() { failCalls += 1; throw new Error('fault'); }}));
  const before = env.snapshotOf();
  const failed = env.forge.execute({type: 'prop', description: 'Bounded failure accounting', spec: {kind: 'ladle', color: '#333333'}});
  const after = env.snapshotOf();
  assert.equal(failed.request.status, 'failed');
  assert.equal(failCalls, 2);
  assert.equal(after.total, before.total, 'no resource rows written');
  assert.equal(after.items, before.items);
  assert.equal(after.revision - before.revision, 5, 'submit + two claimed/recorded attempts');

  // Rejected candidate validation adds no revision beyond the claim and the
  // failed request record: the failed preview/save writes nothing.
  env.setForge(createForge(env.library, {
    now: env.now, maxAttempts: 1,
    generate() { return {data: {id: 'x', kind: 'not-real', x: 1, y: 1}}; }
  }));
  const before2 = env.snapshotOf();
  const invalid = env.forge.execute({type: 'prop', description: 'Invalid candidate accounting', spec: {kind: 'tray', color: '#444444'}});
  const after2 = env.snapshotOf();
  assert.equal(invalid.request.status, 'failed');
  assert.equal(after2.total, before2.total);
  assert.equal(after2.items, before2.items);
  assert.equal(after2.revision - before2.revision, 3, 'submit + claim + failed record only');
});

// ---------------------------------------------------------------------------
test('HTTP handle and route support submit/get/status/run/approve/cancel with scope checks', async t => {
  const env = setup(t);
  const forge = env.forge;
  const denied = await forge.handle({method: 'POST', url: '/api/tv/forge', body: {type: 'prop', description: 'No scope', spec: {kind: 'cup'}}});
  assert.equal(denied.status, 403);
  assert.match(denied.body.error, /edit/i);
  assert.equal(denied.body.revision, 0);
  const badScope = await forge.handle({method: 'POST', url: '/api/tv/forge', body: {type: 'prop', description: 'No scope', spec: {kind: 'cup'}}, scopes: ['render']});
  assert.equal(badScope.status, 403);

  const submitted = await forge.handle({
    method: 'POST', url: '/api/tv/forge',
    headers: {'Idempotency-Key': 'http-key-1', 'X-Forge-Actor': 'riley'},
    body: {type: 'prop', description: 'HTTP camera cake', spec: {kind: 'cake', color: '#aa3366'}}, scopes: ['edit']
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.created, true);
  assert.equal(submitted.body.revision, 1);
  assert.equal(submitted.body.request.status, 'open');
  assert.equal(submitted.body.request.idempotencyKey, 'http-key-1');
  assert.equal(submitted.body.request.requestedBy, 'riley');
  const id = submitted.body.request.id;

  const replay = await forge.handle({
    method: 'POST', url: '/api/tv/forge/submit', headers: {'idempotency-key': 'http-key-1'},
    body: {type: 'prop', description: 'Different words', spec: {kind: 'cake', color: '#aa3366'}}, scopes: ['edit']
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.created, false);
  assert.equal(replay.body.duplicate, true);
  assert.equal(replay.body.request.id, id);
  assert.equal(replay.body.revision, 1);

  const status = await forge.handle({method: 'GET', url: `/api/tv/forge/status?id=${id}`});
  assert.equal(status.status, 200);
  assert.equal(status.body.request.status, 'open');
  assert.equal(status.body.item, null);
  assert.deepEqual(status.body.diagnostics, []);
  const got = await forge.handle({method: 'GET', url: new URL(`http://127.0.0.1/api/tv/forge?id=${id}`)});
  assert.equal(got.status, 200);
  assert.equal(got.body.request.id, id);

  const runDenied = await forge.handle({method: 'POST', url: '/api/tv/forge/run', body: {id}, scopes: ['render']});
  assert.equal(runDenied.status, 403);
  const ran = await forge.handle({method: 'POST', url: '/api/tv/forge/run', body: {id}, scopes: ['edit']});
  assert.equal(ran.status, 200);
  assert.equal(ran.body.request.status, 'review');
  assert.equal(ran.body.item.status, 'review');
  assert.equal(ran.body.evidence.candidate.id, ran.body.item.id);

  const listed = await forge.handle({method: 'GET', url: '/api/tv/forge'});
  assert.equal(listed.status, 200);
  assert.equal(listed.body.total, 1);
  assert.equal(listed.body.requests[0].id, id);
  assert.equal(listed.body.counts.review, 1);
  const presets = await forge.handle({method: 'GET', url: '/api/tv/forge/presets'});
  assert.equal(presets.status, 200);
  assert.equal(presets.body.version, FORGE_VERSION);
  assert.ok(presets.body.presets.prop.includes('fridge'));
  assert.ok(presets.body.presets.scene.includes('classroom'));

  const autoDenied = await forge.handle({method: 'POST', url: '/api/tv/forge/approve', body: {id, autoPublish: true}, scopes: ['edit']});
  assert.equal(autoDenied.status, 403);
  const approved = await forge.handle({method: 'POST', url: '/api/tv/forge/approve', body: {id, actor: 'pia'}, scopes: ['edit']});
  assert.equal(approved.status, 200);
  assert.equal(approved.body.request.status, 'fulfilled');
  assert.equal(approved.body.item.status, 'published');
  assert.deepEqual(approved.body.request.resource, approved.body.resource);
  assert.equal(approved.body.request.approvedBy, 'pia');

  const auto = await forge.handle({
    method: 'POST', url: '/api/tv/forge',
    body: {action: 'submit', request: {type: 'prop', description: 'HTTP auto run podium', spec: {preset: 'podium', color: '#4477aa'}, reviewPolicy: 'autoPublish'}, autoRun: true},
    scopes: ['edit']
  });
  assert.equal(auto.status, 200);
  assert.equal(auto.body.created, true);
  assert.equal(auto.body.request.status, 'fulfilled');
  assert.equal(auto.body.item.status, 'published');

  const cancelSub = await forge.handle({method: 'POST', url: '/api/tv/forge', body: {type: 'prop', description: 'HTTP cancel target', spec: {kind: 'pot'}}, scopes: ['edit']});
  const cancelled = await forge.handle({method: 'POST', url: '/api/tv/forge/cancel', body: {id: cancelSub.body.request.id}, scopes: ['edit']});
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.request.status, 'cancelled');

  assert.equal((await forge.handle({method: 'DELETE', url: '/api/tv/forge'})).status, 405);
  assert.equal((await forge.handle({method: 'GET', url: '/api/tv/forge/run'})).status, 405);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge/approve', body: {id}, scopes: []})).status, 403);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge', body: {nope: true}, scopes: ['edit']})).status, 400);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge/run', body: {id: 'missing-id'}, scopes: ['edit']})).status, 404);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge/nowhere', body: {id}, scopes: ['edit']})).status, 404);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge', body: [], scopes: ['edit']})).status, 400);
  assert.equal((await forge.handle({method: 'POST', url: '/api/tv/forge/run', body: {id, autoPublish: 'yes'}, scopes: ['edit']})).status, 400);

  // route with a reply callback, as wired by server/network.mjs
  let captured = null;
  const reply = (data, status = 200) => { captured = {data, status}; return 'sent'; };
  const sent = await forge({method: 'GET', headers: {}}, undefined, new URL('http://127.0.0.1/api/tv/forge/status?id=' + id), {}, [], reply);
  assert.equal(sent, 'sent');
  assert.equal(captured.status, 200);
  assert.equal(captured.data.request.status, 'fulfilled');

  // route without a reply callback writes the JSON response itself
  let rawStatus, rawHeaders, rawBody;
  const res = {writeHead(statusCode, headers) { rawStatus = statusCode; rawHeaders = headers; }, end(text) { rawBody = text; }};
  await forge({method: 'POST', headers: {'content-type': 'application/json'}}, res, new URL('http://127.0.0.1/api/tv/forge/run'), {id}, ['render']);
  assert.equal(rawStatus, 403);
  assert.match(rawHeaders['Content-Type'], /application\/json/);
  assert.match(JSON.parse(rawBody).error, /edit/i);

  const helper = await forgeRequest(forge, {type: 'prop', description: 'Helper call', spec: {kind: 'tray', color: '#778899'}}, {scopes: ['edit']});
  assert.equal(helper.request.status, 'review');
  assert.equal(typeof forge.forgeRequest, 'function');
  assert.equal(forge.version, FORGE_VERSION);
});

// ---------------------------------------------------------------------------
test('createForge accepts a library, a lazy opener or {library} and resumes interrupted attempts', t => {
  const env = setup(t);
  const lazy = createForge(() => env.library, {now: env.now});
  const sub = lazy.submit({type: 'prop', description: 'Lazy opener prop', spec: {kind: 'box', color: '#aa8822'}});
  assert.equal(sub.request.status, 'open');
  // Simulate a crash after the attempt was claimed but before any candidate row.
  rawUpdate(env, {id: sub.request.id, status: 'generating', attempts: 1});
  const restarted = env.restart();
  const viaObject = createForge({library: env.library}, {now: env.now});
  const interrupted = restarted.get(sub.request.id);
  assert.equal(interrupted.request.status, 'generating');
  assert.equal(interrupted.request.attempts, 1);
  assert.equal(interrupted.item, null);
  const resumed = restarted.run(sub.request.id);
  assert.equal(resumed.request.status, 'review');
  assert.equal(resumed.request.attempts, 2);
  assert.equal(resumed.item.status, 'review');
  assert.equal(viaObject.get(sub.request.id).request.status, 'review');
  const summary = viaObject.recover();
  assert.equal(summary.total, 1);
  assert.equal(summary.requests[0].id, sub.request.id);
});
