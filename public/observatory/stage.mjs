// Plays the partial episode with the shared renderer. When a new cut arrives the
// cast is loaded first, then the picture is swapped under the same moment.
import { drawFrame } from '/core/tv-frame.mjs';
import { prepareCast } from '/core/tv-rigs.mjs';
import { collectEpisodeAssetPaths, ensureEpisodeAssetImages, hasAssetImage } from '/core/assetrizz-images.mjs';
import { syncAudio, syncSoundCues, stopSoundCues } from '/core/tv-audio.mjs';
import { indexEpisode, lineAt, remapPlayhead } from './playback.mjs';

export async function readyEpisode(episode) {
  const pictures = collectEpisodeAssetPaths(episode).some(p => !hasAssetImage(p))
    ? new Promise(done => { ensureEpisodeAssetImages(episode, done); }) : null;
  const limit = new Promise(done => setTimeout(done, 4000));
  await Promise.race([Promise.all([prepareCast(episode).catch(() => {}), pictures]), limit]);
}

export function createStage(canvas, { onframe = () => {}, onplaying = () => {}, onscene = () => {} } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let episode = null, station = null, draft = null, index = indexEpisode(null);
  let t = 0, playing = false, sound = false, visible = true, last = 0, scene = null, only = null, scale = 1, slow = 0, frames = 0, broken = '';

  function fit() {
    const width = Math.max(320, Math.min(1280 * scale, Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 2) * scale / 16) * 16));
    if (canvas.width !== width) { canvas.width = width; canvas.height = Math.round(width * 9 / 16); return true; }
    return false;
  }
  new ResizeObserver(() => { if (fit()) draw(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) draw(); }).observe(canvas);

  function draw() {
    const picture = draft || episode;
    if (!picture) return;
    ctx.save();
    const began = performance.now();
    try { drawFrame(ctx, picture, station || {}, Math.min(t, Math.max(0, index.duration - .001))); broken = ''; frames++; }
    catch (error) { broken = error.message; }
    finally { ctx.restore(); }
    // On a slow machine trade sharpness for steady motion.
    const cost = performance.now() - began;
    slow = cost > 34 ? slow + 1 : Math.max(0, slow - .25);
    if (playing && slow > 12 && scale > .5) { scale -= .25; slow = 0; fit(); }
    const line = lineAt(index, t);
    if (line && line.sceneId !== scene) { scene = line.sceneId; onscene(scene); }
    onframe({ t, line, duration: index.duration });
  }
  function hear() {
    const on = sound && playing && !document.hidden;
    try { syncAudio(episode, t, on); syncSoundCues(episode, t, on, { station }); } catch { /* the picture keeps going without sound */ }
  }
  function tick(now) {
    if (!playing) return;
    requestAnimationFrame(tick);
    if (now - last < 31) return;
    const step = last ? Math.min(.25, (now - last) / 1000) : 0; last = now;
    if (document.hidden) return;
    t += step;
    const range = only && index.scenes.find(s => s.sceneId === only);
    if (range && t >= range.end) t = range.start;
    if (t >= index.duration) { t = Math.max(0, index.duration - .01); api.pause(); api.onend?.(); }
    if (visible) draw(); else onframe({ t, line: lineAt(index, t), duration: index.duration });
    hear();
  }
  const api = {
    onend: null,
    get time() { return t; }, get playing() { return playing; }, get index() { return index; }, get episode() { return episode; }, get station() { return station; },
    get frames() { return frames; }, get problem() { return broken; }, get sceneId() { return lineAt(index, t)?.sceneId || null; },
    async load(next, nextStation, { keep = true } = {}) {
      await readyEpisode(next);
      const nextIndex = indexEpisode(next);
      t = keep && episode ? remapPlayhead(index, nextIndex, t) : 0;
      const first = !episode;
      episode = next; station = nextStation; index = nextIndex; draft = null;
      fit(); draw();
      return first;
    },
    clear() { api.pause(); episode = draft = null; index = indexEpisode(null); t = 0; scene = null; ctx.fillStyle = '#0d0f12'; ctx.fillRect(0, 0, canvas.width, canvas.height); },
    play() { if (!episode || playing) return; if (t >= index.duration - .05) t = 0; playing = true; last = 0; onplaying(true); requestAnimationFrame(tick); },
    pause() { if (!playing) return; playing = false; hear(); onplaying(false); },
    toggle() { if (playing) api.pause(); else api.play(); },
    seek(next) { t = Math.max(0, Math.min(index.duration - .01, next)); last = 0; draw(); hear(); },
    seekScene(sceneId, local = 0) {
      const found = index.scenes.find(s => s.sceneId === sceneId);
      if (!found) return false;
      api.seek((found.lines[local] || found.lines[0]).start + .05); return true;
    },
    loop(sceneId) { only = sceneId || null; },
    setSound(on) { sound = on; if (!on) stopSoundCues(); hear(); },
    // Shows an overlay you are still typing. Only this canvas sees it.
    async previewCue(sceneId, cue, cueIndex) {
      if (!cue) { if (draft) { draft = null; draw(); } return; }
      const range = index.scenes.find(s => s.sceneId === sceneId);
      if (!episode || !range) return;
      const mine = c => c.start >= range.start - .001 && c.start < range.end;
      const cues = (episode.cues || []).filter(c => !(mine(c) && Number.isInteger(cueIndex) && (episode.cues.filter(mine).indexOf(c) === cueIndex)));
      const next = { ...episode, cues: [...cues, { ...cue, start: range.start + cue.start }] };
      await prepareCast(next).catch(() => {});
      draft = next; api.pause(); t = Math.min(range.end - .01, range.start + cue.start + Math.min(1.2, cue.duration * .5)); draw();
    },
    redraw: draw,
  };
  document.addEventListener('visibilitychange', hear);
  return api;
}
