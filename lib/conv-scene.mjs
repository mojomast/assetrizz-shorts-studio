// Episode assembly for the conversational Director release.
// buildEpisode(project, options) turns project.creative (concept, outline,
// characters, visual, screenplay, sceneDirections, resources, graphics, sound)
// into a fully editable, validated network episode with stage blocking, props,
// acting, camera coverage, graphics cues, transitions, markers and procedural
// sound lanes. Everything here is pure and deterministic; optional backdrop
// art is injected by the caller through options.art / options.backdrops or by
// sceneDirections[sceneId].backdrop, so this module has no dependency on the
// art generator.
import { episode as validateEpisode } from './network.mjs';
import { normalizeVectorArt } from './vector-art.mjs';
import { artDirectionIds } from './art-direction.mjs';
import { normalizeCues, cueTypes } from './graphics.mjs';
import { transitionTypes } from './tv-timeline.mjs';
import { locations, propKinds } from './scenery-vocabulary.mjs';
import { normalizeRig } from './motions.mjs';
import { position } from './stage.mjs';
import { formatProfiles, applyCinematography, preserveRequestedCamera } from './camera-director.mjs';
import { SET_DESIGNS } from './sets.mjs';
import { canonicalArtDirection, visualDirectionIds } from './art-direction.mjs';
import { actingPresets } from './acting.mjs';
import { applyPerformance, baselineEmotion } from './conv-performance.mjs';
import { applySound, planSound } from './conv-sound.mjs';
import { lineIsSilent, compileAuthoredScreenplay, presentationLinesFromCompiled, applyStoryBlockingAndCamera } from './creative-runtime.mjs';
import { silentBeatAction, isMissingOrGenericAction } from './silent-beats.mjs';
import { createPropArt } from './conv-art.mjs';
import { applyResourceManifest, bindEpisodeAssets } from './assetrizz/runtime.mjs';
import { resolveHeroProp } from './hero-props.mjs';
import { resolveSetId } from './sets.mjs';
import { sanitizeLowerThirdTitle } from './speaker-chyron.mjs';

// ---- small utilities --------------------------------------------------------

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, fallback = '') => typeof v === 'string' && v.trim() ? v.trim() : fallback;
const cut = (v, max, fallback = '') => (str(v, fallback)).slice(0, max).trim() || fallback;

export function slugId(value, prefix = 'id') {
  const slug = String(value ?? '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-').slice(0, 60);
  const base = slug && /^[a-z0-9_]/.test(slug) ? slug : `${prefix}${slug ? '-' + slug : ''}`;
  return base.slice(0, 96);
}

function uniqueId(base, used, prefix = 'id') {
  let id = base, n = 2;
  while (used.has(id)) id = `${base}-${n++}`.slice(0, 96);
  used.add(id);
  return id || uniqueId(`${prefix}-${used.size}`, used, prefix);
}

