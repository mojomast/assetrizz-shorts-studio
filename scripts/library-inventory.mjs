// Creative inventory accounting: inspect a seeded library (starter + creative
// pack), validate records, measure duplicates and pose diversity, compare
// against long-term targets and optionally render contact sheets.
//
//   node scripts/library-inventory.mjs [--data <dir>] [--starter-only] [--no-apply]
//        [--out <report.json>] [--json] [--sheets [<dir>]]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLibrary } from '../server/library.mjs';
import { starterItems } from '../lib/starter.mjs';
import {
  creativeRecords, creativePack, compileInteraction, compileShowFormat, compileEnsemble,
  coverageSampleEpisode, stationFromIdentity, validateCreativeRecord, characterRoster,
  interactionRecipes, showFormats, ensembles, stationIdentities
} from '../lib/creative-pack.mjs';
import { applyLibraryPack } from './expand-library.mjs';
import { planCoverage, strategies, directingPresets } from '../lib/coverage.mjs';
import { normalizeMotion, sampleMotion } from '../lib/motions.mjs';
import { normalizeCues, cueTypes } from '../lib/graphics.mjs';
import { normalizeCamera } from '../lib/camera.mjs';
import { normalizeStage } from '../lib/stage.mjs';
import { locations, propKinds } from '../lib/scenery-vocabulary.mjs';
import { recipes as choreographyRecipes } from '../lib/choreography.mjs';
import { recipes as screenplayRecipes } from '../lib/shows.mjs';
import { flagships } from '../lib/flagships.mjs';
import { episode } from '../lib/network.mjs';
import { applyItem } from '../lib/apply-item.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const LIGHTING = ['day', 'dusk', 'night'];
const TYPES = ['motion', 'prop', 'camera', 'character', 'scene', 'graphics', 'other'];
const SEEDED_BRANDS = ['Harbor One', 'Signal News', 'Field Notes', 'Punchline', 'Playhouse', 'Day School', 'Orbit', 'Quickfire', 'After Hours', 'Test Pattern'];
const CREATED_IDS = new Set([...starterItems.slice(99).map(i => i.id), ...creativeRecords.map(i => i.id)]);
const NEAR_DUPLICATE_RMS = 6;

// ------------------------------------------------------------ validation
function validateStagePart(type, data) {
  if (type === 'scene') {
    normalizeStage({ version: 1, actors: [], scenes: [{ ...data, placements: [], props: [] }] });
    const actorIds = [...new Set([...(data.placements ?? []).map(p => p.actorId), ...(data.props ?? []).map(p => p.ownerId).filter(Boolean)])];
    normalizeStage({ version: 1, actors: actorIds.map(id => ({ id, name: id })), scenes: [data] });
    return;
  }
  normalizeStage({ version: 1, actors: [data], scenes: [{ id: 's', name: 'Stage', location: 'studio', placements: [], props: [] }] });
}
export function validateItem(item) {
  try {
    if (item.type === 'motion') { const out = normalizeMotion(item.data); if (JSON.stringify(out) !== JSON.stringify(item.data)) throw new Error('motion not normalized'); }
    else if (item.type === 'graphics') { const out = normalizeCues(item.data.cues); if (JSON.stringify({ cues: out }) !== JSON.stringify(item.data)) throw new Error('cues not normalized'); }
    else if (item.type === 'camera') {
      const keys = Object.keys(item.data);
      if (!keys.length || !keys.every(k => ['focus', 'shot', 'zoom'].includes(k))) throw new Error('camera keys');
      normalizeCamera({ framing: ['wide', 'left', 'right'].includes(item.data.shot) ? item.data.shot : 'wide' });
      if (item.data.zoom !== undefined && !(item.data.zoom >= .5 && item.data.zoom <= 5)) throw new Error('camera zoom');
      if (item.data.focus !== undefined && !Array.isArray(item.data.focus)) throw new Error('camera focus');
      if (item.data.shot !== undefined && !['auto', 'wide', 'left', 'right'].includes(item.data.shot)) throw new Error('camera shot');
    }
    else if (item.type === 'scene' || item.type === 'character') validateStagePart(item.type, item.data);
    else if (item.type === 'other') validateCreativeRecord(item.data);
    else if (item.type === 'prop') {
      if (!propKinds.includes(item.data.kind)) throw new Error('unknown prop kind');
      normalizeStage({ version: 1, actors: [], scenes: [{ id: 's', name: 'Stage', location: 'studio', placements: [], props: [item.data] }] });
    } else throw new Error(`unexpected type ${item.type}`);
    return { ok: true };
  } catch (error) { return { ok: false, error: error.message }; }
}

