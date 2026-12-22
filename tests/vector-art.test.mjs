import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import {
  VECTOR_VERSION, VECTOR_LIMITS, VECTOR_ANIMATIONS, normalizeVectorArt, isVectorArt, drawVectorArt,
  drawVectorBackdrop, inspectVectorArt, repairVectorArt, exportVectorSvg, importSvgToVectorArt,
  DEFAULT_VECTOR_ART, contrastRatio,
} from '../lib/vector-art.mjs';
import {
  VECTOR_PROP_RECIPES, vectorPropPresetNames, findVectorPropRecipe, SCENE_BACKDROP_RECIPES,
  sceneBackdropPresetNames, findSceneBackdropRecipe, resolveRecipeParams, buildRecipeArt,
} from '../lib/vector-recipes.mjs';
import { normalizeSpec, generateAsset } from '../lib/asset-forge.mjs';

test('vector documents normalize safely and reject unsafe or malformed input', () => {
  assert.equal(VECTOR_VERSION, 1);
  assert.equal(isVectorArt(DEFAULT_VECTOR_ART), true);
  assert.deepEqual(normalizeVectorArt(DEFAULT_VECTOR_ART), DEFAULT_VECTOR_ART);
  assert.ok(VECTOR_ANIMATIONS.includes('steam') && VECTOR_ANIMATIONS.includes('snow'));
  assert.throws(() => normalizeVectorArt({ width: 100, height: 100, items: [{ kind: 'rect', x: 0, y: 0, w: 10, h: 10, fill: 'url(http://evil.example/x)' }] }), /Vector art/);
  assert.throws(() => normalizeVectorArt({ width: 100, height: 100, items: [{ kind: 'rect', x: 0, y: 0, w: 10, h: 10, fill: '#fff', onclick: 'x' }] }), /Unexpected/);
  assert.throws(() => normalizeVectorArt(JSON.parse('{"width":100,"height":100,"items":[],"__proto__":{"polluted":true}}')), /Unexpected/);
  assert.throws(() => normalizeVectorArt({ width: 100, height: 100, items: [{ kind: 'path', d: 'M 0 0 L 10 10', fill: '#fff', extra: 1 }] }), /Unexpected/);
  assert.throws(() => normalizeVectorArt({ width: 100, height: 100, items: Array.from({ length: VECTOR_LIMITS.maxItems + 1 }, () => ({ kind: 'circle', cx: 1, cy: 1, r: 1, fill: '#fff' })) }), /160 entries/);
});

test('SVG import accepts safe shapes and rejects scripts, events and external references', () => {
  const imported = importSvgToVectorArt('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect x="5" y="5" width="110" height="70" fill="#ff0000"/><circle cx="60" cy="40" r="20" fill="#00ff00"/><text x="60" y="70" fill="#ffffff" font-size="12">OK</text></svg>');
  assert.equal(imported.width, 120);
  assert.equal(imported.height, 80);
  assert.equal(imported.items.length, 3);
  assert.equal(isVectorArt(imported), true);
  const bad = [
    '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>',
    '<svg viewBox="0 0 10 10"><rect width="10" height="10" onclick="alert(1)"/></svg>',
    '<svg viewBox="0 0 10 10"><image href="http://evil.example/x.png"/></svg>',
    '<svg viewBox="0 0 10 10"><foreignObject><div>x</div></foreignObject></svg>',
    '<svg viewBox="0 0 10 10"><rect width="10" height="10" fill="url(http://evil.example/x)"/></svg>',
    '<svg viewBox="0 0 10 10"><use href="https://evil.example/s.svg#x"/></svg>',
  ];
  for (const source of bad) assert.throws(() => importSvgToVectorArt(source), /Vector art/, source);
  const svg = exportVectorSvg(imported, { title: 'Round trip' });
  assert.match(svg, /^<svg /);
  assert.match(svg, /<title>Round trip<\/title>/);
  assert.equal(/<script|onclick|javascript:/i.test(svg), false);
});

test('Forge recognizes award briefs and builds a removable star above a metallic trophy', () => {
  const infer = (brief, spec = {}) => normalizeSpec({type: 'prop', ...spec}, {brief});
  const brass = infer('Polished brass league trophy topped with a little star');
  assert.equal(brass.preset, 'trophy');
  assert.equal(brass.color, '#bf903f');
  const art = generateAsset(brass).data.art;
  const star = art.items.find(item => item.kind === 'polygon' && item.points.length === 10);
  assert.equal(star.fill, brass.color);
  const cup = generateAsset(infer('Brass award', {parts: ['cup']})).data.art;
  const rim = cup.items.find(item => item.kind === 'roundRect');
  assert.ok(star.points.every(([, y]) => y < rim.y));
  assert.ok(cup.items.some(item => item.kind === 'path' && item.fill === brass.color));
  const plain = infer('Golden championship cup without a star', {label: 'Finals'});
  assert.equal(plain.color, '#d4a63a');
  assert.equal(plain.variant, 'plain');
  assert.deepEqual(normalizeSpec(plain), plain);
  const items = generateAsset(plain).data.art.items;
  assert.ok(items.some(item => item.text === 'Finals'));
  assert.ok(!items.some(item => item.points?.length === 10));
  assert.deepEqual(generateAsset(infer('Gold award without a crest', {
    preset: 'award', color: brass.color, variant: 'star'
  })).data.art, art);
  assert.equal(infer('Coffee cup for the awards dinner').preset, 'cup');
  assert.throws(() => infer('Trophy', {variant: 'unknown'}), /variant for trophy/);
});

