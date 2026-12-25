// Entry point for the overlay renderer: pick a template, draw it in its lane.
import { strapTemplates } from './strap.mjs';
import { panelTemplates } from './panels.mjs';
import { fullTemplates } from './full.mjs';
import { Overlay } from './stage.mjs';

export const overlayTemplates = { ...strapTemplates, ...panelTemplates, ...fullTemplates };
export const overlayVariants = Object.fromEntries(Object.entries(overlayTemplates).map(([type, variants]) => [type, Object.keys(variants)]));

export function drawOverlay(ctx, look, cue, station, t, lane) {
  const variants = overlayTemplates[cue?.type];
  if (!variants) return;
  const draw = Object.hasOwn(variants, cue.variant ?? '') ? variants[cue.variant] : Object.values(variants)[0];
  ctx.save();
  ctx.beginPath();
  if (lane.bleed) ctx.rect(0, 0, 1280, 720); else ctx.rect(lane.x, lane.y, lane.width, lane.height);
  ctx.clip();
  draw(new Overlay(ctx, look, cue, station, t));
  ctx.restore();
}
export { drawIcon, iconIds, weatherIcon } from './icons.mjs';
export { setTextProbe, clearTextCache } from './text.mjs';
export { overlayPalette, kitFor, KITS } from './kits.mjs';
export { readout } from './strap.mjs';