// ------------------------------------------------------- duplicate analysis
function stripKeys(object, keys) {
  return Object.fromEntries(Object.entries(object ?? {}).filter(([k]) => !keys.includes(k)));
}
export function designSignature(item) {
  const d = item.data;
  let value;
  switch (item.type) {
    case 'motion': value = { duration: d.duration, loop: d.loop, keys: d.keys }; break;
    case 'prop': value = { kind: d.kind, x: d.x, y: d.y, z: d.z, scale: d.scale, color: d.color, label: d.label }; break;
    case 'camera': value = { shot: d.shot, zoom: d.zoom, focus: d.focus }; break;
    case 'graphics': value = { cues: d.cues }; break;
    case 'scene': value = { location: d.location, lighting: d.lighting, placements: d.placements, props: d.props }; break;
    case 'character': value = { role: d.role, rig: d.rig }; break;
    default: value = stripKeys(d, ['id', 'title', 'tags']); break;
  }
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
export function motionVector(clip) {
  const phases = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
  return phases.flatMap(p => {
    const { head_angle, left_wrist, right_wrist, left_ankle, right_ankle } = sampleMotion(clip, p * clip.duration);
    return [head_angle, ...left_wrist, ...right_wrist, ...left_ankle, ...right_ankle];
  });
}
function rms(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum / a.length);
}
function groupsBy(values) {
  const map = new Map();
  for (const [key, label] of values) map.set(key, [...(map.get(key) ?? []), label]);
  return [...map.values()].filter(list => list.length > 1);
}
export function duplicateAnalysis(items) {
  const motions = items.filter(i => i.type === 'motion');
  const pairs = [];
  const vectors = new Map(motions.map(i => [i.id, motionVector(i.data)]));
  const ids = motions.map(i => i.id);
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
    pairs.push({ a: ids[a], b: ids[b], rms: rms(vectors.get(ids[a]), vectors.get(ids[b])) });
  }
  pairs.sort((x, y) => x.rms - y.rms);
  return {
    idVersionCollisions: groupsBy(items.map(i => [`${i.id}@${i.version}`, i.id])),
    hashDuplicates: groupsBy(items.map(i => [i.hash ?? designSignature(i), `${i.type}:${i.id}`])),
    designDuplicates: groupsBy(items.map(i => [designSignature(i), `${i.type}:${i.id}`])),
    motionKeyDuplicates: groupsBy(motions.map(i => [JSON.stringify({ d: i.data.duration, l: i.data.loop, k: i.data.keys }), i.id])),
    nameDuplicates: groupsBy(items.map(i => [String(i.name).toLowerCase().replace(/\s+/g, ' ').trim(), `${i.type}:${i.id}`])),
    nearDuplicateMotions: pairs.filter(p => p.rms < NEAR_DUPLICATE_RMS)
  };
}

// ----------------------------------------------------------- usage & report
function flagshipPins() {
  try {
    const docs = flagships(['base-1', 'base-2', 'base-3', 'base-4', 'base-5', 'base-6']);
    const counts = new Map();
    for (const doc of docs) for (const pin of doc.resources ?? []) counts.set(pin.id, (counts.get(pin.id) ?? 0) + 1);
    return { docs: docs.length, counts };
  } catch { return { docs: 0, counts: new Map() }; }
}
function loadManifest() {
  const file = join(ROOT, 'content', 'library', 'review-manifest.json');
  if (!existsSync(file)) return { sheets: [], reviewed: new Set() };
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const reviewed = new Set(data.sheets.flatMap(sheet => sheet.items));
  return { ...data, reviewed };
}

export function buildInventory(items, { reviewed = new Set(), pinned = new Map(), flagshipDocs = 0 } = {}) {
  const published = items.filter(i => i.status === 'published');
  const byType = Object.fromEntries(TYPES.map(t => [t, published.filter(i => i.type === t).length]));
  const byStatus = {};
  for (const item of items) byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
  const otherKinds = {};
  for (const item of published.filter(i => i.type === 'other')) {
    const kind = item.data?.kind ?? 'plain';
    otherKinds[kind] = (otherKinds[kind] ?? 0) + 1;
  }
  const checks = items.map(item => ({ item, check: validateItem(item) }));
  const invalid = checks.filter(c => !c.check.ok).map(c => ({ id: c.item.id, error: c.check.error }));
  const created = items.filter(i => CREATED_IDS.has(i.id));
  const duplicateInfo = duplicateAnalysis(items);
  const motionPairs = [];
  {
    const motions = published.filter(i => i.type === 'motion');
    const vectors = motions.map(i => motionVector(i.data));
    for (let a = 0; a < motions.length; a++) for (let b = a + 1; b < motions.length; b++) {
      motionPairs.push({ a: motions[a].id, b: motions[b].id, rms: rms(vectors[a], vectors[b]) });
    }
    motionPairs.sort((x, y) => x.rms - y.rms);
  }
  const lifecycle = {
    created: created.length,
    validated: checks.filter(c => c.check.ok).length,
    visuallyReviewed: items.filter(i => reviewed.has(i.id)).length,
    published: published.length,
    used: published.filter(i => (i.uses ?? 0) > 0).length,
    reused: published.filter(i => (pinned.get(i.id) ?? 0) >= 2).length,
    pinnedByFlagships: published.filter(i => (pinned.get(i.id) ?? 0) >= 1).length
  };
  const createdLifecycle = {
    created: created.length,
    validated: created.filter(i => checks.find(c => c.item.id === i.id)?.check.ok).length,
    visuallyReviewed: created.filter(i => reviewed.has(i.id)).length,
    published: created.filter(i => i.status === 'published').length,
    used: created.filter(i => (i.uses ?? 0) > 0).length,
    reused: created.filter(i => (pinned.get(i.id) ?? 0) >= 2).length
  };
  const targets = targetProgress({ items: published, byType, otherKinds, pinned });
  const rows = items.map((item, index) => ({
    id: item.id, version: item.version, type: item.type,
    kind: item.type === 'other' ? item.data?.kind : undefined,
    name: item.name, status: item.status, uses: item.uses ?? 0,
    created: CREATED_IDS.has(item.id), validated: checks[index].check.ok,
    visuallyReviewed: reviewed.has(item.id), published: item.status === 'published',
    used: (item.uses ?? 0) > 0, reused: (pinned.get(item.id) ?? 0) >= 2,
    pinnedByFlagships: pinned.get(item.id) ?? 0, hash: item.hash, design: designSignature(item)
  }));
  return {
    counts: { total: items.length, published: published.length, byType, byStatus, otherKinds,
      created: created.length, createdByType: Object.fromEntries(TYPES.map(t => [t, created.filter(i => i.type === t).length])) },
    lifecycle, createdLifecycle, validation: { valid: checks.filter(c => c.check.ok).length, invalid },
    duplicates: duplicateInfo,
    poseDiversity: { motions: published.filter(i => i.type === 'motion').length, minRms: motionPairs[0]?.rms ?? null,
      closestPair: motionPairs[0] ? [motionPairs[0].a, motionPairs[0].b] : null,
      nearThreshold: NEAR_DUPLICATE_RMS, nearCount: motionPairs.filter(p => p.rms < NEAR_DUPLICATE_RMS).length,
      flagshipDocs },
    targets, items: rows
  };
}