test('vector prop and scene backdrop recipes are valid, distinct and parameterized', () => {
  assert.equal(vectorPropPresetNames().length, 9);
  assert.equal(sceneBackdropPresetNames().length, 1);
  const hashes = new Set();
  for (const name of vectorPropPresetNames()) {
    const recipe = findVectorPropRecipe(name);
    assert.ok(recipe);
    const params = resolveRecipeParams(recipe, {});
    const art = normalizeVectorArt(buildRecipeArt(recipe, params));
    assert.equal(isVectorArt(art), true);
    const report = inspectVectorArt(art);
    assert.equal(report.ok, true, `${name}: ${report.issues.join('; ')}`);
    hashes.add(JSON.stringify(art));
  }
  assert.equal(hashes.size, 9);
  const recipe = VECTOR_PROP_RECIPES['vector-dishwasher'];
  const custom = resolveRecipeParams(recipe, { color: '#336699', label: 'RINSE', parts: ['body'] });
  assert.equal(custom.color, '#336699');
  assert.equal(custom.label, 'RINSE');
  assert.deepEqual(custom.parts, ['body']);
  assert.throws(() => resolveRecipeParams(recipe, { palette: { nope: '#ffffff' } }), /palette role/);
  assert.throws(() => resolveRecipeParams(recipe, { parts: ['nope'] }), /unknown part/);
  for (const name of sceneBackdropPresetNames()) {
    const backdrop = findSceneBackdropRecipe(name);
    const art = normalizeVectorArt(buildRecipeArt(backdrop, resolveRecipeParams(backdrop, {}), 'day'));
    assert.equal(isVectorArt(art), true);
    assert.ok(art.items.length > 10);
  }
});

test('contrast inspection and repair fix unreadable text without mutating input', () => {
  const low = normalizeVectorArt({ width: 200, height: 100, items: [
    { kind: 'rect', x: 0, y: 0, w: 200, h: 100, fill: '#ffffff' },
    { kind: 'text', text: 'LOW', x: 100, y: 60, size: 24, fill: '#eeeeee', align: 'center' },
  ] });
  const report = inspectVectorArt(low);
  assert.equal(report.ok, false);
  assert.equal(report.contrastChecks[0].passed, false);
  const before = JSON.stringify(low);
  const repaired = repairVectorArt(low);
  assert.equal(JSON.stringify(low), before);
  assert.ok(repaired.repairs.length >= 1);
  assert.equal(inspectVectorArt(repaired.art).ok, true);
  assert.ok(contrastRatio(repaired.art.items[1].fill, '#ffffff') >= VECTOR_LIMITS.minTextContrast);
});

test('vector art draws, animates and exports backdrops on a real canvas', () => {
  const canvas = createCanvas(240, 240), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 240, 240);
  drawVectorArt(ctx, DEFAULT_VECTOR_ART, 0, { anchor: 'center' });
  const first = Buffer.from(ctx.getImageData(0, 0, 240, 240).data);
  assert.ok(first.some((value, index) => index % 4 !== 3 && value > 0));
  const animated = normalizeVectorArt({ width: 200, height: 200, items: [
    { kind: 'circle', cx: 100, cy: 100, r: 40, fill: '#ff0000', anim: { type: 'pulse', speed: 0.5, amplitude: 12 } },
  ] });
  const c1 = createCanvas(200, 200), x1 = c1.getContext('2d');
  const c2 = createCanvas(200, 200), x2 = c2.getContext('2d');
  drawVectorArt(x1, animated, 0); drawVectorArt(x2, animated, 0.7);
  assert.notDeepEqual(Buffer.from(x1.getImageData(0, 0, 200, 200).data), Buffer.from(x2.getImageData(0, 0, 200, 200).data));
  const backdrop = createCanvas(320, 180), bx = backdrop.getContext('2d');
  const recipe = SCENE_BACKDROP_RECIPES[sceneBackdropPresetNames()[0]];
  drawVectorBackdrop(bx, buildRecipeArt(recipe, resolveRecipeParams(recipe, {}), 'day'), 0, { width: 320, height: 180 });
  assert.ok(Buffer.from(bx.getImageData(0, 0, 320, 180).data).some((value, index) => index % 4 !== 3 && value > 0));
});

test('Asset Forge generates vector props, custom SVG art and snowy scene backdrops', () => {
  const presetSpec = normalizeSpec({ type: 'prop', preset: 'vector-dishwasher', label: 'WASH', color: '#2a7f9e' }, { type: 'prop' });
  assert.equal(presetSpec.kind, 'vector');
  const presetItem = generateAsset(presetSpec);
  assert.equal(presetItem.data.kind, 'vector');
  assert.equal(isVectorArt(presetItem.data.art), true);
  assert.equal(presetItem.data.label, 'WASH');
  const customSpec = normalizeSpec({ type: 'prop', kind: 'vector', label: 'CUSTOM', art: DEFAULT_VECTOR_ART }, { type: 'prop' });
  const customItem = generateAsset(customSpec);
  assert.equal(isVectorArt(customItem.data.art), true);
  const svgSpec = normalizeSpec({ type: 'prop', kind: 'vector', svg: '<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="#123456"/></svg>' }, { type: 'prop' });
  assert.equal(isVectorArt(generateAsset(svgSpec).data.art), true);
  assert.throws(() => normalizeSpec({ type: 'prop', kind: 'vector', svg: '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>' }, { type: 'prop' }), /Forge:/);
  assert.throws(() => normalizeSpec({ type: 'prop', kind: 'vector' }, { type: 'prop' }), /requires a vector preset or art/);
  const sceneSpec = normalizeSpec({ type: 'scene', preset: 'snowy-street' }, { type: 'scene' });
  const scene = generateAsset(sceneSpec);
  assert.equal(sceneSpec.backdropPreset, 'snowy-street');
  assert.equal(isVectorArt(scene.data.backdrop), true);
  assert.ok(scene.data.backdrop.items.length > 20);
});
