// Turn a completed Swarm production into a valid, playable RizzTV episode.
import { episode as validateEpisode } from '../network.mjs';
import { locations } from '../scenery-vocabulary.mjs';
import { resolveSetId } from '../sets.mjs';
import { assignDistinctLooks, spreadCastPlacements } from '../cast-looks.mjs';
import { loadLocalRigCatalog } from '../rig-catalog.mjs';
import { applyResourceManifest } from '../assetrizz/runtime.mjs';
import { createPropArt } from '../conv-art.mjs';
import { resolveHeroProp } from '../hero-props.mjs';
import { clampEpisodeCamera, clampPropToStage } from '../camera-safety.mjs';
import { genreFromText, episodeKindFor, genreTagFor } from '../conversation-contract.mjs';
import { stockClips } from '../motions.mjs';
import { emotions } from '../performance.mjs';
import * as graphics from '../graphics.mjs';
import { normalizeSoundCues } from '../sound-cues.mjs';
import {
  compileScreenplayToEpisode,
  coerceScreenplayTurns,
  migrateLegacyScreenplay,
  normalizeCanonicalScreenplay,
} from '../canonical-screenplay.mjs';

const LIGHTING = new Set(['day', 'dusk', 'night']);
const SHOTS = new Set(['auto', 'wide', 'left', 'right']);
const CLIP_ALIASES = Object.freeze({
  'idle-talk': 'speaking',
  talk: 'speaking',
  speak: 'speaking',
  speaking: 'speaking',
  idle: 'idle',
  walk: 'walk',
  wave: 'wave',
  typing: 'typing',
  apose: 'apose',
  auto: 'auto',
});

