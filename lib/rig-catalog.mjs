// Local AssetRizz rig catalog for Swarm and conversational casting.
// Prefer independently configured rig roots, then the compatibility root,
// then the checked-in snapshot location. Only locally present rigchar IDs
// are marked available so render preflight can load body, head and skeleton.

import fs from 'node:fs';
import path from 'node:path';
import { resolveAssetRoots } from './assetrizz/availability.mjs';

export const SNAPSHOT_RIG_IDS = Object.freeze([
  'rigchar_001_average_workwear',
  'rigchar_002_athletic_tailored',
  'rigchar_003_plussize_academic',
  'rigchar_2001_tall_robot_service_butler',
  'rigchar_2103_stocky_monster_bog_witch',
  'rigchar_2202_petite_alien_cyclops',
]);

function exists(file) {
  try { return fs.existsSync(file); } catch { return false; }
}

function catalogPathFor(root) {
  if (!root) return null;
  const snap = path.join(root, 'data', 'catalog.json');
  if (exists(snap)) return snap;
  const gallery = path.join(root, 'gallery', 'data', 'catalog.json');
  if (exists(gallery)) return gallery;
  return null;
}

function characterDirFor(root) {
  if (!root) return null;
  const snap = path.join(root, 'assets', 'characters');
  if (exists(snap)) return snap;
  const gallery = path.join(root, 'gallery', 'assets', 'characters');
  if (exists(gallery)) return gallery;
  return null;
}

export function resolveRigRoot(options = {}) {
  const roots = resolveAssetRoots(options);
  const candidates = [
    options.characterRigRoot,
    roots.characterRigRoot,
    roots.compatRoot,
    roots.snapshotRoot,
    process.env.ASSETRIZZ_RIGS_ROOT,
    process.env.ASSETRIZZ_RIG_ROOT,
    process.env.ASSETRIZZ_ROOT,
    path.resolve('data/real-rigs'),
  ].filter(Boolean);
  for (const root of candidates) {
    if (catalogPathFor(root) || characterDirFor(root)) return path.resolve(root);
  }
  return null;
}

export function loadLocalRigCatalog(options = {}) {
  const root = resolveRigRoot(options);
  if (!root) {
    return {
      root: null,
      characters: SNAPSHOT_RIG_IDS.map((id) => ({ id, available: false })),
      clothing: [],
      accessories: [],
    };
  }
  const catalogFile = catalogPathFor(root);
  let catalog = { characters: [], clothing: [], accessories: [] };
  if (catalogFile) {
    try { catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8')); }
    catch { catalog = { characters: [], clothing: [], accessories: [] }; }
  }
  const charDir = characterDirFor(root);
  const localIds = new Set();
  if (charDir) {
    try {
      for (const name of fs.readdirSync(charDir)) {
        if (exists(path.join(charDir, name, 'rig.json'))) localIds.add(name);
      }
    } catch { /* unreadable character dir */ }
  }
  const characters = (Array.isArray(catalog.characters) ? catalog.characters : [])
    .filter((row) => row && typeof row.id === 'string')
    .map((row) => ({
      ...row,
      available: localIds.size ? localIds.has(row.id) : SNAPSHOT_RIG_IDS.includes(row.id),
    }));
  if (!characters.some((row) => row.available)) {
    for (const id of SNAPSHOT_RIG_IDS) {
      if (!characters.some((row) => row.id === id)) {
        characters.push({ id, available: localIds.has(id) || !localIds.size });
      }
    }
  }
  return {
    root,
    characters,
    clothing: Array.isArray(catalog.clothing) ? catalog.clothing : [],
    accessories: Array.isArray(catalog.accessories) ? catalog.accessories : [],
  };
}

export function localRigIds(catalog = loadLocalRigCatalog()) {
  const available = (catalog.characters || []).filter((row) => row.available !== false).map((row) => row.id);
  return available.length ? available : [...SNAPSHOT_RIG_IDS];
}
