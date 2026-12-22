// Lantern Bay flagships: five independent silent productions set around The Gilded Spoon.
// Every episode is compiled to ordinary editable stage data and validated through episode().
import {generateMotion, normalizeMotion, stockClips} from './motions.mjs';
import {applyItem} from './apply-item.mjs';
import {starterItems} from './starter.mjs';
import {episode} from './network.mjs';
import {position} from './stage.mjs';
import {choreograph} from './choreography.mjs';
import {propKinds} from '../public/core/scenery.mjs';
import {interactive, interactiveId, buildInteractive, resolveInteractive} from './flagship-branches.mjs';
import {applyFlagshipWave2, WAVE2_PROFILE, WAVE2_PROFILES} from './flagships-wave2.mjs';

export {interactive, resolveInteractive, applyFlagshipWave2, WAVE2_PROFILE, WAVE2_PROFILES};
export const FLAGSHIP_IDS = Object.freeze({
  sitcom: 'flagships-dishwasher-incident',
  documentary: 'flagships-behind-kitchen-door',
  talk: 'flagships-after-hours',
  news: 'flagships-signal-news',
  interactive: interactiveId,
  interactiveOpen: 'flagships-interactive-open',
  interactiveNana: 'flagships-interactive-nana',
  interactiveEndingGideon: 'flagships-interactive-ending-gideon',
  interactiveStingerNana: 'flagships-interactive-stinger-nana'
});
export const FLAGSHIP_ORDER = Object.freeze(Object.values(FLAGSHIP_IDS));

const starterById = new Map(starterItems.map(item => [item.id, item]));
export function starter(id, type) {
  const item = starterById.get(id);
  if (!item || item.version !== '1.0.0' || item.status !== 'published') throw new Error(`Unknown published starter item: ${id}`);
  if (type && item.type !== type) throw new Error(`Starter item ${id} is ${item.type}, expected ${type}`);
  return item;
}

// Display order is fixed across all productions so every cut shares the same cast indices.
export const COMPANY = Object.freeze([
  ['marnie', 'Marnie Bell', 'Owner & master of ceremonies', 0],
  ['milo', 'Milo Calloway', 'Server', 1],
  ['verity', 'Verity Vane', 'Signal News reporter', 2],
  ['nana', 'Nana Saffron', 'Regular guest', 3],
  ['gull', 'Gideon Gull', 'Harbor regular', 4],
  ['crumb', 'Lachlan Crumb', 'Health inspector', 5],
  ['priya', 'Priya Nair', 'Wedding planner', 0],
  ['theo', 'Theo Park', 'Dishwasher technician', 1]
]);

// Wardrobe follows the published starter character records: the two new venue
// characters reuse Marnie's and Milo's rig bases with different wardrobe setups.
export function companyActors(ids) {
  if (!Array.isArray(ids) || ids.length !== 6 || new Set(ids).size !== 6 || ids.some(id => typeof id !== 'string')) {
    throw new Error('flagships needs six distinct rig base IDs');
  }
  return COMPANY.map(([id, name, role, base]) => {
    let rig;
    if (id === 'marnie') rig = {base: ids[0], fullBody: true};
    else if (id === 'milo') rig = {base: ids[1], fullBody: true, clothing: {outfit: 'outfit_exp_apron_work_outfit_athletic'}};
    else if (id === 'verity') rig = {base: ids[2], fullBody: true};
    else if (id === 'nana') rig = {base: ids[3], fullBody: true, accessories: {neck_acc: 'beaded_wooden_necklace_neck_acc'}};
    else if (id === 'gull') rig = {base: ids[4], fullBody: true};
    else if (id === 'crumb') rig = {base: ids[5], fullBody: true};
    else if (id === 'priya') rig = {base: ids[0], fullBody: true, clothing: {outfit: 'outfit_canvas_overalls_average'}};
    else rig = {base: ids[1], fullBody: true};
    return {id, name, role, rig};
  });
}

export function flagshipStation(now = Date.now()) {
  return {
    id: 'gilded-spoon-tv', number: '82', name: 'Gilded Spoon TV', logo: 'GS',
    accent: '#f0b24a', enabled: true, start: now,
    playlist: [FLAGSHIP_IDS.sitcom, FLAGSHIP_IDS.documentary, FLAGSHIP_IDS.talk, FLAGSHIP_IDS.news, FLAGSHIP_IDS.interactive]
  };
}

const GESTURES = {
  'g-point': ['Flagship • point', 'point', 0.85, 2.0],
  'g-shrug': ['Flagship • shrug', 'shrug', 0.85, 2.0],
  'g-celebrate': ['Flagship • celebrate', 'celebrate', 0.85, 2.4],
  'g-nod': ['Flagship • nod', 'nod', 0.85, 1.6],
  'g-bow': ['Flagship • bow', 'bow', 0.8, 2.2]
};

const round3 = n => Math.round(n * 1000) / 1000;

function visibleIds(scene, at) {
  const ids = new Set();
  for (const p of scene.placements) if (position(p, at)) ids.add(p.actorId);
  for (const p of scene.props) if (position(p, at)) ids.add(p.id);
  return ids;
}

// Small director's DSL that compiles timed beats to ordinary network episode data.
export class Show {
  constructor(ids, {id, title, kind}) {
    this.id = id;
    this.title = title;
    this.kind = kind;
    this.actors = companyActors(ids);
    this.motions = [];
    this.motionIds = new Set();
    this.scenes = [];
    this.lines = [];
    this.cues = [];
    this.markers = [];
    this.pins = [];
    this.scene = null;
    this.sceneStart = 0;
    this.time = 0;
    for (const [gid, [name, gesture, intensity, duration]] of Object.entries(GESTURES)) {
      this.motion(generateMotion({id: gid, name, gesture, intensity, duration}));
    }
  }

  now() { return round3(this.time - this.sceneStart); }
  total() { return round3(this.time); }

  motion(clip) {
    const clean = normalizeMotion(clip);
    if (this.motionIds.has(clean.id)) return clean.id;
    this.motions.push(clean);
    this.motionIds.add(clean.id);
    return clean.id;
  }

  pin(itemId) {
    const item = starter(itemId);
    if (!this.pins.some(p => p.id === item.id)) this.pins.push({id: item.id, version: item.version});
    return item;
  }

  starterMotion(itemId) {
    const item = starter(itemId, 'motion');
    this.motion(item.data);
    this.pin(itemId);
    return item.id;
  }

  starterMotions(ids) {
    for (const itemId of ids) this.starterMotion(itemId);
  }

  // Pin the published character records whose rig configuration this cast reuses.
  // With non-selection rig IDs the cast still works, but no character pin is claimed.
  pinCast() {
    for (const actor of this.actors) {
      const item = starter(actor.id, 'character');
      if (item.data.name === actor.name && JSON.stringify(item.data.rig) === JSON.stringify(actor.rig)) this.pin(actor.id);
    }
  }

  cut(id, name, location, {lighting = 'day'} = {}) {
    if (this.scenes.some(s => s.id === id)) throw new Error(`Duplicate scene ${id}`);
    this.markers.push({time: round3(this.time), label: name});
    this.scene = {id, name, location, lighting, placements: [], props: []};
    this.scenes.push(this.scene);
    this.sceneStart = this.time;
    return this.scene;
  }

  cutStarter(id, starterId, {lighting, name} = {}) {
    const item = starter(starterId, 'scene');
    this.cut(id, name ?? item.data.name, item.data.location, {lighting: lighting ?? item.data.lighting});
    this.pin(starterId);
    return this.scene;
  }

  mark(label, at = this.time) {
    this.markers.push({time: round3(at), label});
  }

  place(actorId, x, opts = {}) {
    const {y = 565, scale, flip, z, rotation, start, end, path} = opts;
    if (!this.actors.some(a => a.id === actorId)) throw new Error(`Unknown actor ${actorId}`);
    if (this.scene.placements.some(p => p.actorId === actorId)) throw new Error(`${this.id}/${this.scene.id}: ${actorId} already placed`);
    const p = {actorId, x, y};
    if (scale !== undefined) p.scale = scale;
    if (flip !== undefined) p.flip = flip;
    if (z !== undefined) p.z = z;
    if (rotation !== undefined) p.rotation = rotation;
    if (start !== undefined) p.start = round3(this.sceneStart + start);
    if (end !== undefined) p.end = round3(this.sceneStart + end);
    if (path?.length) {
      p.path = path.map(([at, px, py, ps]) => ({at: round3(this.sceneStart + at), x: px, y: py, ...(ps !== undefined ? {scale: ps} : {})}));
    }
    this.scene.placements.push(p);
    return p;
  }

  // Walk in from off-stage, arriving `in` seconds after the current beat.
  enter(actorId, x, {in: arriveIn = 2.5, travel = 2.2, from, y = 565, scale, flip, z} = {}) {
    const arriveAbs = this.time + arriveIn;
    const startAbs = arriveAbs - travel;
    if (startAbs < this.time - 1e-6) throw new Error(`${this.id}/${this.scene.id}: ${actorId} would start entering before the current beat`);
    const startRel = startAbs - this.sceneStart, arriveRel = arriveAbs - this.sceneStart;
    return this.place(actorId, x, {y, scale, flip, z, start: startRel, path: [[startRel, from ?? (x > 640 ? 1425 : -145), y], [arriveRel, x, y]]});
  }

  // Walk out starting `after` seconds from the current beat.
  leave(actorId, x, {after = 0, travel = 2.2, to, y = 565, flip, scale, start, z} = {}) {
    const exitAbs = this.time + after, endAbs = exitAbs + travel;
    const exitRel = exitAbs - this.sceneStart, endRel = endAbs - this.sceneStart;
    return this.place(actorId, x, {y, flip, scale, z, start, end: endRel, path: [[exitRel, x, y], [endRel, to ?? (x > 640 ? 1425 : -145), y]]});
  }

  // Send an already placed actor off-stage from the current beat.
  exit(actorId, {after = 0, travel = 2.0, to, y} = {}) {
    const p = this.scene.placements.find(item => item.actorId === actorId);
    if (!p) throw new Error(`${this.id}/${this.scene.id}: ${actorId} is not placed`);
    const exitAbs = round3(this.time + after), endAbs = round3(exitAbs + travel);
    const lastAt = p.path?.at(-1)?.at ?? -Infinity;
    if (lastAt > exitAbs + 1e-6) throw new Error(`${this.id}/${this.scene.id}: ${actorId} exit overlaps an incoming path`);
    const here = position(p, exitAbs) ?? {x: p.x, y: y ?? p.y};
    const exitY = y ?? here.y;
    p.path = [...(p.path ?? []), {at: exitAbs, x: here.x, y: exitY}, {at: endAbs, x: to ?? (here.x > 640 ? 1425 : -145), y: exitY}];
    p.end = endAbs;
    return p;
  }

  // Seated blocking for scale 1.0 chairs: lower the hips following the sit-down clip.
  sit(actorId, x, {at = 0, baseY = 600, seatY = 637, flip, z} = {}) {
    return this.place(actorId, x, {y: baseY, flip, z, path: [[at + 0.93, x, 631], [at + 1.10, x, 641], [at + 1.31, x, seatY]]});
  }