function slugId(value, fallback = 'episode') {
  const slug = String(value ?? '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return /^[a-z]/.test(slug) ? slug : `${fallback}-${slug || 'id'}`.slice(0, 48);
}

function clip(text, max) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function fixtureMode(production) {
  const mode = String(production?.mode || production?.assemblyMode || '').toLowerCase();
  return production?.fixture === true
    || production?.testFixture === true
    || mode === 'fixture'
    || mode === 'test'
    || mode === 'test-fixture';
}

function screenplaySource(production) {
  const raw = production?.bible?.approvedScreenplay || production?.screenplay || production?.canonicalScreenplay
    || (Array.isArray(production?.spokenTurns) || Array.isArray(production?.dialogue) || Array.isArray(production?.bible?.spokenTurns) || Array.isArray(production?.bible?.dialogue)
      ? {
        spokenTurns: production.spokenTurns || production.bible?.spokenTurns,
        dialogue: production.dialogue || production.bible?.dialogue,
        scenes: production?.bible?.approvedScreenplay?.scenes,
      }
      : null);
  if (raw) return coerceScreenplayTurns(raw);
  const fromScenes = Object.values(production?.scenes || {})
    .map(scene => scene.screenplay || (Array.isArray(scene.lines) || Array.isArray(scene.turns) || Array.isArray(scene.spokenTurns) || Array.isArray(scene.dialogue) ? scene : null))
    .filter(Boolean);
  if (fromScenes.length) return coerceScreenplayTurns({ scenes: fromScenes });
  return null;
}

function sceneRecord(production, sceneId, index) {
  const scenes = production?.scenes || {};
  if (scenes[sceneId]) return scenes[sceneId];
  const padded = `scene-${String(index + 1).padStart(2, '0')}`;
  if (scenes[padded]) return scenes[padded];
  const dashed = `scene-${index + 1}`;
  if (scenes[dashed]) return scenes[dashed];
  const values = Object.values(scenes);
  return values[index] || {};
}

function keywordLocation(text) {
  if (/\bsubmarine\b/i.test(text)) return 'submarine';
  if (/\b(town hall|debate)\b/i.test(text)) return 'town-hall';
  if (/\b(observatory|telescope)\b/i.test(text)) return 'spacecraft';
  if (/\b(railway|train station)\b/i.test(text)) return 'railway';
  if (/\b(mining town)\b/i.test(text)) return 'mining-town';
  if (/\b(diner|bistro|restaurant)\b/i.test(text)) return 'restaurant';
  if (/\b(cafe|coffee shop|barista)\b/i.test(text)) return 'cafe';
  if (/\b(garage|workshop)\b/i.test(text)) return 'garage';
  if (/\b(hallway|corridor|apartment|flat)\b/i.test(text)) return 'apartment';
  if (/\b(kitchen)\b/i.test(text)) return 'kitchen';
  if (/\b(office|ledger)\b/i.test(text)) return 'detective-office';
  return null;
}

function productionGenre(production) {
  return String(production?.bible?.genre || genreFromText(`${production?.creativeBrief || ''} ${production?.title || ''}`) || '').toLowerCase();
}

function isNewsProduction(production) {
  const genre = productionGenre(production);
  return genre === 'news' || /\b(news|broadcast|anchor)\b/i.test(`${production?.creativeBrief || ''} ${production?.title || ''}`);
}

function resolveLocationHint(hint) {
  if (hint == null || hint === '') return null;
  const raw = String(hint).trim();
  const resolved = resolveSetId(raw);
  if (locations.includes(resolved) && resolved !== 'studio') return resolved;
  if (locations.includes(raw) && raw !== 'studio') return raw;
  if (resolved === 'studio' || raw === 'studio') return keywordLocation(raw);
  return keywordLocation(raw);
}

function locationForScene(production, screenplayScene, specialistScene) {
  const specialistHint = specialistScene?.location || specialistScene?.setting || specialistScene?.description || specialistScene?.background || specialistScene?.set || specialistScene?.environment;
  const specialist = resolveLocationHint(specialistHint) || keywordLocation(`${specialistHint || ''} ${specialistScene?.summary || ''}`);
  if (specialist) return { location: specialist, provenance: 'specialist', source: 'production.scenes' };
  const authored = resolveLocationHint(screenplayScene?.location) || keywordLocation(`${screenplayScene?.location || ''} ${screenplayScene?.setting || ''} ${screenplayScene?.description || ''} ${screenplayScene?.summary || ''}`);
  if (authored) return { location: authored, provenance: 'specialist', source: 'screenplay.scene.location' };
  const briefText = `${production?.creativeBrief || ''} ${production?.brief?.location || ''} ${production?.brief?.setting || ''} ${screenplayScene?.title || ''} ${screenplayScene?.location || ''} ${screenplayScene?.description || ''}`;
  const keyed = keywordLocation(briefText);
  if (keyed) return { location: keyed, provenance: 'default_fallback', source: 'brief.keywords' };
  const bibleHint = production?.bible?.locations?.[0]?.id || production?.bible?.locations?.[0]?.name || production?.brief?.location || '';
  const bible = resolveLocationHint(bibleHint) || keywordLocation(bibleHint);
  if (bible && (bible !== 'studio' || isNewsProduction(production))) {
    return { location: bible, provenance: 'default_fallback', source: 'bible.locations' };
  }
  if (isNewsProduction(production)) return { location: 'studio', provenance: 'default_fallback', source: 'news.studio' };
  return { location: 'apartment', provenance: 'default_fallback', source: 'non-news.fallback' };
}

function lightingForScene(production, screenplayScene, specialistScene) {
  const candidates = [
    ['specialist', specialistScene?.lighting],
    ['specialist', screenplayScene?.lighting],
    ['specialist', production?.bible?.lighting],
  ];
  for (const [provenance, value] of candidates) {
    const lighting = String(value || '').toLowerCase();
    if (LIGHTING.has(lighting)) return { lighting, provenance, source: provenance === 'specialist' && specialistScene?.lighting ? 'production.scenes.lighting' : 'bible.lighting' };
  }
  return { lighting: 'day', provenance: 'default_fallback', source: 'absent' };
}

function stageCoord(value, axis = 'x') {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (n >= 0 && n <= 1) return Math.round(n * (axis === 'x' ? 1280 : 720));
  return n;
}

function markToX(mark) {
  const key = String(mark || '').toLowerCase();
  if (key === 'left') return 320;
  if (key === 'right') return 960;
  if (key === 'center' || key === 'centre') return 640;
  return null;
}

function placementsFromBlocking(blocking, actors) {
  if (!blocking) return null;
  const actorIds = new Set(actors.map(a => a.id));
  const rows = asArray(blocking.placements || blocking.actors || blocking.positions || blocking.transforms);
  if (!rows.length && isObj(blocking.transforms)) {
    return placementsFromBlocking({ placements: Object.entries(blocking.transforms).map(([actorId, transform]) => ({ actorId, ...transform })) }, actors);
  }
  if (!rows.length) return null;
  const placements = [];
  for (const row of rows) {
    const actorId = row.actorId || row.characterId || row.id;
    if (!actorId || !actorIds.has(actorId)) continue;
    const x = stageCoord(row.x, 'x') ?? markToX(row.mark) ?? 640;
    const y = stageCoord(row.y, 'y') ?? 560;
    const placement = { actorId, x, y };
    if (row.scale != null && Number.isFinite(Number(row.scale))) placement.scale = Number(row.scale);
    if (row.flip != null) placement.flip = Boolean(row.flip);
    if (row.facing === 'left' || row.facing === 'right') placement.flip = row.facing === 'left';
    if (row.rotation != null && Number.isFinite(Number(row.rotation))) placement.rotation = Number(row.rotation);
    placements.push(placement);
  }
  return placements.length ? placements : null;
}

function lookupBibleProp(production, ref) {
  const props = asArray(production?.bible?.props);
  if (isObj(ref)) {
    const id = ref.id || ref.propId;
    return props.find(prop => prop.id === id || prop.label === ref.label) || ref;
  }
  return props.find(prop => prop.id === ref || prop.label === ref) || { id: String(ref), label: String(ref) };
}

function stageProp(sceneId, prop, index, transforms) {
  const src = isObj(prop) ? prop : { id: prop, label: prop };
  const label = clip(src.label || src.id || 'prop', 40) || 'prop';
  const hero = resolveHeroProp(label);
  const kind = src.kind && src.kind !== 'vector' ? src.kind : (hero.kind === 'vector' || !hero.kind ? 'vector' : hero.kind);
  const transform = (isObj(transforms) && (transforms[src.id] || transforms[label])) || src;
  const staged = {
    id: slugId(`${sceneId}-${src.id || index}`, 'prop'),
    kind: kind === 'vector' || kind === 'coffee-machine' ? 'vector' : kind,
    label: label.toUpperCase(),
    x: Number.isFinite(Number(transform.x)) ? Number(transform.x) : 180 + index * 160,
    y: Number.isFinite(Number(transform.y)) ? Number(transform.y) : 560,
    scale: Number.isFinite(Number(transform.scale)) ? Number(transform.scale) : 0.7,
  };
  if (src.ownerId) staged.ownerId = src.ownerId;
  if (staged.kind === 'vector') staged.art = src.art || createPropArt(hero.art || label, { label });
  return clampPropToStage(staged);
}

function propsForScene(production, screenplayScene, specialistScene, sceneId) {
  const transforms = specialistScene?.transforms || specialistScene?.propTransforms || {};
  if (asArray(specialistScene?.props).length) {
    return {
      props: specialistScene.props.map((prop, index) => stageProp(sceneId, lookupBibleProp(production, prop), index, transforms)),
      provenance: 'specialist',
      source: 'production.scenes.props',
    };
  }
  if (asArray(screenplayScene?.props).length) {
    return {
      props: screenplayScene.props.map((prop, index) => stageProp(sceneId, lookupBibleProp(production, prop), index, transforms)),
      provenance: 'specialist',
      source: 'screenplay.scene.props',
    };
  }
  const fallback = asArray(production?.bible?.props).filter(prop => {
    if (!isObj(prop)) return false;
    const sceneRef = prop.sceneId || prop.scene || prop.location;
    if (!sceneRef) return true;
    return String(sceneRef) === String(screenplayScene?.sceneId || screenplayScene?.id || sceneId)
      || String(sceneRef) === String(screenplayScene?.location || '');
  });
  const sceneMatched = fallback.filter(prop => prop.sceneId || prop.scene);
  const chosen = sceneMatched.length ? sceneMatched : fallback;
  return {
    props: chosen.map((prop, index) => stageProp(sceneId, prop, index, {})),
    provenance: chosen.length ? 'default_fallback' : 'default_fallback',
    source: chosen.length ? 'bible.props' : 'absent',
  };
}

function mapClip(clipName) {
  const raw = String(clipName || 'auto');
  if (stockClips.includes(raw)) return raw;
  return CLIP_ALIASES[raw] || 'auto';
}

function cameraFromPlan(cameraPlan, cueIndex, actorId, turnId) {
  if (!cameraPlan) return null;
  const shots = asArray(cameraPlan.shots || cameraPlan.coverage || cameraPlan.cuts || cameraPlan.keyframes);
  // Shots tied to a line follow that line; a line without one gets plain coverage.
  const tied = shots.some(shot => shot?.lineId || shot?.turnId);
  const shot = tied
    ? (shots.find(item => item && (item.lineId || item.turnId) === turnId) || { type: 'auto', zoom: 1.35 })
    : (shots[cueIndex] || shots[cueIndex % Math.max(1, shots.length)] || cameraPlan);
  const type = String(shot.type || shot.shot || shot.framing || cameraPlan.shot || '').toLowerCase();
  let mappedShot = 'auto';
  if (SHOTS.has(type)) mappedShot = type;
  else if (type === 'wide' || type === 'two-shot') mappedShot = type === 'wide' ? 'wide' : 'auto';
  else if (type === 'left' || type === 'right') mappedShot = type;
  const zoom = Number(shot.zoom ?? cameraPlan.zoom ?? (type === 'close' || type === 'close-up' || shot.dramatic ? 1.8 : type === 'wide' ? 1 : 1.35));
  const focus = asArray(shot.focus || cameraPlan.focus);
  return {
    shot: mappedShot,
    zoom: Number.isFinite(zoom) ? zoom : 1.35,
    focus: focus.length ? focus : (actorId ? [actorId] : []),
    camera: shot.camera || cameraPlan.camera,
  };
}

function performancesFromMotion(motionTracks, actors, actorId) {
  const tracks = asArray(motionTracks);
  if (!tracks.length) return null;
  const performances = {};
  for (const actor of actors) performances[actor.id] = 'auto';
  for (const track of tracks) {
    const id = track.characterId || track.actorId;
    if (id && performances[id] !== undefined) performances[id] = mapClip(track.clip || track.motion || track.performance);
  }
  if (actorId && performances[actorId] === 'auto') performances[actorId] = 'speaking';
  return performances;
}

function directionFromPerformance(performance, actorId) {
  if (!actorId || !performance) return null;
  const emotion = String(performance.emotion || '').toLowerCase();
  if (!emotions.includes(emotion)) return null;
  return { [actorId]: { emotion } };
}

function convertSoundCues(sceneSoundCues, { lineIndex, sceneSeconds, indexOfLine }) {
  const out = [];
  for (const cue of asArray(sceneSoundCues)) {
    if (!isObj(cue) || !cue.recipe) continue;
    const tied = cue.lineId || cue.turnId;
    if (tied && indexOfLine(tied) < 0) continue; // its line was removed
    const next = { recipe: cue.recipe, line: tied ? indexOfLine(tied) : Number.isInteger(cue.line) ? cue.line : lineIndex };
    if (cue.label) next.label = String(cue.label).slice(0, 80);
    if (cue.gain != null) next.gain = cue.gain;
    if (cue.kind === 'ambience' && sceneSeconds >= 1) Object.assign(next, { loop: true, duration: Math.round(sceneSeconds * 100) / 100 });
    // One bad cue must not cost the episode its whole soundtrack.
    try { normalizeSoundCues([next], { lineCount: 500 }); } catch { continue; }
    out.push(next);
  }
  return out;
}

const CLASSIC_LANES = Object.freeze({
  'lower-third': 'strap', location: 'strap', ticker: 'strap', scoreboard: 'scoreboard', clock: 'corner', countdown: 'corner',
  explainer: 'side', chart: 'side', weather: 'side', 'coming-up': 'side', bumper: 'full', credits: 'full', standby: 'full',
});

export function cueLane(type) {
  return graphics.cueCatalog?.[type]?.lane || CLASSIC_LANES[type] || 'side';
}

/** Scene-relative overlay cues placed on the episode clock, one per lane at once. */
export function placeSceneCues(rows, { offset, seconds }) {
  const placed = [];
  const clean = [];
  for (const row of asArray(rows)) {
    if (!isObj(row)) continue;
    const { human: _human, ...cue } = row;
    const start = Math.max(0, Number(cue.start) || 0);
    if (start >= seconds) continue;
    try { clean.push(graphics.normalizeCues([{ ...cue, start, duration: Math.min(Number(cue.duration) || 4, seconds - start) }])[0]); } catch { /* skip a cue the renderer cannot draw */ }
  }
  clean.sort((x, y) => x.start - y.start);
  for (const cue of clean) {
    const last = placed.filter(item => cueLane(item.type) === cueLane(cue.type)).pop();
    if (last && last.start + last.duration > cue.start) last.duration = Math.round((cue.start - last.start) * 100) / 100;
    placed.push(cue);
  }
  return placed.filter(cue => cue.duration >= 0.4).map(cue => ({ ...cue, start: Math.round((offset + cue.start) * 100) / 100 }));
}

function kindFor(production) {
  const text = `${production?.bible?.genre || ''} ${production?.creativeBrief || ''} ${production?.title || ''}`;
  const genre = production?.bible?.genre && production.bible.genre !== 'comedy'
    ? production.bible.genre
    : genreFromText(text);
  return episodeKindFor(genre, text);
}

function emptyScreenplayError(diagnostics) {
  const error = new Error('Cannot assemble episode: live screenplay has no authored turns');
  error.code = 'empty_screenplay';
  error.diagnostics = diagnostics;
  return error;
}

function speakerCandidates(cue, screenplayScene) {
  const turn = asArray(screenplayScene?.turns).find(item => item.turnId === cue.turnId) || {};
  return [
    cue.actorId,
    cue.originalSpeaker,
    cue.characterId,
    cue.characterName,
    cue.speaker,
    turn.characterId,
    turn.originalSpeaker,
    turn.characterName,
    turn.speaker,
    turn.speakerId,
  ].filter(value => value != null && value !== '' && value !== -1);
}

function matchActor(label, actors) {
  if (label == null || label === '') return null;
  if (typeof label === 'object') return matchActor(label.id || label.name || label.characterId || label.characterName, actors);
  const key = String(label).trim();
  if (!key || key === '-1') return null;
  const lowered = key.toLowerCase();
  const firstWord = lowered.split(/[^a-z0-9]+/).filter(Boolean)[0] || lowered;
  const asIndex = Number(key);
  if (Number.isInteger(asIndex) && asIndex >= 0 && asIndex < actors.length) {
    return { index: asIndex, actorId: actors[asIndex].id };
  }
  for (let index = 0; index < actors.length; index++) {
    const actor = actors[index];
    const id = String(actor.id || '').toLowerCase();
    const name = String(actor.name || '').toLowerCase();
    const nameFirst = name.split(/[^a-z0-9]+/).filter(Boolean)[0] || name;
    if (id === lowered || name === lowered) return { index, actorId: actor.id };
    if (firstWord && (nameFirst === firstWord || id === firstWord || name === firstWord)) {
      return { index, actorId: actor.id };
    }
  }
  return null;
}

function remapCueSpeaker(cue, actors, screenplayScene) {
  if (cue?.silent) return { speaker: -1, actorId: null };
  if (Number.isInteger(cue?.speaker) && cue.speaker >= 0 && cue.actorId) {
    return { speaker: cue.speaker, actorId: cue.actorId };
  }
  const sceneCastIds = asArray(screenplayScene?.characters || screenplayScene?.cast)
    .map(item => (isObj(item) ? item.id || item.characterId || item.name : item))
    .filter(Boolean)
    .map(value => String(value).toLowerCase());
  const sceneActors = sceneCastIds.length
    ? actors.filter(actor => sceneCastIds.includes(String(actor.id).toLowerCase()) || sceneCastIds.includes(String(actor.name).toLowerCase()))
    : actors;
  const pool = sceneActors.length ? sceneActors : actors;
  for (const candidate of speakerCandidates(cue, screenplayScene)) {
    const hit = matchActor(candidate, pool) || matchActor(candidate, actors);
    if (hit) {
      const globalIndex = actors.findIndex(actor => actor.id === hit.actorId);
      return { speaker: globalIndex >= 0 ? globalIndex : hit.index, actorId: hit.actorId };
    }
  }
  return { speaker: -1, actorId: null };
}

export function assemblePlayableEpisode(production = {}) {
  const characters = Array.isArray(production?.bible?.characters) && production.bible.characters.length
    ? production.bible.characters
    : [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }];
  const catalog = loadLocalRigCatalog();
  const looked = assignDistinctLooks(characters.map((c, i) => ({
    id: c.id || slugId(c.name || `actor-${i + 1}`, 'actor'),
    name: clip(c.name || `Actor ${i + 1}`, 48),
    role: c.role,
    rig: c.rig,
  })), { catalog });
  const actors = looked.map(c => ({
    id: c.id,
    name: c.name,
    ...(c.role ? { role: clip(c.role, 100) } : {}),
    ...(c.rig ? { rig: c.rig } : {}),
  }));

  const rawScreenplay = screenplaySource(production);
  const canonical = rawScreenplay
    ? normalizeCanonicalScreenplay(coerceScreenplayTurns(rawScreenplay.version ? rawScreenplay : migrateLegacyScreenplay(rawScreenplay)))
    : normalizeCanonicalScreenplay({ scenes: [] });

  const diagnostics = {
    provenance: {},
    cueMap: { turnToCues: {}, cueToTurn: {} },
    unresolvedSpeakers: [],
    protectedTurnsPreserved: [],
    emptyScreenplay: false,
    fixtureFallback: false,
  };

  let compiled = compileScreenplayToEpisode(canonical, { actors });
  if (!compiled.authoredTurns.length) {
    diagnostics.emptyScreenplay = true;
    if (!fixtureMode(production)) throw emptyScreenplayError(diagnostics);
    diagnostics.fixtureFallback = true;
    const fixtureScreenplay = normalizeCanonicalScreenplay({
      title: production.title || 'Fixture',
      characters: actors.map(actor => ({ id: actor.id, name: actor.name })),
      scenes: [{
        id: 'scene-01',
        title: 'Fixture hold',
        turns: [{
          turnId: 'turn-fixture-hold',
          kind: 'intentional_pause',
          silent: true,
          text: '',
          authorProvenance: 'legacy',
        }],
      }],
    });
    compiled = compileScreenplayToEpisode(fixtureScreenplay, { actors });
  }

  diagnostics.cueMap = compiled.cueMap;
  diagnostics.unresolvedSpeakers = compiled.diagnostics.unresolvedSpeakers;
  diagnostics.protectedTurnsPreserved = compiled.diagnostics.protectedTurnsPreserved;

  const scenes = [];
  const lines = [];
  const soundCues = [];
  const cues = [];
  const strapped = new Set();
  const lineIds = [];
  let clock = 0;
  const sceneIds = compiled.screenplay.scenes.map(scene => scene.sceneId);

  compiled.screenplay.scenes.forEach((screenplayScene, index) => {
    const sceneId = slugId(screenplayScene.sceneId || screenplayScene.id || `scene-${index + 1}`, 'scene');
    const specialist = sceneRecord(production, screenplayScene.sceneId, index) || {};
    const location = locationForScene(production, screenplayScene, specialist);
    const lighting = lightingForScene(production, screenplayScene, specialist);
    const blocking = specialist.blocking || specialist.transforms?.blocking;
    const specialistPlacements = placementsFromBlocking(blocking, actors)
      || placementsFromBlocking({ placements: specialist.placements }, actors);
    const castIds = asArray(specialist.cast).map(item => (isObj(item) ? item.id || item.characterId : item)).filter(Boolean);
    const placementActors = castIds.length ? actors.filter(actor => castIds.includes(actor.id)) : actors;
    const placements = specialistPlacements || spreadCastPlacements((placementActors.length ? placementActors : actors).map(a => a.id));
    const props = propsForScene(production, screenplayScene, specialist, sceneId);
    const cameraPlan = specialist.cameraPlan || production?.revisionCamera || null;
    const motionTracks = specialist.motionTracks || null;
    const performancePlan = specialist.performance || specialist.performanceCues || null;

    diagnostics.provenance[sceneId] = {
      location: location.provenance,
      lighting: lighting.provenance,
      blocking: specialistPlacements ? 'specialist' : 'default_fallback',
      props: props.provenance,
      cameraPlan: cameraPlan ? 'specialist' : 'default_fallback',
      motionTracks: motionTracks ? 'specialist' : 'default_fallback',
      performance: performancePlan || screenplayScene.turns.some(turn => turn.performance && Object.keys(turn.performance).length)
        ? 'specialist'
        : 'default_fallback',
      cast: castIds.length ? 'specialist' : 'default_fallback',
      background: specialist.background || specialist.location ? 'specialist' : location.provenance,
      transforms: specialist.transforms ? 'specialist' : 'default_fallback',
      graphics: specialist.graphics ? 'specialist' : 'default_fallback',
      timing: specialist.timing ? 'specialist' : 'default_fallback',
      soundCues: asArray(specialist.soundCues).length ? 'specialist' : 'default_fallback',
      sources: {
        location: location.source,
        lighting: lighting.source,
        props: props.source,
      },
    };

    scenes.push({
      id: sceneId,
      name: clip(screenplayScene.title || specialist.name || `Scene ${index + 1}`, 60) || `Scene ${index + 1}`,
      location: location.location,
      lighting: lighting.lighting,
      placements,
      props: props.props,
    });

    const sceneLines = compiled.lines.filter(line => line.sceneId === screenplayScene.sceneId);
    const firstLine = lines.length;
    sceneLines.forEach((cue, cueIndex) => {
      const mapped = remapCueSpeaker(cue, actors, screenplayScene);
      const camera = cameraFromPlan(cameraPlan, cueIndex, mapped.actorId, cue.turnId);
      const timingDuration = specialist.timing?.durations?.[cueIndex] ?? specialist.timing?.lineDurations?.[cueIndex];
      const duration = Number.isFinite(Number(timingDuration))
        ? Math.max(1, Math.min(30, Number(timingDuration)))
        : Math.max(1, Math.min(30, Number(cue.duration) || 3));
      const knownTargets = new Set([...actors.map(actor => actor.id), ...props.props.map(prop => prop.id)]);
      const requestedFocus = camera?.focus?.length ? camera.focus : (mapped.actorId ? [mapped.actorId] : []);
      const focus = requestedFocus.filter(id => knownTargets.has(id));
      const line = {
        speaker: mapped.speaker,
        actorId: mapped.actorId,
        sceneId,
        text: cue.silent ? '' : cue.text,
        duration,
        shot: camera?.shot || 'auto',
        focus: focus.length ? focus : (mapped.actorId && knownTargets.has(mapped.actorId) ? [mapped.actorId] : []),
        zoom: camera?.zoom ?? 1.6,
      };
      if (cue.silent) line.silent = true;
      if (cue.action) line.action = clip(cue.action, 200);
      if (camera?.camera) line.camera = camera.camera;
      const performances = performancesFromMotion(motionTracks, actors, mapped.actorId);
      if (performances) line.performances = performances;
      const direction = directionFromPerformance(cue.performance, mapped.actorId)
        || directionFromPerformance(performancePlan?.[mapped.actorId] || performancePlan, mapped.actorId);
      if (direction) line.direction = direction;
      lines.push(line);
      lineIds.push(cue.turnId || null);
    });
    const seconds = lines.slice(firstLine).reduce((sum, line) => sum + line.duration, 0);
    if (seconds) {
      soundCues.push(...convertSoundCues(specialist.soundCues, {
        lineIndex: firstLine, sceneSeconds: seconds, indexOfLine: id => lineIds.indexOf(id, firstLine),
      }));
      // Scenes are lettered in parallel, so two can introduce the same person.
      // A name strap shows once; one a person added by hand always shows.
      const rows = asArray(specialist.graphics?.cues).filter(cue => {
        if (cue?.type !== 'lower-third' || cue.human) return true;
        const name = clip(cue.title, 48).toLowerCase();
        return strapped.has(name) ? false : strapped.add(name);
      });
      cues.push(...placeSceneCues(rows, { offset: clock, seconds }));
    }
    clock += seconds;
  });

  if (!lines.length) {
    diagnostics.emptyScreenplay = true;
    if (!fixtureMode(production)) throw emptyScreenplayError(diagnostics);
    diagnostics.fixtureFallback = true;
    lines.push({
      speaker: -1,
      actorId: null,
      sceneId: scenes[0]?.id || 'scene-01',
      text: '',
      silent: true,
      duration: 2,
      shot: 'wide',
    });
    if (!scenes.length) {
      scenes.push({
        id: 'scene-01',
        name: 'Fixture hold',
        location: 'studio',
        lighting: 'day',
        placements: spreadCastPlacements(actors.map(a => a.id)),
        props: [],
      });
    }
  }

  const draft = {
    id: slugId(production.episodeId || production.productionId || 'swarm-episode', 'episode'),
    title: clip(production.title || production.bible?.narrative?.title || 'Swarm episode', 120) || 'Swarm episode',
    kind: kindFor(production),
    cast: actors.map(a => a.name),
    rigs: actors.map(a => a.rig ?? null),
    stage: { version: 1, actors, scenes },
    lines,
    studio: { version: 1, genreTag: genreTagFor(production?.bible?.genre || genreFromText(`${production?.creativeBrief || ''} ${production?.title || ''}`), `${production?.creativeBrief || ''} ${production?.title || ''}`) },
  };
  if (soundCues.length) draft.soundCues = soundCues.slice(0, 100);
  if (cues.length) draft.cues = cues.slice(0, 100);
  clampEpisodeCamera(draft);
  const manifest = production.productionResourceManifest || production.resourceManifest || production.bible?.productionResourceManifest;
  const bound = manifest ? applyResourceManifest(draft, manifest) : draft;
  let clean;
  try {
    clean = validateEpisode(bound);
  } catch (error) {
    if (bound.soundCues) {
      delete bound.soundCues;
      clean = validateEpisode(bound);
      diagnostics.soundCuesOmitted = error.message;
    } else {
      throw error;
    }
  }

  const authoredTurns = compiled.authoredTurns;
  return {
    ...clean,
    playable: true,
    voiceEnabled: false,
    audioControls: {
      sfxEnabled: true,
      musicEnabled: true,
      musicVolume: 0.35,
      sfxVolume: 0.75,
      voiceEnabled: false,
      genre: genreTagFor(production?.bible?.genre || genreFromText(`${production?.creativeBrief || ''} ${production?.title || ''}`), `${production?.creativeBrief || ''} ${production?.title || ''}`),
    },
    scenes: production.scenes || {},
    screenplay: production.bible?.approvedScreenplay || canonical,
    canonicalScreenplay: compiled.screenplay,
    authoredTurns,
    cueMap: compiled.cueMap,
    characters: production.bible?.characters || actors,
    productionResourceManifest: manifest || clean.productionResourceManifest || null,
    studio: clean.studio,
    assemblyDiagnostics: diagnostics,
    lineIds,
    graphics: Object.fromEntries(sceneIds.map((id, index) => {
      const specialist = sceneRecord(production, id, index);
      return [id, specialist.graphics || null];
    })),
  };
}

export function episodeIsPlayable(episode) {
  try {
    const clean = validateEpisode(structuredClone(episode));
    return Boolean(clean?.lines?.length && clean?.stage?.scenes?.length);
  } catch {
    return false;
  }
}
