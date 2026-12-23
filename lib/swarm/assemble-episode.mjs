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

function slugId(value, fallback = 'episode') {
  const slug = String(value ?? '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return /^[a-z]/.test(slug) ? slug : `${fallback}-${slug || 'id'}`.slice(0, 48);
}

function clip(text, max) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function screenplayScenes(production) {
  const raw = production?.bible?.approvedScreenplay;
  if (Array.isArray(raw?.scenes)) return raw.scenes;
  if (Array.isArray(raw)) return raw;
  const fromScenes = Object.values(production?.scenes || {}).map(scene => scene.screenplay || scene).filter(Boolean);
  return fromScenes;
}

function locationFor(production) {
  const hinted = production?.bible?.locations?.[0]?.id
    || production?.bible?.locations?.[0]?.name
    || production?.brief?.location
    || '';
  const resolved = resolveSetId(hinted);
  if (locations.includes(resolved)) return resolved;
  const text = `${production?.creativeBrief || ''} ${hinted}`;
  if (/\bsubmarine\b/i.test(text)) return 'submarine';
  if (/\b(town hall|debate)\b/i.test(text)) return 'town-hall';
  if (/\b(observatory|telescope)\b/i.test(text)) return 'spacecraft';
  if (/\b(railway|train station)\b/i.test(text)) return 'railway';
  if (/\b(mining town)\b/i.test(text)) return 'mining-town';
  return 'studio';
}

function kindFor(production) {
  const text = `${production?.bible?.genre || ''} ${production?.creativeBrief || ''} ${production?.title || ''}`;
  const genre = production?.bible?.genre && production.bible.genre !== 'comedy'
    ? production.bible.genre
    : genreFromText(text);
  return episodeKindFor(genre, text);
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
  const byId = new Map(actors.map((a, i) => [a.id, i]));
  const byName = new Map(actors.map((a, i) => [a.name.toLowerCase(), i]));
  const location = locationFor(production);
  const scenesIn = screenplayScenes(production);
  const sceneCount = Math.max(1, scenesIn.length || production?.brief?.sceneCount || 1);
  const scenes = [];
  const lines = [];
  for (let i = 0; i < sceneCount; i++) {
    const src = scenesIn[i] || {};
    const sceneId = slugId(src.id || `scene-${i + 1}`, 'scene');
    const placements = spreadCastPlacements(actors.map(a => a.id));
    const props = [];
    const propList = production?.bible?.props || [];
    propList.slice(0, 3).forEach((prop, pi) => {
      const label = clip(prop.label || prop.id || 'prop', 40);
      const hero = resolveHeroProp(label);
      const kind = hero.kind === 'vector' || !hero.kind ? 'vector' : hero.kind;
      const staged = {
        id: slugId(`${sceneId}-${prop.id || pi}`, 'prop'),
        kind: kind === 'vector' || kind === 'coffee-machine' ? 'vector' : kind,
        label: label.toUpperCase(),
        x: 180 + pi * 160,
        y: 560,
        scale: 0.7,
      };
      if (staged.kind === 'vector') staged.art = createPropArt(hero.art || label, { label });
      props.push(clampPropToStage(staged));
    });
    scenes.push({
      id: sceneId,
      name: clip(src.title || `Scene ${i + 1}`, 60) || `Scene ${i + 1}`,
      location,
      lighting: 'day',
      placements,
      props,
    });
    const spoken = Array.isArray(src.lines) && src.lines.length
      ? src.lines
      : actors.slice(0, 2).map((actor, li) => ({
        speaker: actor.id,
        text: li === 0 ? `${actor.name} opens the scene.` : `${actor.name} answers.`,
      }));
    for (const row of spoken) {
      const speakerKey = String(row.speaker || row.actorId || row.name || '').toLowerCase();
      const index = byId.has(row.speaker) ? byId.get(row.speaker)
        : byName.has(speakerKey) ? byName.get(speakerKey)
        : lines.length % actors.length;
      const text = clip(String(row.text || '').replace(/^[^:]+:\s*/, ''), 240) || `${actors[index].name} speaks.`;
      lines.push({
        speaker: index,
        actorId: actors[index].id,
        sceneId,
        text,
        duration: Math.max(1, Math.min(8, Number(row.duration) || 3)),
        shot: 'auto',
        focus: [actors[index].id],
        zoom: 1.6,
      });
    }
  }
  if (!lines.length) {
    lines.push({
      speaker: 0, actorId: actors[0].id, sceneId: scenes[0].id,
      text: `${actors[0].name} begins.`, duration: 3, shot: 'wide',
    });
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
  clampEpisodeCamera(draft);
  const manifest = production.productionResourceManifest || production.resourceManifest || production.bible?.productionResourceManifest;
  const bound = manifest ? applyResourceManifest(draft, manifest) : draft;
  const clean = validateEpisode(bound);
  return {
    ...clean,
    playable: true,
    scenes: production.scenes || {},
    screenplay: production.bible?.approvedScreenplay || null,
    characters: production.bible?.characters || actors,
    productionResourceManifest: manifest || clean.productionResourceManifest || null,
    studio: clean.studio,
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
