// Moose Crossing declarative production-pack compiler.
// Generic: turns editable JSON recipes (cuts, blocking, dialogue, cues, decisions)
// into ordinary network episode documents validated by lib/network.mjs episode().
// No Moose Crossing story content lives in this file.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {episode as normalizeEpisode} from '../../../lib/network.mjs';
import {position} from '../../../lib/stage.mjs';
import {normalizeCues, cueTypes} from '../../../lib/graphics.mjs';
import {starterItems} from '../../../lib/starter.mjs';
import {normalizeMotion, stockClips, gestures} from '../../../lib/motions.mjs';
import {locations as stageLocations, propKinds} from '../../../lib/scenery-vocabulary.mjs';
import {normalizeProgramming, scheduledIds} from '../../../lib/schedule.mjs';

export const PACK_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROUND = 1000;
export const round3 = n => Math.round(n * ROUND) / ROUND;
const clone = value => JSON.parse(JSON.stringify(value));
const fail = (where, message) => { throw new Error(`${where}: ${message}`); };

const STARTER = new Map(starterItems.map(item => [item.id, item]));
const FILES = {
  manifest: 'manifest.json',
  setting: 'world/setting.json',
  history: 'world/history.json',
  businesses: 'world/businesses.json',
  locations: 'world/locations.json',
  characters: 'world/characters.json',
  relationships: 'world/relationships.json',
  storylines: 'world/storylines.json',
  universeSeed: 'world/universe-seed.json',
  identity: 'station/identity.json',
  graphics: 'station/graphics.json',
  library: 'library/resources.json',
  forge: 'library/forge-requests.json',
  interactive: 'interactive.json',
  schedule: 'schedule.json',
  fallback: 'fallback.json'
};

function readJson(root, rel) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) fail(rel, 'missing pack file');
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { fail(rel, `invalid JSON (${error.message})`); }
}

function readDirJson(root, rel) {
  const dir = path.join(root, rel);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort().map(name => {
    const file = path.join(root, rel, name);
    try { return {file: `${rel}/${name}`, data: JSON.parse(fs.readFileSync(file, 'utf8'))}; }
    catch (error) { fail(`${rel}/${name}`, `invalid JSON (${error.message})`); }
  });
}

export function loadPack(root = PACK_ROOT) {
  const pack = {root};
  for (const [key, rel] of Object.entries(FILES)) {
    if (key === 'characters' && !fs.existsSync(path.join(root, rel))) continue;
    pack[key] = readJson(root, rel);
  }
  if (!pack.characters) {
    const dir = path.join(root, 'world/characters');
    if (!fs.existsSync(dir)) fail('world/characters', 'missing characters pack');
    const files = fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort();
    const list = files.map(name => {
      try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); }
      catch (error) { fail(`world/characters/${name}`, `invalid JSON (${error.message})`); }
    });
    pack.characters = {id: 'characters-moose-crossing', characters: list};
  }
  pack.showFiles = readDirJson(root, 'shows');
  pack.commercialFiles = readDirJson(root, 'commercials');
  return pack;
}

// ---------------------------------------------------------------------------
// Library plan: scene blueprints from locations + explicit library resources.
// These are the reusable published items this pack owns (in addition to starter items).
// ---------------------------------------------------------------------------
export function buildLibraryPlan(pack) {
  const items = [];
  const seen = new Map();
  const add = (item, source) => {
    const key = `${item.id}@${item.version}`;
    if (seen.has(key)) fail(source, `duplicate library resource ${key} (also in ${seen.get(key)})`);
    seen.set(key, source);
    items.push(item);
  };
  for (const loc of pack.locations.locations) {
    for (const scene of loc.scenes ?? []) {
      const item = {
        id: scene.resourceId, version: '1.0.0', type: 'scene', name: scene.name,
        description: scene.description ?? `${loc.name} — reusable scene template (${scene.location}, ${scene.lighting}).`,
        tags: ['moose-crossing', 'scene', 'location', loc.id, scene.location, scene.lighting],
        data: {id: scene.resourceId, name: scene.name, location: scene.location, lighting: scene.lighting, placements: [], props: []},
        dependencies: [],
        provenance: {source: 'Moose Crossing production pack', pack: 'moose-crossing', file: 'world/locations.json', location: loc.id},
        license: 'MIT'
      };
      add(item, `locations:${loc.id}/${scene.id}`);
    }
  }
  for (const pkg of pack.graphics.packages ?? []) {
    const item = {
      id: pkg.id, version: pkg.version ?? '1.0.0', type: 'graphics', name: pkg.name,
      description: pkg.description ?? '', tags: pkg.tags ?? ['moose-crossing', 'graphics'],
      data: {cues: clone(pkg.cues)}, dependencies: [],
      provenance: {source: 'Moose Crossing production pack', pack: 'moose-crossing', file: 'station/graphics.json'},
      license: 'MIT'
    };
    add(item, `station/graphics.json:${pkg.id}`);
  }
  for (const item of pack.library.items) add(item, `library/resources.json:${item.id}`);
  return {items, byId: new Map(items.map(item => [item.id, item]))};
}

// Look up a published resource this pack may reference: pack plan first, then starter catalogue.
export function resourceIndex(plan) {
  const map = new Map();
  for (const item of starterItems) map.set(item.id, {...item, origin: 'starter'});
  for (const item of plan.items) map.set(item.id, {...item, origin: 'pack'});
  return map;
}

