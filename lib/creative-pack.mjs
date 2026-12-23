// Declarative expansion records (interactions, coverage strategies, show
// formats, ensembles and station identities) plus validation and preview
// compilers that turn each record into an ordinary validated studio episode.
import { normalizeMotion } from './motions.mjs';
import { normalizeCues, defaultCue, cueTypes } from './graphics.mjs';
import { episode } from './network.mjs';
import { locations, propKinds } from './scenery-vocabulary.mjs';
import { directingPresets, planCoverage } from './coverage.mjs';
import { interactionRecipes } from './library-packs/interactions-recipes.mjs';
import { showFormats } from './library-packs/show-formats.mjs';
import { ensembles, stationIdentities } from './library-packs/ensembles-stations.mjs';
import { stagedCharacters } from './library-packs/characters-staged.mjs';
import { packItem } from './library-packs/shared.mjs';
import {
  GENRE_RECIPE_IDS, FACTUALITY_TAGS, FACTUAL_GENRES,
  listGenreRecipes, getGenreRecipe, cloneGenreRecipe, overrideGenreRecipe,
  validateGenreRecipe, validateFactualGrounding, resolveGenreRecipeId,
} from './genre-recipes.mjs';

export { interactionRecipes, showFormats, ensembles, stationIdentities };
export {
  GENRE_RECIPE_IDS, FACTUALITY_TAGS, FACTUAL_GENRES,
  listGenreRecipes, getGenreRecipe, cloneGenreRecipe, overrideGenreRecipe,
  validateGenreRecipe, validateFactualGrounding, resolveGenreRecipeId,
};

export function lookupGenreRecipe(idOrAlias) {
  return getGenreRecipe(idOrAlias);
}

export function applyGenreRecipeOverride(idOrAlias, patch = {}) {
  return overrideGenreRecipe(idOrAlias, patch);
}
export const coverageStrategies = directingPresets;

export const GENRES = Object.freeze(['news', 'talk', 'comedy', 'game', 'documentary']);
export const LIGHTING = Object.freeze(['day', 'dusk', 'night']);
const HEX = /^#[0-9a-f]{6}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

// All Lantern Bay character records available to ensembles (8 starter + 4 new).
const NEW_ROSTER = Object.fromEntries(stagedCharacters.map(item => [item.id, item.data]));
export const characterRoster = Object.freeze({
  marnie: { id: 'marnie', name: 'Marnie Bell', role: 'Owner' },
  milo: { id: 'milo', name: 'Milo Calloway', role: 'Server' },
  verity: { id: 'verity', name: 'Verity Vane', role: 'Reporter' },
  nana: { id: 'nana', name: 'Nana Saffron', role: 'Regular' },
  gull: { id: 'gull', name: 'Gideon Gull', role: 'Regular' },
  crumb: { id: 'crumb', name: 'Lachlan Crumb', role: 'Inspector' },
  priya: { id: 'priya', name: 'Priya Nair', role: 'Wedding planner' },
  theo: { id: 'theo', name: 'Theo Park', role: 'Dishwasher technician' },
  ...Object.fromEntries(Object.values(NEW_ROSTER).map(a => [a.id, { id: a.id, name: a.name, role: a.role }]))
});