export function targetProgress({ items, byType, otherKinds, pinned = new Map() }) {
  const published = items.filter(i => i.status === 'published');
  const motions = published.filter(i => i.type === 'motion');
  const tagged = (...tags) => motions.filter(m => tags.some(t => m.tags.includes(t)));
  const interactionItems = published.filter(i => i.type === 'other' && i.data?.kind === 'interaction');
  const coverageItems = published.filter(i => i.type === 'other' && i.data?.kind === 'coverage-strategy');
  const showFormatItems = published.filter(i => i.type === 'other' && i.data?.kind === 'show-format');
  const ensembleItems = published.filter(i => i.type === 'other' && i.data?.kind === 'ensemble');
  const stationItems = published.filter(i => i.type === 'other' && i.data?.kind === 'station-identity');
  const defs = [
    ['motions', 'Motions', 150, byType.motion, 'Published library items of type motion.', `${byType.motion} motion items`],
    ['poses', 'Poses', 75, tagged('pose').length, 'Held/struck pose clips tagged "pose" (no dedicated pose type exists).', `${tagged('pose').length} motion items tagged pose`],
    ['reactions', 'Reactions', 60, tagged('reaction').length, 'Reaction performance clips tagged "reaction".', `${tagged('reaction').length} motion items tagged reaction`],
    ['interactions', 'Interactions', 40, choreographyRecipes.length + interactionItems.length, 'Playable multi-character recipes: built-in choreography recipes + published library interaction records.', `${choreographyRecipes.length} choreography recipes + ${interactionItems.length} library interaction records`],
    ['locomotion', 'Locomotion', 30, tagged('locomotion', 'walk').length, 'Motion clips tagged "locomotion" or "walk".', `${tagged('locomotion', 'walk').length} motion items tagged locomotion/walk`],
    ['environments', 'Environments', 40, locations.length * LIGHTING.length, 'Distinct (location, lighting) backdrops the renderer supports: 10 locations × 3 lighting states.', `${locations.length} locations × ${LIGHTING.length} lighting = ${locations.length * LIGHTING.length} pairs; composed scene recipes tracked separately`],
    ['props', 'Props', 150, byType.prop, 'Published library prop items.', `${byType.prop} prop items across ${propKinds.length} prop kinds`],
    ['cameras', 'Cameras', 75, byType.camera, 'Published library camera/framing presets.', `${byType.camera} camera items`],
    ['coverage', 'Coverage strategies', 25, strategies.length + coverageItems.length, 'Base coverage strategies in lib/coverage.mjs + published coverage-strategy records.', `${strategies.length} base strategies + ${coverageItems.length} directing presets`],
    ['lighting', 'Lighting presets', 30, LIGHTING.length, 'Distinct lighting tokens supported by the renderer (day, dusk, night).', `${LIGHTING.length} lighting tokens: ${LIGHTING.join(', ')}; no richer lighting preset registry exists`],
    ['vfx', 'VFX', 50, 0, 'Dedicated VFX library items or effects registry.', '0 dedicated VFX assets; graphics cues and motion are counted in their own categories'],
    ['graphics', 'Graphics packages', 75, byType.graphics, 'Published library graphics packages (cue templates supported: 13).', `${byType.graphics} graphics packages using ${cueTypes.length} cue templates`],
    ['stations', 'Station identities', 15, SEEDED_BRANDS.length + stationItems.length, 'Seeded network station brands + published station-identity records.', `${SEEDED_BRANDS.length} seeded network brands + ${stationItems.length} library station identities`],
    ['scenes', 'Scene recipes', 50, byType.scene, 'Published library scene records (composed location/lighting/prop recipes).', `${byType.scene} scene records`],
    ['showFormats', 'Show formats', 30, screenplayRecipes.length + showFormatItems.length, 'Screenplay format recipes in lib/shows.mjs + published library show-format records.', `${screenplayRecipes.length} screenplay formats + ${showFormatItems.length} library show-format records`],
    ['characters', 'Character profiles', 20, byType.character, 'Published library character records.', `${byType.character} character records`],
    ['ensembles', 'Ensembles', 5, ensembleItems.length, 'Published library ensemble records.', `${ensembleItems.length} ensemble records`],
    ['settings', 'Settings', 5, 1, 'Authored fictional settings available to this library (Lantern Bay). Moose Crossing belongs to another owner and is excluded.', '1 setting: Lantern Bay (The Dizzy Clam / Gilded Spoon); Moose Crossing not authored here']
  ];
  return defs.map(([id, label, target, current, basis, breakdown]) => ({
    id, label, target, current, gap: Math.max(0, target - current), met: current >= target, basis, breakdown
  }));
}

// ------------------------------------------------------------- inspection
function snapshotOf(dir) {
  const api = createLibrary(dir);
  try { return api(new URLSearchParams('status=all&limit=500')); } finally { api.close(); }
}