// ---------------------------------------------------------------------------
// Episode recipe compiler
// ---------------------------------------------------------------------------
class EpisodeCompiler {
  constructor(recipe, ctx) {
    this.recipe = recipe;
    this.ctx = ctx;
    this.where = `episode ${recipe.id}`;
    const ids = new Set();
    this.actors = recipe.cast.map(charId => {
      const char = ctx.characters.get(charId);
      if (!char) fail(this.where, `unknown cast character "${charId}"`);
      if (ids.has(char.actorId)) fail(this.where, `duplicate actor id "${char.actorId}"`);
      ids.add(char.actorId);
      const actor = {id: char.actorId, name: char.name, rig: clone(char.wardrobe.rig)};
      return actor;
    });
    if (!this.actors.length) fail(this.where, 'cast is empty');
    this.actorIds = ids;
    this.motions = [];
    this.motionIds = new Set(stockClips);
    this.scenes = [];
    this.lines = [];
    this.cues = [];
    this.markers = [];
    this.pins = [];
    this.pinKeys = new Set();
    this.decisions = [];
    this.scene = null;
    this.sceneStart = 0;
    this.time = 0;
    this.blockDepth = 0;
  }

  now() { return round3(this.time - this.sceneStart); }
  total() { return round3(this.time); }

  pin(item) {
    const key = `${item.id}@${item.version}`;
    if (!this.pinKeys.has(key)) { this.pinKeys.add(key); this.pins.push({id: item.id, version: item.version}); }
    return item;
  }

  libraryItem(ref, type) {
    const key = String(ref).replace(/^(starter|library):/, '');
    const hit = this.ctx.resources.get(key);
    if (!hit) fail(this.where, `unknown library resource "${ref}"`);
    if (type && hit.type !== type) fail(this.where, `resource "${ref}" is ${hit.type}, expected ${type}`);
    return hit;
  }

  addMotion(input, imported) {
    let clip;
    if (imported) {
      const item = this.libraryItem(input, 'motion');
      clip = normalizeMotion(clone(item.data));
      this.pin(item);
    } else {
      clip = normalizeMotion(clone(input));
    }
    if (this.motionIds.has(clip.id) && !stockClips.includes(clip.id)) {
      const existing = this.motions.find(m => m.id === clip.id);
      if (!existing) fail(this.where, `clip id "${clip.id}" collides with a stock clip`);
      if (JSON.stringify(existing) !== JSON.stringify(clip)) fail(this.where, `duplicate clip id "${clip.id}" with different keys`);
      return clip.id;
    }
    if (stockClips.includes(clip.id)) fail(this.where, `clip id "${clip.id}" is a reserved stock clip`);
    if (this.motions.length >= 64) fail(this.where, 'more than 64 motion clips');
    this.motions.push(clip);
    this.motionIds.add(clip.id);
    return clip.id;
  }

  resolveMotionRef(ref) {
    // Inline custom clip object or library/starter id string.
    if (ref && typeof ref === 'object') return this.addMotion(ref, false);
    for (const prefix of ['starter:', 'library:']) if (String(ref).startsWith(prefix)) return this.addMotion(String(ref).slice(prefix.length), true);
    if (this.motionIds.has(ref) && !stockClips.includes(ref)) return ref;
    const resource = this.ctx.resources.get(ref);
    if (resource?.type === 'motion') return this.addMotion(ref, true);
    if (stockClips.includes(ref)) return ref;
    fail(this.where, `unknown motion "${ref}"`);
  }

  visible(sceneExact, at) {
    const ids = new Set();
    for (const p of sceneExact.placements) if (position(p, at)) ids.add(p.actorId);
    for (const p of sceneExact.props) if (position(p, at)) ids.add(p.id);
    return ids;
  }

  checkTargets(sceneExact, text, startAbs, duration, focus, performances, actorId, context) {
    for (const [who, clip] of Object.entries(performances ?? {})) {
      if (!this.actorIds.has(who)) fail(this.where, `${context}: performer "${who}" is not in the cast`);
      if (!stockClips.includes(clip) && !this.motionIds.has(clip)) fail(this.where, `${context}: unknown animation "${clip}" for ${who} in "${String(text).slice(0, 44)}"`);
    }
    const need = new Set([...(focus ?? []), ...Object.keys(performances ?? {})]);
    if (actorId) need.add(actorId);
    for (const at of [startAbs, startAbs + duration - 0.01]) {
      const vis = this.visible(sceneExact, at);
      for (const id of need) if (!vis.has(id)) fail(this.where, `${context} @${at.toFixed(2)}s: target "${id}" is not on stage for "${String(text || context).slice(0, 44)}"`);
    }
  }

  cut(op) {
    if (!op.id || typeof op.id !== 'string') fail(this.where, 'cut needs id');
    if (this.scenes.some(s => s.id === op.id)) fail(this.where, `duplicate scene id "${op.id}"`);
    let name = op.name, location = op.location, lighting = op.lighting;
    if (op.from) {
      const item = this.libraryItem(op.from, 'scene');
      const data = item.data;
      if (location && location !== data.location) fail(this.where, `cut ${op.id}: location "${location}" differs from scene resource "${op.from}" (${data.location})`);
      if (lighting && lighting !== data.lighting) fail(this.where, `cut ${op.id}: lighting "${lighting}" differs from scene resource "${op.from}" (${data.lighting})`);
      name = name ?? data.name; location = data.location; lighting = data.lighting ?? 'day';
      this.pin(item);
    }
    if (!name || typeof name !== 'string') fail(this.where, `cut ${op.id}: name required`);
    if (!stageLocations.includes(location)) fail(this.where, `cut ${op.id}: unknown stage location "${location}"`);
    lighting = lighting ?? 'day';
    if (!['day', 'dusk', 'night'].includes(lighting)) fail(this.where, `cut ${op.id}: unknown lighting "${lighting}"`);
    this.markers.push({time: round3(this.time), label: op.marker ?? name});
    this.scene = {id: op.id, name, location, lighting, placements: [], props: []};
    this.scenes.push(this.scene);
    this.sceneStart = this.time;
    return this.scene;
  }

