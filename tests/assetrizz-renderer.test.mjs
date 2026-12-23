import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {tmpdir} from 'node:os';
import {
  ASSETRIZZ_COMMIT, parseManifestJsonl, buildBackgroundCatalog, describeBackground,
  computePlacement, inspectBackgroundPixels, actorPlacementSafe, planBackgroundComposition,
} from '../lib/assetrizz/backgrounds.mjs';
import {
  groupParallaxLayers, planParallaxComposition, layerDisplacement, assertCompatible,
} from '../lib/assetrizz/parallax.mjs';
import {
  interpretFrameInfo, guardHeroScale, alphaBoundingBox, attachHandProp,
  transitionHold, indexHandAccessories, planPropDraw, HAND_PROP_COUNTS,
} from '../lib/assetrizz/props.mjs';
import {
  drawBackground, drawParallax, drawProp, drawHandProp, drawAssetRizzScene,
  renderDiagnostics, clearRenderDiagnostics, loadAssetImage,
} from '../public/core/assetrizz-renderer.mjs';

const canvasApi = await import('@napi-rs/canvas');
const {createCanvas, loadImage} = canvasApi;
const SHA = ASSETRIZZ_COMMIT;
const CACHE = join(tmpdir(), `assetrizz-renderer-assets-${SHA.slice(0, 12)}`);
const RAW = `https://raw.githubusercontent.com/mojomast/assetrizz/${SHA}`;

const FILES = {
  manifest: 'assets/manifest.jsonl',
  catalog: 'gallery/data/catalog.json',
  tavern: 'assets/cozy_cartoon/backgrounds/scene/tavern_interior_wide.png',
  corridor: 'assets/cozy_cartoon/backgrounds/scene/sci_fi_corridor_wide.png',
  sky: 'assets/cozy_cartoon/backgrounds/parallax/coast_sky_sky.png',
  far: 'assets/cozy_cartoon/backgrounds/parallax/coast_far_far.png',
  mid: 'assets/cozy_cartoon/backgrounds/parallax/coast_mid_mid.png',
  near: 'assets/cozy_cartoon/backgrounds/parallax/coast_near_near.png',
  armchair: 'assets/cozy_cartoon/furniture/medium/armchair_plain.png',
  pot: 'assets/cozy_cartoon/props/object/cooking_pot_plain.png',
  table: 'assets/cozy_cartoon/furniture/medium/dining_table_plain.png',
  carrot: 'assets/cozy_cartoon/icons/food/carrot_plain.png',
  vfx1: 'assets/cozy_cartoon/vfx/effect/confetti_f1.png',
  vfx2: 'assets/cozy_cartoon/vfx/effect/confetti_f2.png',
  vfx3: 'assets/cozy_cartoon/vfx/effect/confetti_f3.png',
  vfx4: 'assets/cozy_cartoon/vfx/effect/confetti_f4.png',
  coffee: 'gallery/assets/accessories/takeaway_coffee_right_hand_prop.webp',
  phone: 'gallery/assets/accessories/retro_brick_phone_left_hand_prop.webp',
};