export function collectInventory({ dataDir = null, starterOnly = false, apply = true } = {}) {
  let temp = null;
  let dir = dataDir ? resolve(dataDir) : null;
  if (!dir) { mkdirSync(join(ROOT, 'data', 'tmp'), { recursive: true }); dir = temp = mkdtempSync(join(ROOT, 'data', 'tmp', 'inventory-')); }
  let pack = null;
  snapshotOf(dir); // creates and seeds the database if needed; existing databases upgrade additively
  if (!starterOnly && apply) pack = applyLibraryPack(dir, { pack: 'creative', silent: true });
  const snapshot = snapshotOf(dir);
  const manifest = loadManifest();
  const flag = flagshipPins();
  const report = {
    generatedAt: new Date().toISOString(),
    node: process.version,
    library: {
      source: dataDir ? 'data-dir' : 'fresh-temp', dir: dataDir ? dir : '(temporary)',
      revision: snapshot.revision, starterSeed: starterItems.length, creativePack: creativeRecords.length,
      packInstalled: pack ? (pack.applied || pack.missing === 0) : snapshot.items.some(i => i.type === 'other'),
      packStatus: pack ? pack.status : null
    },
    reviewManifest: { sheets: manifest.sheets?.length ?? 0, reviewed: manifest.reviewed.size },
    ...buildInventory(snapshot.items, { reviewed: manifest.reviewed, pinned: flag.counts, flagshipDocs: flag.docs })
  };
  if (temp) rmSync(temp, { recursive: true, force: true });
  return { report, snapshot, dir, temp };
}

export function summaryLines(report) {
  const r = report;
  const lines = [];
  lines.push(`Library inventory · ${r.counts.total} total, ${r.counts.published} published (${r.library.source}${r.library.packInstalled ? ', creative pack installed' : ', starter only'})`);
  lines.push(`  by type: ${TYPES.map(t => `${t} ${r.counts.byType[t]}`).join(', ')}`);
  lines.push(`  other kinds: ${Object.entries(r.counts.otherKinds).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`);
  lines.push(`  created: ${Object.entries(r.counts.createdByType).map(([k, v]) => `${k} ${v}`).join(', ')} (${r.counts.created} new records)`);
  const l = r.lifecycle, c = r.createdLifecycle;
  lines.push(`  lifecycle (all / created): created ${l.created}/${c.created}, validated ${l.validated}/${c.validated}, visually reviewed ${l.visuallyReviewed}/${c.visuallyReviewed}, published ${l.published}/${c.published}, used ${l.used}/${c.used}, reused ${l.reused}/${c.reused}`);
  lines.push(`  invalid records: ${r.validation.invalid.length}${r.validation.invalid.length ? ' — ' + r.validation.invalid.map(i => `${i.id}: ${i.error}`).join('; ') : ''}`);
  const d = r.duplicates;
  lines.push(`  duplicates: ids ${d.idVersionCollisions.length}, hashes ${d.hashDuplicates.length}, designs ${d.designDuplicates.length}, motion keys ${d.motionKeyDuplicates.length}, names ${d.nameDuplicates.length}, near-duplicate motions ${r.poseDiversity.nearCount} (min pose RMS ${r.poseDiversity.minRms?.toFixed(2)} between ${r.poseDiversity.closestPair?.join(' / ') ?? 'n/a'})`);
  lines.push('  targets:');
  for (const t of r.targets) lines.push(`    ${t.met ? '✓' : ' '} ${t.label.padEnd(20)} ${String(t.current).padStart(3)} / ${String(t.target).padEnd(3)} gap ${String(t.gap).padStart(3)}  (${t.breakdown})`);
  return lines;
}

// ---------------------------------------------------------- contact sheets
const FONT = 'Arial, sans-serif';
const PREVIEW_STATION = { name: 'Studio preview', number: '00', logo: 'SP', accent: '#56efdb' };

async function loadDrawing() {
  const canvas = await import('@napi-rs/canvas');
  globalThis.Path2D = canvas.Path2D;
  const { drawFrame } = await import('../public/core/tv-frame.mjs');
  return { createCanvas: canvas.createCanvas, drawFrame };
}
function fill(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function label(ctx, value, x, y, { size = 16, color = '#e8f0ff', weight = 'bold', align = 'left', max } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x, y, max); ctx.textAlign = 'left';
}
function frameInto(ctx, createCanvas, drawFrame, episode, station, t, x, y, w, h) {
  const frame = createCanvas(1280, 720), fctx = frame.getContext('2d');
  drawFrame(fctx, episode, station, t);
  ctx.drawImage(frame, x, y, w, h);
  ctx.strokeStyle = '#2c3d5c'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function stickPose(ctx, clip, phase, x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  fill(ctx, '#101a2e', x, y, w, h);
  const p = sampleMotion(clip, phase * clip.duration);
  ctx.translate(x, y); ctx.scale(w / 1280, h / 720);
  ctx.translate(640, 372); ctx.scale(1.28, 1.28); ctx.translate(-640, -360);
  ctx.translate(640, 360); ctx.scale(0.36, 0.36); ctx.translate(-445, -830);
  ctx.lineCap = 'round';
  const stroke = (x1, y1, x2, y2, lw, color) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.stroke();
  };
  for (const side of ['left', 'right']) {
    const left = side === 'left';
    const [ax, ay] = p[side + '_ankle'], [wx, wy] = p[side + '_wrist'];
    const hip = left ? 354 : 535, tint = left ? '#70dbff' : '#deb3ff';
    stroke(hip, 930, hip + ax, 1590 + ay, 102, tint);
    stroke(left ? 265 : 625, 513, (left ? 234 : 652) + wx, 895 + wy, 88, tint);
  }
  stroke(445, 550, 445, 835, 324, '#f4f7ff');
  ctx.translate(445, 320); ctx.rotate(p.head_angle * Math.PI / 180);
  stroke(0, -40, 0, 0, 338, '#ffca54');
  for (const xx of [-53, 53]) stroke(xx, -25, xx, 10, 28, '#141e2b');
  ctx.restore();
  ctx.strokeStyle = '#2c3d5c'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  label(ctx, `${Math.round(phase * 100)}%`, x + w - 8, y + 14, { size: 12, color: '#8fa6c9', align: 'right' });
}