  requireScene() { if (!this.scene) fail(this.where, 'beat before first cut'); return this.scene; }

  place(op) {
    const scene = this.requireScene();
    const actor = op.actor;
    if (!this.actorIds.has(actor)) fail(this.where, `place: unknown actor "${actor}"`);
    if (scene.placements.some(p => p.actorId === actor)) fail(this.where, `cut ${scene.id}: actor "${actor}" is already placed`);
    const p = {actorId: actor, x: op.x, y: op.y ?? 565};
    for (const key of ['scale', 'flip', 'z', 'rotation']) if (op[key] !== undefined) p[key] = op[key];
    if (op.start !== undefined) p.start = round3(this.sceneStart + op.start);
    if (op.end !== undefined) p.end = round3(this.sceneStart + op.end);
    if (op.path?.length) {
      let last = -Infinity;
      p.path = op.path.map(([at, x, y, scale]) => {
        if (!(at > last)) fail(this.where, `cut ${scene.id}: path times for ${actor} must increase`);
        last = at;
        return {at: round3(this.sceneStart + at), x, y, ...(scale !== undefined ? {scale} : {})};
      });
    }
    scene.placements.push(p);
    return p;
  }

  enter(op) {
    const scene = this.requireScene();
    const arrive = op.arrive ?? 2.0, travel = op.travel ?? 1.5;
    if (!(travel > 0) || !(arrive >= travel - 1e-9)) fail(this.where, `cut ${scene.id}: enter for ${op.actor} needs travel <= arrive (and both > 0)`);
    const startAbs = this.time + arrive - travel, arriveAbs = this.time + arrive;
    const startRel = round3(startAbs - this.sceneStart), arriveRel = round3(arriveAbs - this.sceneStart);
    const fromX = op.from ?? (op.x > 640 ? 1425 : -145);
    const y = op.y ?? 565;
    return this.place(op.actor, {x: op.x, y, scale: op.scale, flip: op.flip, z: op.z,
      start: startRel, path: [[startRel, fromX, y], [arriveRel, op.x, y]]});
  }

  exit(op) {
    const scene = this.requireScene();
    const p = scene.placements.find(item => item.actorId === op.actor);
    if (!p) fail(this.where, `cut ${scene.id}: exit for ${op.actor}, who is not placed`);
    const after = op.after ?? 0, travel = op.travel ?? 1.5;
    if (!(travel > 0)) fail(this.where, 'exit travel must be positive');
    const exitAbs = round3(this.time + after), endAbs = round3(exitAbs + travel);
    const lastAt = p.path?.at(-1)?.at ?? -Infinity;
    if (lastAt > exitAbs + 1e-6) fail(this.where, `cut ${scene.id}: exit for ${op.actor} overlaps an incoming path`);
    const here = position(p, exitAbs) ?? {x: p.x, y: op.y ?? p.y};
    const exitY = op.y ?? here.y;
    p.path = [...(p.path ?? []), {at: exitAbs, x: here.x, y: exitY}, {at: endAbs, x: op.to ?? (here.x > 640 ? 1425 : -145), y: exitY}];
    p.end = endAbs;
    return p;
  }

  sit(op) {
    const at = op.at ?? 0, baseY = op.baseY ?? 600, seatY = op.seatY ?? 637;
    return this.place(op.actor, {x: op.x, y: baseY, flip: op.flip, z: op.z, start: at,
      path: [[at + 0.93, op.x, 631], [at + 1.10, op.x, 641], [at + 1.31, op.x, seatY]]});
  }

  prop(op) {
    const scene = this.requireScene();
    let kind = op.kind, color = op.color, label = op.label, scale = op.scale;
    if (op.from) {
      const item = this.libraryItem(op.from, 'prop');
      const data = item.data;
      kind = kind ?? data.kind; color = color ?? data.color; label = label ?? data.label; scale = scale ?? data.scale;
      this.pin(item);
    }
    if (!propKinds.includes(kind)) fail(this.where, `cut ${scene.id}: unknown prop kind "${kind}"`);
    if (!op.id || typeof op.id !== 'string') fail(this.where, 'prop needs id');
    if (scene.props.some(p => p.id === op.id) || this.actorIds.has(op.id)) fail(this.where, `cut ${scene.id}: duplicate prop id "${op.id}"`);
    const p = {id: op.id, kind, x: op.x, y: op.y ?? 600};
    const z = op.z ?? (op.owner ? 720 : undefined);
    if (scale !== undefined) p.scale = scale;
    if (z !== undefined) p.z = z;
    if (color !== undefined) p.color = color;
    if (label !== undefined) p.label = label;
    if (op.owner !== undefined) { if (!this.actorIds.has(op.owner)) fail(this.where, `unknown prop owner ${op.owner}`); p.ownerId = op.owner; }
    if (op.flip !== undefined) p.flip = op.flip;
    if (op.rotation !== undefined) p.rotation = op.rotation;
    const start = op.at ?? op.start, end = op.until ?? op.end;
    if (start !== undefined) p.start = round3(this.sceneStart + start);
    if (end !== undefined) p.end = round3(this.sceneStart + end);
    if (op.path?.length) {
      let last = -Infinity;
      p.path = op.path.map(([at, x, y, ps]) => {
        if (!(at > last)) fail(this.where, `cut ${scene.id}: path times for prop ${op.id} must increase`);
        last = at;
        return {at: round3(this.sceneStart + at), x, y, ...(ps !== undefined ? {scale: ps} : {})};
      });
    }
    scene.props.push(p);
    return p;
  }