function fnv(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 0x9e3779b9; h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

// ---- creative readers -------------------------------------------------------

const LOCATION_RULES = [
  [/submarine|pressure hull|sonar room|submarine_interior/i, 'submarine'],
  [/railway station|train station|railway platform|station platform|train_station|railway_platform|\brailway\b/i, 'railway'],
  [/abandoned (?:mining )?town|mining town|ghost town|mining_town|abandoned_town/i, 'mining-town'],
  [/historical archive|town archive|records office|municipal archive/i, 'archive'],
  [/town[- _]?hall|debate stage|debate_stage|council chamber|civic hall/i, 'town-hall'],
  [/retro[- _]?sci-?fi(?:\s+lab)?|observatory|retro_scifi_lab/i, 'spacecraft'],
  [/detective(?:'s)? office|private eye office|noir office/i, 'detective-office'],
  [/dining room|restaurant dining/i, 'dining-room'],
  [/spacecraft interior|spaceship interior|ship interior|bridge interior/i, 'spacecraft'],
  [/orbital planet|planet exterior|second earth|orbit exterior/i, 'orbit'],
  [/librar|archive|reading room|bookshop|bookstore|stacks|rare books|study|museum/i, 'library'],
  [/restaurant|bistro|diner|brasserie|eatery|supper club|pizzeria|steakhouse/i, 'restaurant'],
  [/caf[eé](?=\s|$|s\b)|coffee ?(?:shop|house)|espresso|tea ?house|bakery|patisserie|coffee counter/i, 'cafe'],
  [/kitchen|galley|cafeteria|mess hall|pantry/i, 'kitchen'],
  [/banquet|ballroom|gala|reception|wedding hall|party hall|function room/i, 'banquet'],
  [/classroom|school|lecture|training room|lab(?:oratory)?|science bay|briefing room/i, 'classroom'],
  [/park|garden|forest|meadow|woods|orchard|trail/i, 'park'],
  [/street|alley|sidewalk|city|downtown|market|plaza|rooftop|hangar|launch ?pad|dock|spaceport/i, 'street'],
  [/garage|workshop/i, 'garage'],
  [/apartment|flat|living room|bedroom|dorm|cabin|quarters|bunk|loft|bungalow|hallway|corridor/i, 'apartment'],
  [/detective(?:'s)? office|\boffice\b|ledger/i, 'detective-office'],
  [/starship bridge|cargo bay/i, 'studio'],
];

function locationFromText(text) {
  const value = String(text || '');
  if (!value.trim()) return null;
  for (const [pattern, location] of LOCATION_RULES) if (pattern.test(value)) return location;
  return null;
}

export function resolveLocation(scene = {}, hint = {}, conceptText = '') {
  const sceneCandidates = [hint.location, scene.location, scene.setting, scene.backdropName, scene.description];
  for (const candidate of sceneCandidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    const resolved = resolveSetId(candidate);
    if (locations.includes(resolved) && resolved !== 'studio') return resolved;
    const keyed = locationFromText(candidate);
    if (keyed) return keyed;
  }
  const sceneText = sceneCandidates.filter(v => typeof v === 'string').join(' ');
  const fromScene = locationFromText(sceneText);
  if (fromScene) return fromScene;
  const titleText = [scene.title, scene.name, scene.label, scene.summary].filter(v => typeof v === 'string').join(' ');
  const fromTitle = locationFromText(titleText);
  if (fromTitle) return fromTitle;
  const fromBrief = locationFromText(conceptText);
  if (fromBrief) return fromBrief;
  if (/\b(studio|broadcast|news desk|anchor)\b/i.test(`${sceneText} ${titleText} ${conceptText}`)) return 'studio';
  return 'apartment';
}

export function resolveLighting(scene = {}, hint = {}) {
  for (const candidate of [hint.lighting, scene.lighting, scene.timeOfDay, scene.light]) {
    if (typeof candidate !== 'string') continue;
    const v = candidate.toLowerCase().trim();
    if (['day', 'dusk', 'night'].includes(v)) return v;
    if (/dawn|morning|afternoon|daylight|noon|bright|sunny/.test(v)) return 'day';
    if (/dusk|sunset|twilight|evening|golden hour/.test(v)) return 'dusk';
    if (/night|midnight|dark|after hours|moonlit|late night|starlight/.test(v)) return 'night';
  }
  const text = [scene.title, scene.name, scene.description, scene.setting].filter(v => typeof v === 'string').join(' ');
  if (/\b(midnight|night|after hours|dark|moonlit|starlight|late shift)\b/i.test(text)) return 'night';
  if (/\b(dusk|sunset|twilight|evening)\b/i.test(text)) return 'dusk';
  return 'day';
}

const KIND_RULES = [
  [/\b(news|bulletin|newscast|press conference|anchor)\b/i, 'news'],
  [/\b(game ?show|quiz show|quiz|trivia|spelling bee|competition show)\b/i, 'game'],
  [/\b(talk show|late[- ]night|panel discussion|interview show|chat show)\b/i, 'talk'],
  [/\b(documentary|nature film|history documentary|biograph)\b/i, 'documentary'],
];

export function resolveKind(project = {}, creative = {}) {
  const brief = creative.brief?.structured ?? project.brief?.structured ?? {};
  const text = [brief.genre, creative.concept?.genre, creative.visual?.genre, creative.outline?.genre, project.title].filter(Boolean).join(' ');
  for (const [pattern, kind] of KIND_RULES) if (pattern.test(text)) return kind;
  return 'comedy';
}

// ---- cast -------------------------------------------------------------------

function normalizeActorRig(raw) {
  if (raw === undefined || raw === null) return null;
  try {
    if (typeof raw === 'string') return { base: raw };
    if (isObj(raw) && typeof raw.base === 'string') return normalizeRig(raw);
  } catch { /* invalid rigs fall back to the renderer's default character */ }
  return null;
}

export function buildActors(creative = {}, warnings = []) {
  const actors = [];
  const used = new Set();
  const chars = Array.isArray(creative.characters) ? creative.characters : [];
  for (const [i, char] of chars.entries()) {
    if (!char) continue;
    const rawName = str(char.name, str(char.id, `Actor ${i + 1}`));
    const rawId = str(char.id, rawName);
    const id = uniqueId(slugId(rawId, 'actor'), used, 'actor');
    const name = cut(rawName, 48, id);
    const actor = { id, name };
    const role = cut(char.role ?? char.archetype, 100);
    if (role) actor.role = role;
    const rig = normalizeActorRig(char.rig);
    if (rig) actor.rig = rig;
    if (typeof char.emotion === 'string' && ['neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy'].includes(char.emotion)) actor.emotion = char.emotion;
    else actor.emotion = baselineEmotion(char);
    actors.push(actor);
  }
  if (!actors.length) {
    // Fallback: derive speakers from the screenplay (or a single host).
    const names = new Set();
    for (const scene of Array.isArray(creative.screenplay?.scenes) ? creative.screenplay.scenes : []) {
      for (const line of Array.isArray(scene?.lines) ? scene.lines : []) {
        if (typeof line?.speaker === 'string' && line.speaker.trim()) names.add(line.speaker.trim());
      }
    }
    const list = names.size ? [...names] : ['Host'];
    for (const [i, name] of list.entries()) {
      const id = uniqueId(slugId(name, 'actor'), used, 'actor');
      actors.push({ id, name: cut(name, 48, `Actor ${i + 1}`), emotion: 'neutral' });
    }
    warnings.push(list.length === 1 ? 'No characters supplied; using the screenplay speakers.' : 'No characters supplied; cast derived from screenplay speakers.');
  }
  return actors;
}

// ---- screenplay / duration helpers -----------------------------------------

export function estimateDuration(text = '', action = '') {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  if (!words) return action ? 2.2 : 1.6;
  return round(clamp(words / 2.6 + 1.0, 1.4, 7.5), 1);
}

function sceneSourceLines(scene) {
  for (const rows of [scene?.lines, scene?.turns, scene?.spokenTurns, scene?.dialogue]) {
    if (Array.isArray(rows) && rows.length) return rows.filter(l => l && typeof l === 'object');
  }
  return [];
}

function resolveSpeakerRef(ref, actors, byKey) {
  if (ref === null || ref === undefined || ref === -1) return null;
  if (Number.isInteger(ref)) return actors[ref]?.id ?? null;
  if (typeof ref === 'number') return null;
  const key = String(ref).trim().toLowerCase();
  if (!key || key === 'narrator' || key === 'none' || key === 'null') return null;
  return byKey.get(key) ?? null;
}

// ---- props ------------------------------------------------------------------

const PROP_KEYWORDS = [
  [/\b((?:railway|station|platform)\s+clock|clock showing 11:47)\b/i, 'clock'],
  [/\b(historical map|town map|documentary map)\b/i, 'map'],
  [/\b(detective notebook|clue notebook|case notes)\b/i, 'notebook'],
  [/\b(serving plate|dinner plate|dropped plate)\b/i, 'plate'],
  [/\b(pothole sign|pothole marker|landmark pothole)\b/i, 'pothole'],
  [/\b(spacecraft console|bridge console|ship console)\b/i, 'console'],
  [/\b(spacecraft viewport|bridge viewport|view[- ]?port)\b/i, 'viewport'],
  [/\b(orbital planet|second earth)\b/i, 'planet'],
  [/\b(microphone|\bmic\b)/i, 'mic'],
  [/\b(espresso machine|coffee machine|coffee maker)\b/i, 'coffee-machine'],
  [/\b(barista wand|steam wand|wand)\b/i, 'counter'],
  [/\b(cup|mug|coffee|tea|latte|espresso)\b/i, 'cup'],
  [/\b(birthday cake|wedding cake|cake|cupcakes?)\b/i, 'cake'],
  [/\b(bouquet|flowers?|roses?)\b/i, 'bouquet'],
  [/\b(balloons?)\b/i, 'balloons'],
  [/\b(podium|lectern)\b/i, 'podium'],
  [/\b((?:great\s+)?brass\s+clock(?:\s+pedestal)?|station clock|\bclock\b)/i, 'clock'],
  [/\b(pocket watch|\bwatch\b)\b/i, 'vector'],
  [/\b(brass winding key|winding key|\bkey\b)\b/i, 'vector'],
  [/\b(leather casebook|casebook|bound book|\bbook\b|journal|diary|tome)\b/i, 'book'],
  [/\b(historical map|town map|documentary map|\bmap\b|atlas)\b/i, 'map'],
  [/\b(brass shift whistle|shift whistle|\bwhistle\b)\b/i, 'vector'],
  [/\b(copper toast spoon|toast spoon|\bspoon\b|utensil)\b/i, 'vector'],
  [/\b(flour-dusted dish towel|dish towel|\btowel\b)\b/i, 'vector'],
  [/\b(worn shoebox|shoebox|shoe box)\b/i, 'vector'],
  [/\b(foundation stone|\bstone\b|cornerstone)\b/i, 'vector'],
  [/\b(clipboard|notebook|ledger|manifest|checklist|inventory|notes?)\b/i, 'clipboard'],
  [/\b(bench)\b/i, 'bench'],
  [/\b(potted plant|houseplant|\bplant\b|fern)\b/i, 'plant'],
  [/\b(floor lamp|desk lamp|\blamp\b|lantern)\b/i, 'lamp'],
  [/\b(stockpot|\bpot\b|cooking pot)\b/i, 'pot'],
  [/\b(ladle)\b/i, 'ladle'],
  [/\b(bowl)\b/i, 'bowl'],
  [/\b(tray)\b/i, 'tray'],
  [/\b(telephone|phone|handset|receiver)\b/i, 'phone'],
  [/\b(refrigerator|fridge)\b/i, 'fridge'],
  [/\b(dishwasher)\b/i, 'dishwasher'],
  [/\b(milk carton|carton)\b/i, 'carton'],
  [/\b(archive box|storage box|delivery box|cardboard box|toolbox|ammo box|crate|\bbox\b|parcel|package|file folder|casket)\b/i, 'box'],
  [/\b(console|terminal|monitor|view ?screen|display|sign|plaque|billboard|poster|board|screen)\b/i, 'sign'],
  [/\b(counter|bar|service desk|reception desk)\b/i, 'counter'],
  [/\b(table|desk|workbench|worktable)\b/i, 'table'],
  [/\b(chair|stool|seat)\b/i, 'chair'],
];
const PORTABLE = new Set(['cup', 'phone', 'clipboard', 'mic', 'bowl', 'ladle', 'tray']);
const PROP_SIZE = { cup: [80, 90], mic: [86, 142], chair: [185, 242], bench: [414, 209], counter: [482, 178], box: [156, 154], table: [340, 176], sign: [248, 242], plant: [240, 255], lamp: [180, 332], cake: [150, 130], tray: [220, 80], bouquet: [120, 150], balloons: [140, 190], podium: [160, 250], clipboard: [80, 100], phone: [90, 80], pot: [150, 110], ladle: [40, 90], bowl: [110, 70], dish: [150, 60], carton: [100, 130], fridge: [200, 330], dishwasher: [220, 260], clock: [160, 280], map: [240, 180], notebook: [100, 130], plate: [180, 50], book: [110, 100], console: [240, 140], viewport: [200, 180], planet: [140, 140], espresso: [160, 180], pothole: [160, 210], vector: [180, 180] };
const OWNER_OFFSETS = {
  cup: { x: 62, y: -150, scale: 0.42 }, phone: { x: 60, y: -150, scale: 0.42 }, clipboard: { x: -58, y: -152, scale: 0.46 },
  mic: { x: 58, y: -160, scale: 0.46 }, bowl: { x: 58, y: -140, scale: 0.42 }, ladle: { x: 52, y: -150, scale: 0.42 }, tray: { x: 60, y: -140, scale: 0.46 },
};

export function normalizePropToken(text) {
  return String(text ?? '').trim().toLowerCase().replace(/^prop[_-]+/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function propKindFor(text) {
  const s = normalizePropToken(text);
  if (!s) return 'vector';
  if (s === 'coffee machine' || s === 'espresso machine' || s === 'coffee maker') return 'coffee-machine';
  if (s === 'espresso') return 'espresso';
  if (propKinds.includes(s)) return s;
  for (const [pattern, kind] of PROP_KEYWORDS) if (pattern.test(s)) return kind;
  const hero = resolveHeroProp(s);
  if (hero.kind === 'box') return 'box';
  if (hero.kind === 'vector' || !propKinds.includes(hero.kind)) return 'vector';
  return hero.kind;
}

export function resolvePropKind(prop) {
  if (typeof prop === 'string') return propKindFor(prop);
  if (!prop || typeof prop !== 'object') return 'vector';
  const kindText = normalizePropToken(prop.kind);
  const labelText = normalizePropToken([prop.label, prop.name, prop.description, prop.prompt, prop.type].filter(Boolean).join(' '));
  const combined = `${kindText} ${labelText}`.trim();
  if (/\b(espresso machine|coffee machine|coffee maker)\b/.test(combined) || kindText === 'coffee machine' || kindText === 'espresso machine') {
    return 'coffee-machine';
  }
  const rawKind = String(prop.kind ?? '').trim().toLowerCase();
  if (rawKind === 'box' && resolveHeroProp(combined || labelText).kind !== 'box') {
    return propKindFor(combined || labelText);
  }
  if (propKinds.includes(rawKind) && rawKind !== 'box') return rawKind;
  if (rawKind === 'vector') return 'vector';
  return propKindFor(combined || kindText);
}

function parsePropSpec(raw, { present, actorById, index, warnings }) {
  if (raw === null || raw === undefined) return null;
  let obj;
  if (typeof raw === 'string') obj = { label: raw };
  else if (isObj(raw)) obj = { ...raw };
  else return null;
  const desc = str(obj.description ?? obj.prompt ?? obj.name ?? obj.label ?? obj.type ?? obj.kind);
  let kind = resolvePropKind(obj);
  if (kind !== 'coffee-machine' && obj.art !== undefined && !propKinds.includes(kind)) kind = 'vector';
  let art;
  if (kind === 'coffee-machine') {
    kind = 'vector';
    try { art = normalizeVectorArt(createPropArt('coffee-machine', { label: obj.label || obj.name || 'espresso' })); }
    catch (error) { warnings.push(`Coffee-machine art skipped: ${error.message}`); return null; }
  } else if (kind === 'vector') {
    try {
      art = obj.art !== undefined
        ? normalizeVectorArt(obj.art)
        : normalizeVectorArt(createPropArt(resolveHeroProp(desc || obj.label || obj.name || obj.kind).art || 'generic-hero', { label: obj.label || obj.name || desc }));
    } catch (error) { warnings.push(`Invalid vector prop art skipped: ${error.message}`); return null; }
  }
  const prop = { kind };
  const label = cut(obj.label ?? obj.name ?? obj.title, 100);
  if (label) prop.label = label.toUpperCase();
  if (typeof obj.color === 'string' && /^#[0-9a-f]{6}$/i.test(obj.color)) prop.color = obj.color.toLowerCase();
  // Owner hint resolves against present actors.
  let owner = null;
  const ownerRaw = obj.ownerId ?? obj.owner ?? obj.holder ?? obj.actorId;
  if (ownerRaw !== undefined && ownerRaw !== null) owner = resolveSpeakerRef(ownerRaw, [...actorById.values()], new Map([...actorById.values()].flatMap(a => [[a.id.toLowerCase(), a.id], [a.name.toLowerCase(), a.id]])));
  if (owner && !present.has(owner)) owner = null;
  if (!owner && PORTABLE.has(kind) && obj.attach !== false) {
    if (obj.autoOwner === false) owner = null;
    else owner = present.has(obj.autoOwner) ? obj.autoOwner : null;
  }
  if (owner) prop.ownerId = owner;
  const pos = {};
  if (owner) {
    const off = OWNER_OFFSETS[kind] ?? { x: 60, y: -150, scale: 0.44 };
    pos.x = Number.isFinite(obj.x) ? clamp(obj.x, -240, 240) : off.x;
    pos.y = Number.isFinite(obj.y) ? clamp(obj.y, -380, -30) : off.y;
    pos.scale = Number.isFinite(obj.scale) ? clamp(obj.scale, 0.05, 2) : off.scale;
  } else if (Number.isFinite(obj.x) && Number.isFinite(obj.y)) {
    pos.x = clamp(obj.x, 60, 1220);
    pos.y = clamp(obj.y, 300, 680);
    if (Number.isFinite(obj.scale)) pos.scale = clamp(obj.scale, 0.1, 2.5);
  }
  if (Number.isFinite(obj.z)) prop.z = obj.z;
  if (Number.isFinite(obj.rotation)) prop.rotation = clamp(obj.rotation, -360, 360);
  if (obj.flip === true) prop.flip = true;
  if (Number.isFinite(obj.start) && obj.start >= 0) prop.start = obj.start;
  if (Array.isArray(obj.path)) {
    const path = obj.path.filter(k => isObj(k) && Number.isFinite(k.at) && Number.isFinite(k.x) && Number.isFinite(k.y))
      .map(k => ({ at: Math.max(0, k.at), x: clamp(k.x, 40, 1240), y: clamp(k.y, 280, 690), ...(Number.isFinite(k.scale) ? { scale: clamp(k.scale, 0.05, 2.5) } : {}) }))
      .sort((a, b) => a.at - b.at);
    const increasing = path.filter((k, i) => i === 0 || k.at > path[i - 1].at);
    if (increasing.length) prop.path = increasing;
  }
  if (art) prop.art = art;
  prop._raw = { x: pos.x, y: pos.y, scale: pos.scale, hasXY: Number.isFinite(pos.x) && Number.isFinite(pos.y) && !owner };
  prop._desc = desc;
  return prop;
}

function gatherPropSpecs(scene, hint, lines, actorById, present) {
  const out = [];
  const add = (raw, meta = {}) => {
    if (Array.isArray(raw)) { raw.forEach(r => add(r, meta)); return; }
    if (raw === null || raw === undefined) return;
    if (isObj(raw) && !raw.kind && !raw.label && !raw.art && !raw.type && !raw.description && !raw.name) {
      // A map keyed by prop id: {cup: {kind:'cup',...}, ...} or {props:[...]}.
      if (Array.isArray(raw.props)) raw.props.forEach(r => add(r, meta));
      else for (const [key, value] of Object.entries(raw)) {
        if (key === 'props' || value === null || value === undefined) continue;
        if (isObj(value)) add({ id: key, ...(typeof value.kind === 'string' || typeof value.type === 'string' || typeof value.label === 'string' ? value : { label: key, ...value }) }, meta);
        else add(typeof value === 'string' ? { id: key, label: value } : null, meta);
      }
      return;
    }
    out.push({ ...meta, raw });
  };
  add(scene?.props);
  add(hint?.props);
  add(hint?.prop);
  // Line-level prop hints: the line's speaker holds or uses it.
  for (const line of lines) {
    if (!line.prop) continue;
    const owner = line.actorId && present.has(line.actorId) ? line.actorId : null;
    // A bare kind ("cake") is not a caption to print on the object.
    const raw = typeof line.prop !== 'string' ? line.prop : propKinds.includes(line.prop) && line.prop !== 'vector' ? { kind: line.prop } : { label: line.prop };
    add(raw, { reference: true, ...(owner ? { autoOwner: owner } : {}) });
  }
  return out;
}

const LOCATION_AUTO_PROPS = {
  library: [{ kind: 'table', x: 640, y: 512, scale: 0.92 }, { kind: 'lamp' }, { kind: 'box', label: 'ARCHIVE' }],
  restaurant: [{ kind: 'table', x: 640, y: 512, scale: 0.86 }, { kind: 'cup' }, { kind: 'chair' }],
  cafe: [{ kind: 'table', x: 640, y: 512, scale: 0.88 }, { kind: 'cup' }, { kind: 'plant' }],
  kitchen: [{ kind: 'counter', x: 250, y: 520, scale: 0.82 }, { kind: 'pot' }],
  banquet: [{ kind: 'table', x: 640, y: 510, scale: 0.9 }, { kind: 'cake', x: 660, y: 500, scale: 0.55 }, { kind: 'balloons' }],
  classroom: [{ kind: 'table', x: 640, y: 512, scale: 0.9 }, { kind: 'clipboard' }, { kind: 'sign', label: 'LESSON' }],
  park: [{ kind: 'bench', x: 640, y: 520, scale: 0.9 }, { kind: 'plant' }],
  street: [{ kind: 'lamp' }, { kind: 'box', label: 'DELIVERY' }],
  apartment: [{ kind: 'chair' }, { kind: 'lamp' }, { kind: 'cup' }],
  studio: [{ kind: 'table', x: 640, y: 512, scale: 0.86 }, { kind: 'sign' }, { kind: 'chair' }],
  'dining-room': [{ kind: 'table', x: 640, y: 512, scale: 0.9 }, { kind: 'cake', x: 660, y: 500, scale: 0.55 }, { kind: 'tray' }],
  railway: [{ kind: 'clock', x: 640, y: 520, scale: 0.72, label: '11:47' }, { kind: 'bench' }, { kind: 'sign', label: 'PLATFORM' }],
  'mining-town': [{ kind: 'sign', label: 'MINE' }, { kind: 'map' }, { kind: 'lamp' }],
  archive: [{ kind: 'table', x: 640, y: 512, scale: 0.9 }, { kind: 'map' }, { kind: 'book' }],
  'town-hall': [{ kind: 'podium', x: 640, y: 530, scale: 0.86 }, { kind: 'mic' }, { kind: 'pothole', label: 'POTHOLE' }],
  spacecraft: [{ kind: 'console', x: 280, y: 520, scale: 0.8 }, { kind: 'viewport', x: 980, y: 500, scale: 0.78 }],
  orbit: [{ kind: 'planet', x: 980, y: 480, scale: 0.9 }, { kind: 'viewport' }],
  'detective-office': [{ kind: 'table', x: 560, y: 512, scale: 0.88 }, { kind: 'notebook' }, { kind: 'phone' }, { kind: 'lamp' }],
};

function placeProp(prop, ctx) {
  const { actorXs, taken, present, actors, index, kindCounts } = ctx;
  const [bw, bh] = PROP_SIZE[prop.kind] ?? [180, 180];
  const raw = prop._raw ?? {};
  delete prop._raw;
  if (prop.ownerId) {
    // Owner props use rig-local offsets from the owner's feet.
    const off = OWNER_OFFSETS[prop.kind] ?? { x: 60, y: -150, scale: 0.44 };
    prop.x = Number.isFinite(raw.x) ? raw.x : off.x;
    prop.y = Number.isFinite(raw.y) ? raw.y : off.y;
    prop.scale = raw.scale ?? off.scale;
    return prop;
  }
  if (raw.hasXY) {
    prop.x = clamp(raw.x, 40, 1240); prop.y = clamp(raw.y, 300, 680);
    if (raw.scale !== undefined) prop.scale = raw.scale;
    return prop;
  }
  const scale = raw.scale ?? (prop.kind === 'table' ? 0.88 : prop.kind === 'plant' || prop.kind === 'counter' ? 0.82 : 0.78);
  const w = bw * scale, h = bh * scale;
  // 1) Wide base props (tables/counters) sit behind the actors, centred between them.
  if (prop.kind === 'table' || prop.kind === 'counter') {
    const cx = prop.kind === 'table' ? 640 : (actorXs.length && actorXs[0] > 300 ? 210 : 1070);
    const y = clamp(520, 420, 660);
    if (taken.every(t => Math.abs(t.x - cx) > (t.w + w) * 0.35 || Math.abs(t.y - y) > 70)) {
      prop.x = cx; prop.y = y; prop.scale = scale;
      taken.push({ x: cx, y, w, h });
      return prop;
    }
  }
  // 2) Free-standing props: edges/back spots clear of every actor's face.
  const spots = [
    { x: w / 2 + 18, y: 560 }, { x: 1280 - w / 2 - 18, y: 560 },
    { x: w / 2 + 26, y: 470 }, { x: 1280 - w / 2 - 26, y: 470 },
    { x: 250, y: 622 }, { x: 1030, y: 622 }, { x: 640, y: 500 },
  ];
  const jitter = (fnv(prop.id, index) - 0.5) * 36;
  for (const spot of spots) {
    const x = clamp(spot.x + (Math.abs(spot.x - 640) < 100 ? 0 : jitter), w / 2 + 6, 1280 - w / 2 - 6);
    const y = spot.y;
    const clearActor = actorXs.every(ax => Math.abs(ax - x) > w / 2 + 64 || spot.y < 505);
    const clearProp = taken.every(t => Math.abs(t.x - x) > (t.w + w) * 0.42 || Math.abs(t.y - y) > 110);
    if (clearActor && clearProp) {
      prop.x = round(x, 1); prop.y = y; prop.scale = scale;
      taken.push({ x, y, w, h });
      return prop;
    }
  }
  return null; // no safe spot: skip rather than float a prop over a face
}

// blockingForScene(scene, castIds, existingPlot) -> { placements, props, entrances, exits, warnings }
//   scene: screenplay scene ({id,title,location,lines,props,...})
//   castIds: actor ids present in the scene
//   existingPlot: optional { positions: {actorId:{x,y,scale}}, presentIds: [], location, nextPresentIds: [],
//     sceneIndex, hints: sceneDirections[sceneId], actors: [...], warnings: [] }
export function blockingForScene(scene, castIds = [], existingPlot = {}) {
  const warnings = [];
  const hint = existingPlot.hints ?? {};
  const actors = Array.isArray(existingPlot.actors) ? existingPlot.actors : null;
  const actorById = new Map((actors ?? castIds.map(id => ({ id, name: id, role: '' }))).map(a => [a.id, a]));
  const presentOrder = [...new Set((Array.isArray(castIds) ? castIds : []).filter(id => actorById.has(id) || actors === null))];
  const n = presentOrder.length;
  const sceneIndex = Number.isInteger(existingPlot.sceneIndex) ? existingPlot.sceneIndex : 0;
  const positions = existingPlot.positions ?? {};
  const prevPresent = new Set(Array.isArray(existingPlot.presentIds) ? existingPlot.presentIds : []);
  const nextPresent = new Set(Array.isArray(existingPlot.nextPresentIds) ? existingPlot.nextPresentIds : []);
  const sameLocation = existingPlot.location !== undefined && existingPlot.location === scene.location;

  // ---- horizontal marks ----
  const slots = n <= 1 ? [620] : n === 2 ? [435, 845] : n === 3 ? [315, 640, 965] : n === 4 ? [235, 505, 775, 1045]
    : n === 5 ? [180, 400, 620, 840, 1090] : Array.from({ length: n }, (_, i) => 160 + (960 * i) / (n - 1));
  const scale = n <= 2 ? 0.94 : n === 3 ? 0.9 : n === 4 ? 0.86 : n === 5 ? 0.82 : 0.78;
  const baseY = 580;
  const designed = SET_DESIGNS[resolveSetId(scene.location)] ?? SET_DESIGNS[scene.location];
  const designedMarks = designed && ['dining-room', 'railway', 'mining-town', 'archive', 'town-hall', 'spacecraft', 'orbit', 'detective-office'].includes(scene.location)
    ? designed.staging : null;
  const marks = new Map();
  presentOrder.forEach((actorId, i) => {
    const prev = positions[actorId];
    if (prev && sameLocation && Number.isFinite(prev.x) && Math.abs(prev.x - 640) < 500) {
      marks.set(actorId, { x: clamp(prev.x, 150, 1130), y: clamp(Number.isFinite(prev.y) ? prev.y : baseY, 520, 620), scale: Number.isFinite(prev.scale) ? clamp(prev.scale, 0.7, 1.05) : scale });
    } else if (designedMarks && i < designedMarks.length && n <= designedMarks.length) {
      const mark = designedMarks[i];
      marks.set(actorId, { x: round(clamp(mark.x, 150, 1130), 1), y: round(clamp(mark.y, 520, 620), 1), scale });
    } else {
      const jitter = (fnv(scene.id ?? '', actorId, 'mark') - 0.5) * 22;
      const yJitter = (fnv(scene.id ?? '', actorId, 'y') - 0.5) * 10;
      marks.set(actorId, { x: round(clamp(slots[i] + (n > 1 ? jitter : 0), 150, 1130), 1), y: round(baseY + yJitter, 1), scale });
    }
  });
  // Authored placement hints (sceneDirections[sceneId].placements) override marks.
  const authored = hint.placements && typeof hint.placements === 'object' && !Array.isArray(hint.placements) ? hint.placements : {};
  const authoredEntries = [
    ...Object.entries(authored),
    ...(Array.isArray(hint.placements) ? hint.placements.map(value => [value?.actorId || value?.id, value]) : []),
    ...(Array.isArray(hint.actors) ? hint.actors.map(value => [value?.actorId || value?.id, value]) : []),
  ];
  for (const [key, value] of authoredEntries) {
    if (!isObj(value)) continue;
    const actorId = presentOrder.find(id => id === key || actorById.get(id)?.name?.toLowerCase() === String(key || '').toLowerCase());
    if (!actorId) continue;
    const mark = marks.get(actorId);
    if (Number.isFinite(value.x)) mark.x = clamp(value.x, 120, 1160);
    if (Number.isFinite(value.y)) mark.y = clamp(value.y, 500, 640);
    if (Number.isFinite(value.scale)) mark.scale = clamp(value.scale, 0.5, 1.4);
  }

  // ---- line timing for entrances/exits ----
  const sceneLines = Array.isArray(scene.lines) ? scene.lines : [];
  const actorTimes = new Map(); // actorId -> {firstStart, lastEnd, count}
  let clock = 0, total = 0;
  for (const line of sceneLines) {
    const d = Number.isFinite(line.duration) ? line.duration : 2;
    const actorId = line.actorId;
    if (actorId) {
      const cur = actorTimes.get(actorId) ?? { firstStart: Infinity, lastEnd: -Infinity, count: 0 };
      cur.firstStart = Math.min(cur.firstStart, clock); cur.lastEnd = Math.max(cur.lastEnd, clock + d); cur.count++;
      actorTimes.set(actorId, cur);
    }
    clock += d; total = clock;
  }

  const placements = [];
  const entrances = [], exits = [];
  presentOrder.forEach((actorId) => {
    const mark = marks.get(actorId);
    const flip = mark.x > 640;
    const times = actorTimes.get(actorId);
    const placement = { actorId, x: mark.x, y: mark.y, scale: mark.scale, flip };
    // Entrance: a character joining after the first scene walks on from the
    // nearest wing before their first beat.
    if (sceneIndex > 0 && !prevPresent.has(actorId) && times && total >= 4.5) {
      const enterAt = 1.0;
      if (times.firstStart + 0.8 >= enterAt + 0.4) {
        const side = mark.x < 640 ? -1 : 1;
        placement.x = side < 0 ? -150 : 1430; placement.y = mark.y; placement.scale = mark.scale;
        placement.path = [{ at: enterAt, x: mark.x, y: mark.y, scale: mark.scale }];
        entrances.push({ actorId, at: enterAt, from: side < 0 ? 'left' : 'right' });
      }
    }
    // Exit: after their final beat in a non-final scene, walk off toward the
    // nearest wing (skipped when the character is needed in the next scene).
    if (times && sceneIndex < (existingPlot.sceneCount ?? Infinity) - 1 && !nextPresent.has(actorId) && total - times.lastEnd >= 1.9 && total >= 6) {
      const exitAt = round(times.lastEnd + 0.15, 2), exitEnd = round(exitAt + 1.1, 2);
      if (exitEnd <= total - 0.1) {
        if (placement.x < 0 || placement.x > 1280) {
          // Entering and exiting in the same scene: append to the entrance path.
          placement.path.push({ at: exitAt, x: mark.x, y: mark.y, scale: mark.scale }, { at: exitEnd, x: mark.x < 640 ? -150 : 1430, y: mark.y, scale: mark.scale });
        } else {
          placement.path = [{ at: exitAt, x: mark.x, y: mark.y, scale: mark.scale }, { at: exitEnd, x: mark.x < 640 ? -150 : 1430, y: mark.y, scale: mark.scale }];
        }
        exits.push({ actorId, at: round(exitAt, 2), atEnd: exitEnd, to: mark.x < 640 ? 'left' : 'right' });
      }
    }
    placements.push(placement);
  });

  // ---- props ----
  const present = new Set(presentOrder);
  const usedIds = new Set([...actorById.keys()]);
  const specs = gatherPropSpecs(scene, hint, sceneLines, actorById, present);
  // Location signature props (1–2) when the authored list leaves the stage bare.
  const authoredKinds = new Set();
  const parsed = [];
  for (const spec of specs) {
    const prop = parsePropSpec(spec.raw, { present, actorById, index: parsed.length, warnings });
    if (!prop) continue;
    // The same prop is often listed in both the screenplay scene and the
    // director hints: keep one copy rather than stacking duplicates.
    if (parsed.some(p => p.kind === prop.kind && (p.label ?? '') === (prop.label ?? ''))) continue;
    // A line names the object it handles; that is a reference, not a second copy.
    if (spec.reference && (parsed.some(p => p.kind === prop.kind && prop.kind !== 'vector')
      || (!PORTABLE.has(prop.kind) && (LOCATION_AUTO_PROPS[scene.location] ?? LOCATION_AUTO_PROPS.studio).some(auto => auto.kind === prop.kind)))) continue;
    if (spec.autoOwner && !prop.ownerId && PORTABLE.has(prop.kind)) {
      prop.ownerId = spec.autoOwner;
      const off = OWNER_OFFSETS[prop.kind] ?? { x: 60, y: -150, scale: 0.44 };
      if (!prop._raw?.hasXY) { prop._raw = { ...(prop._raw ?? {}), x: off.x, y: off.y, scale: off.scale, hasXY: false }; }
      else prop._raw = { ...prop._raw, hasXY: false };
    }
    if (!prop.ownerId && PORTABLE.has(prop.kind) && presentOrder.length && prop.kind !== 'cup' && prop.kind !== 'phone' && prop.kind !== 'clipboard' && prop.kind !== 'mic') {
      prop.ownerId = presentOrder[Math.floor(fnv(scene.id ?? '', prop.kind) * presentOrder.length)];
    }
    parsed.push(prop);
    authoredKinds.add(prop.kind);
  }
  // Auto-attach portable props to a present actor when no owner was hinted.
  const autoAttach = new Set(['cup', 'phone', 'clipboard', 'mic']);
  for (const prop of parsed) {
    if (prop.ownerId || !autoAttach.has(prop.kind) || !presentOrder.length) continue;
    const preferRole = /librar|archiv|curator|detective|sleuth|reporter|journalist|operator|comm|pilot|chef|barista|host|manager|clerk/i;
    const withRole = presentOrder.find(id => preferRole.test(actorById.get(id)?.role ?? ''));
    prop.ownerId = prop.kind === 'mic' ? presentOrder[0] : (withRole && (prop.kind === 'clipboard' || prop.kind === 'phone') ? withRole : presentOrder[Math.floor(fnv(scene.id ?? '', prop.kind, 'owner') * presentOrder.length)]);
    const off = OWNER_OFFSETS[prop.kind] ?? { x: 60, y: -150, scale: 0.44 };
    prop.x = off.x; prop.y = off.y; prop.scale = off.scale;
  }
  const have = new Set(parsed.map(p => p.kind));
  for (const auto of LOCATION_AUTO_PROPS[scene.location] ?? LOCATION_AUTO_PROPS.studio) {
    if (parsed.length >= 6) break;
    if (have.has(auto.kind)) continue;
    const spec = { ...auto };
    if (PORTABLE.has(auto.kind) && presentOrder.length) {
      const owner = presentOrder[Math.floor(fnv(scene.id ?? '', auto.kind, 'auto') * presentOrder.length)];
      const off = OWNER_OFFSETS[auto.kind] ?? { x: 60, y: -150, scale: 0.44 };
      parsed.push({ kind: auto.kind, ...(auto.label ? { label: auto.label } : {}), ownerId: owner, x: off.x, y: off.y, scale: off.scale });
    } else {
      parsed.push(spec);
    }
    have.add(auto.kind);
  }
  // Cap per scene and assign ids / coordinates.
  const actorXs = placements.filter(p => !p.path || position(p, 0)?.x > 0).map(p => marks.get(p.actorId).x);
  const taken = [];
  const props = [];
  const kindCounts = {};
  for (const prop of parsed.slice(0, 7)) {
    if (prop.kind === 'vector' && !prop.art) continue;
    const baseId = prop.id ? slugId(prop.id, 'prop') : `prop-${prop.kind}`;
    const id = uniqueId(baseId, usedIds, 'prop');
    const candidate = { id, ...prop };
    const placed = placeProp(candidate, { actorXs, taken, present, actors, index: props.length, kindCounts });
    if (!placed) { warnings.push(`Scene ${scene.id ?? ''}: prop "${prop.label ?? prop.kind}" had no clear stage spot and was skipped.`); continue; }
    // Final hardening: labels, numbers, owner existence.
    if (placed.label !== undefined) placed.label = cut(placed.label, 100) || undefined;
    if (placed.label === undefined) delete placed.label;
    if (placed.ownerId && !present.has(placed.ownerId)) delete placed.ownerId;
    for (const key of ['x', 'y']) if (!Number.isFinite(placed[key])) placed[key] = key === 'x' ? 640 : 560;
    if (placed.scale !== undefined) placed.scale = clamp(placed.scale, 0.02, 10);
    if (placed.path) {
      for (const k of placed.path) { k.x = clamp(k.x, 20, 1260); k.y = clamp(k.y, 280, 690); if (k.scale !== undefined) k.scale = clamp(k.scale, 0.02, 10); }
    }
    props.push(placed);
  }
  return { placements, props, entrances, exits, warnings };
}

// ---- camera -----------------------------------------------------------------

export function cameraFormatFor(project = {}, creative = {}) {
  const brief = creative.brief?.structured ?? project.brief?.structured ?? {};
  const dir = creative.direction ?? {};
  const camHints = [dir.camera, creative.visual?.camera, creative.screenplay?.camera, creative.camera].filter(Boolean);
  for (const hint of camHints) {
    const id = typeof hint === 'string' ? hint : hint?.format ?? hint?.strategy ?? hint?.formatId;
    if (typeof id === 'string' && Object.hasOwn(formatProfiles, id)) return id;
  }
  // Scene-level camera hints may name a format.
  for (const d of Object.values(creative.sceneDirections ?? {})) {
    const hint = d?.camera;
    const id = typeof hint === 'string' ? hint : hint?.format ?? hint?.strategy;
    if (typeof id === 'string' && Object.hasOwn(formatProfiles, id)) return id;
  }
  const text = [brief.genre, brief.tone, project.brief?.raw, creative.concept?.genre, creative.concept?.tone, creative.visual?.genre, creative.outline?.genre, project.title]
    .filter(Boolean).join(' ');
  if (/\b(sitcom|multi-?cam|laugh track)\b/i.test(text)) return 'sitcom';
  if (/\b(mystery|detective|whodunit|noir|sleuth|suspense|thriller|clue)\b/i.test(text)) return 'mystery';
  if (/\b(news|bulletin|newscast|anchor)\b/i.test(text)) return 'news';
  if (/\b(documentary|mockumentary|nature)\b/i.test(text)) return 'documentary';
  if (/\b(game ?show|quiz|trivia)\b/i.test(text)) return 'game-show';
  if (/\b(talk show|chat show|interview show|late[- ]night)\b/i.test(text)) return 'interview';
  if (/\b(debate|town hall|panel discussion)\b/i.test(text)) return 'debate';
  if (/\b(action|adventure|chase|heist)\b/i.test(text) && !/\b(comedy|parody|sitcom)\b/i.test(text)) return 'action';
  if (/\b(drama|romance|romantic|tragedy)\b/i.test(text) && !/\b(comedy|parody)\b/i.test(text)) return 'drama';
  return 'comedy';
}

const SHOT_ALIASES = {
  wide: 'wide', establishing: 'wide', master: 'wide', group: 'wide', 'two-shot': 'two', two: 'two', 'two-shot-dialogue': 'two',
  close: 'close', 'close-up': 'close', 'speaker-close-up': 'close', single: 'close', closeup: 'close',
  medium: 'medium', 'medium-speaker': 'medium', 'over-the-shoulder': 'ots', ots: 'ots',
  reaction: 'reaction', 'reaction-close-up': 'reaction', cutaway: 'reaction', 'reaction-cutaway': 'reaction',
  insert: 'insert', prop: 'insert', left: 'left', right: 'right', cut: 'wide',
  'character-reveal': 'wide', tracking: 'medium', 'comedy-hold': 'medium', 'dramatic-push-in': 'close',
  map: 'insert', 'talking-head': 'medium', 'audience-reaction': 'wide',
};

function normalizeCameraHint(entry, ctx) {
  if (!isObj(entry)) return null;
  if (entry.camera && isObj(entry.camera)) return { camera: entry.camera };
  const rawKind = String(entry.shotType ?? entry.template ?? entry.kind ?? entry.shot ?? entry.type ?? entry.framing ?? '').toLowerCase().trim();
  if (!rawKind) return null;
  const kind = SHOT_ALIASES[rawKind] ?? SHOT_ALIASES[rawKind.replace(/^coverage\./, '').replace(/-push$|-drift$|-static$|-track$|-medium$|-speaker$/, '')] ?? null;
  if (!kind) return null;
  const resolveIds = (list) => {
    const out = [];
    for (const ref of Array.isArray(list) ? list : list ? [list] : []) {
      if (typeof ref !== 'string') continue;
      const key = ref.toLowerCase();
      const actorId = ctx.actorKeys.get(key);
      if (actorId && ctx.present.has(actorId)) { out.push(actorId); continue; }
      const prop = ctx.props.find(p => p.id.toLowerCase() === key || (p.label && p.label.toLowerCase() === key) || p.kind === key);
      if (prop) out.push(prop.id);
    }
    return [...new Set(out)];
  };
  const speaker = ctx.speaker, listener = ctx.listener ?? null;
  const propId = (resolveIds(entry.prop ?? entry.props).find(id => ctx.propIds.has(id))) ?? null;
  let focus = resolveIds(entry.focus ?? entry.targets ?? entry.actor ?? entry.actorId ?? entry.target);
  let shot = ['wide', 'left', 'right'].includes(entry.shot) ? entry.shot : 'auto';
  let zoom = Number.isFinite(entry.zoom) ? clamp(entry.zoom, 0.5, 5) : undefined;
  if (kind === 'wide') { focus = []; shot = 'wide'; if (zoom === undefined) zoom = 1.05; }
  else if (kind === 'left' || kind === 'right') { shot = kind; focus = [...new Set([speaker, ...focus].filter(Boolean))]; if (zoom === undefined) zoom = 1.8; }
  else if (kind === 'close') { focus = focus.length ? focus : [speaker]; shot = 'auto'; if (zoom === undefined) zoom = 2.5; }
  else if (kind === 'medium') { focus = focus.length ? focus : [speaker]; shot = 'auto'; if (zoom === undefined) zoom = 1.9; }
  else if (kind === 'two') { focus = focus.length >= 2 ? focus : [...new Set([speaker, listener].filter(Boolean))]; shot = 'auto'; if (zoom === undefined) zoom = 1.65; }
  else if (kind === 'ots') { focus = focus.length >= 2 ? focus : [...new Set([speaker, listener].filter(Boolean))]; shot = 'auto'; if (zoom === undefined) zoom = 2.1; }
  else if (kind === 'reaction') { focus = focus.length ? focus : [listener || ctx.others[0] || speaker]; shot = 'auto'; if (zoom === undefined) zoom = 2.2; }
  else if (kind === 'insert') { focus = focus.length ? focus : [propId ?? (entry.prop ? null : ctx.props[0]?.id)].filter(Boolean); shot = 'auto'; if (zoom === undefined) zoom = 2.0; }
  if (!focus.length && shot === 'auto') return null;
  if (!focus.every(id => ctx.actorIds.has(id) || ctx.propIds.has(id))) return null;
  return { shot, focus, ...(zoom !== undefined ? { zoom } : {}) };
}

// planCamera(episode, project, options) -> { episode, plan, diagnostics, warnings }
export function planCamera(episode, project = {}, options = {}) {
  const ep = structuredClone(episode);
  const warnings = [];
  if (!ep?.stage || !Array.isArray(ep.lines)) return { episode: ep, plan: [], diagnostics: null, warnings: ['No stage episode to direct.'] };
  const creative = project?.creative ?? {};
  const sceneById = new Map(ep.stage.scenes.map(s => [s.id, s]));
  const actorKeys = new Map();
  for (const a of ep.stage.actors) { actorKeys.set(a.id.toLowerCase(), a.id); if (a.name) actorKeys.set(a.name.toLowerCase(), a.id); }
  let format = options.format && Object.hasOwn(formatProfiles, options.format) ? options.format : cameraFormatFor(project, creative);
  const overrides = {};
  const ordinal = new Map();
  // Resolve the speaker/listener context per line for authored camera hints.
  const ctxForLine = (index) => {
    const line = ep.lines[index];
    const scene = sceneById.get(line.sceneId ?? ep.stage.scenes[0].id);
    const speaker = line.silent ? null : line.actorId ?? null;
    const visible = ep.stage.actors.filter(a => scene.placements.some(p => p.actorId === a.id && position(p, 0.5) !== null)).map(a => a.id);
    const present = new Set(visible);
    const others = visible.filter(id => id !== speaker);
    let listener = null;
    if (speaker) {
      const nextSpeaker = ep.lines.slice(index + 1).find(l => !l.silent && l.actorId && l.actorId !== speaker && present.has(l.actorId))?.actorId;
      listener = (nextSpeaker && present.has(nextSpeaker)) ? nextSpeaker : others.find(id => id === ep.lines[index - 1]?.actorId) ?? others[0] ?? null;
    }
    return {
      speaker, listener, others, present, actorKeys,
      actorIds: new Set(ep.stage.actors.map(a => a.id)), propIds: new Set(scene.props.map(p => p.id)), props: scene.props,
    };
  };
  // Scene-level camera direction hints.
  for (const scene of ep.stage.scenes) {
    const hint = creative.sceneDirections?.[scene.id]?.camera;
    if (!hint) continue;
    if (typeof hint === 'string' && Object.hasOwn(formatProfiles, hint)) { format = hint; continue; }
    if (!isObj(hint)) continue;
    const fmt = hint.format ?? hint.strategy;
    if (typeof fmt === 'string' && Object.hasOwn(formatProfiles, fmt)) format = fmt;
    const shots = Array.isArray(hint.shots) ? hint.shots : Array.isArray(hint.lines) ? hint.lines : isObj(hint.lines) ? Object.entries(hint.lines).map(([k, v]) => ({ line: Number(k), ...(isObj(v) ? v : { shot: v }) })) : [];
    for (const entry of shots) {
      if (!isObj(entry)) continue;
      // scene-relative line ordinal
      const sceneLineIdxs = ep.lines.map((l, i) => ({ l, i })).filter(({ l }) => (l.sceneId ?? ep.stage.scenes[0].id) === scene.id).map(({ i }) => i);
      let localIdx = Number.isInteger(entry.line) ? entry.line : (Number.isInteger(entry.index) ? entry.index : null);
      if (localIdx === null) continue;
      // allow absolute index too when it points into this scene
      let globalIdx = sceneLineIdxs[localIdx];
      if (globalIdx === undefined && sceneLineIdxs.includes(localIdx)) globalIdx = localIdx;
      if (globalIdx === undefined) continue;
      const ctx = ctxForLine(globalIdx);
      const mapped = normalizeCameraHint(entry, ctx);
      if (!mapped) continue;
      if (mapped.camera) { ep.lines[globalIdx].camera = mapped.camera; continue; }
      overrides[globalIdx] = mapped;
    }
  }
  ep.lines.forEach((line, index) => { if (typeof line.duration === 'number') ordinal.set(index, index); });
  const attempts = [format, ...(format !== 'comedy' ? ['comedy'] : []), ...(format !== 'drama' ? ['drama'] : [])];
  let result = null, lastError = null;
  for (const attempt of [...new Set(attempts)]) {
    try {
      result = applyCinematography(ep, {
        strategy: attempt, preserve: true, overrides,
        request: [project?.brief?.raw, creative.brief?.raw, options.request].filter(v => typeof v === 'string').join(' '),
        ...(options.cameraOptions ?? {}),
      });
      if (attempt !== format) warnings.push(`Camera fallback: ${format} failed, used ${attempt}.`);
      format = attempt;
      break;
    } catch (error) { lastError = error; }
  }
  if (result) {
    result.episode.lines = result.episode.lines.map(l => ({ ...l }));
    if (options.preserveCamerasFrom) {
      result.episode = preserveRequestedCamera(result.episode, options.preserveCamerasFrom);
    }
    return { episode: result.episode, plan: result.plan, diagnostics: result.diagnostics, format, warnings, grammar: result.grammar ?? null };
  }
  // Manual fallback: guarantee visible speaker framing even if the director throws.
  warnings.push(`Camera director failed (${lastError?.message ?? 'unknown'}); applied basic shot coverage.`);
  ep.lines.forEach((line, index) => {
    if (line.camera || line.focus?.length || line.zoom !== undefined) return;
    const ctx = ctxForLine(index);
    if (line.silent) {
      const propId = ctx.props[0]?.id;
      if (propId) { line.shot = 'auto'; line.focus = [propId]; line.zoom = 2; }
      else { line.shot = 'wide'; line.focus = []; line.zoom = 1.05; }
    } else if (ctx.speaker) {
      line.shot = 'auto'; line.focus = [ctx.speaker]; line.zoom = index % 4 === 0 ? 2.1 : index % 4 === 2 ? 2.5 : 1.85;
    } else { line.shot = 'wide'; line.focus = []; line.zoom = 1.05; }
  });
  return { episode: ep, plan: [], diagnostics: null, format, warnings };
}

export function applyCamera(episode, project = {}, options = {}) {
  return planCamera(episode, project, options).episode;
}

// ---- graphics, transitions, markers, art direction ----------------------------

const LOOK_RULES = [
  [/illustrated[- ]cartoon|saturday[- ]morning/i, 'cartoon'],
  [/retro[- ]sci-?fi|retro science[- ]fiction/i, 'science-fiction'],
  [/noir[- ]mystery|noir|mystery|detective|hardboiled|whodunit/i, 'noir'],
  [/local[- ]tv|community television|public access/i, 'retro-1990s-tv'],
  [/children'?s[- ]tv|kids tv/i, 'cartoon'],
  [/science[- ]?fiction|sci-?fi|space|spaceship|starship|futur|alien|orbit|lunar|cyber/i, 'science-fiction'],
  [/cinematic|prestige|drama|thriller/i, 'cinematic-drama'],
  [/retro[- ]?(?:1990s|90s|tv)|1990s|nineties|vhs|classic sitcom/i, 'retro-1990s-tv'],
  [/stylized[- ]?sitcom/i, 'stylized-sitcom'],
  [/illustrated[- ]?sitcom|sitcom|multi-?cam/i, 'illustrated-sitcom'],
  [/graphic[- ]?novel|comic[- ]?book|comic\b/i, 'graphic-novel'],
  [/cartoon|animated|toon/i, 'cartoon'],
  [/minimal|flat|clean vector/i, 'minimal-vector'],
  [/detailed[- ]?illustrated|storybook|painterly/i, 'detailed-illustrated'],
  [/educational|classroom|explainer/i, 'educational'],
  [/documentary|news|broadcast/i, 'documentary'],
];

export function resolveArtDirection(creative = {}, project = {}) {
  const brief = creative.brief?.structured ?? project.brief?.structured ?? {};
  const candidates = [creative.visual?.artDirection, creative.visual?.look, creative.visual?.style, creative.artDirection, creative.direction?.artDirection, brief.artDirection];
  for (const c of candidates) {
    const raw = isObj(c) ? c.id ?? c.look ?? c.name : c;
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const key = raw.toLowerCase().trim();
    if (artDirectionIds.includes(key)) return key;
    if (visualDirectionIds.includes(key)) return canonicalArtDirection(key);
    const canonical = canonicalArtDirection(key);
    if (artDirectionIds.includes(canonical)) return canonical;
    const rule = LOOK_RULES.find(([pattern]) => pattern.test(raw));
    if (rule) return rule[1];
  }
  return null;
}

function resolveTransitionSpec(raw, sceneIndex, visualTransitions) {
  const valid = t => typeof t === 'string' && transitionTypes.includes(t);
  if (isObj(raw) && valid(raw.type)) return { type: raw.type, duration: Number.isFinite(raw.duration) ? clamp(raw.duration, 0, 30) : (raw.type === 'cut' ? 0 : 0.5) };
  if (valid(raw)) return { type: raw, duration: raw === 'cut' ? 0 : 0.5 };
  // visual.transitions: array, single type string/preset, or {type, style}.
  const vt = isObj(visualTransitions) ? visualTransitions.type ?? visualTransitions.style : visualTransitions;
  if (Array.isArray(vt) && vt.length) {
    const pick = vt[(sceneIndex - 1) % vt.length];
    if (isObj(pick) && valid(pick.type)) return { type: pick.type, duration: Number.isFinite(pick.duration) ? clamp(pick.duration, 0, 30) : 0.5 };
    if (valid(pick)) return { type: pick, duration: pick === 'cut' ? 0 : 0.55 };
  } else if (valid(vt)) return { type: vt, duration: vt === 'cut' ? 0 : 0.6 };
  else if (typeof vt === 'string') {
    if (/whip/.test(vt)) return { type: 'whip', duration: 0.35 };
    if (/fade/.test(vt)) return { type: 'fade', duration: 0.6 };
    if (/wipe/.test(vt)) return { type: 'wipe', duration: 0.5 };
    if (/cross|dissolve/.test(vt)) return { type: 'crossfade', duration: 0.55 };
    if (/iris/.test(vt)) return { type: 'iris', duration: 0.5 };
    if (/cut/.test(vt)) return { type: 'cut', duration: 0 };
  }
  const cycle = ['fade', 'wipe', 'crossfade', 'iris', 'whip'];
  const type = cycle[(sceneIndex - 1) % cycle.length];
  return { type, duration: type === 'whip' ? 0.35 : 0.55 };
}

export function applyGraphicsAndTransitions(episode, project = {}, options = {}) {
  const ep = structuredClone(episode);
  if (!ep?.stage || !Array.isArray(ep.lines)) return ep;
  const creative = project?.creative ?? {};
  const g = isObj(creative.graphics) ? creative.graphics : {};
  const total = round(ep.lines.reduce((s, l) => s + (Number.isFinite(l.duration) ? l.duration : 0), 0));
  // Program-time spans of each stage scene.
  const spans = new Map(ep.stage.scenes.map(s => [s.id, { start: Infinity, end: -Infinity, lines: [] }]));
  let clock = 0;
  ep.lines.forEach((line, i) => {
    const sp = spans.get(line.sceneId ?? ep.stage.scenes[0].id) ?? spans.get(ep.stage.scenes[0].id);
    sp.start = Math.min(sp.start, clock); sp.end = Math.max(sp.end, clock + line.duration); sp.lines.push(i);
    clock += line.duration;
  });
  for (const sp of spans.values()) if (!Number.isFinite(sp.start)) sp.start = sp.end = 0;
  const sceneList = ep.stage.scenes.map(s => ({ scene: s, ...spans.get(s.id) })).filter(s => s.end > s.start);

  // ---- graphics cues ----
  const cues = [];
  const addCue = (cue, { force = false } = {}) => {
    if (!cue || !cueTypes.includes(cue.type)) return false;
    let start = Number.isFinite(cue.start) ? cue.start : 0;
    let duration = Number.isFinite(cue.duration) ? cue.duration : 3;
    if (start < 0) start = 0;
    if (start >= total) { if (!force) return false; start = Math.max(0, total - 0.5); }
    duration = clamp(duration, 0.1, 15000);
    if (start + duration > total) duration = total - start;
    if (duration < 0.1) return false;
    const out = { type: cue.type, start: round(start), duration: round(duration), title: cut(cue.title, cue.type === 'scoreboard' ? 12 : 48, cue.type === 'scoreboard' ? 'HOME AWAY' : 'TONIGHT'), detail: cut(cue.detail, cue.type === 'ticker' ? 240 : cue.type === 'scoreboard' ? 12 : 80, '') || (cue.type === 'scoreboard' ? '0 - 0' : '') };
    if (cue.type === 'scoreboard') { out.title = (out.title || 'HOME AWAY').slice(0, 12); out.detail = out.detail || '0 - 0'; }
    if (cue.type === 'chart' && Number.isInteger(cue.percent)) out.percent = clamp(cue.percent, 0, 100);
    if (cue.type === 'weather' && Number.isInteger(cue.celsius)) out.celsius = clamp(cue.celsius, -100, 100);
    cues.push(out);
    return true;
  };
  const graphicsOff = options.graphics === false || g.enabled === false;
  if (!graphicsOff) {
    const title = cut(g.title ?? ep.title, 48, 'TONIGHT');
    const cast = (ep.cast ?? []).filter(Boolean);
    const bumperSetting = g.bumper ?? g.opening;
    const bumperOff = bumperSetting === false || g.opening === false;
    let cursor = 0;
    if (!bumperOff && total >= 1.5) {
      const dur = clamp(isObj(bumperSetting) && Number.isFinite(bumperSetting.duration) ? bumperSetting.duration : Math.min(2.8, Math.max(1.2, total * 0.18)), 0.5, Math.max(0.5, total - 0.4));
      addCue({ type: 'bumper', start: 0, duration: dur,
        title: isObj(bumperSetting) ? bumperSetting.title ?? title : title,
        detail: isObj(bumperSetting) ? bumperSetting.detail ?? g.tagline ?? 'An original presentation' : g.tagline ?? 'An original presentation' });
      cursor = dur;
    }
    const lt = g.lowerThird;
    if (lt !== false && lt !== null && total - cursor >= 0.8) {
      const at = Math.max(cursor + 0.05, Math.min(isObj(lt) && Number.isFinite(lt.start) ? lt.start : cursor + 0.15, total * 0.35));
      const dur = Math.min(isObj(lt) && Number.isFinite(lt.duration) ? lt.duration : 3.4, total - at);
      addCue({ type: 'lower-third', start: at, duration: dur,
        title: sanitizeLowerThirdTitle(isObj(lt) ? lt.title ?? title : title),
        detail: isObj(lt) ? lt.detail ?? `Starring ${cast.slice(0, 3).join(' • ') || 'a new cast'}` : g.subtitle ?? `Starring ${cast.slice(0, 3).join(' • ') || 'a new cast'}` });
      cursor = at + dur;
    }
    if (ep.kind === 'documentary' && total - cursor >= 1.2) {
      const mapAt = Math.min(cursor + 0.1, Math.max(0, total - 2.4));
      addCue({ type: 'location', start: mapAt, duration: Math.min(2.4, total - mapAt), title: 'ARCHIVAL MAP', detail: 'Documentary map overlay' });
      const archiveAt = Math.min(mapAt + 2.5, Math.max(0, total - 2.2));
      if (archiveAt + 1.2 < total) addCue({ type: 'explainer', start: archiveAt, duration: Math.min(2.2, total - archiveAt), title: 'FROM THE ARCHIVE', detail: 'Historical record' });
    }
    // Scene location/lower-third cards for later scenes (skipped if they would collide).
    for (const sp of sceneList.slice(1)) {
      const dir = creative.sceneDirections?.[sp.scene.id] ?? {};
      const sc = dir.lowerThird ?? dir.titleCard;
      if (sc === false) continue;
      if (sc === undefined && g.sceneCards === false) continue;
      const at = sp.start + 0.1;
      const dur = Math.min(isObj(sc) && Number.isFinite(sc.duration) ? sc.duration : 2.6, sp.end - at, total - at);
      if (dur < 1.2) continue;
      addCue({ type: 'location', start: at, duration: dur, title: isObj(sc) ? sc.title ?? sp.scene.name : sp.scene.name, detail: isObj(sc) ? sc.detail ?? sp.scene.location : `${sp.scene.location}` });
    }
    // Authored per-scene graphics.
    for (const sp of sceneList) {
      const dir = creative.sceneDirections?.[sp.scene.id] ?? {};
      const list = Array.isArray(dir.graphics) ? dir.graphics : Array.isArray(g.scenes?.[sp.scene.id]) ? g.scenes[sp.scene.id] : [];
      for (const entry of list) {
        if (!isObj(entry) || !cueTypes.includes(entry.type)) continue;
        let start;
        if (Number.isInteger(entry.line) && sp.lines[entry.line] !== undefined) {
          const lineStart = ep.lines.slice(0, sp.lines[entry.line]).reduce((s, l) => s + l.duration, 0);
          start = lineStart + (Number.isFinite(entry.offset) ? entry.offset : 0);
        } else start = sp.start + (Number.isFinite(entry.at) ? entry.at : 0);
        addCue({ ...entry, start, duration: Number.isFinite(entry.duration) ? entry.duration : 3 });
      }
    }
    // Creative-level explicit cues.
    if (Array.isArray(g.cues)) {
      for (const entry of g.cues) {
        if (!isObj(entry) || !cueTypes.includes(entry.type)) continue;
        const start = Number.isFinite(entry.start) ? entry.start : Number.isFinite(entry.at) ? entry.at : 0;
        addCue({ ...entry, start });
      }
    }
    // Closing credits.
    const cr = g.credits ?? g.closing;
    if (cr !== false && cr !== null && total >= 2) {
      const dur = clamp(isObj(cr) && Number.isFinite(cr.duration) ? cr.duration : Math.min(4, Math.max(1.4, total * 0.22)), 0.8, total * 0.45);
      const at = Math.max(0, total - dur);
      const creditsTitle = isObj(cr) ? cr.title ?? 'THE END' : typeof cr === 'string' ? 'THE END' : g.creditsTitle ?? 'THE END';
      const creditsDetail = isObj(cr) ? cr.detail ?? `A fictional presentation • ${cast.slice(0, 3).join(' • ')}` : typeof cr === 'string' ? cr : g.creditsDetail ?? `A fictional presentation • ${cast.slice(0, 3).join(' • ')}`;
      // Drop a scene card that would overlap the credits.
      for (let i = cues.length - 1; i >= 0; i--) {
        const c = cues[i];
        if (c.type === 'location' && c.start + c.duration > at + 0.05) cues.splice(i, 1);
      }
      addCue({ type: 'credits', start: at, duration: dur, title: creditsTitle, detail: creditsDetail }, { force: true });
    }
  }
  // Sort and de-overlap cards of the same family (bumper / lower-third / location / credits).
  cues.sort((a, b) => a.start - b.start || a.duration - b.duration);
  if (cues.length) ep.cues = normalizeCues(cues);
  else if (cues.length === 0 && graphicsOff) ep.cues = [];

  // ---- transitions ----
  const visualTransitions = creative.visual?.transitions ?? creative.transitions;
  const transitions = [];
  sceneList.forEach((sp, i) => {
    const dir = creative.sceneDirections?.[sp.scene.id] ?? {};
    const rawHint = dir.transition ?? sp.scene.transition;
    if (i === 0 && rawHint === undefined) return;
    const spec = resolveTransitionSpec(rawHint, i, visualTransitions);
    if (!spec || !transitionTypes.includes(spec.type)) return;
    // Avoid transitions pointing at a scene with no program time.
    transitions.push({ sceneId: sp.scene.id, type: spec.type, duration: round(spec.duration, 3) });
  });
  if (transitions.length) ep.transitions = transitions;

  // ---- markers ----
  const markers = [];
  for (const sp of sceneList) markers.push({ time: round(sp.start), label: cut(`Scene: ${sp.scene.name}`, 80, 'Scene') });
  const creditsCue = cues.find(c => c.type === 'credits');
  if (creditsCue) markers.push({ time: round(creditsCue.start), label: 'Closing credits' });
  if (markers.length) ep.markers = markers.sort((a, b) => a.time - b.time);

  // ---- art direction ----
  const look = resolveArtDirection(creative, project);
  if (look && !ep.artDirection) ep.artDirection = look;
  return ep;
}

// ---- backdrop resolution ------------------------------------------------------

function resolveBackdrop(scene, sceneId, dir, project, options, warnings) {
  const candidates = [];
  const fromMap = (map) => {
    if (!map) return undefined;
    if (typeof map === 'function') {
      try {
        const out = map(scene, project);
        return out && isObj(out) && out.backdrop ? out.backdrop : out;
      } catch (error) { warnings.push(`Backdrop provider failed for ${sceneId}: ${error.message}`); return undefined; }
    }
    if (map instanceof Map) return map.get(sceneId) ?? map.get(scene?.id);
    if (isObj(map)) return map[sceneId] ?? map[scene?.id] ?? map.backdrops?.[sceneId];
    return undefined;
  };
  candidates.push(fromMap(options.backdrops));
  candidates.push(fromMap(options.art));
  candidates.push(options.art && isObj(options.art) && !options.art.backdrops ? (options.art[sceneId] ?? options.art[scene?.id]) : undefined);
  if (dir?.backdrop !== undefined) candidates.push(dir.backdrop);
  if (isObj(scene?.backdrop)) candidates.push(scene.backdrop);
  if (isObj(dir?.art) && dir.art.backdrop) candidates.push(dir.art.backdrop);
  for (const raw of candidates) {
    if (raw === undefined || raw === null) continue;
    const value = isObj(raw) && raw.backdrop && !raw.items ? raw.backdrop : raw;
    try { return normalizeVectorArt(value); } catch (error) { warnings.push(`Scene ${sceneId}: invalid backdrop art skipped (${error.message}).`); }
  }
  return undefined;
}

// ---- buildEpisode -------------------------------------------------------------

export function buildEpisode(project = {}, options = {}) {
  const warnings = [];
  const creative = project?.creative ?? {};
  const brief = creative.brief?.structured ?? project?.brief?.structured ?? {};
  const title = cut(options.title ?? project?.title ?? creative.title ?? creative.concept?.title, 120, 'Untitled Episode');
  const usedIds = new Set();
  const ourId = uniqueId(slugId(options.id ?? project?.episodeId ?? creative.episodeId ?? project?.id ?? title, 'ep'), usedIds, 'ep');
  const kind = resolveKind(project, creative);
  const actors = buildActors(creative, warnings);
  const actorById = new Map(actors.map(a => [a.id, a]));
  const byKey = new Map();
  for (const a of actors) { byKey.set(a.id.toLowerCase(), a.id); byKey.set(a.name.toLowerCase(), a.id); }
  const cast = actors.map(a => a.name);
  const rigs = actors.map(a => a.rig ?? null);

  // ---- scenes + lines drafts ----
  let scriptScenes = Array.isArray(creative.screenplay?.scenes) ? creative.screenplay.scenes.filter(isObj) : [];
  if (!scriptScenes.length && Array.isArray(creative.outline?.scenes) && creative.outline.scenes.length) {
    scriptScenes = creative.outline.scenes.filter(isObj).map((s, i) => ({
      id: s.id ?? `scene-${i + 1}`, title: s.title ?? s.name ?? `Scene ${i + 1}`, location: s.location, lighting: s.lighting,
      cast: s.cast, lines: [],
    }));
    warnings.push('Screenplay scenes missing; used outline scenes with establishing beats.');
  }
  if (!scriptScenes.length) {
    scriptScenes = [{ id: 'scene-1', title: title, location: 'studio', lines: [] }];
    warnings.push('No screenplay supplied; built a single establishing scene.');
  }
  const sceneDirections = isObj(creative.sceneDirections) ? creative.sceneDirections : {};
  const conceptText = [creative.concept?.title, creative.concept?.logline, creative.concept?.premise, creative.concept?.setting, brief.genre, brief.raw, project?.brief?.raw].filter(Boolean).join(' ');
  const usedSceneIds = new Set();
  const drafts = scriptScenes.map((src, si) => {
    const rawId = str(src.id, `scene-${si + 1}`);
    const id = uniqueId(slugId(rawId, 'scene'), usedSceneIds, 'scene');
    const dir = sceneDirections[id] ?? sceneDirections[rawId] ?? {};
    const name = cut(src.title ?? src.name ?? dir.title ?? `Scene ${si + 1}`, 100, `Scene ${si + 1}`);
    const location = resolveLocation(src, dir, conceptText);
    const lighting = resolveLighting(src, dir);
    const srcLines = sceneSourceLines(src);
    const lines = [];
    for (const raw of srcLines) {
      if (lines.length >= 500) { warnings.push('Screenplay exceeds 500 lines; extra lines dropped.'); break; }
      const actorId = resolveSpeakerRef(raw.speaker, actors, byKey);
      if (!actorId && raw.speaker !== null && raw.speaker !== undefined && raw.speaker !== -1 && !/^(narrator|none|null)$/i.test(String(raw.speaker).trim())) {
        warnings.push(`Scene ${id}: unknown speaker "${String(raw.speaker).slice(0, 40)}" treated as narration.`);
      }
      let text = typeof raw.text === 'string' ? raw.text.trim() : '';
      const originalText = text;
      let silent = lineIsSilent({ ...raw, text });
      if (silent) text = '';
      if (!text && !silent) silent = true;
      if (!text && actorId === null && raw.action === undefined) silent = true;
      let duration = Number.isFinite(raw.duration) ? raw.duration : null;
      if (duration === null) { duration = estimateDuration(text, raw.action); warnings.push(`Line duration missing in scene ${id}; estimated ${duration}s.`); }
      else if (duration < 1 || duration > 30) { const fixed = round(clamp(duration, 1, 30), 3); warnings.push(`Line duration ${duration}s clamped to ${fixed}s in scene ${id}.`); duration = fixed; }
      else duration = round(duration, 3);
      const line = { sceneId: id, actorId, speaker: actorId ? actors.findIndex(a => a.id === actorId) : -1, silent, text: silent ? text : text, duration, shot: 'auto' };
      if (!line.text) line.text = '';
      if (silent) {
        const fallback = `A practical object on the ${String(location || 'set').replace(/-/g, ' ')} set is nudged into clearer view.`;
        const cleaned = String(raw.action || originalText || fallback)
          .replace(/\brigchar_[a-z0-9_]+\b/gi, '')
          .replace(/\s{2,}/g, ' ')
          .trim()
          .slice(0, 200);
        line.action = isMissingOrGenericAction(cleaned) || cleaned === fallback
          ? silentBeatAction('', src, lines.filter(l => l.sceneId === id && l.silent).length, fallback)
          : cleaned;
      }
      if (!silent && typeof raw.action === 'string' && raw.action.trim()) line.action = raw.action.trim().slice(0, 200);
      if (raw.protected === true) line.protected = true;
      // Keep hints off the validated shape? They are read by conv-performance via
      // project.creative, so nothing extra is stored on the line itself.
      lines.push({ ...line, prop: raw.prop, _src: raw });
    }
    if (lines.some(l => String(l.text || '').length > 240 || String(l.authoredText || '').length > 240)) {
      const compiled = compileAuthoredScreenplay({
        title: name,
        characters: actors.map(a => ({ id: a.id, name: a.name })),
        scenes: [{ id, title: name, location, lighting, lines: lines.map(l => ({ ...l, speaker: l.actorId, text: l.silent ? '' : (l._src?.text || l.text), silent: l.silent, action: l.action, duration: l.duration })) }],
      }, actors.map(a => ({ id: a.id, name: a.name })));
      const presentation = presentationLinesFromCompiled(compiled);
      lines.length = 0;
      for (const cue of presentation) {
        lines.push({
          sceneId: id,
          actorId: cue.silent ? null : cue.actorId,
          speaker: cue.silent ? -1 : cue.speaker,
          silent: cue.silent === true,
          text: cue.silent ? '' : cue.text,
          authoredText: cue.authoredText,
          duration: cue.duration,
          shot: 'auto',
          ...(cue.action ? { action: cue.action } : {}),
          prop: undefined,
          _src: null,
        });
      }
    }
    // Presence: cast list + speakers + actors named in placement hints.
    const present = new Set();
    const castRefs = Array.isArray(src.cast) ? src.cast : Array.isArray(dir.cast) ? dir.cast : [];
    for (const ref of castRefs) { const id2 = resolveSpeakerRef(ref, actors, byKey); if (id2) present.add(id2); }
    for (const l of lines) if (l.actorId) present.add(l.actorId);
    if (isObj(dir.placements)) for (const key of Object.keys(dir.placements)) { const id2 = resolveSpeakerRef(key, actors, byKey); if (id2) present.add(id2); }
    if (!present.size) {
      // Narration / empty scene: show up to two characters so the stage is alive.
      for (const a of actors.slice(0, Math.min(2, actors.length))) present.add(a.id);
    }
    if (!lines.length) {
      lines.push({ sceneId: id, actorId: null, speaker: -1, silent: true, text: '', duration: 2.5, shot: 'auto', _src: null });
      warnings.push(`Scene ${id} had no lines; added a 2.5s establishing beat.`);
    }
    return { id, rawId, name, location, lighting, dir, src, lines, present: [...present].sort((a, b) => actors.findIndex(x => x.id === a) - actors.findIndex(x => x.id === b)) };
  });

  // Hints are authored against the screenplay's raw scene ids; re-key them to
  // the slugged stage scene ids so performance/camera/sound lookups line up.
  const normalizedDirs = { ...sceneDirections };
  for (const draft of drafts) if (draft.rawId !== draft.id && sceneDirections[draft.rawId] && !normalizedDirs[draft.id]) normalizedDirs[draft.id] = sceneDirections[draft.rawId];
  const stageProject = {
    ...project,
    creative: {
      ...creative,
      sceneDirections: normalizedDirs,
      screenplay: { ...(creative.screenplay ?? {}), scenes: drafts.map((draft, i) => ({ ...(scriptScenes[i] ?? {}), id: draft.id })) },
    },
  };

  // ---- blocking, props and line assembly ----
  const stageScenes = [];
  const stageLines = [];
  let prevPositions = {}, prevPresent = [], prevLocation;
  const entranceLog = [], exitLog = [];
  drafts.forEach((draft, si) => {
    const next = drafts[si + 1];
    const plot = {
      positions: prevPositions, presentIds: prevPresent, location: prevLocation,
      nextPresentIds: next ? next.present : [], sceneIndex: si, sceneCount: drafts.length,
      hints: draft.dir, actors, warnings,
    };
    const sceneForBlocking = { id: draft.id, title: draft.name, location: draft.location, lines: draft.lines, props: draft.src.props ?? draft.dir.sourceProps, cast: draft.present };
    const blocked = blockingForScene(sceneForBlocking, draft.present, plot);
    const backdrop = resolveBackdrop(draft.src, draft.id, draft.dir, project, options, warnings);
    const scene = { id: draft.id, name: draft.name, location: draft.location, lighting: draft.lighting };
    if (backdrop) scene.backdrop = backdrop;
    scene.placements = blocked.placements;
    scene.props = blocked.props;
    const approvedPlacements = Array.isArray(draft.dir.placements)
      ? draft.dir.placements
      : (draft.dir.placements && typeof draft.dir.placements === 'object'
        ? Object.entries(draft.dir.placements).map(([actorId, value]) => ({ actorId, ...(value && typeof value === 'object' ? value : {}) }))
        : []);
    const directed = applyStoryBlockingAndCamera(scene, draft.lines, {
      recipe: creative.genreRecipe || {},
      applyCamera: false,
      approved: {
        placements: approvedPlacements,
        props: blocked.props,
        cameraPlan: draft.dir.cameraPlan,
      },
    });
    scene.placements = directed.scene.placements;
    scene.props = directed.scene.props;
    scene.blocking = directed.scene.blocking;
    scene.cameraPlan = directed.cameraPlan;
    const validTargets = new Set([...scene.placements.map(p => p.actorId), ...scene.props.map(p => p.id)]);
    for (const line of draft.lines) {
      if (!Array.isArray(line.focus)) continue;
      line.focus = line.focus.filter(id => validTargets.has(id));
      if (!line.focus.length) delete line.focus;
    }
    stageScenes.push(scene);
    entranceLog.push(...blocked.entrances.map(e => ({ sceneId: draft.id, ...e })));
    exitLog.push(...blocked.exits.map(e => ({ sceneId: draft.id, ...e })));
    for (const l of draft.lines) {
      const { prop, _src, ...clean } = l;
      stageLines.push(clean);
    }
    // Next scene continuity: where present actors ended up.
    prevPositions = {};
    for (const p of blocked.placements) {
      const mark = p.path ? p.path.at(-1) : p;
      prevPositions[p.actorId] = { x: mark.x, y: mark.y, scale: mark.scale ?? p.scale };
    }
    prevPresent = draft.present;
    prevLocation = draft.location;
  });

  // ---- initial episode (pre-performance) ----
  let ep = {
    id: ourId, title, kind, cast, rigs,
    stage: { version: 1, actors: actors.map(a => ({ ...a })), scenes: stageScenes },
    lines: stageLines,
    editorial: { mode: 'fiction' },
    studio: { version: 1 },
  };

  // Optional published library pins carried through the creative state.
  const pins = (Array.isArray(creative.resources?.pins) ? creative.resources.pins : [])
    .filter(p => isObj(p) && /^[a-zA-Z0-9_-]{1,96}$/.test(p.id ?? '') && /^\d+\.\d+\.\d+$/.test(p.version ?? ''))
    .map(p => ({ id: p.id, version: p.version }));
  if (pins.length) ep.resources = pins;

  // ---- performance, camera, graphics, sound ----
  ep = applyPerformance(ep, stageProject, { motions: options.motions });
  const cam = planCamera(ep, stageProject, options);
  ep = cam.episode;
  warnings.push(...cam.warnings);
  ep = applyGraphicsAndTransitions(ep, stageProject, options);
  const soundPlan = planSound(ep, stageProject, options);
  ep = applySound(ep, stageProject, options);
  warnings.push(...soundPlan.warnings);

  // ---- validate (and repair if a hint ever produced something invalid) ----
  let validated;
  try {
    validated = validateEpisode(ep);
  } catch (error) {
    warnings.push(`Validation repair applied: ${error.message}`);
    validated = validateEpisode(repairCandidate(ep, warnings));
  }

  // AssetRizz-first bindings live on the studio extension so stage validation
  // cannot strip provenance. Human pins already present are preserved.
  if (options.assetManifest) validated = applyResourceManifest(validated, options.assetManifest);
  else {
    const studio = validated.studio && typeof validated.studio === 'object' ? validated.studio : { version: 1 };
    studio.version = 1;
    studio.assetrizz = studio.assetrizz || {
      version: 1,
      pending: true,
      priorities: ['human_pinned', 'assetrizz', 'creative_library', 'composed', 'procedural_svg', 'temporary_fallback'],
    };
    validated = { ...validated, studio };
  }

  // ---- report ----
  const props = validated.stage.scenes.reduce((n, s) => n + s.props.length, 0);
  const shotCounts = {};
  const allPropIds = new Set(validated.stage.scenes.flatMap(s => s.props.map(p => p.id)));
  const classifyFraming = (entry) => {
    const focus = entry.focus ?? [];
    if (focus.length && focus.every(id => allPropIds.has(id))) return 'insert';
    if (entry.shot === 'wide' || !focus.length) return entry.opening ? 'establishing' : 'wide';
    if (focus.length === 1) {
      if ((entry.zoom ?? 1) >= 2.3) return 'speaker-close-up';
      if ((entry.zoom ?? 1) >= 1.7) return 'medium';
      return 'two-shot';
    }
    return 'two-shot';
  };
  if (cam.plan?.length) {
    for (const entry of cam.plan) {
      const key = ['manual-override', 'preserved'].includes(entry.shotType) ? classifyFraming(entry) : (entry.shotType ?? 'unknown');
      shotCounts[key] = (shotCounts[key] ?? 0) + 1;
    }
  } else {
    for (const line of validated.lines) {
      const key = line.focus?.length && line.focus[0] && validated.stage.scenes.some(s => s.props.some(p => p.id === line.focus[0])) ? 'insert'
        : line.shot === 'wide' ? 'wide' : line.focus?.length === 2 ? 'two-shot' : line.focus?.length === 1 && (line.zoom ?? 1) >= 2.2 ? 'speaker-close-up' : 'medium';
      shotCounts[key] = (shotCounts[key] ?? 0) + 1;
    }
  }
  const report = {
    id: validated.id, title: validated.title, kind: validated.kind,
    actors: validated.stage.actors.length,
    scenes: validated.stage.scenes.length,
    props,
    backdropCount: validated.stage.scenes.filter(s => s.backdrop).length,
    duration: round(validated.lines.reduce((s, l) => s + l.duration, 0)),
    lineCount: validated.lines.length,
    shotCounts,
    cues: Array.isArray(validated.cues) ? validated.cues.length : 0,
    cueTypes: (validated.cues ?? []).map(c => c.type),
    soundCues: Array.isArray(validated.soundCues) ? validated.soundCues.length : 0,
    transitions: (validated.transitions ?? []).map(t => `${t.sceneId}:${t.type}`),
    markers: (validated.markers ?? []).length,
    artDirection: validated.artDirection ?? null,
    camera: {
      format: cam.format ?? null,
      templates: cam.diagnostics?.templates ?? {},
      cuts: cam.diagnostics?.cuts ?? null,
      averageShotLength: cam.diagnostics?.averageShotLength ?? null,
      safeAreaPassRate: cam.diagnostics?.composition?.safeAreaPassRate ?? null,
      presenterDesk: false,
      issues: cam.diagnostics?.issues ?? [],
    },
    performance: {
      motions: (validated.motions ?? []).map(m => m.id),
      actorEmotions: Object.fromEntries(validated.stage.actors.map(a => [a.id, a.emotion ?? 'neutral'])),
      actingLines: validated.lines.filter(l => l.acting).length,
      directionLines: validated.lines.filter(l => l.direction).length,
      performancesLines: validated.lines.filter(l => l.performances).length,
    },
    sound: {
      cues: validated.soundCues ?? [], summary: soundPlan.summary, notes: soundPlan.notes,
    },
    blocking: { entrances: entranceLog, exits: exitLog },
    targetDuration: Number.isFinite(brief.durationSeconds) ? brief.durationSeconds : null,
    warnings: [...new Set(warnings)],
  };
  return { episode: validated, report };
}

export { bindEpisodeAssets };

// Fallback repair for pathological creative hints: strips risky optional extras
// and re-clamps lines/stage so a valid episode is still produced.
function repairCandidate(ep, warnings) {
  const out = structuredClone(ep);
  // Drop optional fields most likely to be rejected, one family at a time.
  delete out.cues; delete out.markers; delete out.transitions; delete out.artDirection;
  delete out.soundCues;
  for (const scene of out.stage?.scenes ?? []) {
    if (scene.backdrop) { try { normalizeVectorArt(scene.backdrop); } catch { delete scene.backdrop; warnings.push(`Dropped invalid backdrop on ${scene.id}.`); } }
    scene.props = (scene.props ?? []).filter(p => propKinds.includes(p.kind) && (p.kind !== 'vector' || p.art));
    const ids = new Set([
      ...out.stage.actors.map(a => a.id),
      ...scene.placements.map(p => p.actorId),
    ]);
    scene.props = scene.props.filter(p => !ids.has(p.id) && (!p.ownerId || ids.has(p.ownerId)));
  }
  for (const line of out.lines ?? []) {
    if (line.acting && !actingPresets.includes(line.acting.action)) delete line.acting;
  }
  return out;
}

export default buildEpisode;
