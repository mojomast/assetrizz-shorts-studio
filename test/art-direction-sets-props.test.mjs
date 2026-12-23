import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  ART_DIRECTIONS, normalizeArtDirection, visualDirectionIds, visualDirectionPack,
  characterHarmonize, productionPalette, reviseArtDirection, getArtDirection,
} from '../lib/art-direction.mjs';
import { resolveArtDirection } from '../lib/conv-scene.mjs';
import { sets, setDesignFor, listSetDesigns } from '../lib/sets.mjs';
import { locations, propKinds } from '../lib/scenery-vocabulary.mjs';
import { drawBackdrop } from '../public/core/tv-sets.mjs';
import { drawLocation, drawProp } from '../public/core/scenery.mjs';
import {
  findVectorPropRecipe, narrativePropPresetNames, vectorPropPresetNames,
  resolveRecipeParams, buildRecipeArt,
} from '../lib/vector-recipes.mjs';
import { normalizeVectorArt, inspectVectorArt, drawVectorArt } from '../lib/vector-art.mjs';
import { normalizeSpec } from '../lib/asset-forge.mjs';
import { detectBackdropSet, createPropArt, suggestSceneProps } from '../lib/conv-art.mjs';
import { debateNameplate, documentaryMapCue, interviewLowerThird, cueTypes } from '../lib/graphics.mjs';
import { propKindFor, resolvePropKind } from '../lib/conv-scene.mjs';

test('visual direction profiles alias onto the twelve canonical looks without washing artwork', () => {
  assert.equal(ART_DIRECTIONS.length, 12);
  assert.deepEqual([...visualDirectionIds], [
    'illustrated-cartoon', 'retro-scifi', 'noir-mystery', 'local-tv', 'documentary',
    'sitcom', 'educational', 'graphic-novel', 'childrens-tv', 'cinematic-drama',
  ]);
  assert.equal(normalizeArtDirection('illustrated-cartoon'), 'cartoon');
  assert.equal(normalizeArtDirection('retro-scifi'), 'science-fiction');
  assert.equal(normalizeArtDirection('noir-mystery'), 'noir');
  assert.equal(normalizeArtDirection('local-tv'), 'retro-1990s-tv');
  assert.equal(normalizeArtDirection('sitcom'), 'illustrated-sitcom');
  assert.equal(normalizeArtDirection('childrens-tv'), 'cartoon');
  assert.equal(normalizeArtDirection('documentary'), 'documentary');
  assert.equal(getArtDirection('noir-mystery').id, 'noir');
  const pack = visualDirectionPack();
  assert.equal(pack.profiles.length, 10);
  for (const profile of pack.profiles) {
    assert.equal(profile.harmonize.preserveArtwork, true);
    assert.equal(profile.harmonize.distort, false);
    assert.equal(profile.harmonize.washOut, false);
    assert.ok(profile.palette.key);
    assert.ok(profile.depth.foreground);
  }
  assert.equal(characterHarmonize('science-fiction').preserveArtwork, true);
  assert.ok(productionPalette('noir').shadow);
  assert.equal(reviseArtDirection('cartoon', 'make it a noir mystery'), 'noir');
  assert.equal(resolveArtDirection({ visual: { look: 'retro-scifi' } }), 'science-fiction');
  assert.equal(resolveArtDirection({ visual: { artDirection: 'local-tv' } }), 'retro-1990s-tv');
});