  cue(op) {
    const start = round3(this.time + (op.offset ?? 0));
    if (start < -1e-9) fail(this.where, `cue "${op.title}": negative start`);
    const cue = {type: op.type, start: Math.max(0, start), duration: op.duration, title: op.title, detail: op.detail ?? ''};
    if (op.type === 'scoreboard') { cue.scoreA = op.scoreA; cue.scoreB = op.scoreB; }
    if (op.type === 'chart') cue.percent = op.percent;
    if (op.type === 'weather') cue.celsius = op.celsius;
    if (op.type !== 'chart' && op.percent !== undefined) cue.percent = op.percent;
    if (op.type !== 'weather' && op.celsius !== undefined) cue.celsius = op.celsius;
    if (op.type !== 'scoreboard' && (op.scoreA !== undefined || op.scoreB !== undefined)) fail(this.where, 'scoreA/scoreB only valid on scoreboard cues');
    if (!cueTypes.includes(cue.type)) fail(this.where, `unknown cue type "${cue.type}"`);
    const [clean] = normalizeCues([cue]);
    this.cues.push(clean);
    return clean;
  }

  talk(op) {
    const scene = this.requireScene();
    const actorId = op.speaker;
    if (!this.actorIds.has(actorId)) fail(this.where, `talk: unknown speaker "${actorId}"`);
    if (typeof op.text !== 'string' || !op.text.trim()) fail(this.where, 'talk: text required');
    const text = op.text.trim().replace(/\s+/g, ' ');
    if (text.length > 96) fail(this.where, `talk line is ${text.length} chars (max 96 for two-line captions): "${text.slice(0, 60)}…"`);
    const rate = op.rate ?? 12.8;
    const hold = op.hold ?? 0;
    const duration = op.dur ?? Math.max(2, Math.ceil((text.length / rate + 0.2 + hold) * 2) / 2);
    if (!(duration >= 1 && duration <= 30)) fail(this.where, `bad duration ${duration} for "${text.slice(0, 34)}"`);
    if (text.length / duration > 14.2) fail(this.where, `reading speed ${(text.length / duration).toFixed(1)} chars/sec exceeds 14.2: "${text.slice(0, 44)}"`);
    const focusList = op.focus === null ? null : (Array.isArray(op.focus) ? [...op.focus] : [op.focus ?? actorId]);
    const performances = {...(op.others ?? {})};
    if (op.motion) performances[actorId] = this.resolveMotionRef(op.motion);
    else if (performances[actorId]) performances[actorId] = this.resolveMotionRef(performances[actorId]);
    for (const [who, clip] of Object.entries(performances)) if (who !== actorId && clip && typeof clip === 'object') performances[who] = this.resolveMotionRef(clip);
    const line = {duration, actorId, text, sceneId: scene.id};
    if (Object.keys(performances).length) line.performances = performances;
    if (op.acting) line.acting = op.acting;
    if (focusList === null) {
      line.shot = op.shot ?? 'wide';
      if (op.zoom !== undefined) line.zoom = op.zoom;
    } else {
      line.shot = op.shot ?? 'auto';
      line.focus = focusList;
      line.zoom = op.zoom ?? (focusList.length === 1 ? 1.55 : focusList.length === 2 ? 1.42 : 1.26);
    }
    this.checkTargets(scene, text, this.time, duration, line.focus, line.performances, actorId, `talk(${actorId})`);
    this.lines.push(line);
    this.time = round3(this.time + duration);
    return this.lines.length - 1;
  }

  act(op) {
    const scene = this.requireScene();
    const duration = op.duration;
    if (!(duration >= 1 && duration <= 30)) fail(this.where, `act: bad duration ${duration}`);
    const note = op.note ?? '';
    const focusList = op.focus === null || op.focus === undefined ? null : (Array.isArray(op.focus) ? [...op.focus] : [op.focus]);
    const performances = {};
    for (const [who, clip] of Object.entries(op.perf ?? {})) performances[who] = this.resolveMotionRef(clip);
    const line = {duration, actorId: null, text: note, silent: true, sceneId: scene.id};
    if (Object.keys(performances).length) line.performances = performances;
    if (focusList === null) {
      line.shot = op.shot ?? 'wide';
      if (op.zoom !== undefined) line.zoom = op.zoom;
    } else {
      line.shot = op.shot ?? 'auto';
      line.focus = focusList;
      line.zoom = op.zoom ?? (focusList.length === 1 ? 1.55 : focusList.length === 2 ? 1.42 : 1.26);
    }
    this.checkTargets(scene, note || 'action', this.time, duration, line.focus, line.performances, null, 'act');
    this.lines.push(line);
    this.time = round3(this.time + duration);
    return this.lines.length - 1;
  }

  padTo(op) {
    const remaining = round3(op.at - this.time);
    if (remaining <= 0.0005) return null;
    if (remaining < 1) fail(this.where, `padTo(${op.at}) leaves only ${remaining}s (minimum beat is 1s); adjust earlier beats`);
    return this.act({...op, op: 'act', duration: remaining});
  }

  decision(op) {
    const scene = this.requireScene();
    const openSeconds = op.openSeconds;
    if (!Number.isInteger(openSeconds) || openSeconds < 1 || openSeconds > 30) fail(this.where, 'decision beat needs integer openSeconds 1–30 (one beat cannot exceed 30 s)');
    const startAt = this.time;
    const resolveAt = round3(startAt + openSeconds);
    const cueTitle = op.cue?.title ?? op.title;
    const cueDetail = op.cue?.detail ?? (op.detail ?? '');
    this.cue({type: 'countdown', offset: 0, duration: openSeconds, title: cueTitle, detail: cueDetail});
    const lineIndex = this.act({duration: openSeconds, note: op.note ?? op.cue?.title ?? `Audience decision: ${op.title}`, focus: op.focus ?? null, zoom: op.zoom, perf: op.perf ?? {}});
    this.markers.push({time: round3(startAt), label: op.marker ?? `Your call • ${op.title}`});
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    const decision = {
      id: op.id, title: op.title, detail: op.detail, at: {line: lineIndex},
      openSeconds, options: op.options.map(option => ({
        id: option.id, label: option.label, episodeId: option.episodeId,
        ...(option.offset !== undefined ? {offset: option.offset} : (op.alignBranches !== false ? {offset: resolveAt} : {}))
      }))
    };
    if (op.default !== undefined) decision.default = op.default;
    this.decisions.push(decision);
    return {decision, resolveAt, lineIndex, window: {start: startAt, end: resolveAt}, label: `vote ${fmt(startAt)}–${fmt(resolveAt)}`, sceneId: scene.id};
  }