  prop(id, kind, x, opts = {}) {
    if (!propKinds.includes(kind)) throw new Error(`Unknown prop kind ${kind}`);
    if (this.scene.props.some(p => p.id === id) || this.actors.some(a => a.id === id)) throw new Error(`${this.id}/${this.scene.id}: duplicate prop id ${id}`);
    const {y = 600, scale, z, color, label, start, end, path, ownerId, flip, rotation} = opts;
    const p = {id, kind, x, y};
    if (scale !== undefined) p.scale = scale;
    if (z !== undefined) p.z = z;
    else if (ownerId) p.z = 720;
    if (color !== undefined) p.color = color;
    if (label !== undefined) p.label = label;
    if (ownerId !== undefined) { if (!this.actors.some(a => a.id === ownerId)) throw new Error(`Unknown prop owner ${ownerId}`); p.ownerId = ownerId; }
    if (flip !== undefined) p.flip = flip;
    if (rotation !== undefined) p.rotation = rotation;
    if (start !== undefined) p.start = round3(this.sceneStart + start);
    if (end !== undefined) p.end = round3(this.sceneStart + end);
    if (path?.length) p.path = path.map(([at, px, py, ps]) => ({at: round3(this.sceneStart + at), x: px, y: py, ...(ps !== undefined ? {scale: ps} : {})}));
    this.scene.props.push(p);
    return p;
  }

  // Copy a published starter prop design, place it freely and pin the source version.
  starterProp(id, starterId, x, opts = {}) {
    const item = starter(starterId, 'prop'), data = item.data;
    const {y = data.y, scale = data.scale, z = data.z, color = data.color, label = data.label, start, end, path, ownerId, flip, rotation} = opts;
    const p = this.prop(id, data.kind, x, {y, scale, z, color, label, start, end, path, ownerId, flip, rotation});
    this.pin(starterId);
    return p;
  }

  // Seated gesture clips keep the folded-leg pose of sit-down while the torso
  // and hands act. The stock starter seated clips do not bend the knees.
  seatedClips() {
    if (this.motionIds.has('seated-rest')) return;
    const R = [87, -170], L = [-24, -170];
    const clip = (id, name, duration, loop, keys) => this.motion(normalizeMotion({id, name, duration, loop,
      keys: keys.map(([at, head_angle, right_wrist, left_wrist]) => ({at, head_angle, right_wrist, left_wrist, right_ankle: R, left_ankle: L}))}));
    clip('seated-rest', 'Flagship • seated rest', 3.2, true, [
      [0, 0, [-129, -39], [138, -36]], [.3, 2, [-127, -40], [136, -38]], [.55, -2, [-130, -41], [139, -38]], [.8, 1, [-128, -40], [137, -37]], [1, 0, [-129, -39], [138, -36]]
    ]);
    clip('seated-explain', 'Flagship • seated explain', 2.6, true, [
      [0, 0, [-129, -39], [138, -36]], [.18, -6, [-60, -150], [128, -36]], [.36, 5, [30, -230], [132, -38]], [.55, 0, [-30, -160], [134, -37]], [.74, -4, [20, -210], [132, -38]], [.9, 2, [-80, -110], [135, -37]], [1, 0, [-129, -39], [138, -36]]
    ]);
    clip('seated-laugh', 'Flagship • seated laugh', 1.9, false, [
      [0, 4, [-120, -45], [128, -40]], [.2, -16, [-60, -120], [70, -110]], [.38, -8, [-50, -100], [60, -100]], [.56, -18, [-60, -118], [72, -112]], [.74, -6, [-40, -80], [50, -85]], [1, 2, [-110, -45], [120, -40]]
    ]);
    clip('seated-wave', 'Flagship • seated wave', 2.0, false, [
      [0, 0, [-129, -39], [138, -36]], [.15, 4, [-90, -200], [132, -36]], [.3, 2, [-60, -290], [132, -36]], [.45, 5, [-150, -285], [132, -36]], [.6, 1, [-55, -290], [132, -36]], [.75, 4, [-150, -285], [132, -36]], [.9, 0, [-100, -170], [134, -36]], [1, 0, [-129, -39], [138, -36]]
    ]);
  }

  // Graphics cue whose start time is `offset` seconds from the current beat.
  cue(type, offset, duration, title, detail, extra = {}) {
    const start = round3(this.time + offset);
    if (offset < 0) throw new Error(`Cue ${title}: negative offset`);
    if ((type === 'chart' && !Number.isInteger(extra.percent)) || (type === 'weather' && !Number.isInteger(extra.celsius))) {
      throw new Error(`Cue ${title}: missing metric`);
    }
    if ((type === 'scoreboard' && (!Number.isInteger(extra.scoreA) || !Number.isInteger(extra.scoreB)))) throw new Error(`Cue ${title}: missing scores`);
    const titleMax = type === 'scoreboard' ? 12 : 48;
    const detailMax = type === 'scoreboard' ? 12 : type === 'ticker' ? 240 : 80;
    if (typeof title !== 'string' || !title.trim() || title.length > titleMax) throw new Error(`Cue title must be 1–${titleMax} characters: ${title}`);
    const cleanDetail = detail ?? '';
    if (typeof cleanDetail !== 'string' || cleanDetail.length > detailMax) throw new Error(`Cue detail must be 0–${detailMax} characters: ${cleanDetail}`);
    const cue = {type, start, duration, title, detail: cleanDetail, ...extra};
    this.cues.push(cue);
    return cue;
  }

  #targets(text, targetTime, duration, focus, performances, actorId) {
    for (const [who, clip] of Object.entries(performances ?? {})) {
      if (!stockClips.includes(clip) && !this.motionIds.has(clip)) throw new Error(`${this.id}: unknown animation "${clip}" for ${who} in "${String(text).slice(0, 40)}"`);
    }
    const need = new Set([...(focus ?? []), ...Object.keys(performances ?? {})]);
    if (actorId) need.add(actorId);
    for (const at of [targetTime, targetTime + duration - 0.01]) {
      const vis = visibleIds(this.scene, at);
      for (const id of need) {
        if (!vis.has(id)) throw new Error(`${this.id}/${this.scene.id} @${at.toFixed(2)}s: target "${id}" is not on stage for "${String(text).slice(0, 42)}"`);
      }
    }
  }

  talk(actorId, text, opts = {}) {
    const {motion, others = {}, focus, zoom, shot, hold = 0, dur, acting, rate = 12.8} = opts;
    if (!this.actors.some(a => a.id === actorId)) throw new Error(`Unknown speaker ${actorId}`);
    const trimmed = text.trim();
    const duration = dur ?? Math.max(2, Math.ceil((trimmed.length / rate + 0.2 + hold) * 2) / 2);
    if (duration < 1 || duration > 30) throw new Error(`Bad duration ${duration} for "${trimmed.slice(0, 30)}"`);
    const focusList = focus === null ? null : (Array.isArray(focus) ? [...focus] : [focus ?? actorId]);
    const performances = {...others};
    if (motion) performances[actorId] = motion;
    const line = {duration, actorId, text: trimmed, sceneId: this.scene.id,
      ...(Object.keys(performances).length ? {performances} : {}),
      ...(acting ? {acting} : {})};
    if (focusList === null) {
      line.shot = shot ?? 'wide';
      if (zoom !== undefined) line.zoom = zoom;
    } else {
      line.shot = shot ?? 'auto';
      line.focus = focusList;
      const fallback = focusList.length === 1 ? 1.55 : focusList.length === 2 ? 1.42 : 1.26;
      line.zoom = zoom ?? fallback;
    }
    this.#targets(trimmed, this.time, duration, line.focus, performances, actorId);
    this.lines.push(line);
    this.time = round3(this.time + duration);
    return this.lines.length - 1;
  }

  act(duration, note = '', opts = {}) {
    const {focus = null, zoom, perf = {}, shot} = opts;
    if (!(duration >= 1 && duration <= 30)) throw new Error(`Bad silent duration ${duration}`);
    const focusList = focus === null ? null : (Array.isArray(focus) ? [...focus] : [focus]);
    const line = {duration, actorId: null, text: note ?? '', silent: true, sceneId: this.scene.id,
      ...(Object.keys(perf).length ? {performances: {...perf}} : {})};
    if (focusList === null) {
      line.shot = shot ?? 'wide';
      if (zoom !== undefined) line.zoom = zoom;
    } else {
      line.shot = shot ?? 'auto';
      line.focus = focusList;
      line.zoom = zoom ?? (focusList.length === 1 ? 1.55 : focusList.length === 2 ? 1.42 : 1.26);
    }
    this.#targets(note, this.time, duration, line.focus, line.performances, null);
    this.lines.push(line);
    this.time = round3(this.time + duration);
    return this.lines.length - 1;
  }

  // Advance the scene clock to an exact aligned time with a silent visual beat.
  padTo(absolute, note, opts = {}) {
    const remaining = round3(absolute - this.time);
    if (remaining <= 0.0005) return null;
    if (remaining < 1) throw new Error(`${this.id}: padTo(${absolute}) leaves only ${remaining}s (minimum line is 1s)`);
    return this.act(remaining, note, opts);
  }

  // Library retrieval through the same pure transformation the apply endpoint uses.
  retrieve(lineIndex, itemId, options = {}) {
    const item = starter(itemId);
    const draft = {stage: {version: 1, actors: this.actors, scenes: this.scenes}, lines: this.lines, motions: this.motions, resources: this.pins};
    const out = applyItem(item, draft, {lineIndex, ...options});
    this.lines = out.lines;
    this.motions = out.motions;
    this.pins = out.resources;
    this.actors = out.stage.actors;
    this.scenes = out.stage.scenes;
    this.scene = this.scenes.find(s => s.id === this.scene.id);
    for (const clip of this.motions) this.motionIds.add(clip.id);
    return lineIndex;
  }

  finish() {
    const total = this.total();
    for (const c of this.cues) if (round3(c.start + c.duration) > total + 0.002) throw new Error(`${this.id}: cue "${c.title}" ends at ${c.start + c.duration} after episode end ${total}`);
    for (const m of this.markers) if (m.time > total + 0.002) throw new Error(`${this.id}: marker "${m.label}" outside episode`);
    for (const c of this.cues) if (!(c.duration >= 0.1)) throw new Error(`${this.id}: bad cue duration`);
    return {
      id: this.id, title: this.title, kind: this.kind, editorial: {mode: 'fiction'},
      motions: this.motions, cues: this.cues, markers: [...this.markers].sort((a, b) => a.time - b.time),
      stage: {version: 1, actors: this.actors, scenes: this.scenes},
      ...(this.pins.length ? {resources: this.pins} : {}),
      lines: this.lines
    };
  }
}

