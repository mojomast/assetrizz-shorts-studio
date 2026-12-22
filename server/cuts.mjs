import { randomUUID } from 'node:crypto';
import { episodeHash } from '../lib/render-source.mjs';
import { broadcastable } from '../lib/editorial.mjs';
import { validatePlayout } from '../lib/network.mjs';
import { scheduledCuts } from './slot-pins.mjs';

function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

export function findCut(state, episodeId, id) {
  const cut = state.cuts?.find(c => c.id === id && c.episodeId === episodeId);
  check(cut, 'Unknown cut for this episode', 404);
  return cut;
}

export function cutIndex(state, episodeId, cutId) {
  const working = state.network.episodes.find(e => e.id === episodeId);
  check(working, 'Unknown episode', 404);
  const workingHash = episodeHash(working);
  const cuts = (state.cuts ?? []).filter(c => c.episodeId === episodeId).map(({episode, ...meta}) => meta);
  const published = cuts.find(c => state.publications.includes(c.id));
  return { revision: state.network.revision, episodeId, workingHash, publishedCutId: published?.id ?? null,
    dirty: published?.hash !== workingHash, cuts,
    ...(cutId != null ? {episode: findCut(state, episodeId, cutId).episode} : {}) };
}

// Fail closed on damaged pins rather than broadcasting the current draft.
export function activeCuts(state) {
  const byId = new Map(state.cuts?.map(c => [c.id, c]));
  const active = new Map();
  for (const id of state.publications ?? []) {
    const cut = byId.get(id);
    check(cut && !active.has(cut.episodeId), 'Invalid publication');
    active.set(cut.episodeId, cut);
  }
  return active;
}

export function verifyCuts(state) {
  check(new Set(state.cuts?.map(c=>c.id)).size === (state.cuts?.length ?? 0), 'Duplicate cut id');
  activeCuts(state);
  scheduledCuts(state,state.network.stations);
  for (const cut of state.cuts ?? []) {
    check(cut.episodeId === cut.episode.id && cut.hash === episodeHash(cut.episode), 'Damaged episode cut');
  }
  if (state.cuts?.length || state.publications?.length) {
    const active = activeCuts(state);
    check(state.cuts.every(c => active.has(c.episodeId)), 'Missing publication');
    validatePlayout(playout(state));
  }
}

export function playout(state, network = state.network) {
  const active = activeCuts(state);
  const pins = scheduledCuts(state, network.stations);
  if (!active.size) return network;
  const episodes = network.episodes.map(e => active.get(e.id)?.episode ?? e);
  for (const id of active.keys()) check(episodes.some(e => e.id === id), 'Cannot remove a published episode', 409);
  return {...network, episodes, ...pins};
}

export function publishCut(state, {action, episodeId, cutId, revision}, actor) {
  check(revision === state.network.revision, 'Network changed. Reload before publishing.', 409);
  check(action === 'publish' || action === 'rollback', 'Invalid cut action');
  const working = state.network.episodes.find(e => e.id === episodeId);
  check(working, 'Unknown episode', 404);
  const at = Date.now();
  const network = {...state.network, revision: revision + 1};
  let cuts = state.cuts ?? [];
  let cut;
  if (action === 'publish') {
    const hash = episodeHash(working);
    cut = cuts.find(c => c.episodeId === episodeId && c.hash === hash);
    if (!cut) {
      cut = {id: randomUUID(), episodeId, title: working.title, hash, actor, createdAt: at,
        revision: network.revision, episode: structuredClone(working)};
      cuts = [cut, ...cuts];
      check(cuts.length <= 2000 && Buffer.byteLength(JSON.stringify(cuts)) <= 128 * 1024 * 1024,
        'Cut library full; archive this network before publishing further cuts', 409);
    }
  } else cut = findCut(state, episodeId, cutId);
  check(broadcastable(cut.episode), 'Editorial review required');
  const active = activeCuts(state);
  active.set(episodeId, cut);
  const publications = [...active.values()].map(c => c.id);
  const operations = [{type: `cut.${action}`, id: episodeId, cutId: cut.id}];
  const history = [{revision: network.revision, actor, at, operations}, ...state.history].slice(0, 200);
  const next = {...state, network, cuts, publications, history};
  validatePlayout(playout(next));
  return next;
}