function renderMotionSheets(items, outDir, createCanvas, sheets) {
  const byId = new Map(items.map(i => [i.id, i]));
  const motions = starterItems.slice(99).filter(i => i.type === 'motion').map(i => byId.get(i.id)).filter(Boolean);
  const phases = [0.05, 0.27, 0.5, 0.73, 0.95], cols = 5, cellW = 300, cellH = 169, gap = 8, margin = 14, header = 26, rowGap = 12;
  const perSheet = 8;
  for (let start = 0, index = 1; start < motions.length; start += perSheet, index++) {
    const chunk = motions.slice(start, start + perSheet);
    const width = margin * 2 + cols * cellW + (cols - 1) * gap;
    const height = 48 + chunk.length * (header + cellH + rowGap);
    const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    fill(ctx, '#0a1120', 0, 0, width, height);
    label(ctx, `Expansion motions ${index} · ${chunk.length} clips × ${cols} sampled poses (0.05, 0.27, 0.50, 0.73, 0.95 of clip time)`, margin, 24, { size: 20 });
    chunk.forEach((item, row) => {
      const y = 48 + row * (header + cellH + rowGap);
      label(ctx, `${String(start + row + 1).padStart(2, '0')}  ${item.name}  ·  ${item.id}  ·  ${item.data.duration}s ${item.data.loop ? 'loop' : 'once'}  ·  ${item.tags.join(', ')}`, margin, y + 13, { size: 15, color: '#bcd7ff', max: width - margin * 2 });
      phases.forEach((phase, col) => stickPose(ctx, item.data, phase, margin + col * (cellW + gap), y + header, cellW, cellH));
    });
    const file = `motions-${index}.jpg`;
    writeFileSync(join(outDir, file), canvas.toBuffer('image/jpeg', 88));
    sheets.push({ file: `docs/inventory/${file}`, title: `Expansion motions sheet ${index}`, items: chunk.map(m => m.id) });
  }
}

function scenePreviewEpisode(scene) {
  const source = structuredClone(scene.data);
  const actors = [...new Set((source.placements ?? []).map(p => p.actorId))].map(id => ({ id, name: id }));
  const first = actors[0]?.id ?? null;
  return {
    id: `scene-preview-${scene.id}`, title: scene.name, kind: 'talk', cast: actors.map(a => a.name),
    stage: { version: 1, actors, scenes: [source] },
    lines: [{ duration: 6, actorId: first, speaker: first ? 0 : -1, text: '', silent: true, sceneId: source.id, shot: 'wide' }],
    resources: [], motions: []
  };
}
function renderSceneSheet(items, outDir, createCanvas, drawFrame, sheets) {
  const byId = new Map(items.map(i => [i.id, i]));
  const scenes = starterItems.slice(99).filter(i => i.type === 'scene').map(i => byId.get(i.id)).filter(Boolean);
  const cols = 2, rows = Math.ceil(scenes.length / cols), cellW = 560, cellH = 315, gap = 14, margin = 16, header = 26, rowGap = 12;
  const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + rows * (header + cellH + rowGap);
  const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
  fill(ctx, '#0a1120', 0, 0, width, height);
  label(ctx, 'Expansion scene recipes · rendered through drawFrame/drawStage on the real stage renderer', margin, 24, { size: 20 });
  scenes.forEach((item, i) => {
    const x = margin + (i % cols) * (cellW + gap), y = 48 + Math.floor(i / cols) * (header + cellH + rowGap);
    const props = item.data.props.map(p => p.kind);
    label(ctx, `${item.name} · ${item.data.location}/${item.data.lighting} · ${item.data.placements.length} actors, ${props.length} props`, x, y + 13, { size: 15, color: '#bcd7ff', max: cellW });
    frameInto(ctx, createCanvas, drawFrame, scenePreviewEpisode(item), PREVIEW_STATION, 2.5, x, y + header, cellW, cellH);
  });
  writeFileSync(join(outDir, 'scenes.jpg'), canvas.toBuffer('image/jpeg', 88));
  sheets.push({ file: 'docs/inventory/scenes.jpg', title: 'Expansion scene recipes', items: scenes.map(s => s.id) });
}

