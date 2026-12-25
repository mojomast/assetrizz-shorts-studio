// Shared previews: draws graphics over a real scene, plays the ones on screen.
import { drawFrame } from './core/tv-frame.mjs';
import { drawCues } from './core/tv-cues.mjs';
import { drawIcon } from './core/overlays/index.mjs';
import { syncStage } from '/lib/stage.mjs';
import { cueCatalog } from '/lib/graphics.mjs';

export const demoStation = { id: 'preview', name: 'Harbour One', logo: 'H1', number: 7, accent: '#56efdb' };
export const scenes = { restaurant: 'Diner', street: 'Harbour street', studio: 'News studio', library: 'Library', park: 'Park', kitchen: 'Kitchen' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const prefersStill = () => reduced.matches;

export function demoEpisode({ look, location = 'restaurant', caption = false, cues = [], seconds = 12 } = {}) {
  return syncStage({
    id: 'graphics-preview', kind: 'talk', title: 'The Lantern Hour', cast: ['May', 'Bo'], ...(look && look !== 'default' ? { artDirection: look } : {}),
    stage: { version: 1, actors: [{ id: 'May', name: 'May' }, { id: 'Bo', name: 'Bo' }], scenes: [{ id: 'main', name: 'Main', location, lighting: 'day',
      placements: [{ actorId: 'May', x: 560, y: 560, scale: .9 }, { actorId: 'Bo', x: 880, y: 560, scale: .9 }], props: [] }] },
    lines: [caption ? { duration: seconds, text: 'So the whole harbour turned up, and nobody brought a boat.', actorId: 'May', shot: 'wide' } : { duration: seconds, text: '', actorId: 'May', shot: 'wide', silent: true, action: 'listens' }],
    cues,
  });
}

// One still of the scene per look; thumbnails draw their graphic over it.
const plates = new Map();
function plate(look, location, station) {
  const key = `${look ?? 'default'}|${location}|${station.logo}|${station.accent}`;
  let canvas = plates.get(key);
  if (!canvas) {
    canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
    try { drawFrame(canvas.getContext('2d'), demoEpisode({ look, location }), station, 1); } catch { /* the graphic still shows on black */ }
    if (plates.size > 24) plates.delete(plates.keys().next().value);
    plates.set(key, canvas);
  }
  return canvas;
}

// Small thumbnails move in on lanes that use only part of the picture.
const closeUps = { side: [10, 95, 640], corner: [752, 60, 528], scoreboard: [640, 0, 528] };
export function paintCue(canvas, cue, { look, location = 'restaurant', station = demoStation, t, close = false } = {}) {
  const [left, top, span] = (close && closeUps[cueCatalog[cue.type]?.lane]) || [0, 0, 1280];
  const ctx = canvas.getContext('2d'), scale = canvas.width / span;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(plate(look, location, station), left / 2, top / 2, span / 2, span * 9 / 32, 0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  drawCues(ctx, { artDirection: look === 'default' ? undefined : look, cues: [cue] }, station, t ?? stillTime(cue));
}
// The most representative moment: settled, before it leaves.
export const stillTime = cue => cue.start + (cue.type === 'stinger' ? cue.duration * .5 : Math.min(cue.duration * .6, 3.4));

// Plays registered canvases while they are visible; one clock, one frame loop.
export function createPlayer({ fps = 24 } = {}) {
  const items = new Map(), visible = new Set();
  let frame = 0, last = 0, playing = !prefersStill();
  const draw = (canvas, now) => { const item = items.get(canvas); if (!item) return; const cue = item.cue(); if (!cue) return; const gap = .7; paintCue(canvas, cue, { ...item.options(), t: now === null ? undefined : cue.start + ((now / 1000 + (item.offset ?? 0)) % (cue.duration + gap)) }); };
  const wants = canvas => playing && !document.hidden && visible.has(canvas) && items.get(canvas)?.active();
  function tick(now) {
    frame = 0;
    if (now - last >= 1000 / fps - 2) { last = now; for (const canvas of visible) if (wants(canvas)) draw(canvas, now); }
    if ([...visible].some(wants)) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) { if (!isIntersecting) visible.delete(target); else { if (!visible.has(target)) { visible.add(target); draw(target, wants(target) ? performance.now() : null); } } }
    wake();
  }, { rootMargin: '80px' });
  document.addEventListener('visibilitychange', wake);
  return {
    add(canvas, cue, { options = () => ({}), active = () => true, offset = 0 } = {}) { items.set(canvas, { cue, options, active, offset }); observer.observe(canvas); },
    clear() { for (const canvas of items.keys()) observer.unobserve(canvas); items.clear(); visible.clear(); },
    refresh() { for (const canvas of visible) if (!wants(canvas)) draw(canvas, null); wake(); },
    get playing() { return playing; },
    set playing(value) { playing = value; for (const canvas of visible) if (!playing) draw(canvas, null); wake(); },
  };
}

export function iconCanvas(id, size = 24) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size * 2, height: size * 2 });
  canvas.style.cssText = `width:${size}px;height:${size}px`;
  canvas.setAttribute('aria-hidden', 'true');
  drawIcon(canvas.getContext('2d'), id, size, size, size * 1.7, '#f0f5ff');
  return canvas;
}
