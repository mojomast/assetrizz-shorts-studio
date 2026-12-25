// Read side of the live contract: a small snapshot of the floor and the best
// episode that can be played right now. Nothing here changes a production.
import { assemblePlayableEpisode } from './assemble-episode.mjs';
import { LAYERS, criticalChain, effortOf } from './plan.mjs';
import { hasLayer, isLocked, sceneSeconds, speakerOf } from './scene-doc.mjs';

const cut = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const iso = value => (value ? new Date(value).toISOString() : null);
const playable = new WeakMap();

const EPISODE_KEYS = ['id', 'title', 'kind', 'cast', 'rigs', 'motions', 'stage', 'studio', 'set', 'artDirection', 'cues', 'markers', 'sound', 'soundCues', 'transitions', 'lines'];

function toPlayer(assembled) {
  const episode = Object.fromEntries(EPISODE_KEYS.filter(key => assembled[key] !== undefined).map(key => [key, assembled[key]]));
  episode.lines = assembled.lines.map((line, i) => (assembled.lineIds?.[i] ? { ...line, lineId: assembled.lineIds[i] } : line));
  if (episode.studio?.assetrizz) {
    const { manifest: _manifest, provenance: _provenance, ...assetrizz } = episode.studio.assetrizz;
    episode.studio = { ...episode.studio, assetrizz };
  }
  return episode;
}

function viewOf(production, sceneIds, plainScenes = new Set()) {
  const play = production.bible.approvedScreenplay;
  return {
    ...production,
    bible: { ...production.bible, approvedScreenplay: { title: play.title, scenes: play.scenes.filter(scene => sceneIds.includes(scene.id)) } },
    scenes: Object.fromEntries(sceneIds.map(id => {
      const scene = production.scenes[id] || { id };
      return [id, plainScenes.has(id) ? { id, location: scene.location } : scene];
    })),
  };
}

function writtenScenes(production) {
  return (production.bible?.approvedScreenplay?.scenes || []).filter(scene => scene.lines?.length).map(scene => scene.id);
}

/** Assemble, and if a layer is unusable fall back to plain staging for that scene only. */
export function assembleScenes(production, sceneIds) {
  try { return assemblePlayableEpisode(viewOf(production, sceneIds)); } catch (error) {
    if (!sceneIds.length) throw error;
    const plain = new Set(sceneIds.filter(id => {
      try { assemblePlayableEpisode(viewOf(production, [id])); return false; } catch { return true; }
    }));
    return assemblePlayableEpisode(viewOf(production, sceneIds, plain));
  }
}