function graphicsPreviewEpisode(item) {
  const last = Math.max(...item.data.cues.map(c => c.start + c.duration));
  // Lines are capped at 25s, so long packages are split into several silent lines.
  const lines = []; let remaining = Math.ceil(last + 2);
  while (remaining > 0) { const duration = Math.min(25, remaining); lines.push({ duration, actorId: 'anchor-left', speaker: 0, text: '', silent: true, sceneId: 'main', shot: 'wide' }); remaining -= duration; }
  return episode({
    id: `graphics-preview-${item.id}`, title: item.name, kind: 'news', cast: ['Avery Shore', 'Jonas Reed'],
    stage: { version: 1, actors: [{ id: 'anchor-left', name: 'Avery Shore', role: 'Anchor' }, { id: 'anchor-right', name: 'Jonas Reed', role: 'Anchor' }],
      scenes: [{ id: 'main', name: 'Studio', location: 'studio', lighting: 'day', placements: [{ actorId: 'anchor-left', x: 420, y: 600 }, { actorId: 'anchor-right', x: 860, y: 600, flip: true }], props: [{ id: 'desk', kind: 'counter', x: 640, y: 664, z: 680, scale: 1.2 }] }] },
    lines,
    cues: item.data.cues, editorial: { mode: 'fiction' }
  });
}
function renderGraphicsSheets(items, outDir, createCanvas, drawFrame, sheets) {
  const byId = new Map(items.map(i => [i.id, i]));
  const packages = starterItems.slice(99).filter(i => i.type === 'graphics').map(i => byId.get(i.id)).filter(Boolean);
  const perSheet = 4, cols = 3, cellW = 380, cellH = 214, gap = 10, margin = 14, header = 26, rowGap = 14;
  for (let start = 0, index = 1; start < packages.length; start += perSheet, index++) {
    const chunk = packages.slice(start, start + perSheet);
    const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + chunk.length * (header + cellH + rowGap);
    const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    fill(ctx, '#0a1120', 0, 0, width, height);
    label(ctx, `Expansion graphics packages ${index} · each row samples three active cue moments through drawFrame/drawCues`, margin, 24, { size: 20 });
    chunk.forEach((item, row) => {
      const y = 48 + row * (header + cellH + rowGap);
      const mids = item.data.cues.map(c => c.start + c.duration / 2);
      const times = mids.length <= 3 ? mids : [mids[0], mids[Math.floor(mids.length / 2)], mids.at(-1)];
      const kinds = [...new Set(item.data.cues.map(c => c.type))];
      label(ctx, `${item.name} · ${item.id} · cue types: ${kinds.join(', ')}`, margin, y + 13, { size: 15, color: '#bcd7ff', max: width - margin * 2 });
      const ep = graphicsPreviewEpisode(item);
      times.forEach((t, col) => {
        const x = margin + col * (cellW + gap);
        frameInto(ctx, createCanvas, drawFrame, ep, PREVIEW_STATION, t, x, y + header, cellW, cellH);
        const caption = `${t.toFixed(1)}s · ${item.data.cues.filter(c => t >= c.start && t < c.start + c.duration).map(c => c.type).join(' + ') || '—'}`;
        ctx.fillStyle = 'rgba(9,20,39,0.86)'; ctx.fillRect(x + 4, y + header + cellH - 24, Math.min(cellW - 8, 12 + caption.length * 7), 20);
        label(ctx, caption, x + 10, y + header + cellH - 14, { size: 12, color: '#dbe8ff' });
      });
    });
    const file = `graphics-${index}.jpg`;
    writeFileSync(join(outDir, file), canvas.toBuffer('image/jpeg', 88));
    sheets.push({ file: `docs/inventory/${file}`, title: `Expansion graphics packages sheet ${index}`, items: chunk.map(g => g.id) });
  }
}

function cameraPreviewEpisode(camera) {
  const focus = camera.data.focus ?? [];
  const named = focus.filter(id => ['marnie', 'milo', 'priya', 'theo'].includes(id));
  let actors, placements, location = 'studio', lighting = 'day';
  if (named.length) {
    actors = named.map(id => ({ id, name: characterRoster[id].name, role: characterRoster[id].role }));
    placements = actors.map((actor, i) => ({ actorId: actor.id, x: Math.round(640 + (i - (actors.length - 1) / 2) * 340), y: 600, ...(i % 2 ? { flip: true } : {}) }));
    if (named.includes('priya')) { location = 'banquet'; lighting = 'dusk'; }
  } else {
    actors = ['actor-1', 'actor-2', 'actor-3', 'actor-4'].map((id, i) => ({ id, name: ['Avery', 'Blair', 'Casey', 'Devon'][i] }));
    placements = [250, 500, 780, 1030].map((x, i) => ({ actorId: actors[i].id, x, y: 592 }));
  }
  const source = episode({
    id: `camera-preview-${camera.id}`, title: camera.name, kind: 'talk', cast: actors.map(a => a.name),
    stage: { version: 1, actors, scenes: [{ id: 'main', name: 'Camera preview', location, lighting, placements, props: [] }] },
    lines: [{ duration: 8, actorId: actors[0].id, speaker: 0, text: '', silent: true, sceneId: 'main', shot: 'auto' }]
  });
  return applyItem({ ...camera, status: 'published' }, source, { lineIndex: 0 });
}
function renderCameraSheet(items, outDir, createCanvas, drawFrame, sheets) {
  const byId = new Map(items.map(i => [i.id, i]));
  const cameras = starterItems.slice(99).filter(i => i.type === 'camera').map(i => byId.get(i.id)).filter(Boolean);
  const cols = 3, rows = Math.ceil(cameras.length / cols), cellW = 400, cellH = 225, gap = 12, margin = 16, header = 26, rowGap = 12;
  const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + rows * (header + cellH + rowGap);
  const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
  fill(ctx, '#0a1120', 0, 0, width, height);
  label(ctx, 'Expansion camera presets · applied with applyItem and rendered through drawFrame/drawStage', margin, 24, { size: 20 });
  cameras.forEach((item, i) => {
    const x = margin + (i % cols) * (cellW + gap), y = 48 + Math.floor(i / cols) * (header + cellH + rowGap);
    const d = item.data;
    label(ctx, `${item.name} · shot:${d.shot} zoom:${d.zoom} focus:${(d.focus ?? []).join('+') || 'auto'}`, x, y + 13, { size: 14, color: '#bcd7ff', max: cellW });
    const applied = cameraPreviewEpisode(item);
    frameInto(ctx, createCanvas, drawFrame, applied, PREVIEW_STATION, 1, x, y + header, cellW, cellH);
  });
  writeFileSync(join(outDir, 'cameras.jpg'), canvas.toBuffer('image/jpeg', 88));
  sheets.push({ file: 'docs/inventory/cameras.jpg', title: 'Expansion camera presets', items: cameras.map(c => c.id) });
}