  runBeat(op) {
    if (!op || typeof op !== 'object') fail(this.where, 'beat must be an object');
    switch (op.op) {
      case 'cut': return this.cut(op);
      case 'place': return this.place(op);
      case 'enter': return this.enter(op);
      case 'exit': return this.exit(op);
      case 'sit': return this.sit(op);
      case 'prop': return this.prop(op);
      case 'motion': {
        if (op.from) return this.addMotion(op.from, true);
        { const {op: _op, ...clip} = op; return this.addMotion(clip, false); }
      }
      case 'cue': return this.cue(op);
      case 'mark': return this.markers.push({time: round3(op.at ?? this.time), label: op.label});
      case 'talk': return this.talk(op);
      case 'act': return this.act(op);
      case 'padTo': return this.padTo(op);
      case 'decision': return this.decision(op);
      case 'block': {
        const beats = this.recipe.blocks?.[op.name];
        if (!Array.isArray(beats)) fail(this.where, `unknown beat block "${op.name}"`);
        if (this.blockDepth > 3) fail(this.where, 'beat blocks nest too deeply');
        this.blockDepth++;
        try { for (const beat of beats) this.runBeat(beat); } finally { this.blockDepth--; }
        return null;
      }
      default: fail(this.where, `unknown beat op "${op.op}"`);
    }
  }

  compile() {
    const r = this.recipe;
    for (const motion of r.motions ?? []) {
      if (typeof motion === 'string') this.resolveMotionRef(motion);
      else if (motion.from) this.resolveMotionRef(motion.from);
      else this.addMotion(motion, false);
    }
    for (const beat of r.beats ?? []) this.runBeat(beat);
    if (!this.scenes.length) fail(this.where, 'no scenes cut');
    const total = this.total();
    if (r.targetDuration !== undefined) {
      if (total > r.targetDuration + 1e-6) fail(this.where, `runs ${total}s, ${round3(total - r.targetDuration)}s over target ${r.targetDuration}s`);
      if (total < r.targetDuration - 1e-6) fail(this.where, `runs ${total}s, ${round3(r.targetDuration - total)}s short of target ${r.targetDuration}s — add a final act/padTo beat`);
    }
    for (const c of this.cues) if (round3(c.start + c.duration) > total + 0.002) fail(this.where, `cue "${c.title}" ends at ${c.start + c.duration} after episode end ${total}`);
    const strips = this.cues.filter(c => c.type !== 'scoreboard').sort((a, b) => a.start - b.start || a.duration - b.duration);
    for (let i = 1; i < strips.length; i++) {
      const prev = strips[i - 1], cur = strips[i];
      if (cur.start < prev.start + prev.duration - 1e-6) fail(this.where, `overlapping graphics cues "${prev.title}" (${prev.start}+${prev.duration}) and "${cur.title}" (${cur.start}+${cur.duration})`);
    }
    for (const m of this.markers) if (m.time < -1e-9 || m.time > total + 0.002) fail(this.where, `marker "${m.label}" outside episode`);
    const raw = {
      id: r.id, title: r.title, kind: r.kind, editorial: {mode: r.editorial ?? 'fiction'},
      motions: this.motions, cues: this.cues, markers: [...this.markers].sort((a, b) => a.time - b.time || a.label.localeCompare(b.label)),
      stage: {version: 1, actors: this.actors, scenes: this.scenes},
      ...(this.pins.length ? {resources: this.pins} : {}),
      lines: this.lines,
      ...(this.decisions.length ? {decisions: this.decisions} : {})
    };
    let doc;
    try { doc = normalizeEpisode(clone(raw)); }
    catch (error) { fail(this.where, `episode() rejected compiled recipe: ${error.message}`); }
    if (JSON.stringify(normalizeEpisode(clone(doc))) !== JSON.stringify(doc)) fail(this.where, 'compiled episode is not a fixed point of episode()');
    return {doc, meta: {decisions: this.decisions, total, raw}};
  }
}

function recipeIndex(pack) {
  const list = [];
  for (const file of pack.showFiles) {
    const data = file.data;
    if (!data.show) fail(file.file, 'show file needs a "show" object');
    if (!Array.isArray(data.episodes) || !data.episodes.length) fail(file.file, 'show file needs at least one episode recipe');
    for (const recipe of data.episodes) list.push({recipe, show: data.show, blocks: data.blocks ?? {}, file: file.file, reruns: data.reruns ?? []});
  }
  for (const file of pack.commercialFiles) {
    const data = file.data;
    if (!data.commercial) fail(file.file, 'commercial file needs a "commercial" object');
    if (!Array.isArray(data.episodes) || !data.episodes.length) fail(file.file, 'commercial file needs at least one episode recipe');
    for (const recipe of data.episodes) list.push({recipe, show: data.commercial, blocks: data.blocks ?? {}, file: file.file, reruns: data.reruns ?? []});
  }
  return list;
}

