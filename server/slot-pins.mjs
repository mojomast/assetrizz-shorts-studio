import { broadcastable } from '../lib/editorial.mjs';

function requirePin(ok, message) {
  if (!ok) throw Object.assign(new Error(message), { status: 409 });
}

// An explicit station + clock coordinate lets a replace target one row, even
// when the same production runs on several stations or several days.
export function pinSlot(network, request, cut) {
  const target = request.pinSlot;
  if (!target) return;
  requirePin(request.operations.some(op => op.type === 'station.save' && op.station?.id === target.stationId), 'Save the station with the requested slot');
  const station = network.stations.find(s => s.id === target.stationId);
  const list = target.day === undefined ? 'overrides' : 'slots';
  const row = station?.programming?.[list]?.find(r => r.start === target.start && r.day === target.day);
  requirePin(cut && row && row.episodeId === cut.episodeId, 'The scheduled production changed. Reload the station.');
  row.cutId = cut.id;
}

// Materialize only referenced versions. Never put the publication archive or
// disabled stations' private cuts on the viewer listener.
export function scheduledCuts(state, stations, viewer = false) {
  const result = {};
  const archive = new Map((state.cuts ?? []).map(c => [c.id, c]));
  for (const station of stations) {
    for (const list of ['slots', 'overrides']) {
      for (const row of station.programming?.[list] ?? []) {
        if (row.cutId == null) continue;
        const cut = archive.get(row.cutId);
        requirePin(cut && cut.episodeId === row.episodeId && broadcastable(cut.episode), 'Missing or invalid scheduled publication');
        const episode = cut.episode;
        result[row.cutId] = viewer && episode.editorial ? { ...episode, editorial: { mode: episode.editorial.mode } } : episode;
      }
    }
  }
  return Object.keys(result).length ? { scheduledCuts: result } : {};
}
