import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { RigInstance } from '../public/core/rig.mjs';

const sha = process.env.ASSETRIZZ_SHA || 'c003e669d2322719620bd8e6c7e1aa1258bf4904';
const root = process.env.ASSETRIZZ_RIGS_ROOT || process.env.ASSETRIZZ_SNAPSHOT_ROOT || process.env.ASSETRIZZ_ROOT || 'data/real-rigs';
const ids = [
  'rigchar_001_average_workwear', 'rigchar_002_athletic_tailored',
  'rigchar_003_plussize_academic', 'rigchar_2001_tall_robot_service_butler',
  'rigchar_2103_stocky_monster_bog_witch', 'rigchar_2202_petite_alien_cyclops',
];
const extras = [
  'top_mustard_cardigan_average', 'bottom_raw_denim_average', 'shoes_hiking_boots_average',
  'outfit_canvas_overalls_average', 'outfit_exp_apron_work_outfit_athletic',
  'bottom_exp_black_cargo_plus-size', 'canvas_backpack_back', 'amber_hud_visor_eyes',
  'backwards_cap_head_top', 'beaded_wooden_necklace_neck_acc',
  'retro_brick_phone_left_hand_prop', 'takeaway_coffee_right_hand_prop',
];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const hashes = new Map();
let size = 0;
async function acquire(path) {
  assert(/^[\w./-]+$/.test(path) && !path.includes('..'));
  const file = join(root, path);
  let bytes;
  try {
    bytes = await readFile(file);
  } catch (err) {
    if (err.code !== 'ENOENT' || process.argv.includes('--offline')) throw err;
    const rel = path === 'LICENSE' ? path : `gallery/${path}`;
    const res = await fetch(`https://raw.githubusercontent.com/mojomast/assetrizz/${sha}/${rel}`);
    if (!res.ok) throw Error(`${res.status} ${path}`);
    bytes = Buffer.from(await res.arrayBuffer());
    assert(size + bytes.length < 95_000_000);
    await mkdir(dirname(file), {recursive:true});
    await writeFile(file, bytes);
  }
  size += bytes.length;
  hashes.set(path, digest(bytes));
  if (path.endsWith('.json')) return JSON.parse(bytes);
}

await mkdir(root, {recursive:true});
await writeFile(join(root,'selection.json'), JSON.stringify(ids) + '\n');
const catalog = await acquire('data/catalog.json');
const paths = ['LICENSE', 'assets/shared/props/keyboard.webp', 'assets/shared/parts/typing-hand-master.webp',
  ...catalog.animations.map(name => `assets/shared/animations/${name}.json`)];
for (const id of extras) {
  const meta = [...catalog.accessories, ...catalog.clothing].find(item => item.id === id);
  assert(meta, id);
  paths.push(meta.path);
}
const rigs = [];
for (const id of ids) {
  const dir = `assets/characters/${id}/`;
  const rig = await acquire(dir + 'rig.json');
  rigs.push(rig);
  for (const {path} of [...Object.values(rig.parts), ...Object.values(rig.head_deltas)]) paths.push(dir + path);
  paths.push(dir + rig.arm_deformation.left_texture, dir + rig.arm_deformation.right_texture);
}
await Promise.all(Array.from({length:6}, async () => {
  while (paths.length) await acquire(paths.shift());
}));
const sums = [...hashes.keys()].sort().map(path => `${hashes.get(path)}  ${path}\n`).join('');
console.log(sha, hashes.size, size, digest(sums));
assert.equal(digest(sums), '97938c099405a7618f8b4b79d3be5361f6a6fbd501b7fae1fab8bffe91987a5b', 'Unexpected snapshot contents');
await writeFile(join(root,'SHA256SUMS'), sums);

const local = path => readFile(join(root,path));
const io = {
  createCanvas,
  loadJson: async path => JSON.parse(await local(path)),
  loadImage: async path => loadImage(await local(path)),
};
const sheet = createCanvas(1440, 1080);
for (const item of [...catalog.accessories, ...catalog.clothing]) {
  if (!extras.includes(item.id)) continue;
  const image = await io.loadImage(item.path);
  assert.deepEqual([image.width, image.height], [item.w, item.h], item.id);
}
const ctx = sheet.getContext('2d');
ctx.fillStyle = '#dfebee';
ctx.fillRect(0,0,sheet.width,sheet.height);
for (const [i, rig] of rigs.entries()) {
  const base = ids[i];
  assert.equal(rig.character_id, base);
  assert.equal(rig.body_type, catalog.characters.find(c => c.id === base).body_type);
  for (const group of ['parts','joints','sockets','head_deltas']) {
    assert.deepEqual(Object.keys(rig[group]).sort(), Object.keys(rigs[0][group]).sort());
  }
  for (const point of [...Object.values(rig.joints), ...Object.values(rig.sockets)]) {
    assert(point.length === 2 && point.every((n,k) => Number.isFinite(n) && n >= 0 && n < rig.canvas[k]));
  }
  const instance = new RigInstance({base}, catalog, io);
  const res = await instance.load();
  assert.equal(res.heads.size, 13);
  for (const [name, part] of Object.entries(rig.parts)) {
    const [x,y,r,b] = part.bounds;
    const image = res.slotImgs[name];
    assert.deepEqual([image.width,image.height], [r-x,b-y], `${base}/${name}`);
  }
  for (const delta of Object.values(rig.head_deltas)) {
    const image = await io.loadImage(`assets/characters/${base}/${delta.path}`);
    const [x,y,r,b] = delta.box;
    assert(x >= 0 && y >= 0 && r <= res.slotImgs.head.width && b <= res.slotImgs.head.height);
    assert.deepEqual([image.width,image.height], [r-x,b-y], delta.path);
  }
  for (const clip of res.animClips.values()) assert(clip.samples.length && clip.samples.every(s => s.state));
  const x = 120 + i * 240;
  instance.draw(ctx, {x, y:350, scale:0.19, clip:'idle'});
  instance.draw(ctx, {x, y:710, scale:0.19, clip:catalog.animations[i%5], time:0.42, viseme:'talk_a'});
  const clothing = {}, accessories = {};
  for (const id of extras) {
    const garment = catalog.clothing.find(item => item.id === id);
    if (garment?.body_type === rig.body_type && id !== 'outfit_canvas_overalls_average') clothing[garment.slot] = id;
  }
  const gear = catalog.accessories.find(item => item.id === extras[6+i]);
  accessories[gear.slot] = gear.id;
  const styled = new RigInstance({base, clothing, accessories}, catalog, io);
  await styled.load();
  styled.draw(ctx, {x, y:1070, scale:0.19, clip:'idle'});
}
const png = sheet.toBuffer('image/png');
await writeFile(join(root,'contact.png'), png);
console.log('contact.png', digest(png));