// Compile every episode recipe, encore rerun copies, the station, schedule and universe payloads.
export function compilePack(pack, {now = Date.now()} = {}) {
  const library = buildLibraryPlan(pack);
  const resources = resourceIndex(library);
  const characters = new Map(pack.characters.characters.map(c => [c.id, c]));
  const byName = new Map(pack.characters.characters.map(c => [c.name, c]));
  const entries = recipeIndex(pack);
  const ctx = {characters, resources, byName};
  const compiled = [];
  const byId = new Map();
  const decisionMeta = new Map();
  const showOf = new Map();
  for (const entry of entries) {
    const {recipe} = entry;
    if (byId.has(recipe.id)) fail(recipe.id, `duplicate episode id (also in ${showOf.get(recipe.id)?.file})`);
    const compiler = new EpisodeCompiler({...recipe, blocks: entry.blocks}, ctx);
    const {doc, meta} = compiler.compile();
    if (meta.decisions.length) decisionMeta.set(recipe.id, meta.decisions);
    byId.set(recipe.id, doc);
    showOf.set(recipe.id, {...entry, meta});
    compiled.push(doc);
  }
  // Encore (rerun) copies: honest, separately titled episode documents for scheduled repeats.
  const reruns = [];
  for (const entry of entries) {
    for (const rerun of entry.reruns ?? []) {
      const source = byId.get(rerun.of ?? entry.recipe.id);
      if (!source) fail(entry.file, `rerun ${rerun.id}: unknown source episode "${rerun.of ?? entry.recipe.id}"`);
      if (byId.has(rerun.id)) fail(entry.file, `rerun ${rerun.id}: duplicate episode id`);
      const title = `${source.title} (Encore)`.slice(0, 120);
      const doc = normalizeEpisode(clone({...source, id: rerun.id, title}));
      byId.set(rerun.id, doc);
      showOf.set(rerun.id, {...entry, rerunOf: source.id});
      reruns.push({id: rerun.id, of: source.id, title});
    }
  }
  const episodes = [...compiled, ...reruns.map(rerun => byId.get(rerun.id))];
  // Whole-minute invariant: every episode must fill an integer number of minutes so weekly slots never cut or loop it.
  for (const ep of episodes) {
    const seconds = round3(ep.lines.reduce((sum, line) => sum + line.duration, 0));
    if (Math.abs(seconds / 60 - Math.round(seconds / 60)) > 1e-6) fail(ep.id, `duration ${seconds}s is not a whole number of minutes; weekly slots would cut or repeat it`);
  }
  const durationOf = ep => round3(ep.lines.reduce((sum, line) => sum + line.duration, 0));
  const {slots, scheduleMeta, programming} = expandSchedule(pack, byId, durationOf);
  const station = {
    id: pack.identity.id, number: String(pack.identity.channel), name: pack.identity.name, logo: pack.identity.logo,
    accent: pack.identity.accent, enabled: true, start: now, playlist: pack.schedule.playlist,
    programming
  };
  return {
    library, resources, episodes, compiled, reruns, byId, showOf, decisionMeta,
    station, slots, scheduleMeta, durationOf,
    universe: buildUniversePayloads(pack, byId),
    forge: pack.forge,
    graphics: pack.graphics
  };
}

// ---------------------------------------------------------------------------
// Schedule expansion: compact day/part templates -> explicit weekly slots
// ---------------------------------------------------------------------------
function addMinutes(hhmm, minutes) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
const toMinutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function expandSchedule(pack, byId, durationOf) {
  const schedule = pack.schedule;
  const parts = schedule.parts;
  const slots = [];
  const dayLog = [];
  const where = 'schedule.json';
  for (const day of schedule.days) {
    const used = [];
    for (const block of day.blocks) {
      const part = parts[block.part];
      if (!Array.isArray(part)) fail(where, `day ${day.day}: unknown part "${block.part}"`);
      let cursor = block.start;
      let cursorMin = toMinutes(cursor);
      if (block.until && toMinutes(block.until) < cursorMin) fail(where, `day ${day.day}: block until before start`);
      for (const item of part) {
        const ep = byId.get(item.episodeId);
        if (!ep) fail(where, `day ${day.day} (${day.name}) part "${block.part}": unknown episode "${item.episodeId}"`);
        const minutes = Math.round(durationOf(ep) / 60);
        if (minutes < 1 || minutes > 1440) fail(where, `${item.episodeId}: bad slot length ${minutes}`);
        if (cursorMin + minutes > 1440) fail(where, `day ${day.day}: part "${block.part}" runs past midnight; split it across days`);
        if (block.until && cursorMin + minutes > toMinutes(block.until)) fail(where, `day ${day.day}: part "${block.part}" overruns until ${block.until}`);
        for (const prior of used) {
          if (cursorMin < prior.end && cursorMin + minutes > prior.start) fail(where, `day ${day.day}: slot ${cursor} (${minutes}m, ${item.episodeId}) overlaps ${prior.label}`);
        }
        const kind = item.kind ?? 'program';
        if (kind === 'encore' && !ep.title.includes('(Encore)')) fail(where, `${item.episodeId} is labelled an encore but its title is not marked "(Encore)"`);
        if (kind === 'premiere' && ep.title.includes('(Encore)')) fail(where, `${item.episodeId} is an encore copy and cannot be labelled premiere`);
        const slot = {day: day.day, start: cursor, minutes, episodeId: item.episodeId, locked: item.locked === true};
        slots.push(slot);
        used.push({start: cursorMin, end: cursorMin + minutes, label: `${cursor} ${item.episodeId}`});
        dayLog.push({day: day.day, dayName: day.name, start: cursor, minutes, episodeId: item.episodeId, kind, label: item.label ?? '', repeat: kind === 'encore' || kind === 'ad' || kind === 'ident' || kind === 'promo' || kind === 'fallback' || item.repeat === true});
        cursorMin += minutes;
        cursor = addMinutes(cursor, minutes);
      }
    }
  }
  slots.sort((a, b) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start));
  if (slots.length > 200) fail(where, `${slots.length} weekly slots exceeds the 200-slot engine limit`);
  let programming;
  try { programming = normalizeProgramming({timeZone: schedule.timeZone, slots, overrides: schedule.overrides ?? []}); }
  catch (error) { fail(where, `programming rejected: ${error.message}`); }
  const byKind = {};
  for (const row of dayLog) byKind[row.kind] = (byKind[row.kind] ?? 0) + 1;
  const meta = {
    timeZone: schedule.timeZone, weekOf: schedule.weekOf, slotCount: slots.length, minutes: slots.reduce((s, r) => s + r.minutes, 0),
    byKind, days: schedule.days.map(d => ({day: d.day, name: d.name, blocks: d.blocks.length})),
    uniqueEpisodes: [...new Set(slots.map(s => s.episodeId))].sort(), rows: dayLog
  };
  return {slots, scheduleMeta: meta, programming};
}