function renderCoverageSheets(outDir, createCanvas, drawFrame, sheets) {
  const sample = coverageSampleEpisode();
  const rows = [...strategies.map(id => ({ id, tag: 'base', label: id })), ...directingPresets.map(p => ({ id: p.id, tag: p.format, label: `${p.name} (${p.id})` }))];
  const lineIndexes = [0, 2, 4, 7];
  const starts = []; let sum = 0; for (const line of sample.lines) { starts.push(sum); sum += line.duration; }
  const perSheet = 6, cols = 4, cellW = 286, cellH = 161, gap = 8, margin = 14, header = 24, caption = 18, rowGap = 10;
  for (let start = 0, index = 1; start < rows.length; start += perSheet, index++) {
    const chunk = rows.slice(start, start + perSheet);
    const width = margin * 2 + cols * cellW + (cols - 1) * gap;
    const height = 48 + chunk.length * (header + cellH + caption + rowGap);
    const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    fill(ctx, '#0a1120', 0, 0, width, height);
    label(ctx, `Coverage strategies ${index} · lines 1, 3, 5 and 8 (mid-line) of the same 8-line sample episode`, margin, 24, { size: 20 });
    chunk.forEach((entry, r) => {
      const y = 48 + r * (header + cellH + caption + rowGap);
      const plan = planCoverage(sample, { strategy: entry.id });
      label(ctx, `${entry.label} · ${entry.tag}`, margin, y + 12, { size: 15, color: '#bcd7ff' });
      lineIndexes.forEach((li, col) => {
        const line = plan.lines[li], x = margin + col * (cellW + gap);
        const t = starts[li] + line.duration / 2;
        frameInto(ctx, createCanvas, drawFrame, plan, PREVIEW_STATION, t, x, y + header, cellW, cellH);
        const focus = line.focus?.length ? line.focus.join('+') : '—';
        label(ctx, `L${li + 1} ${line.shot} · ${focus} · z${line.zoom ?? 'auto'}`, x, y + header + cellH + caption - 6, { size: 12, color: '#8fa6c9' });
      });
    });
    const file = `coverage-${index}.jpg`;
    writeFileSync(join(outDir, file), canvas.toBuffer('image/jpeg', 88));
    sheets.push({ file: `docs/inventory/${file}`, title: `Coverage strategies sheet ${index}`, items: [] });
  }
}

function renderInteractionSheets(outDir, createCanvas, drawFrame, sheets) {
  const perSheet = 6, cols = 4, cellW = 286, cellH = 161, gap = 8, margin = 14, header = 26, rowGap = 12;
  for (let start = 0, index = 1; start < creativePack.interactions.length; start += perSheet, index++) {
    const chunk = creativePack.interactions.slice(start, start + perSheet);
    const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + chunk.length * (header + cellH + rowGap);
    const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    fill(ctx, '#0a1120', 0, 0, width, height);
    label(ctx, `Expansion interaction recipes ${index} · 4 phases: approach, pre-contact, beat, recovery (compiled through episode()/drawFrame)`, margin, 24, { size: 18 });
    chunk.forEach((item, row) => {
      const r = item.data, y = 48 + row * (header + cellH + rowGap);
      const ep = compileInteraction(r);
      label(ctx, `${r.title} · ${r.id} · ${r.pattern} (${r.tracks.length}) · beat ${r.beat} · spacing ${r.spacing}px · ${r.tracks.map(t => t.role).join(', ')}`, margin, y + 13, { size: 14, color: '#bcd7ff', max: width - margin * 2 });
      [0.08, Math.max(0.1, r.beat - 0.18), r.beat, 0.94].forEach((phase, col) => {
        const x = margin + col * (cellW + gap), t = Math.min(3.98, phase * 4);
        frameInto(ctx, createCanvas, drawFrame, ep, PREVIEW_STATION, t, x, y + header, cellW, cellH);
        ctx.fillStyle = 'rgba(9,20,39,0.86)'; ctx.fillRect(x + cellW - 62, y + header + cellH - 24, 58, 20);
        label(ctx, `${Math.round(phase * 100)}%`, x + cellW - 33, y + header + cellH - 14, { size: 12, color: '#dbe8ff', align: 'center' });
      });
    });
    const file = `interactions-${index}.jpg`;
    writeFileSync(join(outDir, file), canvas.toBuffer('image/jpeg', 88));
    sheets.push({ file: `docs/inventory/${file}`, title: `Expansion interaction recipes sheet ${index}`, items: chunk.map(i => i.id) });
  }
}

function renderShowFormatSheets(outDir, createCanvas, drawFrame, sheets) {
  const perSheet = 6, cols = 4, cellW = 286, cellH = 161, gap = 8, margin = 14, header = 26, rowGap = 12;
  for (let start = 0, index = 1; start < creativePack.showFormats.length; start += perSheet, index++) {
    const chunk = creativePack.showFormats.slice(start, start + perSheet);
    const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + chunk.length * (header + cellH + rowGap);
    const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    fill(ctx, '#0a1120', 0, 0, width, height);
    label(ctx, `Expansion show-format records ${index} · 4 structural beats rendered from the compiled storyboard episode`, margin, 24, { size: 19 });
    chunk.forEach((item, row) => {
      const r = item.data, y = 48 + row * (header + cellH + rowGap);
      const ep = compileShowFormat(r);
      const n = ep.lines.length;
      const picks = [0, Math.floor((n - 1) / 3), Math.floor(2 * (n - 1) / 3), n - 1];
      const starts = []; let sum = 0; for (const line of ep.lines) { starts.push(sum); sum += line.duration; }
      label(ctx, `${r.title} · ${r.id} · ${r.genre} · ${r.pacing.targetSeconds}s target · ${r.stage.location}/${r.stage.lighting} · cast ${r.cast.roles.join(', ')}`, margin, y + 13, { size: 14, color: '#bcd7ff', max: width - margin * 2 });
      picks.forEach((li, col) => {
        const x = margin + col * (cellW + gap), line = ep.lines[li];
        frameInto(ctx, createCanvas, drawFrame, ep, PREVIEW_STATION, starts[li] + line.duration / 2, x, y + header, cellW, cellH);
        const beatName = r.structure[li]?.name ?? `Beat ${li + 1}`;
        ctx.fillStyle = 'rgba(9,20,39,0.86)'; ctx.fillRect(x + 4, y + header + 4, Math.min(cellW - 8, 14 + beatName.length * 7.2), 20);
        label(ctx, beatName, x + 10, y + header + 14, { size: 12, color: '#dbe8ff' });
      });
    });
    const file = `show-formats-${index}.jpg`;
    writeFileSync(join(outDir, file), canvas.toBuffer('image/jpeg', 88));
    sheets.push({ file: `docs/inventory/${file}`, title: `Expansion show-format records sheet ${index}`, items: chunk.map(i => i.id) });
  }
}

