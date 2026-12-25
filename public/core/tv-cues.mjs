import { resolveArtDirection, CUE_LANES, CUE_TEXT_BOXES } from './tv-art.mjs';
import { drawOverlay, readout } from './overlays/index.mjs';
import { clamp, ease } from './overlays/draw.mjs';

// Bottom to top. A full screen graphic covers the lanes below it.
const LANE_ORDER = ['scoreboard', 'side', 'corner', 'strap', 'full'];
export const cueLane = type => CUE_LANES[type]?.layer ?? 'strap';

// Independent keyers, one per lane. Later entries take priority until their
// out point, when any earlier active cue in that lane resumes.
export function activeCues(cues, t) {
  const live = {};
  for (const cue of cues ?? []) {
    if (!cue || t < cue.start || t >= cue.start + cue.duration) continue;
    live[cueLane(cue.type)] = cue;
  }
  return LANE_ORDER.map(lane => live[lane]).filter(Boolean);
}

export const cueReadout = readout;

// Draw every graphic on air at t. Episodes without an art direction use the
// house package; a look selects its own.
export function drawCues(ctx, episode, station, t, options = {}) {
  if (!episode?.cues?.length) return;
  const look = resolveArtDirection(options?.artDirection, episode.artDirection, station?.artDirection);
  const live = activeCues(episode.cues, t), full = live.find(cue => CUE_LANES[cue.type]?.bleed && cue.type !== 'stinger');
  // Lower lanes make way for a full screen graphic. A stinger wipes over them.
  const clear = full ? Math.min(ease.soft(clamp((t - full.start) / .3)), ease.soft(clamp((full.start + full.duration - t) / .3))) : 0;
  ctx.save();
  for (const cue of live) {
    const lane = CUE_LANES[cue.type];
    if (!lane) continue;
    ctx.globalAlpha = lane.bleed ? 1 : 1 - clear;
    if (ctx.globalAlpha > 0) drawOverlay(ctx, look, cue, station, t, lane);
  }
  ctx.restore();
}

// A quick estimate, without a canvas, of copy that will be shrunk hard to fit.
export function cueTextOverflow(cue) {
  const hits = [];
  for (const { field, width, size } of CUE_TEXT_BOXES[cue?.type] ?? [{ field: 'title', width: 700, size: 30 }, { field: 'detail', width: 700, size: 22 }]) {
    const text = String(cue?.[field] ?? ''), estimated = text.length * size * 0.56;
    if (text && estimated > width) hits.push({ field, estimated: Math.round(estimated), width, text: text.slice(0, 80) });
  }
  return hits;
}