// ---------------------------------------------------------------------------
// Universe payloads compatible with server/universe.mjs
// ---------------------------------------------------------------------------
export const PROFILE_LIMITS = {name: 128, emotion: 128, bio: 2000, personality: 500, goals: 500, appearance: 500, history: 2000, direction: 500};
// Same list the universe API accepts (server/universe.mjs checks lib/motions.mjs gestures).
export const ALLOWED_GESTURES = [...gestures];

export function buildUniversePayloads(pack, byId) {
  const chars = pack.characters.characters;
  const byIdChar = new Map(chars.map(c => [c.id, c]));
  const byName = new Map(chars.map(c => [c.name, c]));
  const profiles = [];
  for (const c of chars) {
    const profile = {name: c.name};
    for (const [field, max] of Object.entries(PROFILE_LIMITS)) {
      if (field === 'name') continue;
      const value = c.universe?.[field] ?? c[field];
      if (typeof value !== 'string' || !value.trim()) fail(`character ${c.id}`, `universe.${field} must be non-empty text`);
      if (value.trim().length > max) fail(`character ${c.id}`, `${field} is ${value.trim().length} chars (max ${max})`);
      profile[field] = value.trim();
    }
    const gesture = c.universe?.gesture ?? c.gesture ?? '';
    if (gesture && !ALLOWED_GESTURES.includes(gesture)) fail(`character ${c.id}`, `gesture "${gesture}" not in universe API list`);
    profile.gesture = gesture;
    profiles.push(profile);
  }
  const relationships = [];
  const relKeys = new Set();
  for (const rel of pack.relationships.relationships) {
    const from = byIdChar.get(rel.from)?.name, to = byIdChar.get(rel.to)?.name;
    if (!from || !to) fail(`relationship ${rel.id}`, 'unknown character id');
    if (rel.from === rel.to) fail(`relationship ${rel.id}`, 'self relationship');
    const key = `${from}→${to}`;
    if (relKeys.has(key)) fail(`relationship ${rel.id}`, `duplicate directed relationship ${key}`);
    relKeys.add(key);
    const label = typeof rel.apiLabel === 'string' ? rel.apiLabel : rel.label;
    if (!label || label.length > 500) fail(`relationship ${rel.id}`, 'label must be 1–500 chars');
    relationships.push({id: rel.id, from, to, label, kind: rel.kind, strength: rel.strength});
  }
  const events = [];
  const keys = new Set();
  for (const raw of pack.universeSeed.events) {
    if (keys.has(raw.key)) fail('universe-seed', `duplicate event key ${raw.key}`);
    keys.add(raw.key);
    if (!byId.has(raw.episodeId)) fail(`event ${raw.key}`, `unknown episode "${raw.episodeId}"`);
    if (typeof raw.summary !== 'string' || !raw.summary.trim() || raw.summary.length > 2000) fail(`event ${raw.key}`, 'summary must be 1–2000 chars');
    if (!Array.isArray(raw.witnesses) || !raw.witnesses.length) fail(`event ${raw.key}`, 'witnesses required');
    const witnesses = [...new Set(raw.witnesses.map(id => byIdChar.get(id)?.name ?? (byName.has(id) ? id : null)))];
    if (witnesses.some(w => !w)) fail(`event ${raw.key}`, 'unknown witness');
    const payload = {key: raw.key, phase: raw.phase ?? 'draft-proposal', episodeId: raw.episodeId, summary: raw.summary.trim(), witnesses};
    if (raw.relationship) {
      const from = byIdChar.get(raw.relationship.from)?.name, to = byIdChar.get(raw.relationship.to)?.name;
      if (!from || !to || from === to) fail(`event ${raw.key}`, 'bad relationship participants');
      if (!witnesses.includes(from) || !witnesses.includes(to)) fail(`event ${raw.key}`, 'relationship participants must be witnesses');
      if (!raw.relationship.label || raw.relationship.label.length > 128) fail(`event ${raw.key}`, 'relationship label 1–128 chars');
      payload.relationship = {from, to, label: raw.relationship.label};
    }
    if (raw.reaction) {
      const name = byIdChar.get(raw.reaction.name)?.name ?? raw.reaction.name;
      if (!witnesses.includes(name)) fail(`event ${raw.key}`, 'reacting character must be a witness');
      const reaction = {name};
      for (const [field, max] of Object.entries({emotion: 128, goals: 500, appearance: 500})) {
        if (raw.reaction[field] === undefined) continue;
        if (typeof raw.reaction[field] !== 'string' || raw.reaction[field].length > max) fail(`event ${raw.key}`, `reaction.${field} must be ≤ ${max} chars`);
        reaction[field] = raw.reaction[field];
      }
      if (!Object.keys(reaction).some(k => k !== 'name')) fail(`event ${raw.key}`, 'reaction must change at least one field');
      payload.reaction = reaction;
    }
    if (raw.causeKey) payload.causeKey = raw.causeKey;
    if (raw.tags) payload.tags = raw.tags;
    events.push(payload);
  }
  if (pack.universeSeed.events.some(e => e.status === 'published')) fail('universe-seed', 'events must be proposed drafts; only poll wins publish canon');
  return {profiles, relationships, events, bootstrap: pack.universeSeed.bootstrap ?? null};
}