// ----- Production A: The Dishwasher Incident (sitcom) -----
function dishwasherIncident(ids) {
  const S = new Show(ids, {id: FLAGSHIP_IDS.sitcom, title: 'The Dishwasher Incident', kind: 'comedy'});
  S.starterMotions(['take-floor', 'hand-on-heart', 'calm-room', 'not-me', 'skeptic', 'sneak', 'startle-guard',
    'face-palm', 'missed-sneeze', 'banana-save', 'pocket-groove', 'double-take', 'slow-burn', 'tip-hat',
    'heavy-parcel', 'hug-open', 'hug-pat', 'big-relief', 'shared-laugh', 'pass-baton', 'offer-seat',
    'bow-flourish', 'handshake-offer', 'handshake-shake', 'slow-clap']);
  const sudsshake = S.motion(normalizeMotion({id: 'suds-shake', name: 'Flagship • shake off the suds', duration: 1.4, loop: true,
    keys: [
      [0, -4, [80, -180], [-80, -180]],
      [.14, 5, [190, -360], [-150, -180]],
      [.28, -5, [120, -200], [-60, -200]],
      [.42, 6, [60, -180], [-190, -360]],
      [.56, -5, [150, -210], [-120, -200]],
      [.70, 4, [170, -340], [-170, -300]],
      [.86, -3, [90, -190], [-90, -190]],
      [1, -4, [80, -180], [-80, -180]]
    ].map(([at, head_angle, right_wrist, left_wrist]) => ({at, head_angle, right_wrist, left_wrist}))}));
  const cartonCatch = S.motion(normalizeMotion({id: 'carton-catch', name: 'Flagship • scoop and catch', duration: 2, loop: false,
    keys: [
      [0, 8, [-40, -60], [40, -60]],
      [.22, 16, [-150, -40], [150, -40]],
      [.36, 18, [-20, -70], [20, -70]],
      [.56, -8, [92, -330], [-92, -330]],
      [.74, -4, [100, -300], [-100, -300]],
      [.9, 2, [96, -280], [-96, -280]],
      [1, 0, [90, -250], [-90, -250]]
    ].map(([at, head_angle, right_wrist, left_wrist]) => ({at, head_angle, right_wrist, left_wrist}))}));

  // --- Cold open: The Gilded Spoon banquet hall, dusk ---
  S.cutStarter('cold', 'gilded-banquet', {lighting: 'dusk'});
  S.markers.push({time: 0, label: 'Cold open • The Gilded Spoon banquet hall'});
  S.enter('verity', 1165, {in: 24.6, travel: 2.2, from: 1425});
  S.place('nana', 190, {y: 560});
  S.place('priya', 420, {y: 560});
  S.place('theo', 850, {y: 560});
  S.place('marnie', 1010, {y: 560});
  S.place('crumb', 95, {y: 700, scale: 0.82});
  S.place('milo', 320, {y: 700, scale: 0.82});
  S.place('gull', 1085, {y: 700, scale: 0.82});
  S.starterProp('table', 'round-table', 630, {y: 606, scale: 0.82, z: 640});
  S.starterProp('cake', 'wedding-cake', 630, {y: 479, scale: 0.95, z: 660});
  S.starterProp('bouquet', 'flower-bouquet', 790, {y: 612, scale: 0.8, z: 618});
  S.starterProp('balloons', 'balloon-bundle', 1225, {y: 598, scale: 0.85, z: 530});
  S.talk('marnie', "Welcome to the Gilded Spoon: the Dizzy Clam, but with chandeliers!", {motion: 'g-celebrate', focus: null, zoom: 1.02, others: {priya: 'idle', nana: 'idle', gull: 'idle', crumb: 'idle', theo: 'idle'}});
  S.talk('nana', "Very fancy. Where do I sit?", {motion: 'take-floor'});
  S.talk('marnie', "Anywhere except the cake table, Nana.", {motion: 'g-point'});
  S.talk('gull', "I'm queuing anyway. I'm second.", {motion: 'hand-on-heart', zoom: 1.32});
  S.talk('crumb', "Before the vows, I need one clean walk-through.", {motion: 'take-floor', zoom: 1.32});
  S.talk('priya', "Inspector, I planned for everything. Plates counted. Cake iced.", {motion: 'calm-room'});
  S.act(2.0, "A low hum rolls under the floor. Everyone looks down.", {focus: null, perf: {priya: 'skeptic', nana: 'not-me', gull: 'skeptic'}});
  S.talk('milo', "Is the floor supposed to be humming?", {motion: 'skeptic', zoom: 1.32});
  S.talk('priya', "No. It is absolutely not.", {motion: 'skeptic'});
  S.talk('verity', "Verity Vane, Signal News. I'm here for the cake and whatever just hummed.", {motion: 'g-point'});
  S.talk('marnie', "Nothing hummed. Smile for the nice reporter.", {motion: 'wave'});
  S.cue('bumper', 0, 4.0, 'THE DISHWASHER INCIDENT', 'The Gilded Spoon • A fictional Lantern Bay sitcom');
  S.act(4.0, "Title card over the chandeliers.", {focus: null});

  // --- Scene 2: Kitchen rules ---
  S.cutStarter('rules', 'gilded-kitchen', {lighting: 'day'});
  S.markers.push({time: S.sceneStart, label: 'Kitchen • Rule one'});
  S.enter('marnie', 305, {in: 2.6, travel: 2.2, from: -145});
  S.place('theo', 510);
  S.place('priya', 650);
  S.place('milo', 820);
  S.starterProp('fridge', 'fridge', 96, {y: 612, scale: 1.0});
  S.starterProp('marguerite', 'dishwasher', 1128, {y: 616, scale: 1.06, label: 'MARGUERITE'});
  S.starterProp('prep', 'pickup-counter', 650, {y: 624, scale: 0.88});
  S.starterProp('milk', 'milk-carton', 728, {y: 471, scale: 0.82, z: 660});
  S.talk('priya', "Dinner at seven, toast at eight, cake at nine. Nobody breathes off schedule.", {motion: 'calm-room', focus: null, zoom: 1.0, others: {theo: 'idle', milo: 'idle'}});
  S.talk('theo', "She's polished. I rewired her rinse cycle myself.", {motion: 'hand-on-heart', others: {priya: 'skeptic'}});
  S.talk('marnie', "Rule one: that machine stays off until the cake is served.", {motion: 'g-point', focus: ['marnie', 'marguerite'], zoom: 1.42, others: {theo: 'skeptic', priya: 'idle'}});
  S.talk('milo', "Then how do we wash two hundred glasses?", {motion: 'skeptic', others: {priya: 'calm-room'}});
  S.talk('marnie', "By hand, like our ancestors.", {motion: 'g-shrug', others: {theo: 'not-me', milo: 'skeptic'}});
  S.talk('milo', "And hands off this milk. It's for my chowder.", {motion: 'g-point', focus: ['milo', 'milk'], zoom: 1.42, others: {priya: 'g-nod'}});
  S.talk('priya', "Nobody touches the carton. Nobody touches the machine.", {motion: 'calm-room', others: {milo: 'idle', theo: 'skeptic'}});
  S.talk('theo', "She could rinse a hundred glasses in four minutes.", {motion: 'g-celebrate', others: {priya: 'skeptic'}});
  S.enter('crumb', 945, {in: 3.2, travel: 2.2, from: 1425});
  S.talk('marnie', "And flood the hall in five. I've seen your four minutes.", {motion: 'skeptic', others: {theo: 'not-me', milo: 'skeptic'}});
  S.talk('crumb', "Good evening. I'm here for the pre-service inspection.", {motion: 'take-floor', others: {marnie: 'idle'}});
  S.talk('marnie', "Inspector Crumb! What a surprise.", {motion: 'wave', focus: ['marnie', 'crumb'], zoom: 1.42, others: {crumb: 'idle'}});
  S.talk('crumb', "No suds, no leaks, no surprises. Then I sign the license.", {motion: 'g-point', others: {marnie: 'g-nod', theo: 'skeptic'}});
  S.talk('marnie', "Then Marguerite stays off until nine. Agreed?", {motion: 'g-point', others: {theo: 'g-nod', crumb: 'skeptic', priya: 'idle'}});
  S.act(2.0, "Theo glances at Marguerite. Priya points two fingers at her own eyes, then at Theo.", {focus: null, perf: {theo: 'not-me', priya: 'g-point', milo: 'idle'}});

  // --- Scene 3: Extra bubbles ---
  S.cut('start', 'Kitchen • Extra bubbles', 'kitchen', {lighting: 'day'});
  S.place('priya', 290);
  S.place('milo', 520);
  S.enter('nana', 760, {in: 7.4, travel: 2.2, from: -145});
  S.place('theo', 945);
  S.starterProp('fridge2', 'fridge', 96, {y: 612, scale: 1.0});
  S.starterProp('marguerite2', 'dishwasher', 1128, {y: 616, scale: 1.06, label: 'MARGUERITE'});
  S.starterProp('milk2', 'milk-carton', 548, {y: 346, scale: 0.76, z: 705, start: 0, end: 28,
    path: [[0, 548, 346], [24.5, 548, 346], [27.2, 1124, 528]]});
  S.talk('milo', "Has anyone seen the milk?", {motion: 'skeptic'});
  S.talk('theo', "Not my department. I'm on glassware.", {motion: 'not-me', focus: ['theo', 'marguerite2'], zoom: 1.42});
  S.talk('nana', "Hello, kitchen! I brought my own soap.", {motion: 'wave'});
  S.talk('milo', "Nana, guests can't be back here.", {motion: 'g-point', focus: ['milo', 'nana'], zoom: 1.42});
  S.talk('nana', "I'm not a guest, dear. I'm a regular.", {motion: 'hand-on-heart'});
  S.talk('priya', "Nana, what is in that bottle?", {motion: 'skeptic'});
  S.talk('nana', "Extra Bubbles! And this lonely milk carton.", {motion: 'g-shrug', focus: ['nana', 'milk2'], zoom: 1.4});
  S.talk('priya', "That's dish soap! Put it down!", {motion: 'g-point'});
  S.act(3.0, "Nana slides the soap and the carton into Marguerite. Theo reaches for Start.", {focus: ['nana', 'marguerite2'], zoom: 1.36, perf: {nana: 'sneak', theo: 'idle'}});
  S.talk('nana', "All tidy.", {motion: 'g-bow'});
  S.act(2.0, "Theo presses Start. Marguerite's lamps blink green.", {focus: ['theo', 'marguerite2'], zoom: 1.42, perf: {theo: 'g-point'}});
  S.talk('theo', "Listen to that hum. Craftsmanship.", {motion: 'hand-on-heart', focus: ['theo', 'marguerite2'], zoom: 1.42});
  S.talk('milo', "Why is the floor bubbling?", {motion: 'skeptic'});
  S.talk('nana', "It's working!", {motion: 'g-celebrate'});
  S.talk('priya', "Nana, what went into that machine?", {motion: 'take-floor'});
  S.talk('nana', "Milk and soap. For shine.", {motion: 'hand-on-heart'});
  S.talk('theo', "She's fine! She's just expressing herself!", {motion: 'take-floor'});
  S.act(2.5, "A deep rumble. The pass door bulges. Everyone freezes.", {focus: null, perf: {theo: 'startle-guard', priya: 'face-palm', nana: 'missed-sneeze', milo: 'sneak'}});
  S.talk('priya', "Everyone to the banquet. Protect the cake!", {motion: 'g-point'});
  S.exit('priya', {after: 0.55, travel: 2.0, to: -145});
  S.exit('nana', {after: 0.55, travel: 2.0, to: -145});
  S.exit('milo', {after: 0.55, travel: 2.0, to: 1425});
  S.exit('theo', {after: 0.55, travel: 2.0, to: 1425});
  S.act(2.4, "They run for the banquet door.", {focus: null, perf: {priya: 'sneak', nana: 'sneak', milo: 'sneak', theo: 'sneak'}});

  // --- Scene 4: Showtime in the banquet hall ---
  S.cut('showtime', 'Banquet hall • Showtime', 'banquet', {lighting: 'dusk'});
  S.place('crumb', 110, {y: 558});
  S.place('priya', 285, {y: 558});
  S.place('gull', 800, {y: 558});
  S.place('theo', 920, {y: 558});
  S.place('marnie', 1040, {y: 558});
  S.place('milo', 1155, {y: 558, scale: 0.95});
  S.enter('nana', 92, {in: 11.5, travel: 2.0, y: 700, scale: 0.8, from: -110});
  S.enter('verity', 1190, {in: 4.6, travel: 2.0, y: 700, scale: 0.8, from: 1390});
  S.starterProp('table4', 'pickup-counter', 560, {y: 632, scale: 0.95, z: 642});
  S.starterProp('cake4', 'wedding-cake', 560, {y: 470, scale: 1.0, z: 660});
  S.starterProp('clip4', 'inspection-clipboard', 84, {y: -112, scale: 0.72, ownerId: 'crumb'});
  S.starterProp('tray4', 'serving-tray', 36, {y: -205, scale: 0.78, ownerId: 'milo'});
  S.starterProp('balloons4', 'balloon-bundle', 1235, {y: 590, scale: 0.85, z: 520});
  S.starterProp('bouquet4', 'flower-bouquet', 35, {y: 612, scale: 0.78, z: 530});
  S.talk('marnie', "Friends, family, Inspector Crumb: welcome to the Gilded Spoon.", {motion: 'wave', focus: null, zoom: 1.02, others: {priya: 'idle', theo: 'idle', crumb: 'idle', gull: 'idle', milo: 'idle'}});
  S.talk('verity', "Verity Vane, Signal News. Three tiers tall and ready for its close-up.", {motion: 'g-point', zoom: 1.32, others: {marnie: 'idle', priya: 'idle'}});
  S.talk('theo', "And my dishwasher is ready to make history.", {motion: 'hand-on-heart', others: {priya: 'skeptic', marnie: 'idle'}});
  S.talk('marnie', "Theo, we agreed. No machine talk before the toast.", {motion: 'skeptic', others: {theo: 'not-me'}});
  S.act(3.0, "The kitchen door rattles. A thin line of foam slips under it.", {focus: null, zoom: 1.02, perf: {priya: 'skeptic', milo: 'skeptic', crumb: 'not-me', gull: 'skeptic'}});
  S.talk('nana', "I may have given the big steel cabinet a snack.", {motion: 'not-me', focus: ['nana', 'priya'], zoom: 1.36});
  S.talk('nana', "Milk. And a bottle that promised extra bubbles.", {motion: 'hand-on-heart', zoom: 1.3});
  S.talk('priya', "Theo. Tell me you did not press Start.", {motion: 'slow-burn'});
  S.talk('theo', "I pressed Start.", {motion: 'not-me'});
  S.act(3.5, "The kitchen door bursts open. Suds roll over the dance floor.", {focus: null, zoom: 1.02,
    perf: {theo: 'double-take', priya: 'startle-guard', gull: 'banana-save', milo: sudsshake, crumb: 'face-palm', nana: 'pocket-groove', marnie: sudsshake, verity: 'missed-sneeze'}});
  S.talk('gull', "I was in line for cake. Am I still second?", {motion: 'take-floor', others: {nana: 'skeptic', crumb: 'slow-burn'}});
  S.talk('crumb', "There is foam in my inspection shoes.", {motion: 'slow-burn', others: {marnie: 'g-shrug', priya: 'skeptic'}});
  S.talk('verity', "Live from Pier 9: suds crash the wedding.", {motion: 'g-point', zoom: 1.32, others: {gull: 'startle-guard', milo: sudsshake}});
  S.talk('priya', "Nine years of planning, Theo. Nine years.", {motion: 'slow-burn', others: {theo: 'not-me', marnie: 'face-palm'}});
  S.talk('marnie', "We'll fix this, right after a word from our sponsor.", {motion: 'g-shrug', focus: null, zoom: 1.02, others: {crumb: 'slow-clap', nana: 'wave'}});

  // --- Scene 5: Fictional commercial (Gilded Spoon Catering) ---
  S.cut('spot', 'Commercial • Gilded Spoon Catering', 'park', {lighting: 'day'});
  S.place('gull', 990, {y: 600});
  S.place('priya', 300, {y: 600});
  S.place('milo', 640, {y: 600});
  S.place('nana', 130, {y: 612});
  S.starterProp('bench5', 'park-bench', 130, {y: 612, scale: 0.8, z: 520});
  S.starterProp('tray5', 'serving-tray', 6, {y: -156, scale: 0.82, ownerId: 'milo'});
  S.starterProp('bouquet5', 'flower-bouquet', 395, {y: 610, scale: 0.85});
  S.prop('box5', 'box', 880, {y: 606, scale: 1.0, color: '#d78a42', label: 'SPOON', z: 610});
  S.cue('bumper', 0.2, 4.5, 'GILDED SPOON CATERING', 'A fictional commercial • Paid partner');
  S.act(1.2, "Park bench. Sunshine. A tray held like a trophy.", {focus: null, perf: {milo: 'g-celebrate', priya: 'wave', gull: 'idle', nana: 'idle'}});
  S.talk('milo', "Did your kitchen flood before the cake?", {motion: 'take-floor'});
  S.talk('nana', "Mine did. Twice.", {motion: 'g-nod'});
  S.talk('priya', "Call Gilded Spoon Catering. We bring the banquet to you.", {motion: 'g-point', focus: ['priya', 'milo'], zoom: 1.36});
  S.talk('gull', "I ordered seconds before I finished firsts.", {motion: 'tip-hat'});
  S.talk('nana', "Ask for the corner piece.", {motion: 'wave'});
  S.talk('milo', "Gilded Spoon Catering. When the kitchen floods, we bring the party.", {motion: 'g-celebrate', focus: ['milo', 'priya'], zoom: 1.34});
  S.cue('explainer', 0.1, 2.9, 'GILDED SPOON CATERING', 'A fictional commercial. Side effects may include seconds.');
  S.act(3.0, "Pack shot: tray, bouquet and a very smug bench.", {focus: null, zoom: 1.02});

  // --- Scene 6: The fix in the kitchen ---
  S.cut('fix', 'Kitchen • The fix', 'kitchen', {lighting: 'day'});
  S.place('priya', 245, {y: 565, flip: true});
  S.place('nana', 395, {y: 565});
  S.place('marnie', 545, {y: 565});
  S.place('crumb', 700, {y: 565, flip: true});
  S.place('milo', 845, {y: 565});
  S.place('theo', 985, {y: 565});
  S.starterProp('bessie6', 'old-bessie', 100, {y: 612, scale: 0.82, z: 610});
  S.starterProp('marguerite6', 'dishwasher', 1148, {y: 616, scale: 1.06, label: 'MARGUERITE'});
  S.starterProp('clip6', 'inspection-clipboard', 62, {y: -116, scale: 0.7, ownerId: 'crumb'});
  S.talk('theo', "Nobody panic. I'm opening the door.", {motion: 'take-floor', focus: ['theo', 'marguerite6'], zoom: 1.42});
  S.talk('priya', "Theo, do not open that door.", {motion: 'g-point'});
  const doorBeat = S.now();
  S.starterProp('milk6', 'milk-carton', 1142, {y: 532, scale: 0.8, z: 718, start: doorBeat, path: [[doorBeat, 1142, 532], [doorBeat + 1.3, 812, 440]]});
  S.act(3.5, "Theo opens Marguerite. Suds soak him; the milk carton rockets out.", {focus: null, zoom: 1.02,
    perf: {theo: 'startle-guard', milo: cartonCatch, nana: 'startle-guard', priya: 'face-palm', crumb: 'slow-burn', marnie: 'skeptic'}});
  S.talk('milo', "I got the milk! It's warm and foaming.", {motion: 'heavy-parcel'});
  S.talk('crumb', "Mr. Park, your machine has flooded a licensed hall.", {motion: 'slow-burn', others: {marnie: 'skeptic', nana: 'hand-on-heart'}});
  S.talk('priya', "I planned every plate, every flower, every minute.", {motion: 'hand-on-heart', zoom: 1.6, others: {nana: 'hand-on-heart', marnie: 'big-relief'}});
  S.talk('priya', "I did not plan for a dishwasher with feelings.", {motion: 'calm-room', zoom: 1.6, others: {theo: 'skeptic', crumb: 'hand-on-heart'}});
  S.talk('nana', "Oh, honey. I planned the bubbles.", {motion: 'hug-open', focus: ['nana', 'priya'], zoom: 1.42, others: {priya: 'hug-pat'}});
  S.act(1.5, "Nana pats Priya's arm while the suds settle.", {focus: null, zoom: 1.0, perf: {marnie: 'big-relief', crumb: 'hand-on-heart', milo: 'skeptic', theo: 'slow-burn'}});
  S.talk('marnie', "Here's the plan: we move the party to the street.", {motion: 'take-floor', focus: null, zoom: 1.0});
  S.talk('marnie', "You license the kitchen. Marguerite stays unplugged.", {motion: 'g-point', others: {crumb: 'skeptic', theo: 'sneak'}});
  S.talk('crumb', "Provisional. One night. And she gets a warning label.", {motion: 'take-floor', focus: ['crumb', 'marnie'], zoom: 1.42, others: {marnie: 'g-nod', theo: 'skeptic'}});
  S.talk('marnie', "Deal. Shake on it?", {motion: 'handshake-offer', focus: ['marnie', 'crumb'], zoom: 1.42, others: {crumb: 'handshake-shake'}, hold: 0.4});
  S.act(1.2, "The handshake holds over the suds.", {focus: null, zoom: 1.0, perf: {nana: 'g-celebrate', priya: 'wave', milo: 'g-nod', theo: 'sneak'}});
  S.talk('marnie', "Grab the cake and the milk. We're moving!", {motion: 'g-celebrate', focus: null, zoom: 1.0, others: {nana: 'g-celebrate', priya: 'wave', milo: 'heavy-parcel', crumb: 'take-floor', theo: 'sneak'}});
  S.exit('priya', {after: 0.55, travel: 2.0, to: -145});
  S.exit('nana', {after: 0.6, travel: 2.0, to: -145});
  S.exit('marnie', {after: 0.65, travel: 2.0, to: -145});
  S.exit('milo', {after: 0.55, travel: 2.0, to: 1425});
  S.exit('crumb', {after: 0.6, travel: 2.0, to: 1425});
  S.exit('theo', {after: 0.65, travel: 2.0, to: 1425});
  S.act(2.4, "The crew rolls trays, pot, cake and carton toward the street.", {focus: null, zoom: 1.0, perf: {milo: 'heavy-parcel', nana: 'heavy-parcel', priya: 'offer-seat', theo: 'sneak', marnie: 'g-point', crumb: 'slow-clap'}});

  // --- Scene 7: Street party on Pier 9 ---
  S.cut('street', 'Street party • Pier 9', 'street', {lighting: 'dusk'});
  S.place('marnie', 330, {y: 556});
  S.place('milo', 505, {y: 556});
  S.place('nana', 715, {y: 556, flip: true});
  S.place('gull', 900, {y: 556});
  S.place('verity', 1055, {y: 556, scale: 0.95});
  S.place('theo', 1190, {y: 556, scale: 0.93});
  S.place('priya', 45, {y: 672, scale: 0.8});
  S.place('crumb', 1235, {y: 672, scale: 0.8, flip: true});
  S.starterProp('buffet7', 'pickup-counter', 150, {y: 634, scale: 0.72, z: 640});
  S.starterProp('cake7', 'wedding-cake', 150, {y: 511, scale: 0.72, z: 660});
  S.starterProp('bowl7', 'serving-bowl', 245, {y: 511, scale: 0.58, z: 662});
  S.starterProp('ladle7', 'silver-ladle', 280, {y: 511, scale: 0.5, z: 668});
  S.starterProp('balloons7', 'balloon-bundle', 1215, {y: 575, scale: 0.75, z: 515});
  S.starterProp('clip7', 'inspection-clipboard', 62, {y: -130, scale: 0.68, ownerId: 'crumb'});
  S.starterProp('cup7', 'house-cup', 610, {y: 438, scale: 0.95, z: 700});
  S.cue('location', 0.3, 4.4, 'PIER 9', 'Street party outside the Dizzy Clam & The Gilded Spoon');
  S.talk('verity', "Signal News, live on Pier 9, where the Gilded Spoon has moved outdoors.", {motion: 'g-point', zoom: 1.45});
  S.talk('marnie', "Welcome to the street party! Chowder, cake, and no dishwashers.", {motion: 'pass-baton', zoom: 1.5});
  S.talk('gull', "I've been queuing since the flood. I'm finally first.", {motion: 'g-celebrate'});
  S.talk('nana', "You're second, dear. I came through the kitchen.", {motion: 'sneak', focus: ['nana', 'gull'], zoom: 1.45});
  S.talk('gull', "That's not queueing. That's cheating.", {motion: 'skeptic'});
  const passIndex = S.talk('milo', "Nana, your chowder. Careful, it's hot.", {motion: 'idle', focus: null, zoom: 1.0, dur: 4.0});
  S.talk('nana', "Hot, golden, and handed over with care.", {motion: 'g-nod', zoom: 1.5});
  S.talk('theo', "To Priya. Best wedding I've ever flooded.", {motion: 'g-celebrate', focus: ['theo', 'verity'], zoom: 1.4, others: {priya: 'wave'}});
  S.talk('priya', "To Theo. Next year, we hire a food truck.", {motion: 'hand-on-heart', focus: null, zoom: 1.02});
  S.act(3.0, "Cups rise. The street cheers. Even Crumb smiles.", {focus: null, zoom: 1.0,
    perf: {marnie: 'g-celebrate', milo: 'g-celebrate', nana: 'g-celebrate', gull: 'tip-hat', priya: 'bow-flourish', theo: 'shared-laugh', verity: 'wave', crumb: 'slow-clap'}});
  S.talk('crumb', "For the record: the cake was handled in a licensed kitchen.", {motion: 'take-floor', focus: null, zoom: 1.06});
  S.talk('marnie', "So we're legal?", {motion: 'skeptic'});
  S.talk('crumb', "Provisionally. Label that dishwasher by morning.", {motion: 'g-point', focus: null, zoom: 1.06});
  S.talk('marnie', "Already on it.", {motion: 'g-nod'});

  // --- Scene 8: Tag, consequence, audience prompt and credits ---
  S.cut('tag', 'Tag • New rules at the Gilded Spoon', 'kitchen', {lighting: 'day'});
  S.place('nana', 150);
  S.place('milo', 310);
  S.place('priya', 470);
  S.place('theo', 630);
  S.place('crumb', 790, {flip: true});
  S.place('marnie', 950);
  S.starterProp('fridge8', 'fridge', 62, {y: 612, scale: 0.94, z: 608});
  S.starterProp('marguerite8', 'dishwasher', 1148, {y: 616, scale: 1.06, label: 'NO SOAP'});
  S.starterProp('clip8', 'inspection-clipboard', 62, {y: -116, scale: 0.7, ownerId: 'crumb'});
  S.act(2.5, "Marnie sticks a fresh label on Marguerite. It reads: NO SOAP.", {focus: ['marguerite8', 'marnie'], zoom: 1.5, perf: {marnie: 'g-point'}});
  S.talk('crumb', "Provisional license granted, with one condition.", {motion: 'take-floor'});
  S.talk('crumb', "Nobody starts Marguerite before cake.", {motion: 'g-point'});
  S.talk('nana', "And no milk where the soap lives.", {motion: 'hand-on-heart'});
  S.talk('marnie', "Same kitchen. New rules.", {motion: 'g-celebrate'});
  S.cue('explainer', 0.1, 4.8, 'WHAT SHOULD AIR NEXT?', 'The suds files, or the story behind the kitchen door? Vote on Watch.');
  S.act(5.0, "Audience decision prompt over the whole kitchen crew.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-celebrate', milo: 'g-celebrate', nana: 'wave', priya: 'wave', theo: 'hand-on-heart', crumb: 'slow-clap'}});
  S.cue('credits', 0.1, 3.8, 'THE DISHWASHER INCIDENT', 'Marnie Bell • Milo Calloway • Priya Nair • Theo Park');
  S.act(4.0, "Kitchen company.", {focus: null, zoom: 1.0, perf: {marnie: 'wave', milo: 'wave', priya: 'bow-flourish', theo: 'g-nod', nana: 'wave'}});
  S.cue('credits', 0.1, 3.6, 'THE GILDED SPOON', 'Nana Saffron • Gideon Gull • Lachlan Crumb • Verity Vane');
  S.act(3.8, "Banquet company.", {focus: null, zoom: 1.0, perf: {crumb: 'slow-clap', nana: 'wave', marnie: 'g-bow'}});
  S.cue('bumper', 0.1, 3.2, 'GILDED SPOON TV', 'A fictional Lantern Bay sitcom • Channel 82');
  S.act(3.5, "Station ident.", {focus: null, zoom: 1.0, perf: {marnie: 'wave'}});

  const raw = S.finish();
  // Offline choreography result: Milo hands Nana the cup; the cup becomes her owned prop.
  return choreograph(raw, {recipe: 'pass-cup', lineIndex: passIndex, actorIds: ['milo', 'nana'], propId: 'cup7', intensity: 0.9, beat: 0.45});
}

// ----- Production B: Behind the Kitchen Door (documentary) -----
function behindKitchenDoor(ids) {
  const S = new Show(ids, {id: FLAGSHIP_IDS.documentary, title: 'Behind the Kitchen Door', kind: 'documentary'});
  S.pinCast();
  S.seatedClips();
  S.starterMotions(['hand-on-heart', 'take-floor', 'not-me', 'skeptic', 'sit-down', 'shared-laugh',
    'startle-guard', 'face-palm', 'sneak']);

  // Opening: the kitchen after hours.
  S.cutStarter('open', 'gilded-kitchen', {lighting: 'night'});
  S.markers.push({time: 0, label: 'Opening • The Gilded Spoon kitchen, after hours'});
  S.place('verity', 360, {y: 568});
  S.starterProp('fridgeB', 'fridge', 120, {y: 612, scale: 0.95});
  S.starterProp('margueriteB', 'dishwasher', 1080, {y: 616, scale: 1.06, label: 'NO SOAP'});
  S.starterProp('prepB', 'pickup-counter', 760, {y: 630, scale: 0.85});
  S.starterProp('milkB', 'milk-carton', 760, {y: 483, scale: 0.8, z: 660});
  S.cue('bumper', 0.2, 5.0, 'FIELD NOTES', 'Behind the Kitchen Door • A fictional investigation');
  S.act(5.2, "The Gilded Spoon kitchen, after hours. One machine stands in the dark.", {focus: null, zoom: 1.02, perf: {verity: 'idle'}});
  S.cue('location', 0.2, 4.2, 'THE GILDED SPOON', 'Kitchen, after hours • Lantern Bay');
  S.talk('verity', "Seven forty-two, Saturday night. The kitchen was quiet.", {motion: 'hand-on-heart', zoom: 1.45});
  S.talk('verity', "Then Marguerite, the new dishwasher, met one carton of milk.", {motion: 'g-point', focus: null, zoom: 1.02});
  S.cue('lower-third', 0.2, 4.0, 'MARGUERITE', 'Commercial dishwasher • On probation');
  S.act(4.0, "A new label on the porthole: NO SOAP.", {focus: ['margueriteB'], zoom: 1.5});

  // Reconstruction: 7:42 pm in the kitchen.
  S.cutStarter('milk', 'gilded-kitchen', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Reconstruction • 7:42 pm in the kitchen'});
  S.place('verity', 140, {y: 562});
  S.place('nana', 420, {y: 562});
  S.place('milo', 680, {y: 562});
  S.place('theo', 890, {y: 562});
  S.starterProp('margueriteM', 'dishwasher', 1125, {y: 616, scale: 1.05, label: 'MARGUERITE'});
  S.starterProp('prepM', 'pickup-counter', 650, {y: 630, scale: 0.82});
  S.starterProp('milkM', 'milk-carton', 700, {y: 489, scale: 0.8, z: 705, start: 0, end: 23.4,
    path: [[0, 700, 489], [19.2, 700, 489], [22.5, 1116, 530]]});
  S.cue('lower-third', 0.2, 4.5, 'RECONSTRUCTION', '7:42 pm • Milk, soap and a kind intention');
  S.act(4.5, "Reconstruction: the kitchen at 7:42 pm.", {focus: null, zoom: 1.02, perf: {nana: 'idle', milo: 'idle', theo: 'idle', verity: 'idle'}});
  S.talk('verity', "Witnesses agree on the first step. Nana came looking to help.", {motion: 'g-point', focus: null, zoom: 1.04});
  S.talk('nana', "The big steel cabinet had a window. I thought it was a cupboard.", {motion: 'not-me', zoom: 1.5});
  S.talk('milo', "I turned my back for one chowder. One.", {motion: 'skeptic', zoom: 1.5});
  S.talk('verity', "Into the machine went a carton of milk and a bottle of dish soap.", {motion: 'g-point', focus: null, zoom: 1.02});
  S.talk('theo', "I pressed Start. I want that in the record.", {motion: 'hand-on-heart', zoom: 1.5});
  S.talk('verity', "In the record, Mr. Park. Not in the dishwasher.", {motion: 'g-shrug', focus: ['verity', 'theo'], zoom: 1.3});
  S.cue('lower-third', 0.1, 3.4, 'EXHIBIT B', 'One carton. One bottle. Extra Bubbles.');
  S.act(3.5, "The display read Extra Bubbles. Nobody looked up.", {focus: ['margueriteM'], zoom: 1.45});
  S.exit('nana', {after: 0.3, travel: 2.2, to: 1425});
  S.exit('milo', {after: 0.4, travel: 2.2, to: 1425});
  S.exit('theo', {after: 0.5, travel: 2.2, to: 1425});
  S.act(2.0, "The witnesses step out of the reconstruction.", {focus: null, zoom: 1.02, perf: {nana: 'sneak', milo: 'sneak', theo: 'sneak', verity: 'idle'}});

  // Seated interview: Priya Nair in the reading room.
  S.cutStarter('priya', 'reading-room');
  S.markers.push({time: S.sceneStart, label: 'Interview • Priya Nair in the reading room'});
  S.sit('verity', 470, {baseY: 600, seatY: 637});
  S.sit('priya', 810, {baseY: 600, seatY: 637});
  S.starterProp('chairP1', 'guest-chair', 470, {y: 628, scale: 1.0, z: 600});
  S.starterProp('chairP2', 'guest-chair', 810, {y: 628, scale: 1.0, z: 600});
  S.starterProp('lampP', 'reading-lamp', 1110, {y: 600, scale: 1.0, z: 605});
  S.act(2.2, "Two chairs in the Lantern Bay reading room.", {focus: null, zoom: 1.02, perf: {verity: 'sit-down', priya: 'sit-down'}});
  S.talk('verity', "Priya, you planned every minute of that reception.", {motion: 'seated-explain', focus: ['verity', 'priya'], zoom: 1.42, others: {priya: 'seated-rest'}});
  S.cue('lower-third', 0.2, 4.2, 'PRIYA NAIR', 'Wedding planner, The Gilded Spoon');
  S.talk('priya', "Every plate, every flower, every seating card.", {motion: 'seated-explain', others: {verity: 'seated-rest'}, zoom: 1.58});
  S.talk('verity', "And the kitchen?", {motion: 'seated-explain', focus: ['verity', 'priya'], zoom: 1.42, others: {priya: 'seated-rest'}});
  S.talk('priya', "The kitchen had a timetable too.", {motion: 'seated-explain', others: {verity: 'seated-rest'}, zoom: 1.58});
  const ask = S.talk('verity', "What did you not plan for?", {motion: 'seated-explain', focus: ['verity', 'priya'], zoom: 1.42, others: {priya: 'seated-rest'}});
  S.retrieve(ask, 'speaker-close');
  S.talk('priya', "I planned for everything except the machine that washes the plates.", {motion: 'seated-explain', focus: ['priya'], zoom: 1.58, others: {verity: 'seated-rest'}});
  S.act(2.8, "Priya looks toward the reading-room window.", {focus: ['priya'], zoom: 1.7, perf: {priya: 'seated-rest', verity: 'seated-rest'}});

  // Reconstruction: 7:51 pm in the banquet hall.
  S.cutStarter('floor', 'gilded-banquet', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Reconstruction • 7:51 pm in the banquet hall'});
  S.place('verity', 105, {y: 560});
  S.place('crumb', 290, {y: 560});
  S.place('marnie', 760, {y: 560});
  S.place('gull', 940, {y: 560});
  S.place('milo', 1100, {y: 560});
  S.starterProp('tableF', 'round-table', 520, {y: 606, scale: 0.8, z: 640});
  S.starterProp('cakeF', 'wedding-cake', 520, {y: 481, scale: 0.92, z: 660});
  S.starterProp('clipF', 'inspection-clipboard', 84, {y: -112, scale: 0.72, ownerId: 'crumb'});
  S.starterProp('bouquetF', 'flower-bouquet', 1185, {y: 612, scale: 0.78, z: 618});
  S.starterProp('balloonsF', 'balloon-bundle', 40, {y: 600, scale: 0.78, z: 530});
  S.cue('lower-third', 0.2, 4.5, 'RECONSTRUCTION', '7:51 pm • The banquet hall');
  S.act(4.4, "Reconstruction: the banquet hall at 7:51 pm.", {focus: null, zoom: 1.02, perf: {crumb: 'idle', marnie: 'idle', gull: 'idle', milo: 'idle', verity: 'idle'}});
  S.talk('verity', "At seven fifty-one, the kitchen door gave way.", {motion: 'g-point', focus: null, zoom: 1.04});
  S.talk('marnie', "I told them to protect the cake. I never said how.", {motion: 'take-floor', zoom: 1.5});
  S.talk('gull', "The foam reached my shoes. I stayed in line.", {motion: 'hand-on-heart', zoom: 1.55});
  S.talk('crumb', "My inspection clipboard has never been the same.", {motion: 'skeptic', zoom: 1.55});
  S.act(3.0, "Suds across the parquet. The cake stays on its table.", {focus: ['cakeF'], zoom: 1.45, perf: {marnie: 'startle-guard', gull: 'skeptic', crumb: 'face-palm'}});
  S.talk('verity', "By eight o'clock, the wedding had moved to the pavement.", {motion: 'g-point', focus: null, zoom: 1.04});

  // Explainer: the numbers behind the night.
  S.cutStarter('board', 'reading-room', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Explainer • Three ingredients and a chart'});
  S.place('verity', 430, {y: 566});
  S.place('crumb', 770, {y: 566});
  S.starterProp('lampD', 'reading-lamp', 1090, {y: 600, scale: 1.0, z: 605});
  S.starterProp('clipD', 'inspection-clipboard', 84, {y: -112, scale: 0.72, ownerId: 'crumb'});
  S.act(2.2, "The Lantern Bay reading room, after hours.", {focus: null, zoom: 1.02, perf: {verity: 'idle', crumb: 'idle'}});
  S.cue('chart', 0.3, 5.0, 'GUESTS WHO STAYED FOR CAKE', 'After the flood: reception moved to Pier 9', {percent: 94});
  const cause = S.talk('verity', "Three things went into Marguerite: milk, soap, and a turbo rinse.", {motion: 'take-floor', zoom: 1.5});
  S.retrieve(cause, 'quiet-listen', {actorId: 'crumb'});
  S.talk('crumb', "The machine passed inspection. The guest meant well.", {motion: 'take-floor', zoom: 1.52});
  S.cue('explainer', 0.3, 4.8, 'WHAT ACTUALLY HAPPENED', 'Milk + dish soap + turbo rinse = foam');
  S.talk('verity', "The kitchen reopens tomorrow. Marguerite stays, on one condition.", {motion: 'hand-on-heart', focus: ['verity', 'crumb'], zoom: 1.36});
  S.talk('crumb', "Nobody starts her before cake.", {motion: 'g-point', zoom: 1.55});

  // Street footage: the two witnesses.
  S.cut('witnesses', 'Street footage • The two witnesses', 'street', {lighting: 'dusk'});
  S.place('verity', 340, {y: 562});
  S.place('nana', 640, {y: 562});
  S.place('gull', 900, {y: 562});
  S.starterProp('benchW', 'park-bench', 1085, {y: 610, scale: 0.85, z: 530});
  S.starterProp('milkW', 'milk-carton', 480, {y: 604, scale: 0.85, z: 606});
  S.starterProp('balloonsW', 'balloon-bundle', 1150, {y: 588, scale: 0.8, z: 520});
  S.cue('location', 0.3, 4.3, 'PIER 9', 'Outside the Dizzy Clam & The Gilded Spoon');
  S.talk('verity', "On the pavement, we found the evening's two strangest witnesses.", {motion: 'g-point', focus: null, zoom: 1.02});
  S.talk('nana', "I only wanted to help the dishwasher.", {motion: 'not-me', zoom: 1.58});
  S.talk('verity', "You put milk and soap in it.", {motion: 'g-point', focus: ['verity', 'nana'], zoom: 1.42});
  S.talk('nana', "And it made the biggest bubbles I have ever seen.", {motion: 'shared-laugh', zoom: 1.58});
  S.talk('gull', "I was second in line for cake. I am still second.", {motion: 'hand-on-heart', zoom: 1.55});
  S.talk('verity', "The cake was served. The license was saved. The pavement was mopped.", {motion: 'hand-on-heart', focus: null, zoom: 1.02});

  // Close: back in the kitchen.
  S.cutStarter('close', 'gilded-kitchen', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Close • One clean and silent machine'});
  S.place('verity', 400, {y: 566});
  S.starterProp('fridgeC', 'fridge', 120, {y: 612, scale: 0.95});
  S.starterProp('margueriteC', 'dishwasher', 1080, {y: 616, scale: 1.06, label: 'NO SOAP'});
  S.starterProp('prepC', 'pickup-counter', 700, {y: 630, scale: 0.86});
  S.starterProp('milkC', 'milk-carton', 700, {y: 480, scale: 0.8, z: 660});
  S.act(2.5, "The kitchen, later that night.", {focus: null, zoom: 1.02, perf: {verity: 'idle'}});
  S.talk('verity', "Tonight, one machine stands clean and silent.", {motion: 'hand-on-heart', focus: null, zoom: 1.04});
  S.talk('verity', "The label reads No Soap. The record reads Provisional.", {motion: 'hand-on-heart', zoom: 1.5});
  S.talk('verity', "And the milk carton? It has declined to comment.", {motion: 'g-shrug', focus: ['verity', 'milkC'], zoom: 1.42});
  S.cue('credits', 0.2, 4.8, 'FIELD NOTES', 'Behind the Kitchen Door • A fictional investigation');
  S.act(5.0, "Field Notes company.", {focus: null, zoom: 1.02, perf: {verity: 'wave'}});
  S.cue('credits', 0.2, 4.2, 'THE GILDED SPOON', 'Reporting: Verity Vane • Witnesses: Nana Saffron, Gideon Gull');
  S.act(4.4, "Additional footage: Priya Nair, Milo Calloway, Theo Park, Marnie Bell, Lachlan Crumb.", {focus: null, zoom: 1.0, perf: {verity: 'g-nod'}});
  S.cue('bumper', 0.2, 3.6, 'GILDED SPOON TV', 'A fictional Lantern Bay documentary • Channel 82');
  S.act(3.8, "Station ident.", {focus: null, zoom: 1.0, perf: {verity: 'wave'}});
  return S.finish();
}

// ----- Production C: After Hours at the Gilded Spoon (multi-guest talk show) -----
export function afterHours(ids) {
  const S = new Show(ids, {id: FLAGSHIP_IDS.talk, title: 'After Hours at the Gilded Spoon', kind: 'talk'});
  S.seatedClips();
  S.starterMotions(['take-floor', 'hand-on-heart', 'pass-baton', 'not-me', 'shared-laugh',
    'heavy-parcel', 'sit-down', 'offer-seat', 'skeptic']);
  const GUESTS = ['verity', 'theo', 'nana'];
  const AUD = ['gull', 'crumb', 'priya'];
  // Every seated performer is restated on each line, otherwise the default clip
  // would reset them to a standing idle pose.
  const sp = (perf = {}, aud = true) => Object.fromEntries([
    ...GUESTS.map(id => [id, 'seated-rest']),
    ...(aud ? AUD.map(id => [id, 'seated-rest']) : []),
    ...Object.entries(perf)
  ]);

  // --- Opening: host monologue and guest introductions ---
  S.cutStarter('open', 'gilded-banquet', {lighting: 'dusk'});
  S.markers.push({time: 0, label: 'Opening • Live from the Gilded Spoon banquet hall'});
  S.place('marnie', 310, {y: 552});
  S.place('milo', 535, {y: 566});
  S.sit('verity', 680, {baseY: 600, seatY: 637});
  S.sit('theo', 850, {baseY: 600, seatY: 637});
  S.sit('nana', 1020, {baseY: 600, seatY: 637});
  S.place('gull', 590, {y: 712, scale: 0.66});
  S.place('crumb', 760, {y: 712, scale: 0.66});
  S.place('priya', 930, {y: 712, scale: 0.66});
  S.starterProp('deskC', 'pickup-counter', 310, {y: 630, scale: 0.86, z: 640});
  S.starterProp('micC', 'open-mic', 438, {y: 479, scale: 0.82, z: 650});
  S.starterProp('chairC1', 'guest-chair', 680, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC2', 'guest-chair', 850, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC3', 'guest-chair', 1020, {y: 628, scale: 1.0, z: 610});
  S.starterProp('trayC1', 'serving-tray', 14, {y: -146, scale: 0.68, ownerId: 'milo'});
  S.starterProp('balloonsC', 'balloon-bundle', 1215, {y: 592, scale: 0.85, z: 520});
  S.starterProp('bouquetC', 'flower-bouquet', 118, {y: 608, scale: 0.8, z: 530});
  S.starterProp('clipC1', 'inspection-clipboard', 70, {y: -150, scale: 0.75, ownerId: 'crumb'});
  S.cue('bumper', 0.2, 4.6, 'AFTER HOURS', 'Live from The Gilded Spoon • A fictional talk show');
  S.act(4.8, "Three chairs, one host, and a room full of regulars.", {focus: null, zoom: 1.02,
    perf: {marnie: 'wave', verity: 'sit-down', theo: 'sit-down', nana: 'sit-down', milo: 'idle', gull: 'idle', crumb: 'idle', priya: 'idle'}});
  S.talk('marnie', "Good evening, Lantern Bay! Welcome to After Hours at the Gilded Spoon.", {motion: 'g-celebrate', focus: null, zoom: 1.02, others: sp()});
  S.talk('marnie', "Tonight: three guests, one dishwasher, and absolutely no bubbles.", {motion: 'g-shrug', focus: ['marnie'], zoom: 1.45, others: sp()});
  S.act(2.0, "The audience laughs. Inspector Crumb checks the exits.", {focus: null, zoom: 1.02,
    perf: sp({gull: 'seated-laugh', priya: 'seated-laugh', verity: 'seated-laugh', marnie: 'g-shrug'})});
  S.talk('marnie', "Our first guest broke the story before the suds did. Verity Vane!", {motion: 'pass-baton', focus: ['marnie', 'verity'], zoom: 1.3, others: sp({verity: 'seated-wave', gull: 'seated-laugh'})});
  S.cue('lower-third', 0.2, 4.0, 'VERITY VANE', 'Signal News • Reporter');
  S.talk('verity', "Thank you, Marnie. I was live on Pier 9 before the floor got wet.", {motion: 'seated-explain', focus: ['verity'], zoom: 1.5, others: sp()});
  S.talk('marnie', "Next: the man who owns the machine. Theo Park!", {motion: 'pass-baton', focus: ['marnie', 'theo'], zoom: 1.3, others: sp({theo: 'seated-wave'})});
  S.cue('lower-third', 0.2, 4.0, 'THEO PARK', 'Dishwasher technician • Groom');
  S.talk('theo', "Marguerite is not a machine. She is a colleague.", {motion: 'seated-explain', focus: ['theo'], zoom: 1.5, others: sp()});
  S.talk('marnie', "And the woman who started it all with a bottle of soap. Nana Saffron!", {motion: 'pass-baton', focus: null, zoom: 1.02, others: sp({nana: 'seated-wave', gull: 'seated-laugh', priya: 'seated-laugh'})});
  S.cue('lower-third', 0.2, 4.0, 'NANA SAFFRON', 'Regular guest • Bubble enthusiast');
  S.talk('nana', "I only wanted to help. And I did.", {motion: 'seated-explain', focus: ['nana'], zoom: 1.5, others: sp()});
  S.talk('marnie', "Stay with us. There's a poll, a tasting, and a surprise under a cloche.", {motion: 'g-point', focus: null, zoom: 1.02, others: sp()});

  // --- Conversation with the three guests ---
  S.cut('guests', 'Banquet hall • The guest couch', 'banquet', {lighting: 'dusk'});
  S.place('marnie', 310, {y: 552});
  S.place('milo', 535, {y: 566});
  S.place('verity', 680, {y: 637});
  S.place('theo', 850, {y: 637});
  S.place('nana', 1020, {y: 637});
  S.place('gull', 590, {y: 712, scale: 0.66});
  S.place('crumb', 760, {y: 712, scale: 0.66});
  S.place('priya', 930, {y: 712, scale: 0.66});
  S.starterProp('deskC2', 'pickup-counter', 310, {y: 630, scale: 0.86, z: 640});
  S.starterProp('micC2', 'open-mic', 438, {y: 479, scale: 0.82, z: 650});
  S.starterProp('chairC4', 'guest-chair', 680, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC5', 'guest-chair', 850, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC6', 'guest-chair', 1020, {y: 628, scale: 1.0, z: 610});
  S.starterProp('trayC2', 'serving-tray', 14, {y: -146, scale: 0.68, ownerId: 'milo'});
  S.starterProp('balloonsC2', 'balloon-bundle', 1215, {y: 592, scale: 0.85, z: 520});
  S.starterProp('bouquetC2', 'flower-bouquet', 118, {y: 608, scale: 0.8, z: 530});
  S.starterProp('clipC2', 'inspection-clipboard', 70, {y: -150, scale: 0.75, ownerId: 'crumb'});
  S.talk('marnie', "Verity, you were on the scene. What did you see?", {motion: 'take-floor', focus: ['marnie', 'verity'], zoom: 1.36, others: sp()});
  S.talk('verity', "Foam from the kitchen to the dance floor. I kept reporting.", {motion: 'seated-explain', focus: ['verity'], zoom: 1.5, others: sp()});
  S.talk('theo', "And I kept apologizing. Marguerite was under a lot of pressure.", {motion: 'seated-explain', focus: ['theo'], zoom: 1.5, others: sp()});
  S.talk('nana', "I thought Extra Bubbles was a compliment.", {motion: 'seated-explain', focus: ['nana'], zoom: 1.5, others: sp()});
  S.talk('marnie', "It flooded the hall, Nana.", {motion: 'g-shrug', focus: ['marnie'], zoom: 1.45, others: sp()});
  S.talk('nana', "And everyone came to the party. You're welcome.", {motion: 'seated-laugh', focus: ['nana'], zoom: 1.5, others: sp({gull: 'seated-laugh', priya: 'seated-laugh', verity: 'seated-laugh'})});
  S.talk('gull', "I'm second in the queue for seconds.", {motion: 'seated-wave', focus: ['gull'], zoom: 1.5, others: sp()});
  S.talk('crumb', "I have a question for the groom.", {motion: 'seated-wave', focus: ['crumb'], zoom: 1.5, others: sp()});
  S.talk('marnie', "The floor recognizes Inspector Crumb.", {motion: 'g-point', focus: ['crumb', 'marnie'], zoom: 1.3, others: sp()});
  S.talk('crumb', "If Marguerite stays, who checks the soap?", {motion: 'seated-wave', focus: ['crumb'], zoom: 1.5, others: sp()});
  S.talk('theo', "I do. I've installed a lock. And a swear jar.", {motion: 'seated-explain', focus: ['theo'], zoom: 1.5, others: sp()});
  S.talk('marnie', "A swear jar? For the dishwasher?", {motion: 'g-shrug', focus: ['marnie'], zoom: 1.45, others: sp()});
  S.talk('theo', "For me. She's fine.", {motion: 'seated-explain', focus: ['theo'], zoom: 1.5, others: sp({nana: 'seated-laugh', verity: 'seated-laugh', gull: 'seated-laugh'})});

  // --- Recurring segment: The Tasting Spoon ---
  S.cutStarter('segment', 'gilded-kitchen', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Recurring segment • The Tasting Spoon'});
  S.place('marnie', 380, {y: 560});
  S.place('theo', 640, {y: 560});
  S.place('milo', 880, {y: 562});
  S.place('nana', 1045, {y: 575});
  S.starterProp('passC', 'pickup-counter', 640, {y: 632, scale: 0.86, z: 640});
  S.starterProp('bessieC', 'old-bessie', 540, {y: 484, scale: 0.68, z: 660});
  S.starterProp('bowlC', 'serving-bowl', 655, {y: 484, scale: 0.66, z: 662});
  S.starterProp('ladleC', 'silver-ladle', 705, {y: 484, scale: 0.56, z: 668});
  S.starterProp('milkT', 'milk-carton', 478, {y: 484, scale: 0.72, z: 661});
  S.starterProp('trayT', 'serving-tray', 8, {y: -160, scale: 0.8, ownerId: 'milo'});
  S.cue('explainer', 0.2, 4.8, 'THE TASTING SPOON', 'A recurring After Hours segment • One spoon, no bubbles');
  S.talk('marnie', "It's time for The Tasting Spoon! Tonight, Theo's chowder.", {motion: 'g-celebrate', focus: null, zoom: 1.02, others: {theo: 'idle', milo: 'idle', nana: 'idle'}});
  S.act(2.5, "Milo lifts the cloche. Steam curls off Old Bessie's chowder.", {focus: ['bessieC', 'bowlC', 'ladleC'], zoom: 1.5, perf: {milo: 'heavy-parcel', theo: 'idle'}});
  S.talk('theo', "Secret ingredient: smoked harbor salt and one quiet apology.", {motion: 'hand-on-heart', focus: ['theo'], zoom: 1.55});
  S.act(2.0, "Nana lifts a spoonful and considers it.", {focus: ['nana'], zoom: 1.55, perf: {nana: 'offer-seat', milo: 'skeptic', marnie: 'g-shrug', theo: 'skeptic'}});
  S.talk('nana', "Needs pepper. And a second spoonful.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.55});
  S.talk('milo', "One bowl, one spoon, one very honest guest.", {motion: 'pass-baton', focus: ['nana', 'milo'], zoom: 1.38});
  S.act(2.5, "Nana takes a second spoonful. Milo holds his breath.", {focus: ['nana'], zoom: 1.55, perf: {nana: 'g-nod', milo: 'skeptic', marnie: 'g-shrug', theo: 'skeptic'}});
  S.talk('nana', "The dishwasher would have loved this.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.55});
  S.talk('theo', "She's unplugged, Nana.", {motion: 'not-me', focus: ['theo'], zoom: 1.55});
  S.talk('nana', "Then more for us.", {motion: 'g-celebrate', focus: ['nana'], zoom: 1.55, others: {marnie: 'shared-laugh', milo: 'shared-laugh'}});
  S.talk('marnie', "The Tasting Spoon returns next week. Bring your own napkin.", {motion: 'wave', focus: null, zoom: 1.02, others: {nana: 'wave', theo: 'hand-on-heart', milo: 'g-celebrate'}});
  S.exit('milo', {after: 0.25, travel: 2.2, to: 1425});
  S.act(2.0, "Milo carries the tray back to the kitchen.", {focus: null, zoom: 1.02, perf: {marnie: 'wave', theo: 'idle', nana: 'idle', milo: 'heavy-parcel'}});

  // --- Live audience poll and good nights ---
  S.cut('poll', 'Banquet hall • Live audience poll', 'banquet', {lighting: 'dusk'});
  S.place('marnie', 310, {y: 552});
  S.place('milo', 535, {y: 566});
  S.place('verity', 680, {y: 637});
  S.place('theo', 850, {y: 637});
  S.place('nana', 1020, {y: 637});
  S.place('gull', 590, {y: 712, scale: 0.66});
  S.place('crumb', 760, {y: 712, scale: 0.66});
  S.place('priya', 930, {y: 712, scale: 0.66});
  S.starterProp('deskC3', 'pickup-counter', 310, {y: 630, scale: 0.86, z: 640});
  S.starterProp('micC3', 'open-mic', 438, {y: 479, scale: 0.82, z: 650});
  S.starterProp('chairC7', 'guest-chair', 680, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC8', 'guest-chair', 850, {y: 628, scale: 1.0, z: 610});
  S.starterProp('chairC9', 'guest-chair', 1020, {y: 628, scale: 1.0, z: 610});
  S.starterProp('trayC3', 'serving-tray', 14, {y: -146, scale: 0.68, ownerId: 'milo'});
  S.starterProp('balloonsC3', 'balloon-bundle', 1215, {y: 592, scale: 0.85, z: 520});
  S.starterProp('bouquetC3', 'flower-bouquet', 118, {y: 608, scale: 0.8, z: 530});
  S.starterProp('clipC3', 'inspection-clipboard', 70, {y: -150, scale: 0.75, ownerId: 'crumb'});
  S.talk('marnie', "Time for our live audience poll. You pick Marguerite's future.", {motion: 'g-point', focus: null, zoom: 1.02, others: sp()});
  S.cue('countdown', 0.2, 12.5, 'LIVE POLL: MARGUERITE', 'Second chance or hand wash only? Vote now!');
  S.talk('marnie', "Second chance, or hand wash only? Vote on the screen!", {motion: 'g-point', focus: ['marnie'], zoom: 1.45, others: sp()});
  S.act(2.0, "The audience votes. Gideon and Crumb raise their hands.", {focus: null, zoom: 1.02, perf: sp({gull: 'seated-wave', crumb: 'seated-wave', priya: 'seated-laugh'})});
  S.talk('nana', "She's family. Vote second chance!", {motion: 'seated-wave', focus: ['nana'], zoom: 1.5, others: sp()});
  S.talk('priya', "Hand wash preserves the plates!", {motion: 'seated-wave', focus: ['priya'], zoom: 1.5, others: sp()});
  S.cue('chart', 0.2, 4.8, 'LIVE POLL RESULT', 'Marguerite gets a second chance', {percent: 68});
  S.talk('marnie', "Sixty-eight percent say second chance. Marguerite stays!", {motion: 'g-celebrate', focus: ['marnie'], zoom: 1.45, others: sp({gull: 'seated-laugh', priya: 'seated-laugh', nana: 'seated-laugh'})});
  S.talk('verity', "A comeback story. I'll file it before the credits.", {motion: 'seated-explain', focus: ['verity'], zoom: 1.5, others: sp()});
  S.talk('theo', "Thank you, Lantern Bay. I'll tell her.", {motion: 'seated-explain', focus: ['theo'], zoom: 1.5, others: sp()});
  S.talk('marnie', "That's our show! Thank you, guests, audience, and one patient dishwasher.", {motion: 'wave', focus: null, zoom: 1.02, others: sp({verity: 'seated-wave', nana: 'seated-wave', gull: 'seated-laugh', priya: 'seated-laugh'})});
  S.cue('credits', 0.2, 4.6, 'AFTER HOURS', 'Marnie Bell • Verity Vane • Theo Park • Nana Saffron');
  S.act(4.8, "Guests, audience and host wave good night.", {focus: null, zoom: 1.02,
    perf: sp({marnie: 'g-bow', milo: 'wave', verity: 'seated-wave', nana: 'seated-wave', gull: 'seated-laugh', priya: 'seated-laugh'})});
  S.cue('bumper', 0.2, 3.6, 'GILDED SPOON TV', 'After Hours • A fictional Lantern Bay talk show');
  S.act(3.8, "Station bumper.", {focus: null, zoom: 1.0, perf: sp({marnie: 'wave', milo: 'wave'})});
  return S.finish();
}

// ----- Production D: Signal News at Seven (fictional local news) -----
export function signalNews(ids) {
  const S = new Show(ids, {id: FLAGSHIP_IDS.news, title: 'Signal News at Seven', kind: 'news'});
  S.starterMotions(['hand-on-heart', 'take-floor', 'not-me', 'sneak']);

  // --- Anchor desk: headlines ---
  S.cut('desk', 'News desk • Headlines', 'studio', {lighting: 'night'});
  S.markers.push({time: 0, label: 'News desk • Headlines from The Gilded Spoon'});
  S.place('verity', 540, {y: 556});
  S.starterProp('deskD', 'pickup-counter', 540, {y: 636, scale: 0.95, z: 640});
  S.starterProp('phoneD', 'desk-phone', 690, {y: 472, scale: 0.92, z: 660});
  S.cue('bumper', 0.2, 4.5, 'SIGNAL NEWS', 'Fictional bulletin • Lantern Bay • Channel 82');
  S.act(4.6, "Signal News at Seven. The newsroom glows.", {focus: null, zoom: 1.02, perf: {verity: 'idle'}});
  S.cue('ticker', 0.2, 5.8, 'FICTIONAL BULLETIN', 'Gilded Spoon reopens after suds flood • Marguerite on probation • Field Notes tonight at nine • After Hours at ten');
  S.talk('verity', "Good evening. The Gilded Spoon has its license, its cake, and a new house rule.", {motion: 'hand-on-heart', zoom: 1.5});
  S.cue('lower-third', 0.2, 4.6, 'VERITY VANE', 'Anchor, Signal News');
  S.talk('verity', "One dishwasher, one carton of milk, and a wedding moved to the pavement.", {motion: 'g-point', zoom: 1.5});
  S.talk('verity', "We begin with the story behind the suds.", {motion: 'hand-on-heart', focus: null, zoom: 1.02});
  S.cue('explainer', 0.2, 5.0, 'STORY SO FAR', 'Cake at nine, suds at 7:51, street party by eight.');
  S.talk('verity', "Priya Nair and Theo Park were married at The Gilded Spoon last night.", {motion: 'hand-on-heart', zoom: 1.5});
  S.talk('verity', "Moments ago, the health department cleared the kitchen for service.", {motion: 'g-point', focus: null, zoom: 1.02});

  // --- Remote: Milo on Pier 9 with two witnesses ---
  S.cut('live', 'Remote • Pier 9 with Milo Calloway', 'street', {lighting: 'dusk'});
  S.markers.push({time: S.sceneStart, label: 'Remote • Milo Calloway on Pier 9'});
  S.place('milo', 300, {y: 560});
  S.place('nana', 620, {y: 566});
  S.place('gull', 880, {y: 566});
  S.starterProp('milkD', 'milk-carton', 470, {y: 602, scale: 0.82, z: 604});
  S.starterProp('balloonsD', 'balloon-bundle', 1190, {y: 590, scale: 0.82, z: 520});
  S.cue('location', 0.2, 4.5, 'OUTSIDE THE GILDED SPOON', 'Pier 9 • Lantern Bay');
  S.talk('milo', "Thanks, Verity. I'm on Pier 9, where the reception ended up.", {motion: 'g-point', focus: null, zoom: 1.02});
  S.cue('lower-third', 0.2, 4.6, 'MILO CALLOWAY', 'Live on Pier 9');
  S.talk('milo', "Guests ate cake on the pavement while the kitchen was mopped.", {motion: 'hand-on-heart', zoom: 1.5});
  S.talk('nana', "I was only trying to help the dishwasher.", {motion: 'not-me', zoom: 1.55});
  S.talk('milo', "You put milk and dish soap in it, Mrs. Saffron.", {motion: 'g-shrug', focus: ['milo', 'nana'], zoom: 1.36});
  S.talk('gull', "I was second in line for cake. I'm still second.", {motion: 'hand-on-heart', zoom: 1.55});
  S.talk('milo', "The Gilded Spoon says the kitchen reopens tomorrow.", {motion: 'g-point', zoom: 1.5});
  S.cue('coming-up', 0.2, 4.3, 'BEHIND THE KITCHEN DOOR', 'Field Notes investigates, tonight at nine');
  S.talk('milo', "Verity, back to you at the desk.", {motion: 'wave', zoom: 1.5});
  S.exit('nana', {after: 0.3, travel: 2.0, to: -145});
  S.exit('gull', {after: 0.4, travel: 2.0, to: 1425});
  S.act(2.0, "Nana and Gideon drift back toward the pier.", {focus: null, zoom: 1.02, perf: {milo: 'idle', nana: 'sneak', gull: 'idle'}});

  // --- Interview: Priya and Theo at the news desk ---
  S.cut('interview', 'Studio • Interview with Priya and Theo', 'studio', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Interview • Priya Nair and Theo Park'});
  S.place('verity', 270, {y: 560});
  S.place('priya', 640, {y: 566});
  S.place('theo', 930, {y: 566});
  S.starterProp('balloonsD2', 'balloon-bundle', 90, {y: 600, scale: 0.8, z: 520});
  S.talk('verity', "Priya, Theo, you planned everything. What went wrong?", {motion: 'g-point', focus: ['verity', 'priya', 'theo'], zoom: 1.22});
  S.cue('lower-third', 0.2, 4.6, 'PRIYA NAIR & THEO PARK', 'Gilded Spoon wedding, rescheduled');
  S.talk('priya', "We planned for everything except a dishwasher with feelings.", {motion: 'hand-on-heart', zoom: 1.55});
  S.talk('theo', "Marguerite is fine. She's on probation.", {motion: 'not-me', zoom: 1.55});
  S.cue('chart', 0.2, 4.8, 'GUESTS WHO STAYED FOR CAKE', 'Reception moved to Pier 9', {percent: 94});
  S.talk('verity', "Ninety-four percent of guests stayed for cake on the pavement.", {motion: 'take-floor', zoom: 1.5});
  S.talk('priya', "I'd do it again. Maybe with a food truck.", {motion: 'hand-on-heart', focus: ['priya', 'theo'], zoom: 1.36});
  S.talk('verity', "And the dishwasher?", {motion: 'g-point', zoom: 1.5});
  S.talk('theo', "She's resting. And she has a warning label.", {motion: 'hand-on-heart', zoom: 1.55});

  // --- Remote: inside the Gilded Spoon kitchen with Marnie and Crumb ---
  S.cut('kitchenD', 'Remote • Inside the Gilded Spoon kitchen', 'kitchen', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'Remote • Inside the Gilded Spoon kitchen'});
  S.place('marnie', 300, {y: 566});
  S.place('crumb', 580, {y: 566, flip: true});
  S.starterProp('prepD', 'pickup-counter', 760, {y: 630, scale: 0.78, z: 640});
  S.starterProp('milkD2', 'milk-carton', 760, {y: 496, scale: 0.76, z: 660});
  S.starterProp('margueriteD', 'dishwasher', 1090, {y: 616, scale: 1.06, label: 'NO SOAP'});
  S.starterProp('clipD', 'inspection-clipboard', 62, {y: -116, scale: 0.7, ownerId: 'crumb'});
  S.cue('location', 0.2, 4.2, 'THE GILDED SPOON KITCHEN', 'One night only • On probation');
  S.talk('marnie', "This is where it started. Right here, at seven forty-two.", {motion: 'g-point', zoom: 1.5});
  S.talk('crumb', "The kitchen passed inspection with one condition.", {motion: 'take-floor', zoom: 1.55});
  S.cue('explainer', 0.2, 4.6, 'THE NEW HOUSE RULE', 'No rinse before cake. No milk near the soap.');
  S.talk('marnie', "No rinse before cake. No milk near the soap.", {motion: 'g-point', focus: ['marnie', 'crumb'], zoom: 1.36});
  S.talk('crumb', "And she keeps her warning label.", {motion: 'hand-on-heart', zoom: 1.55});
  S.talk('marnie', "The label says No Soap. Lantern Bay reads it every night.", {motion: 'hand-on-heart', zoom: 1.5});

  // --- Wrap: weather, upcoming programming, credits ---
  S.cut('wrap', 'News desk • Weather, what’s next and good night', 'studio', {lighting: 'night'});
  S.markers.push({time: S.sceneStart, label: 'News desk • Weather and tonight’s programming'});
  S.place('verity', 540, {y: 556});
  S.starterProp('deskD2', 'pickup-counter', 540, {y: 636, scale: 0.95, z: 640});
  S.starterProp('phoneD2', 'desk-phone', 690, {y: 472, scale: 0.92, z: 660});
  S.cue('weather', 0.2, 5.2, 'HARBOR WEATHER', 'Clear tonight • Light foam advisory', {celsius: 17});
  S.talk('verity', "Harbour weather: clear skies, seventeen degrees, light foam advisory.", {motion: 'g-point', focus: null, zoom: 1.02});
  S.cue('coming-up', 0.2, 4.8, 'BEHIND THE KITCHEN DOOR', 'Field Notes investigates, tonight at nine');
  S.talk('verity', "Tonight at nine, Field Notes goes behind the kitchen door.", {motion: 'hand-on-heart', zoom: 1.5});
  S.cue('explainer', 0.2, 4.6, 'AFTER HOURS', 'Marnie Bell hosts at ten, right here on Channel 82');
  S.talk('verity', "At ten, Marnie Bell hosts After Hours at the Gilded Spoon.", {motion: 'wave', zoom: 1.5});
  S.talk('verity', "That's the news at seven. Good night, Lantern Bay.", {motion: 'hand-on-heart', zoom: 1.5});
  S.cue('credits', 0.2, 4.2, 'SIGNAL NEWS AT SEVEN', 'Anchor: Verity Vane • Fictional bulletin • Channel 82');
  S.act(4.4, "Signal News at Seven.", {focus: null, zoom: 1.02, perf: {verity: 'wave'}});
  S.cue('bumper', 0.2, 3.4, 'GILDED SPOON TV', 'Fictional programming • Channel 82');
  S.act(3.6, "Station ident.", {focus: null, zoom: 1.0, perf: {verity: 'wave'}});
  return S.finish();
}

// Returns the nine editable network episodes in a stable order:
// A sitcom, B documentary, C talk show, D news, then the five interactive special
// documents (entry/default, open branch, nana branch, Gideon ending, Nana stinger).
// options.profile: 'legacy' (default, unchanged) or 'wave2' (art direction,
// camera-director coverage and layered performance direction).
export function flagships(ids, options = {}) {
  const list = [dishwasherIncident(ids), behindKitchenDoor(ids), afterHours(ids), signalNews(ids),
    ...buildInteractive(meta => new Show(ids, meta))];
  const legacy = list.map(raw => episode(JSON.parse(JSON.stringify(raw))));
  const profile = options?.profile ?? 'legacy';
  if (profile === 'legacy' || profile === 'v1') return legacy;
  if (profile !== WAVE2_PROFILE) throw new Error(`Unknown flagship profile: ${profile}`);
  return legacy.map(ep => applyFlagshipWave2(ep, options).episode);
}

// Convenience wrapper: the nine flagship episodes with the Wave 2 profile applied.
export function flagshipsWave2(ids, options = {}) {
  return flagships(ids, {...options, profile: WAVE2_PROFILE});
}
