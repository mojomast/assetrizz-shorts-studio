// Locate or materialize a local AssetRizz rig snapshot for tests.
// Full image snapshots stay out of git (data/ is ignored). A lightweight
// metadata fixture under tests/fixtures/real-rigs is enough for casting.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(TEST_DIR, '..', '..');
const SHA = process.env.ASSETRIZZ_SHA || 'c003e669d2322719620bd8e6c7e1aa1258bf4904';
const IDS = [
  'rigchar_001_average_workwear', 'rigchar_002_athletic_tailored',
  'rigchar_003_plussize_academic', 'rigchar_2001_tall_robot_service_butler',
  'rigchar_2103_stocky_monster_bog_witch', 'rigchar_2202_petite_alien_cyclops',
];

function hasCatalog(dir) {
  return dir && fs.existsSync(path.join(dir, 'data', 'catalog.json')) && fs.existsSync(path.join(dir, 'assets', 'characters'));
}
function hasImages(dir) {
  if (!hasCatalog(dir) || !fs.existsSync(path.join(dir, 'selection.json'))) return false;
  const id = IDS[0];
  return fs.existsSync(path.join(dir, 'assets', 'characters', id, 'rig.json'))
    && (fs.existsSync(path.join(dir, 'assets', 'characters', id, 'thumb.webp'))
      || fs.existsSync(path.join(dir, 'assets', 'characters', id, 'head.webp')));
}

export function findRealRigsRoot({images = false} = {}) {
  const candidates = [];
  if (process.env.ASSETRIZZ_ROOT) candidates.push(path.resolve(process.env.ASSETRIZZ_ROOT));
  candidates.push(path.join(ROOT, 'data', 'real-rigs'));
  candidates.push(path.join(ROOT, 'tests', 'fixtures', 'real-rigs'));
  for (const dir of candidates) {
    if (images ? hasImages(dir) : hasCatalog(dir)) return dir;
  }
  return null;
}

async function acquire(root, rel) {
  const file = path.join(root, rel);
  try { return await fsp.readFile(file); } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const urlPath = rel === 'LICENSE' ? rel : `gallery/${rel}`;
  const res = await fetch(`https://raw.githubusercontent.com/mojomast/assetrizz/${SHA}/${urlPath}`, {
    signal: AbortSignal.timeout(30000),
    headers: {'User-Agent': 'assetrizz-shorts-test/1.0'},
  });
  if (!res.ok) throw new Error(`${res.status} ${rel}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  await fsp.mkdir(path.dirname(file), {recursive: true});
  await fsp.writeFile(file, bytes);
  return bytes;
}

export async function ensureRealRigsRoot({images = true} = {}) {
  const existing = findRealRigsRoot({images});
  if (existing) {
    if (!process.env.ASSETRIZZ_ROOT) process.env.ASSETRIZZ_ROOT = existing;
    return existing;
  }
  if (!images) return findRealRigsRoot({images: false});
  if (process.env.REAL_RIGS_FETCH === '0') return null;
  const root = path.join(ROOT, 'data', 'real-rigs');
  const lock = path.join(ROOT, 'data', 'real-rigs.lock');
  await fsp.mkdir(path.join(ROOT, 'data'), {recursive: true});
  const started = Date.now();
  while (fs.existsSync(lock) && Date.now() - started < 120000) {
    await new Promise(r => setTimeout(r, 250));
    const ready = findRealRigsRoot({images: true});
    if (ready) {
      if (!process.env.ASSETRIZZ_ROOT) process.env.ASSETRIZZ_ROOT = ready;
      return ready;
    }
  }
  try {
    await fsp.writeFile(lock, String(process.pid));
    await fsp.mkdir(root, {recursive: true});
    await fsp.writeFile(path.join(root, 'selection.json'), JSON.stringify(IDS) + '\n');
    const catalog = JSON.parse((await acquire(root, 'data/catalog.json')).toString('utf8'));
    const extras = [
      'top_mustard_cardigan_average', 'bottom_raw_denim_average', 'shoes_hiking_boots_average',
      'outfit_canvas_overalls_average', 'outfit_exp_apron_work_outfit_athletic',
      'bottom_exp_black_cargo_plus-size', 'canvas_backpack_back', 'amber_hud_visor_eyes',
      'backwards_cap_head_top', 'beaded_wooden_necklace_neck_acc',
      'retro_brick_phone_left_hand_prop', 'takeaway_coffee_right_hand_prop',
    ];
    const paths = ['LICENSE', 'assets/shared/props/keyboard.webp', 'assets/shared/parts/typing-hand-master.webp',
      ...catalog.animations.map(name => `assets/shared/animations/${typeof name === 'string' ? name : name.id}.json`)];
    for (const id of extras) {
      const meta = [...catalog.accessories, ...catalog.clothing].find(item => item.id === id);
      if (meta?.path) paths.push(meta.path);
    }
    for (const id of IDS) {
      const dir = `assets/characters/${id}/`;
      const rig = JSON.parse((await acquire(root, dir + 'rig.json')).toString('utf8'));
      for (const {path: part} of [...Object.values(rig.parts), ...Object.values(rig.head_deltas || {})]) paths.push(dir + part);
      if (rig.arm_deformation?.left_texture) paths.push(dir + rig.arm_deformation.left_texture);
      if (rig.arm_deformation?.right_texture) paths.push(dir + rig.arm_deformation.right_texture);
    }
    for (const rel of paths) await acquire(root, rel);
    if (!process.env.ASSETRIZZ_ROOT) process.env.ASSETRIZZ_ROOT = root;
    return root;
  } catch {
    return findRealRigsRoot({images: false});
  } finally {
    try { await fsp.unlink(lock); } catch {}
  }
}

export function catalogSliceFrom(full) {
  const keep = new Set([
    ...IDS,
    'rigchar_0364_average_barista', 'rigchar_0306_tall_barista', 'rigchar_0249_slim_aviation',
    'rigchar_0213_petite_fantasy', 'rigchar_0724_athletic_fantasy', 'rigchar_0434_average_retrofuturist',
  ]);
  return {
    version: full.version ?? 1,
    animations: full.animations ?? [],
    characters: (full.characters ?? []).filter(c => keep.has(c.id)),
    clothing: (full.clothing ?? []).slice(0, 8),
    accessories: (full.accessories ?? []).slice(0, 8),
  };
}

export {IDS as SNAPSHOT_IDS, SHA as ASSETRIZZ_SHA, createHash};