function stationPreviewEpisode(identity) {
  return episode({
    id: `station-preview-${identity.id}`, title: 'Harbor Tonight', kind: 'news', cast: ['Avery Shore', 'Jonas Reed'],
    stage: { version: 1, actors: [{ id: 'anchor-left', name: 'Avery Shore', role: 'Anchor' }, { id: 'anchor-right', name: 'Jonas Reed', role: 'Anchor' }],
      scenes: [{ id: 'main', name: 'Studio', location: 'studio', lighting: 'night', placements: [{ actorId: 'anchor-left', x: 420, y: 600 }, { actorId: 'anchor-right', x: 860, y: 600, flip: true }], props: [{ id: 'desk', kind: 'counter', x: 640, y: 664, z: 680, scale: 1.2 }] }] },
    lines: [{ duration: 4, actorId: 'anchor-left', speaker: 0, text: 'Good evening from Lantern Bay.', sceneId: 'main', shot: 'wide' }]
  });
}
function renderEnsembleStationSheet(outDir, createCanvas, drawFrame, sheets) {
  const cells = [];
  for (const item of creativePack.ensembles) cells.push({
    title: `${item.name} · ${item.id} · ${item.data.members.length} members`, item: item.id,
    ep: compileEnsemble(item.data), station: PREVIEW_STATION, t: 2, kind: 'ensemble'
  });
  for (const item of creativePack.stations) cells.push({
    title: `${item.name} · logo ${item.data.logo} ${item.data.number} · accent ${item.data.accent} · ${item.data.genres.join(' + ')}`,
    item: item.id, ep: stationPreviewEpisode(item.data), station: stationFromIdentity(item.data, { start: 0 }), t: 1.2, kind: 'station'
  });
  const cols = 3, rows = Math.ceil(cells.length / cols), cellW = 400, cellH = 225, gap = 12, margin = 16, header = 26, rowGap = 12;
  const width = margin * 2 + cols * cellW + (cols - 1) * gap, height = 48 + rows * (header + cellH + rowGap);
  const canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
  fill(ctx, '#0a1120', 0, 0, width, height);
  label(ctx, 'Expansion ensembles (lineup previews) and station identity presets (branded frame previews)', margin, 24, { size: 20 });
  cells.forEach((cell, i) => {
    const x = margin + (i % cols) * (cellW + gap), y = 48 + Math.floor(i / cols) * (header + cellH + rowGap);
    label(ctx, cell.title, x, y + 13, { size: 14, color: '#bcd7ff', max: cellW });
    frameInto(ctx, createCanvas, drawFrame, cell.ep, cell.station, cell.t, x, y + header, cellW, cellH);
  });
  writeFileSync(join(outDir, 'ensembles-stations.jpg'), canvas.toBuffer('image/jpeg', 88));
  sheets.push({ file: 'docs/inventory/ensembles-stations.jpg', title: 'Expansion ensembles and station identities', items: cells.map(c => c.item) });
}

export async function renderSheets(items, outDir) {
  mkdirSync(outDir, { recursive: true });
  const { createCanvas, drawFrame } = await loadDrawing();
  const sheets = [];
  renderMotionSheets(items, outDir, createCanvas, sheets);
  renderSceneSheet(items, outDir, createCanvas, drawFrame, sheets);
  renderGraphicsSheets(items, outDir, createCanvas, drawFrame, sheets);
  renderCameraSheet(items, outDir, createCanvas, drawFrame, sheets);
  renderCoverageSheets(outDir, createCanvas, drawFrame, sheets);
  renderInteractionSheets(outDir, createCanvas, drawFrame, sheets);
  renderShowFormatSheets(outDir, createCanvas, drawFrame, sheets);
  renderEnsembleStationSheet(outDir, createCanvas, drawFrame, sheets);
  writeFileSync(join(outDir, 'sheets.json'), JSON.stringify(sheets, null, 2));
  console.log(`Rendered ${sheets.length} contact sheets to ${relative(ROOT, outDir)}`);
  return sheets;
}

// --------------------------------------------------------------- CLI
function parseArgs(argv) {
  const args = { data: null, starterOnly: false, apply: true, out: null, json: false, sheets: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--data') args.data = argv[++i];
    else if (arg === '--starter-only') args.starterOnly = true;
    else if (arg === '--no-apply') args.apply = false;
    else if (arg === '--out') args.out = argv[++i];
    else if (arg === '--json') args.json = true;
    else if (arg === '--sheets') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { args.sheets = next; i++; } else args.sheets = join(ROOT, 'docs', 'inventory');
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { report, snapshot } = collectInventory({ dataDir: args.data, starterOnly: args.starterOnly, apply: args.apply });
  if (args.sheets) await renderSheets(snapshot.items, resolve(args.sheets));
  if (args.out) { mkdirSync(resolve(args.out, '..'), { recursive: true }); writeFileSync(resolve(args.out), JSON.stringify(report, null, 2)); }
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else { console.log(summaryLines(report).join('\n')); if (args.out) console.log(`Report written to ${relative(ROOT, resolve(args.out))}`); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
}