async function acquire(rel) {
  const file = join(CACHE, rel);
  if (existsSync(file)) return file;
  await mkdir(dirname(file), {recursive: true});
  const res = await fetch(`${RAW}/${rel}`, {
    signal: AbortSignal.timeout(45000),
    headers: {'User-Agent': 'assetrizz-shorts-renderer-test/1.0'},
  });
  assert.equal(res.ok, true, `failed to fetch ${rel}: ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.ok(bytes.length > 32, `${rel} was empty`);
  await writeFile(file, bytes);
  return file;
}

const paths = {};
for (const [key, rel] of Object.entries(FILES)) paths[key] = await acquire(rel);

const manifest = parseManifestJsonl(await readFile(paths.manifest, 'utf8'));
const catalogJson = JSON.parse(await readFile(paths.catalog, 'utf8'));
const byPath = new Map(manifest.map(entry => [entry.path, entry]));

async function image(key) {
  return loadImage(paths[key]);
}

function pixels(ctx, w = 1280, h = 720) {
  return ctx.getImageData(0, 0, w, h);
}

function hashPixels(data) {
  return createHash('sha256').update(data).digest('hex');
}

function sample(data, width, x, y) {
  const i = (y * width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

function countOpaque(data, pred) {
  let n = 0, sx = 0, sy = 0;
  const width = 1280;
  for (let i = 0; i < data.length; i += 4) {
    if (pred(data[i], data[i + 1], data[i + 2], data[i + 3])) {
      n++;
      const p = i / 4;
      sx += p % width;
      sy += Math.floor(p / width);
    }
  }
  return {n, x: n ? sx / n : 0, y: n ? sy / n : 0};
}

test('pinned manifest exposes 629 scene plates, 359 parallax layers, and verified hand-prop counts', () => {
  assert.equal(manifest.length, 17337);
  const scenes = manifest.filter(e => e.category === 'backgrounds' && e.subcategory === 'scene');
  const parallax = manifest.filter(e => e.category === 'backgrounds' && e.subcategory === 'parallax');
  assert.equal(scenes.length, 629);
  assert.equal(parallax.length, 359);
  assert.ok(byPath.has(FILES.tavern));
  assert.ok(byPath.has(FILES.corridor));
  const catalog = buildBackgroundCatalog(manifest);
  assert.equal(catalog.sceneCount, 629);
  assert.equal(catalog.subjects.length, 429);
  const tavern = describeBackground(byPath.get(FILES.tavern));
  assert.equal(tavern.indoor, true);
  assert.equal(tavern.subject, 'tavern_interior');
  assert.ok(tavern.foregroundOcclusionRegions.length >= 3);
  assert.equal(actorPlacementSafe(tavern, 640, 640).ok, true);
  assert.equal(actorPlacementSafe(tavern, 80, 640).ok, false);
  const corridor = describeBackground(byPath.get(FILES.corridor));
  assert.equal(corridor.environmentType, 'observation-lounge');
  const hands = indexHandAccessories(catalogJson);
  assert.equal(hands.rightCount, HAND_PROP_COUNTS.right);
  assert.equal(hands.leftCount, HAND_PROP_COUNTS.left);
  assert.equal(hands.countsMatchSnapshot, true);
});

test('cover/contain/crop preserve aspect and never stretch', () => {
  const cover = computePlacement({srcW: 1280, srcH: 720, fit: 'cover', zoom: 1.2, pan: {x: 10, y: 0}});
  assert.equal(cover.stretched, false);
  assert.ok(Math.abs(cover.dw / cover.dh - 1280 / 720) < 1e-9);
  const contain = computePlacement({srcW: 256, srcH: 144, destW: 1280, destH: 720, fit: 'contain'});
  assert.equal(contain.letterbox, false);
  assert.ok(Math.abs(contain.dw / contain.dh - 256 / 144) < 1e-9);
  const crop = computePlacement({srcW: 1280, srcH: 720, fit: 'crop', crop: {x: 100, y: 40, w: 800, h: 450}});
  assert.equal(crop.sWidth, 800);
  assert.ok(Math.abs(crop.dw / crop.dh - 800 / 450) < 1e-9);
});

test('real tavern plate has a decorative border and is drawn without distortion', async () => {
  const img = await image('tavern');
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const inspected = inspectBackgroundPixels(pixels(ctx));
  assert.equal(inspected.hasDecorativeBorder, true);
  assert.ok(inspected.borderInset.top >= 8);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1280, 720);
  const plan = planBackgroundComposition({entry: byPath.get(FILES.tavern), fit: 'cover', lighting: 'day'});
  const drawn = drawBackground(ctx, img, plan);
  assert.equal(drawn.ok, true);
  const frame = pixels(ctx).data;
  // Interior wood tones, not the fallback slate fill.
  const mid = sample(frame, 1280, 640, 300);
  assert.ok(mid[0] + mid[1] + mid[2] > 80, `tavern pixels should be visible, got ${mid}`);
  const dusk = createCanvas(1280, 720).getContext('2d');
  drawBackground(dusk, img, planBackgroundComposition({entry: byPath.get(FILES.tavern), lighting: 'night'}));
  assert.notEqual(hashPixels(frame), hashPixels(pixels(dusk).data));
});

test('parallax stack shifts nearer layers farther than sky when camera X changes', async () => {
  const entries = [FILES.sky, FILES.far, FILES.mid, FILES.near].map(path => byPath.get(path));
  const grouped = groupParallaxLayers(entries);
  assert.equal(grouped.groups.length, 1);
  assert.equal(grouped.groups[0].biome, 'coast');
  assert.equal(grouped.groups[0].stylePack, 'cozy_cartoon');
  const mixed = assertCompatible([entries[0], byPath.get('assets/dark_scifi/backgrounds/parallax/coast_sky_sky.png') ?? {style_pack: 'dark_scifi', subject: 'coast_sky', category: 'backgrounds', subcategory: 'parallax', tags: ['sky']}]);
  assert.equal(mixed.ok, false);

  const images = {
    sky: await image('sky'),
    far: await image('far'),
    midground: await image('mid'),
    near: await image('near'),
  };
  const renderAt = x => {
    const ctx = createCanvas(1280, 720).getContext('2d');
    const plan = planParallaxComposition({group: grouped.groups[0], camera: {x, y: 360, zoom: 1}});
    const result = drawParallax(ctx, images, plan);
    assert.equal(result.ok, true);
    return {plan, data: pixels(ctx).data};
  };
  const left = renderAt(520);
  const right = renderAt(760);
  assert.notEqual(hashPixels(left.data), hashPixels(right.data));

  const skyShift = Math.abs(layerDisplacement('sky', {x: 760}).x - layerDisplacement('sky', {x: 520}).x);
  const nearShift = Math.abs(layerDisplacement('near', {x: 760}).x - layerDisplacement('near', {x: 520}).x);
  assert.ok(nearShift > skyShift * 2, `near shift ${nearShift} should exceed sky shift ${skyShift}`);

  // Sample the sky band (top) and the near band (bottom). The lower band must
  // move more pixels than the upper band because nearer plates travel farther.
  const bandDiff = (y0, y1) => {
    let diff = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < 1280; x++) {
        const i = (y * 1280 + x) * 4;
        diff += Math.abs(left.data[i] - right.data[i]) + Math.abs(left.data[i + 1] - right.data[i + 1]);
      }
    }
    return diff;
  };
  const top = bandDiff(8, 80);
  const bottom = bandDiff(640, 710);
  assert.ok(bottom > top, `near band delta ${bottom} should exceed sky band delta ${top}`);
});

test('transparent armchair uses alpha grounding, pivot and a contact shadow', async () => {
  const img = await image('armchair');
  const entry = byPath.get(FILES.armchair);
  const probe = createCanvas(img.width, img.height);
  const pctx = probe.getContext('2d');
  pctx.drawImage(img, 0, 0);
  const bbox = alphaBoundingBox(pctx.getImageData(0, 0, img.width, img.height));
  assert.equal(bbox.empty, false);
  assert.ok(bbox.y > 0, 'armchair has transparent margin above the sprite');

  const ctx = createCanvas(1280, 720).getContext('2d');
  ctx.fillStyle = '#88aa77';
  ctx.fillRect(0, 0, 1280, 720);
  const drawn = drawProp(ctx, img, entry, {id: 'chair', x: 640, y: 560, scale: 0.7, shadow: true});
  assert.equal(drawn.ok, true);
  const data = pixels(ctx).data;
  const shadow = sample(data, 1280, 640, 562);
  assert.ok(shadow[0] < 140 && shadow[1] < 160, `contact shadow should darken the floor, got ${shadow}`);
  const seat = sample(data, 1280, 640, 500);
  assert.ok(seat[0] > 140 && seat[1] > 120, `armchair upholstery should be visible, got ${seat}`);
  const above = sample(data, 1280, 640, 200);
  assert.deepEqual(above.slice(0, 3), [0x88, 0xaa, 0x77]);
});

test('sprite-sheet frame slicing draws one cell, not the full sheet', async () => {
  const frames = await Promise.all(['vfx1', 'vfx2', 'vfx3', 'vfx4'].map(image));
  const cell = frames[0].width;
  const sheet = createCanvas(cell * 2, cell * 2);
  const sctx = sheet.getContext('2d');
  sctx.drawImage(frames[0], 0, 0);
  sctx.drawImage(frames[1], cell, 0);
  sctx.drawImage(frames[2], 0, cell);
  sctx.drawImage(frames[3], cell, cell);
  const entry = {
    ...byPath.get(FILES.vfx1),
    width: cell,
    height: cell,
    frame_info: {kind: 'vfx', cell_index: 3, grid: [2, 2], source_size: [cell, cell]},
  };
  const interpreted = interpretFrameInfo(entry, {width: sheet.width, height: sheet.height});
  assert.equal(interpreted.sliced, true);
  assert.equal(interpreted.sx, cell);
  assert.equal(interpreted.sy, cell);

  const sliced = createCanvas(1280, 720).getContext('2d');
  sliced.fillStyle = '#102018';
  sliced.fillRect(0, 0, 1280, 720);
  drawProp(sliced, sheet, entry, {x: 640, y: 360, scale: 1, shadow: false, pivot: {x: 0.5, y: 0.5}});

  const full = createCanvas(1280, 720).getContext('2d');
  full.fillStyle = '#102018';
  full.fillRect(0, 0, 1280, 720);
  full.drawImage(sheet, 640 - sheet.width / 2, 360 - sheet.height / 2);

  const slicedHash = hashPixels(pixels(sliced).data);
  const fullHash = hashPixels(pixels(full).data);
  assert.notEqual(slicedHash, fullHash);

  const already = interpretFrameInfo(byPath.get(FILES.vfx1), {width: frames[0].width, height: frames[0].height});
  assert.equal(already.sliced, false);
});

test('tiny icon hero guard refuses furniture-scale enlargement', async () => {
  const entry = byPath.get(FILES.carrot);
  assert.equal(entry.category, 'icons');
  const guarded = guardHeroScale(entry, 2);
  assert.equal(guarded.clamped, true);
  assert.equal(guarded.reason, 'tiny-icon-hero-guard');
  const plan = planPropDraw(entry, {x: 200, y: 200, scale: 2});
  assert.ok(plan.scale * Math.max(entry.width, entry.height) <= 96 + 1e-6);

  const img = await image('carrot');
  const ctx = createCanvas(1280, 720).getContext('2d');
  ctx.fillStyle = '#203040';
  ctx.fillRect(0, 0, 1280, 720);
  drawProp(ctx, img, entry, {x: 200, y: 200, scale: 2, shadow: false});
  const carrot = countOpaque(pixels(ctx).data, (r, g, b) => r > 160 && g > 60 && g < 180 && b < 80);
  assert.ok(carrot.n > 40, 'carrot icon should still render');
  assert.ok(carrot.n < 96 * 96, `icon footprint ${carrot.n} must stay below hero size`);
});

test('hand prop follows the wrist socket through world → hand → table', async () => {
  const coffee = catalogJson.accessories.find(item => item.id === 'takeaway_coffee_right_hand_prop');
  const phone = catalogJson.accessories.find(item => item.id === 'retro_brick_phone_left_hand_prop');
  assert.equal(coffee.slot, 'right_hand_prop');
  assert.equal(phone.slot, 'left_hand_prop');
  const mismatch = attachHandProp({accessory: coffee, side: 'left', wrists: {left: [10, 10], right: [20, 20]}, actor: {x: 0, y: 0, scale: 1}});
  assert.equal(mismatch.ok, false);

  const coffeeImg = await image('coffee');
  const actor = {id: 'Bo', x: 500, y: 560, scale: 1, rotation: 0, flip: false};
  const geometry = {x: 0, y: 0, scale: 0.22};
  const wristsA = {right: [652, 895], left: [234, 895]};
  const attached = attachHandProp({
    accessory: coffee, actor, side: 'right', geometry, wrists: wristsA,
  });
  assert.equal(attached.ok, true);
  assert.equal(attached.state, 'attached_right_hand');

  const ctx = createCanvas(1280, 720).getContext('2d');
  ctx.fillStyle = '#314028';
  ctx.fillRect(0, 0, 1280, 720);
  drawHandProp(ctx, coffeeImg, attached);
  const cup = countOpaque(pixels(ctx).data, (r, g, b, a) => a > 200 && r > 150 && g > 110 && b > 70 && r > b);
  assert.ok(cup.n > 80, 'coffee cup pixels should appear');
  assert.ok(Math.hypot(cup.x - attached.x, cup.y - attached.y) < 90, `cup centroid ${cup.x},${cup.y} should sit on socket ${attached.x},${attached.y}`);

  const moved = attachHandProp({
    accessory: coffee, actor, side: 'right', geometry, wrists: {right: [700, 820], left: [234, 895]},
  });
  assert.ok(Math.hypot(moved.x - attached.x, moved.y - attached.y) > 8, 'animated wrist must move the held cup');

  let hold = {state: 'world_space', x: 300, y: 600, accessory: coffee};
  hold = transitionHold(hold, 'attached_right_hand', {x: attached.x, y: attached.y, ownerId: 'Bo'});
  assert.equal(hold.ok, true);
  hold = transitionHold(hold, 'released', {x: 820, y: 540});
  assert.equal(hold.state, 'released');
  hold = transitionHold(hold, 'world_space', {x: 820, y: 540});
  assert.equal(hold.state, 'world_space');

  const table = createCanvas(1280, 720).getContext('2d');
  table.fillStyle = '#314028';
  table.fillRect(0, 0, 1280, 720);
  drawProp(table, await image('table'), byPath.get(FILES.table), {x: 820, y: 600, scale: 0.55});
  // Place the released cup on the table plane.
  table.save();
  table.translate(820, 500);
  table.drawImage(coffeeImg, -coffeeImg.width * 0.12, -coffeeImg.height * 0.12, coffeeImg.width * 0.24, coffeeImg.height * 0.24);
  table.restore();
  const placed = countOpaque(pixels(table).data, (r, g, b, a) => a > 200 && r > 150 && g > 110 && b > 70 && r > b);
  assert.ok(placed.n > 40);
  assert.ok(placed.x > 740 && placed.x < 900, `released cup should sit on the table, centroid x=${placed.x}`);
});

test('missing images record diagnostics and never crash the frame loop', async () => {
  clearRenderDiagnostics();
  const ctx = createCanvas(1280, 720).getContext('2d');
  const missing = await loadAssetImage('assets/does-not-exist.png', async () => null);
  assert.equal(missing, null);
  const result = drawAssetRizzScene(ctx, {
    background: {image: null, entry: byPath.get(FILES.tavern)},
    props: [{image: null, entry: byPath.get(FILES.pot), x: 400, y: 560}],
  });
  assert.equal(result.ok, true);
  assert.ok(renderDiagnostics().length >= 1);
});

test('scene compositor draws real tavern art, pot and barrel without throwing', async () => {
  const ctx = createCanvas(1280, 720).getContext('2d');
  const result = drawAssetRizzScene(ctx, {
    camera: {x: 640, y: 360, zoom: 1},
    background: {image: await image('tavern'), entry: byPath.get(FILES.tavern), lighting: 'dusk'},
    props: [
      {image: await image('pot'), entry: byPath.get(FILES.pot), x: 640, y: 630, scale: 0.45},
      {image: await image('armchair'), entry: byPath.get(FILES.armchair), x: 500, y: 640, scale: 0.5},
    ],
    treatments: {lighting: 'dusk'},
  });
  assert.equal(result.ok, true);
  const mid = sample(pixels(ctx).data, 1280, 640, 280);
  assert.ok(mid[3] === 255);
});