test('new sets expose staging, floor planes and unique opaque animated backdrops', async t => {
  for (const id of ['dining-room', 'railway', 'mining-town', 'archive', 'town-hall', 'spacecraft', 'orbit', 'detective-office']) {
    assert.ok(sets.some(set => set.id === id), id);
    assert.ok(locations.includes(id), id);
    const design = setDesignFor(id);
    assert.equal(design.floor.plane, 'stage-floor');
    assert.ok(design.staging.length >= 2);
    assert.ok(design.entrances.length >= 1);
    assert.ok(design.layers.background && design.layers.foreground);
    assert.ok(design.cameraMarks.length >= 1);
  }
  assert.ok(listSetDesigns().length >= 8);
  const canvas = await import('@napi-rs/canvas').catch(() => null);
  if (!canvas) return t.skip('optional canvas renderer unavailable');
  const previous = globalThis.Path2D;
  globalThis.Path2D = canvas.Path2D;
  t.after(() => {
    if (previous === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previous;
  });
  const hashes = new Set();
  for (const id of ['dining-room', 'railway', 'mining-town', 'archive', 'town-hall', 'spacecraft', 'orbit', 'detective-office']) {
    const ctx = canvas.createCanvas(320, 180).getContext('2d');
    ctx.scale(.25, .25);
    assert.equal(drawBackdrop(ctx, id, 0), true, id);
    const first = ctx.getImageData(0, 0, 320, 180);
    for (let i = 3; i < first.data.length; i += 4) if (first.data[i] !== 255) assert.fail(`${id} backdrop transparent`);
    hashes.add(createHash('sha256').update(first.data).digest('hex'));
    drawLocation(ctx, id, 'day', 0.4);
    const loc = ctx.getImageData(0, 0, 320, 180);
    for (let i = 3; i < loc.data.length; i += 4) if (loc.data[i] !== 255) assert.fail(`${id} location transparent`);
  }
  assert.equal(hashes.size, 8);
});

test('narrative props render as specific objects rather than generic boxes', async t => {
  for (const kind of ['clock', 'map', 'notebook', 'plate', 'book', 'console', 'viewport', 'planet', 'espresso', 'pothole']) {
    assert.ok(propKinds.includes(kind), kind);
  }
  assert.equal(vectorPropPresetNames().length, 9);
  assert.ok(narrativePropPresetNames().includes('station-clock'));
  const clock = findVectorPropRecipe('station-clock');
  const art = normalizeVectorArt(buildRecipeArt(clock, resolveRecipeParams(clock, { label: '11:47' })));
  assert.equal(inspectVectorArt(art).ok, true);
  assert.match(JSON.stringify(art), /11:47/);
  const forged = normalizeSpec({ type: 'prop', preset: 'station-clock', label: '11:47' });
  assert.equal(forged.kind, 'vector');
  assert.equal(forged.preset, 'station-clock');
  assert.equal(normalizeSpec({ type: 'prop', preset: 'wedding-cake' }).preset, 'wedding-cake');
  assert.equal(normalizeSpec({ type: 'prop', preset: 'broken-dishwasher' }).preset, 'broken-dishwasher');
  assert.equal(propKindFor('espresso_machine'), 'coffee-machine');
  assert.equal(resolvePropKind({ kind: 'station clock', label: '11:47' }), 'clock');
  assert.equal(detectBackdropSet({ location: 'railway' }).set, 'railway');
  assert.equal(detectBackdropSet({ description: 'A starship bridge with a glowing viewscreen', location: 'studio' }).set, 'spaceship');
  const canvas = await import('@napi-rs/canvas').catch(() => null);
  if (!canvas) return t.skip('optional canvas renderer unavailable');
  const previous = globalThis.Path2D;
  globalThis.Path2D = canvas.Path2D;
  t.after(() => {
    if (previous === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previous;
  });
  for (const kind of ['clock', 'map', 'notebook', 'plate', 'book', 'console', 'viewport', 'planet', 'espresso', 'pothole']) {
    const ctx = canvas.createCanvas(180, 180).getContext('2d');
    ctx.translate(90, 165); ctx.scale(.6, .6);
    drawProp(ctx, { kind, x: 0, y: 0, color: '#cc6655', label: kind === 'clock' ? '11:47' : 'TEST' }, .4);
    const { data } = ctx.getImageData(0, 0, 180, 180);
    let ink = 0; for (let i = 3; i < data.length; i += 4) if (data[i]) ink++;
    assert.ok(ink > 300, `${kind} rendered too little ink`);
  }
  const flipped = canvas.createCanvas(200, 120).getContext('2d');
  flipped.translate(200, 0); flipped.scale(-1, 1);
  drawVectorArt(flipped, art, 0, { anchor: 'top' });
});

test('broadcast graphics helpers stay on existing cue types and readable lower-thirds', () => {
  assert.equal(cueTypes.includes('lower-third'), true);
  const plate = debateNameplate('Mara Quinn', 'Moderator', 1);
  assert.equal(plate.type, 'lower-third');
  assert.equal(plate.title, 'Mara Quinn');
  const map = documentaryMapCue({ title: 'COLD RIDGE', detail: 'Fictional reconstruction' });
  assert.equal(map.type, 'location');
  const interview = interviewLowerThird('Hank Pell', 'Former resident');
  assert.equal(interview.type, 'lower-third');
  const props = suggestSceneProps({ title: 'Platform', location: 'railway', description: 'The station clock reads 11:47', lines: [] }, {});
  assert.ok(props.some(prop => prop.kind === 'clock' || /11:47/.test(prop.label ?? '')));
  assert.equal(inspectVectorArt(createPropArt('station-clock', { label: '11:47' })).ok, true);
  assert.equal(inspectVectorArt(createPropArt('coffee-machine')).ok, true);
});