function check(ok, message) { if (!ok) throw new Error(`Creative pack: ${message}`); }
function record(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function text(value, max, label) {
  check(typeof value === 'string' && value.trim() && value.trim().length <= max, `${label} must be 1–${max} characters`);
  return value.trim();
}
function slug(value, label) { check(typeof value === 'string' && SLUG.test(value), `${label} must be a lowercase slug`); return value; }
function finite(value, min, max, label) { check(Number.isFinite(value) && value >= min && value <= max, `${label} must be ${min}–${max}`); return value; }
function int(value, min, max, label) { check(Number.isInteger(value) && value >= min && value <= max, `${label} must be an integer ${min}–${max}`); return value; }
function stringList(value, maxItems, maxLength, label) {
  check(Array.isArray(value) && value.length > 0 && value.length <= maxItems, `${label} must contain 1–${maxItems} entries`);
  return value.map((entry, i) => text(entry, maxLength, `${label}[${i}]`));
}
function titleCase(value) { return String(value).replace(/(^|[\s-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase()); }

// ---------------------------------------------------------------- interactions
function motionForTrack(recipe, track, duration) {
  return normalizeMotion({
    id: `ix-${recipe.id}-${track.role}`,
    name: `${recipe.title} · ${track.role}`.slice(0, 80),
    duration, loop: false, keys: track.keys
  });
}

export function normalizeInteraction(input) {
  check(record(input) && input.kind === 'interaction', 'expected an interaction record');
  const id = slug(input.id, 'interaction id');
  const title = text(input.title, 80, 'interaction title');
  const summary = text(input.summary, 400, 'interaction summary');
  check(GENRES.includes(input.genre), 'interaction genre must be a studio genre');
  check(['pair', 'group'].includes(input.pattern), 'interaction pattern must be pair or group');
  const beat = finite(input.beat, 0.2, 0.8, 'interaction beat');
  const spacing = finite(input.spacing, 60, 320, 'interaction spacing');
  const open = finite(input.open, 0, 240, 'interaction open');
  const release = input.release;
  check(typeof release === 'boolean', 'interaction release must be boolean');
  const line = text(input.line, 90, 'interaction sample line');
  const tags = stringList(input.tags, 12, 32, 'interaction tags');
  check(Array.isArray(input.tracks) && input.tracks.length >= 2 && input.tracks.length <= 4, 'interaction needs 2–4 tracks');
  check(input.pattern === 'pair' ? input.tracks.length === 2 : input.tracks.length >= 3, 'pair recipes need 2 tracks and group recipes need 3–4');
  const roles = new Set();
  const tracks = input.tracks.map((track, i) => {
    check(record(track), `track ${i + 1} must be an object`);
    const role = slug(track.role, `track ${i + 1} role`);
    check(!roles.has(role), `duplicate track role ${role}`);
    roles.add(role);
    check(Array.isArray(track.keys) && track.keys.length >= 2 && track.keys.length <= 32, `track ${role} keys must be 2–32`);
    check(track.keys[0].at === 0 && track.keys.at(-1).at === 1, `track ${role} must start at 0 and end at 1`);
    return { role, keys: track.keys.map(key => ({ ...key })) };
  });
  const clean = { kind: 'interaction', id, title, summary, genre: input.genre, pattern: input.pattern, beat, spacing, open, release, line, tags, tracks };
  for (const track of tracks) motionForTrack(clean, track, 4); // validate joint bounds and monotonic times
  if (input.props !== undefined) {
    check(Array.isArray(input.props) && input.props.length <= 4, 'interaction props must be up to 4 entries');
    clean.props = input.props.map((prop, i) => {
      check(record(prop) && propKinds.includes(prop.kind), `interaction prop ${i + 1} has unknown kind`);
      const out = { kind: prop.kind, x: finite(prop.x, 0, 1280, 'prop x'), y: finite(prop.y, 0, 720, 'prop y') };
      if (prop.z !== undefined) out.z = finite(prop.z, -100000, 100000, 'prop z');
      if (prop.scale !== undefined) out.scale = finite(prop.scale, 0.01, 20, 'prop scale');
      if (prop.color !== undefined) { check(HEX.test(prop.color), 'prop color must be #rrggbb'); out.color = prop.color.toLowerCase(); }
      if (prop.label !== undefined) out.label = text(prop.label, 100, 'prop label');
      return out;
    });
  }
  return clean;
}

export function interactionPlacements(recipe, duration = 4) {
  const n = recipe.tracks.length;
  const gap = recipe.spacing + (n > 1 ? 2 * recipe.open / (n - 1) : 0);
  const y = 584;
  const round = value => Math.round(value * 1000) / 1000;
  return recipe.tracks.map((_, i) => {
    const contact = round(640 + (i - (n - 1) / 2) * recipe.spacing);
    const apart = round(640 + (i - (n - 1) / 2) * gap);
    const path = [{ at: 0, x: apart, y }, { at: round(recipe.beat * duration), x: contact, y }];
    if (recipe.release) {
      const hold = round((recipe.beat + (1 - recipe.beat) * 0.35) * duration);
      path.push({ at: hold, x: contact, y }, { at: duration, x: apart, y });
    }
    return { actorId: recipe.tracks[i].role, x: apart, y, path };
  });
}

export function compileInteraction(input, { duration = 4 } = {}) {
  const r = normalizeInteraction(input);
  finite(duration, 1, 30, 'duration');
  const actors = r.tracks.map(t => ({ id: t.role, name: titleCase(t.role), role: titleCase(t.role) }));
  const props = (r.props ?? []).map((prop, i) => ({
    id: `prop-${i + 1}`, kind: prop.kind, x: prop.x, y: prop.y, z: prop.z ?? prop.y, scale: prop.scale ?? 1,
    ...(prop.color !== undefined ? { color: prop.color } : {}), ...(prop.label !== undefined ? { label: prop.label } : {})
  }));
  const scene = { id: 'stage', name: r.title, location: 'studio', lighting: 'day', placements: interactionPlacements(r, duration), props };
  const motions = r.tracks.map(track => motionForTrack(r, track, duration));
  const performances = Object.fromEntries(r.tracks.map((track, i) => [track.role, motions[i].id]));
  const line = { duration, actorId: r.tracks[0].role, speaker: 0, text: r.line, sceneId: 'stage', shot: 'wide', performances };
  return episode({
    id: `interaction-${r.id}`, title: r.title, kind: r.genre, cast: actors.map(a => a.name),
    stage: { version: 1, actors, scenes: [scene] }, motions, lines: [line]
  });
}

// ---------------------------------------------------------------- show formats
export function normalizeShowFormat(input) {
  check(record(input) && input.kind === 'show-format', 'expected a show-format record');
  const id = slug(input.id, 'show format id');
  const title = text(input.title, 120, 'show format title');
  check(GENRES.includes(input.genre), 'show format genre must be a studio genre');
  const logline = text(input.logline, 400, 'show format logline');
  check(record(input.stage) && locations.includes(input.stage.location), 'show format stage location must be a known location');
  check(LIGHTING.includes(input.stage.lighting), 'show format stage lighting must be day, dusk or night');
  check(record(input.cast) && Number.isInteger(input.cast.size) && input.cast.size >= 2 && input.cast.size <= 4, 'show format cast size must be 2–4');
  check(Array.isArray(input.cast.roles) && input.cast.roles.length === input.cast.size, 'show format cast roles must match cast size');
  const roles = input.cast.roles.map((role, i) => text(role, 32, `cast role ${i + 1}`));
  check(new Set(roles).size === roles.length, 'show format cast roles must be unique');
  check(Array.isArray(input.structure) && input.structure.length >= 4 && input.structure.length <= 6, 'show format needs 4–6 structure beats');
  let total = 0;
  const structure = input.structure.map((beat, i) => {
    check(record(beat), `structure beat ${i + 1} must be an object`);
    const share = finite(beat.share, 0.01, 1, `structure beat ${i + 1} share`);
    total += share;
    return {
      name: text(beat.name, 60, `structure beat ${i + 1} name`), share,
      speaker: int(beat.speaker, 0, input.cast.size - 1, `structure beat ${i + 1} speaker`),
      purpose: text(beat.purpose, 240, `structure beat ${i + 1} purpose`),
      sample: text(beat.sample, 90, `structure beat ${i + 1} sample`)
    };
  });
  check(Math.abs(total - 1) < 1e-6, `show format structure shares must sum to 1 (got ${total})`);
  check(record(input.pacing), 'show format pacing is required');
  const pacing = {
    targetSeconds: finite(input.pacing.targetSeconds, 20, 3600, 'pacing targetSeconds'),
    avgLineSeconds: finite(input.pacing.avgLineSeconds, 1, 15, 'pacing avgLineSeconds'),
    cutEverySeconds: finite(input.pacing.cutEverySeconds, 0.4, 30, 'pacing cutEverySeconds'),
    energy: finite(input.pacing.energy, 0, 1, 'pacing energy')
  };
  check(record(input.graphics) && Array.isArray(input.graphics.cueTypes) && input.graphics.cueTypes.length > 0, 'show format graphics need cue types');
  const cues = input.graphics.cueTypes.map((type, i) => { check(cueTypes.includes(type), `graphics cueTypes[${i}] is unknown`); return type; });
  check(new Set(cues).size === cues.length, 'show format graphics cueTypes must be unique');
  const graphics = { cueTypes: cues, note: text(input.graphics.note, 240, 'graphics note') };
  const cast = { size: input.cast.size, roles, chemistry: text(input.cast.chemistry, 300, 'cast chemistry') };
  check(record(input.continuity) && typeof input.continuity.serialized === 'boolean', 'continuity serialized must be boolean');
  const continuity = {
    serialized: input.continuity.serialized,
    carries: stringList(input.continuity.carries, 8, 48, 'continuity carries'),
    payoff: text(input.continuity.payoff, 240, 'continuity payoff')
  };
  check(record(input.fallback), 'fallback is required');
  const fallback = { trigger: text(input.fallback.trigger, 160, 'fallback trigger'), plan: text(input.fallback.plan, 300, 'fallback plan') };
  return { kind: 'show-format', id, title, genre: input.genre, logline, stage: { location: input.stage.location, lighting: input.stage.lighting }, structure, pacing, graphics, cast, continuity, fallback };
}

function clip(value, max) { return String(value).trim().replace(/\s+/g, ' ').slice(0, max).trim(); }

export function compileShowFormat(input) {
  const r = normalizeShowFormat(input);
  const n = r.cast.size;
  const actors = r.cast.roles.map((role, i) => ({ id: `role-${i + 1}`, name: titleCase(role), role: titleCase(role) }));
  const gap = n === 2 ? 400 : n === 3 ? 290 : 224;
  const placements = actors.map((actor, i) => ({ actorId: actor.id, x: Math.round(640 + (i - (n - 1) / 2) * gap), y: 590 }));
  const lines = r.structure.map(beat => ({
    duration: Math.max(2, Math.min(8, Math.round(beat.share * r.pacing.targetSeconds / 2 * 10) / 10)),
    actorId: actors[beat.speaker].id, speaker: beat.speaker, text: beat.sample, sceneId: 'main', shot: 'auto'
  }));
  const total = lines.reduce((sum, line) => sum + line.duration, 0);
  const window = total / r.graphics.cueTypes.length;
  const cues = normalizeCues(r.graphics.cueTypes.map((type, i) => {
    const beat = r.structure[i % r.structure.length];
    const start = Math.round((i * window + 0.25) * 100) / 100;
    const duration = Math.max(1, Math.round((window - 0.5) * 100) / 100);
    const board = type === 'scoreboard';
    const cue = defaultCue(type, start, clip(beat.name.toUpperCase(), board ? 12 : 48));
    if (board) {
      cue.detail = clip('LIVE', 12);
      cue.scoreA = 10 * (i + 1); cue.scoreB = 10 * i;
    } else cue.detail = clip(beat.purpose, type === 'ticker' ? 200 : 80);
    cue.duration = Math.min(15000, Math.max(0.5, Math.round(Math.min(duration, Math.max(1, total - start)) * 100) / 100));
    return cue;
  }));
  return episode({
    id: `format-${r.id}`, title: r.title, kind: r.genre, cast: actors.map(a => a.name),
    stage: { version: 1, actors, scenes: [{ id: 'main', name: r.title, location: r.stage.location, lighting: r.stage.lighting, placements, props: [] }] },
    lines, cues
  });
}

// ------------------------------------------------------- ensembles & stations
export function normalizeEnsemble(input) {
  check(record(input) && input.kind === 'ensemble', 'expected an ensemble record');
  const id = slug(input.id, 'ensemble id');
  const title = text(input.title, 80, 'ensemble title');
  check(record(input.context) && locations.includes(input.context.location), 'ensemble context location must be a known location');
  check(LIGHTING.includes(input.context.lighting), 'ensemble context lighting must be day, dusk or night');
  const purpose = text(input.context.purpose, 200, 'ensemble context purpose');
  check(Array.isArray(input.members) && input.members.length >= 2 && input.members.length <= 8, 'ensemble needs 2–8 members');
  const seen = new Set();
  const members = input.members.map((member, i) => {
    check(record(member) && typeof member.characterId === 'string' && Object.hasOwn(characterRoster, member.characterId), `ensemble member ${i + 1} needs a known characterId`);
    check(!seen.has(member.characterId), `duplicate ensemble member ${member.characterId}`); seen.add(member.characterId);
    const out = { characterId: member.characterId, role: text(member.role, 48, `member ${i + 1} role`), x: finite(member.x, 0, 1280, `member ${i + 1} x`), y: finite(member.y, 0, 720, `member ${i + 1} y`) };
    if (member.flip !== undefined) { check(typeof member.flip === 'boolean', 'member flip must be boolean'); out.flip = member.flip; }
    return out;
  });
  return { kind: 'ensemble', id, title, context: { location: input.context.location, lighting: input.context.lighting, purpose }, members, chemistry: text(input.chemistry, 400, 'ensemble chemistry'), note: text(input.note, 400, 'ensemble note') };
}

export function compileEnsemble(input) {
  const r = normalizeEnsemble(input);
  const actors = r.members.map(m => ({ id: m.characterId, name: characterRoster[m.characterId].name, role: m.role }));
  const placements = r.members.map(m => ({ actorId: m.characterId, x: m.x, y: m.y, ...(m.flip ? { flip: true } : {}) }));
  const line = { duration: 4, actorId: r.members[0].characterId, speaker: 0, text: '', silent: true, sceneId: 'main', shot: 'wide' };
  return episode({
    id: `ensemble-${r.id}`, title: r.title, kind: 'talk', cast: actors.map(a => a.name),
    stage: { version: 1, actors, scenes: [{ id: 'main', name: r.title, location: r.context.location, lighting: r.context.lighting, placements, props: [] }] },
    lines: [line]
  });
}

function luminance(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
export function contrastRatio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
}

export function normalizeStationIdentity(input) {
  check(record(input) && input.kind === 'station-identity', 'expected a station-identity record');
  const id = slug(input.id, 'station identity id');
  const name = text(input.name, 64, 'station name');
  check(typeof input.number === 'string' && /^\d{2}$/.test(input.number), 'station number must be two digits');
  const logo = text(input.logo, 16, 'station logo');
  check(typeof input.accent === 'string' && HEX.test(input.accent), 'station accent must be #rrggbb');
  check(Array.isArray(input.genres) && input.genres.length > 0 && input.genres.every(g => GENRES.includes(g)), 'station genres must be studio genres');
  check(new Set(input.genres).size === input.genres.length, 'station genres must be unique');
  const tagline = text(input.tagline, 120, 'station tagline');
  check(record(input.tokens), 'station tokens are required');
  const tokens = {};
  for (const key of ['ink', 'paper', 'accent', 'onAccent', 'muted']) {
    check(typeof input.tokens[key] === 'string' && HEX.test(input.tokens[key]), `station token ${key} must be #rrggbb`);
    tokens[key] = input.tokens[key].toLowerCase();
  }
  check(tokens.accent === input.accent.toLowerCase(), 'station tokens.accent must match accent');
  check(contrastRatio(tokens.accent, tokens.onAccent) >= 4.5, 'station onAccent must reach 4.5:1 contrast on accent');
  return { kind: 'station-identity', id, name, number: input.number, logo, accent: input.accent.toLowerCase(), genres: [...input.genres], tagline, tokens };
}

export function stationFromIdentity(input, { start = 0, playlist = [], enabled = true } = {}) {
  const r = normalizeStationIdentity(input);
  return { id: r.id, name: r.name, number: r.number, logo: r.logo, accent: r.accent, enabled, start, playlist: [...playlist] };
}

// ----------------------------------------------------------- library records
function otherItem(data, name, description, tags) {
  return packItem('other', data.id, name, description, tags, data);
}

export const creativePack = Object.freeze({
  interactions: Object.freeze(interactionRecipes.map(recipe => otherItem(
    normalizeInteraction({ ...recipe, kind: 'interaction' }),
    recipe.title, recipe.summary, ['creative-record', 'interaction', ...recipe.tags.filter(t => t !== 'interaction')]
  ))),
  coverage: Object.freeze(directingPresets.map(preset => otherItem(
    JSON.parse(JSON.stringify(preset)), preset.name, preset.description,
    ['creative-record', 'coverage-strategy', preset.format, preset.base]
  ))),
  showFormats: Object.freeze(showFormats.map(format => otherItem(
    normalizeShowFormat({ ...format, kind: 'show-format' }),
    format.title, format.logline, ['creative-record', 'show-format', format.genre, 'structure', 'pacing']
  ))),
  ensembles: Object.freeze(ensembles.map(record => otherItem(
    normalizeEnsemble({ ...record, kind: 'ensemble' }),
    record.title, `${record.context.purpose} ${record.chemistry}`.slice(0, 400), ['creative-record', 'ensemble', 'lantern-bay', record.context.location]
  ))),
  stations: Object.freeze(stationIdentities.map(record => otherItem(
    normalizeStationIdentity({ ...record, kind: 'station-identity' }),
    `${record.name} station identity`, `${record.tagline} Tokens, logo, accent and genres for a new channel identity.`,
    ['creative-record', 'station-identity', record.logo, ...record.genres]
  )))
});

export const creativeRecords = Object.freeze([
  ...creativePack.interactions, ...creativePack.coverage, ...creativePack.showFormats,
  ...creativePack.ensembles, ...creativePack.stations
]);

function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (record(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalJson(value[key])]));
  return value;
}

// Validate any creative `other` record by its declared kind.
export function validateCreativeRecord(data) {
  check(record(data) && typeof data.kind === 'string', 'record needs a kind');
  switch (data.kind) {
    case 'interaction': return normalizeInteraction(data);
    case 'coverage-strategy': {
      const preset = directingPresets.find(p => p.id === data.id);
      check(preset && JSON.stringify(canonicalJson(preset)) === JSON.stringify(canonicalJson(data)), 'coverage strategy record does not match the registry');
      return preset;
    }
    case 'show-format': return normalizeShowFormat(data);
    case 'ensemble': return normalizeEnsemble(data);
    case 'station-identity': return normalizeStationIdentity(data);
    default: check(false, `unknown creative record kind ${data.kind}`);
  }
}

// Preview any coverage-strategy record through the real coverage planner.
export function previewCoverageStrategy(data, sampleEpisode) {
  const preset = validateCreativeRecord(data);
  return planCoverage(sampleEpisode, { strategy: preset.id });
}

// A neutral three-actor, one-prop episode used for coverage storyboards/tests.
export function coverageSampleEpisode() {
  return episode({
    id: 'coverage-sample', title: 'Council hears the motion', kind: 'talk', cast: ['Ari', 'Bea', 'Cal'],
    stage: {
      version: 1, actors: [{ id: 'ari', name: 'Ari' }, { id: 'bea', name: 'Bea' }, { id: 'cal', name: 'Cal' }],
      scenes: [{
        id: 'main', name: 'Studio', location: 'studio', lighting: 'day',
        placements: [{ actorId: 'ari', x: 340, y: 590 }, { actorId: 'bea', x: 640, y: 590 }, { actorId: 'cal', x: 940, y: 590 }],
        props: [{ id: 'clip', kind: 'clipboard', x: 640, y: 470 }]
      }]
    },
    lines: [0, 1, 2, 1, 0, 2, 1, 0].map((speaker, i) => ({
      speaker, actorId: ['ari', 'bea', 'cal'][speaker], sceneId: 'main',
      text: `Line ${i + 1} of the hearing.`, duration: 3, shot: 'auto'
    }))
  });
}