export function stationFor(production) {
  const accent = (production.bible?.colorPalette || []).find((color, i) => i && /^#[\da-f]{6}$/i.test(color)) || '#f2c14e';
  return { id: 'swarm-preview', name: 'RizzTV', number: '1', logo: 'RZ', accent, enabled: true, start: 0, playlist: [] };
}

/** The current playable episode, or null until some scene has lines. */
export function currentEpisode(production, sceneId = null) {
  const rev = production.episodeRev || 0;
  let cache = playable.get(production);
  if (!cache || cache.rev !== rev) {
    cache = { rev, scenes: new Map(), good: cache?.good || null };
    playable.set(production, cache);
  }
  const key = sceneId || '*';
  if (!cache.scenes.has(key)) {
    const ids = writtenScenes(production).filter(id => !sceneId || id === sceneId);
    let result = null;
    if (ids.length) {
      try {
        const sceneRevs = Object.fromEntries(ids.map(id => [id, production.scenes[id]?.rev || 0]));
        result = { rev, episode: toPlayer(assembleScenes(production, ids)), station: stationFor(production), sceneRevs };
        if (!sceneId) cache.good = result;
      } catch {
        result = sceneId ? null : cache.good; // never swap a playable cut for a broken one
      }
    }
    cache.scenes.set(key, result);
  }
  return cache.scenes.get(key);
}

function layerStatus(production, sceneId, layer, tasks) {
  if (isLocked(production, sceneId, layer)) return 'locked';
  const makes = task => task.sceneId === sceneId && (task.layer === layer || (task.inputs?.coalesced && layer !== 'script'));
  if (tasks.some(task => task.status === 'running' && makes(task))) return 'working';
  if (!hasLayer(production, sceneId, layer)) return 'none';
  return production.scenes[sceneId]?.stale?.includes(layer) ? 'stale' : 'done';
}

function sceneStatus(production, scene, hasScript, tasks) {
  const mine = tasks.filter(task => task.sceneId === scene?.id);
  if (!hasScript) return mine.some(task => task.status === 'running') ? 'building' : 'empty';
  const approve = mine.find(task => task.inputs?.approveScene);
  if (approve?.status === 'completed') return 'approved';
  if (scene?.approvedOnce) return 'stale';
  const preview = mine.find(task => task.inputs?.preview);
  return preview?.status === 'completed' ? 'preview' : 'building';
}

export function elapsedMs(production, now = Date.now()) {
  const m = production.metrics || {};
  return Math.max(0, (m.activeMs || 0) + (m.activeSince ? now - m.activeSince : 0));
}

function findingsOf(production) {
  const rows = [...(production.qualityFindings || []), ...(production.continuityFindings || []), ...(production.sceneFindings || [])];
  return rows.slice(-60).map((row, index) => ({
    id: String(row.findingId || row.id || `finding-${index + 1}`),
    sceneId: row.artifactRef?.sceneId || row.sceneId || null,
    severity: String(row.severity || 'info'),
    summary: cut(row.problem || row.message || row.summary || row.finding || row, 220),
  }));
}

function assetsOf(production) {
  const manifest = production.productionResourceManifest || production.resourceManifest || {};
  const props = (production.bible?.props || []).map(prop => ({
    id: String(prop.id), kind: 'prop', label: cut(prop.label || prop.id, 60),
    source: prop.reused ? 'library' : prop.published ? 'made for this episode' : 'brief', status: prop.published ? 'published' : 'requested',
  }));
  const found = Object.entries(manifest.resources || {}).map(([id, row]) => ({
    id, kind: String(row.request?.kind || row.kind || 'resource'), label: cut(row.request?.subject || row.request?.label || row.selected?.slug || id, 60),
    source: String(row.selected?.priority || row.selected?.source || 'none'), status: row.selected ? 'resolved' : 'missing',
  }));
  return [...props, ...found].slice(0, 80);
}

export function liveSnapshot(production, { limiter = null, now = Date.now() } = {}) {
  const tasks = Array.isArray(production.tasks) ? production.tasks : Object.values(production.tasks || {});
  const measured = production.metrics?.roleMs || {};
  const running = tasks.filter(task => task.status === 'running');
  const total = tasks.reduce((sum, task) => sum + effortOf(task, measured), 0);
  const done = tasks.filter(task => task.status === 'completed').reduce((sum, task) => sum + effortOf(task, measured), 0);
  const active = ['running', 'revising'].includes(production.status);
  const { chain, seconds } = active ? criticalChain(tasks, measured) : { chain: new Set(), seconds: 0 };
  const limit = limiter?.limit ?? production.concurrency ?? 1;
  const demo = production.provider?.kind !== 'live';
  const usage = production.modelUsage || {};
  const characters = production.bible?.characters || [];
  const script = production.bible?.approvedScreenplay?.scenes || [];
  const sceneIds = Object.keys(production.sceneRevisions || production.scenes || {});
  const calibrated = Object.keys(measured).length >= 3;
  const measuredMs = Object.values(measured).reduce((sum, row) => sum + row.ms, 0);
  const eta = active && calibrated && measuredMs ? Math.round(Math.max(seconds, (total - done) / Math.max(1, limit)) * 1000) : null;

  const scenes = sceneIds.map((sceneId, index) => {
    const scene = production.scenes?.[sceneId] || {};
    const written = script.find(item => item.id === sceneId);
    const lines = written?.lines || [];
    return {
      sceneId, index,
      title: written?.title || '',
      location: scene.location || written?.location || '',
      locked: isLocked(production, sceneId),
      rev: scene.rev || 0,
      durationSeconds: sceneSeconds(lines),
      status: sceneStatus(production, scene.id ? scene : { ...scene, id: sceneId }, lines.length > 0, tasks),
      canUndo: Boolean(scene.undo?.length),
      layers: Object.fromEntries(LAYERS.map(layer => [layer, layerStatus(production, sceneId, layer, tasks)])),
      lines: lines.map(line => {
        const who = speakerOf(line.speaker, characters);
        return {
          lineId: line.turnId, actorId: who?.id ?? null, speaker: who?.name ?? (line.speaker == null ? '' : String(line.speaker)),
          text: line.silent && !line.text ? '' : line.text, duration: Number(line.duration) || 3, silent: line.silent === true,
          ...(line.action ? { action: cut(line.action, 200) } : {}), ...(line.human ? { human: true } : {}),
        };
      }),
      cues: (scene.graphics?.cues || []).map(({ human: _human, ...cue }) => cue),
    };
  });

  return {
    productionId: production.productionId,
    title: production.title || 'Untitled production',
    brief: production.creativeBrief || production.brief || '',
    status: production.status || 'created',
    rev: production.rev || 0,
    cursor: production.eventsCursor || 0,
    provider: { kind: demo ? 'demo' : 'live', model: demo ? null : production.provider?.model || null, fallbackReason: production.provider?.fallbackReason || null },
    progress: production.status === 'completed' ? 1 : total ? Math.round((done / total) * 1000) / 1000 : 0,
    elapsedMs: elapsedMs(production, now),
    etaMs: production.status === 'completed' ? 0 : eta,
    concurrency: { running: running.length, limit, max: limiter?.max ?? limit },
    // Demo work is scripted: no model was called and nothing was billed.
    usage: demo
      ? { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 }
      : { requests: usage.requests || 0, inputTokens: usage.inputTokens || 0, outputTokens: usage.outputTokens || 0, costUsd: usage.costUsd || 0 },
    episodeRev: production.episodeRev || 0,
    episodeReady: writtenScenes(production).length > 0,
    tasks: tasks.map(task => ({
      taskId: task.taskId, role: task.role, department: task.department, title: task.summary || task.taskId,
      sceneId: task.sceneId || null, layer: task.layer || null, status: task.status, attempts: task.attempts || 0,
      dependsOn: task.dependsOn || [], critical: chain.has(task.taskId),
      startedAt: iso(task.startedAt), endedAt: iso(task.status === 'running' ? null : task.endedAt),
      durationMs: task.startedAt && task.endedAt && task.status !== 'running' ? Math.max(0, task.endedAt - task.startedAt) : null,
      excerpt: cut(task.excerpt, 180), error: task.error ? cut(task.error, 240) : null,
    })),
    scenes,
    cast: characters.map(c => ({ id: c.id, name: c.name, role: cut(c.role, 60) })),
    assets: assetsOf(production),
    findings: findingsOf(production),
    edits: (production.edits || []).slice(-40).map(({ editId, action, sceneId, summary, status, affectedTasks, at, error }) => ({
      editId, action, sceneId, summary, status, affectedTasks, at, ...(error ? { error } : {}),
    })),
  };
}