// ---------------------------------------------------------------------------
// Real-rig catalogue validation (optional; needs catalog.json + selection.json)
// ---------------------------------------------------------------------------
export function validateRigs(pack, root = process.env.ASSETRIZZ_ROOT) {
  const result = {checked: false, catalog: null, characters: 0, issues: [], localSnapshot: null};
  if (!root) return result;
  const catalogFile = path.join(root, 'data', 'catalog.json');
  const selectionFile = path.join(root, 'selection.json');
  if (!fs.existsSync(catalogFile) || !fs.existsSync(selectionFile)) return result;
  const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
  const selection = JSON.parse(fs.readFileSync(selectionFile, 'utf8'));
  const clothing = new Map(catalog.clothing.map(c => [c.id, c]));
  const accessories = new Map(catalog.accessories.map(a => [a.id, a]));
  const characters = new Map(catalog.characters.map(c => [c.id, c]));
  result.checked = true;
  result.catalog = {clothing: catalog.clothing.length, accessories: catalog.accessories.length, characters: catalog.characters.length, selection};
  const slots = {outfit: ['outfit'], top: ['top'], bottom: ['bottom'], shoes: ['shoes']};
  for (const c of pack.characters.characters) {
    result.characters++;
    const rig = c.wardrobe?.rig;
    const where = `character ${c.id}`;
    if (!rig || typeof rig !== 'object') { result.issues.push(`${where}: missing wardrobe.rig`); continue; }
    const base = characters.get(rig.base);
    if (!selection.includes(rig.base)) result.issues.push(`${where}: base ${rig.base} is not one of the 6 pinned rigs`);
    if (!base) { result.issues.push(`${where}: base ${rig.base} missing from catalog`); continue; }
    const hasOutfit = rig.clothing?.outfit, hasSeparates = rig.clothing?.top || rig.clothing?.bottom;
    if (hasOutfit && hasSeparates) result.issues.push(`${where}: mixes outfit with top/bottom`);
    if (rig.clothing) {
      for (const [slot, id] of Object.entries(rig.clothing)) {
        const item = clothing.get(id);
        if (!item) { result.issues.push(`${where}: clothing ${slot}=${id} not in catalog`); continue; }
        if (item.slot !== slot) result.issues.push(`${where}: clothing ${id} is slot ${item.slot}, used as ${slot}`);
        if (item.body_type !== base.body_type) result.issues.push(`${where}: clothing ${id} is for body_type ${item.body_type}, base is ${base.body_type}`);
      }
    }
    if (rig.accessories) {
      for (const [slot, raw] of Object.entries(rig.accessories)) {
        const id = typeof raw === 'string' ? raw : raw?.id;
        const item = accessories.get(id);
        if (!item) { result.issues.push(`${where}: accessory ${slot}=${id} not in catalog`); continue; }
        if (item.slot !== slot) result.issues.push(`${where}: accessory ${id} is slot ${item.slot}, used as ${slot}`);
      }
    }
    // Static eligibility cross-check: every referenced id appears in the rig's own slot.
    if (c.wardrobe.rigBase && c.wardrobe.rigBase !== rig.base) result.issues.push(`${where}: wardrobe.rigBase ${c.wardrobe.rigBase} differs from rig.base ${rig.base}`);
    // Local snapshot presence (informational: pinned local snapshot carries only a subset of wardrobe files).
    if (result.localSnapshot === null) result.localSnapshot = {clothing: 0, accessories: 0, missingInLocalSnapshot: []};
    for (const id of Object.values(rig.clothing ?? {})) {
      const item = clothing.get(id);
      if (item && fs.existsSync(path.join(root, item.path))) result.localSnapshot.clothing++;
      else if (item) result.localSnapshot.missingInLocalSnapshot.push(id);
    }
    for (const raw of Object.values(rig.accessories ?? {})) {
      const id = typeof raw === 'string' ? raw : raw?.id;
      const item = accessories.get(id);
      if (item && fs.existsSync(path.join(root, item.path))) result.localSnapshot.accessories++;
      else if (item) result.localSnapshot.missingInLocalSnapshot.push(id);
    }
  }
  result.localSnapshot.missingInLocalSnapshot = [...new Set(result.localSnapshot.missingInLocalSnapshot)].sort();
  return result;
}

// Convenience: compute per-episode stats for reports and tests.
export function episodeStats(ep) {
  const duration = round3(ep.lines.reduce((sum, line) => sum + line.duration, 0));
  const spoken = ep.lines.filter(line => !line.silent);
  const chars = spoken.reduce((sum, line) => sum + line.text.length, 0);
  const maxCps = spoken.reduce((max, line) => Math.max(max, line.text.length / line.duration), 0);
  return {
    id: ep.id, title: ep.title, kind: ep.kind, duration, minutes: duration / 60, lines: ep.lines.length,
    spokenLines: spoken.length, spokenChars: chars, maxCps: Math.round(maxCps * 100) / 100,
    scenes: ep.stage.scenes.length, locations: [...new Set(ep.stage.scenes.map(s => s.location))],
    cast: ep.cast.length, cues: ep.cues.length, markers: ep.markers.length,
    resources: (ep.resources ?? []).map(r => `${r.id}@${r.version}`), decisions: (ep.decisions ?? []).map(d => d.id)
  };
}
