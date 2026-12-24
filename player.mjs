// Live Star Wars: A New Hope player — draws RizzTV frames on <canvas> synced to per-chapter <audio>.
import { drawFrame } from './engine/public/core/tv-frame.mjs';

const STATION = { id: 'creative-studio', name: 'Creative Studio', number: '00', logo: 'CR', accent: '#56efdb', enabled: true, start: 0, playlist: [] };

const $ = (id) => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d', { alpha: false });
const audio = $('audio');
const ui = {
  overlay: $('overlay'), bigPlay: $('bigPlay'), overlayTitle: $('overlayTitle'), overlaySub: $('overlaySub'),
  loading: $('loading'), seek: $('seek'), playBtn: $('playBtn'), prevBtn: $('prevBtn'), nextBtn: $('nextBtn'),
  cur: $('cur'), dur: $('dur'), nowTitle: $('nowTitle'), muteBtn: $('muteBtn'), vol: $('vol'), autoNext: $('autoNext'),
  fsBtn: $('fsBtn'), list: $('chapterList'), chapters: $('chapters'), listBtn: $('listBtn'), stageWrap: $('stageWrap'),
  castBtn: $('castBtn'), castDialog: $('castDialog'), castClose: $('castClose'), totalLen: $('totalLen'),
};

const state = { manifest: null, chapters: [], index: -1, episode: null, started: false, loadToken: 0, seeking: false, wantPlay: false, cache: new Map() };

// Mirror server/render.mjs sanitizeEpisodeForFrame so the live frame matches the exported film.
function stripDebugPropLabels(props) {
  if (!Array.isArray(props)) return props;
  return props.map(prop => { if (!prop || typeof prop !== 'object') return prop; const n = { ...prop }; delete n.label; delete n.debugLabel; delete n.nameLabel; return n; });
}
function raiseTabletopPropLayers(props) {
  if (!Array.isArray(props)) return props;
  const furnitureZ = Math.max(0, ...props
    .filter(p => /\b(counter|table|desk|bench|chair)\b/i.test((p?.kind || '') + ' ' + (p?.label || '') + ' ' + (p?.id || '')))
    .map(p => Number(p?.z ?? p?.y) || 0));
  return props.map(prop => {
    if (!prop || typeof prop !== 'object') return prop;
    const tabletop = /\b(cup|mug|glass|plate|pie|bowl|phone|mic|lantern|tray)\b/i.test((prop.kind || '') + ' ' + (prop.label || '') + ' ' + (prop.id || '')) || prop.held || prop.ownerId;
    if (!tabletop || !furnitureZ) return prop;
    return { ...prop, z: Math.max(Number(prop.z) || 0, furnitureZ + 12) };
  });
}
function sanitizeEpisode(episode) {
  const title = typeof episode.title === 'string' && episode.title.trim() && episode.title !== 'undefined' ? episode.title : 'Untitled episode';
  const scenes = Array.isArray(episode.stage?.scenes)
    ? episode.stage.scenes.map(scene => ({ ...scene, props: raiseTabletopPropLayers(stripDebugPropLabels(scene.props)) }))
    : null;
  const cues = Array.isArray(episode.cues)
    ? episode.cues.map(cue => cue?.type === 'lower-third' ? { ...cue, compact: true, y: 508, height: 36 } : cue)
    : episode.cues;
  return { ...episode, title, hidePropLabels: true, ...(scenes ? { stage: { ...episode.stage, scenes } } : {}), ...(Array.isArray(episode.cues) ? { cues } : {}) };
}

const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0'); };
const chapterDuration = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.chapters[state.index]?.duration || 0);
const episodeLength = (ep) => ep.lines.reduce((a, l) => a + (Number(l.duration) || 0), 0);

function fetchChapter(i) {
  const ch = state.chapters[i];
  if (!state.cache.has(ch.id)) state.cache.set(ch.id, fetch(ch.data).then(r => { if (!r.ok) throw new Error('chapter ' + ch.id + ' HTTP ' + r.status); return r.json(); }).then(sanitizeEpisode));
  return state.cache.get(ch.id);
}

function renderList() {
  ui.list.innerHTML = '';
  state.chapters.forEach((ch, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.index = i;
    b.innerHTML = '<span class="n">' + String(ch.number).padStart(2, '0') + '</span><span class="t"></span><span class="d">' + fmt(ch.duration) + '</span>';
    b.querySelector('.t').textContent = ch.title.replace(/^Ch \d+:\s*/, '');
    b.addEventListener('click', () => { loadChapter(i, { play: true }); ui.chapters.classList.remove('open'); });
    li.appendChild(b); ui.list.appendChild(li);
  });
}
function markActive() {
  [...ui.list.querySelectorAll('button')].forEach(b => b.classList.toggle('active', Number(b.dataset.index) === state.index));
}

async function loadChapter(i, { play = false, time = 0 } = {}) {
  i = Math.max(0, Math.min(state.chapters.length - 1, i));
  const token = ++state.loadToken;
  const ch = state.chapters[i];
  state.index = i;
  markActive();
  ui.loading.hidden = false;
  ui.nowTitle.textContent = ch.title;
  ui.overlayTitle.textContent = ch.title;
  history.replaceState(null, '', '#' + ch.id);
  const ep = await fetchChapter(i);
  if (token !== state.loadToken) return;
  state.episode = ep;
  if (i + 1 < state.chapters.length) fetchChapter(i + 1).catch(() => {});
  audio.pause();
  audio.src = ch.audio;
  audio.load();
  if (time > 0) { const set = () => { try { audio.currentTime = time; } catch {} }; if (audio.readyState >= 1) set(); else audio.addEventListener('loadedmetadata', set, { once: true }); }
  ui.dur.textContent = fmt(ch.duration);
  ui.seek.max = String(ch.duration);
  ui.prevBtn.disabled = i === 0;
  ui.nextBtn.disabled = i === state.chapters.length - 1;
  draw();
  ui.loading.hidden = true;
  if (play) await playAudio();
  updateButtons();
}

async function playAudio() {
  state.started = true;
  ui.overlay.classList.add('hidden');
  try { await audio.play(); state.wantPlay = false; }
  catch (e) { state.wantPlay = true; }
  updateButtons();
}
function togglePlay() {
  if (!state.started) { playAudio(); return; }
  if (audio.paused || audio.ended) {
    if (audio.ended) { if (state.index < state.chapters.length - 1) loadChapter(state.index + 1, { play: true }); else { audio.currentTime = 0; playAudio(); } return; }
    playAudio();
  } else audio.pause();
}
function updateButtons() {
  const playing = state.started && !audio.paused && !audio.ended;
  ui.playBtn.textContent = playing ? '❚❚' : '▶';
  ui.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function draw() {
  const ep = state.episode;
  if (!ep) return;
  const len = episodeLength(ep);
  let t = audio.currentTime || 0;
  if (len > 0) t = Math.min(t, Math.max(0, len - 1 / 120));
  try { drawFrame(ctx, ep, STATION, Math.max(0, t)); }
  catch (e) { console.error('drawFrame failed', e); state.drawError = String(e); }
}
function loop() { draw(); if (!state.seeking) updateTime(); requestAnimationFrame(loop); }
function updateTime() {
  const t = audio.currentTime || 0;
  ui.cur.textContent = fmt(t);
  ui.seek.value = String(t);
  const d = chapterDuration();
  ui.seek.style.setProperty('--p', d ? (100 * t / d) + '%' : '0%');
}

audio.addEventListener('loadedmetadata', () => { ui.dur.textContent = fmt(audio.duration); ui.seek.max = String(audio.duration); });
audio.addEventListener('play', updateButtons);
audio.addEventListener('pause', updateButtons);
audio.addEventListener('ended', () => {
  updateButtons();
  if (ui.autoNext.checked && state.index < state.chapters.length - 1) loadChapter(state.index + 1, { play: true });
  else if (state.index === state.chapters.length - 1) { ui.overlay.classList.remove('hidden'); ui.overlaySub.textContent = 'The End · press play to watch again'; state.started = false; }
});
audio.addEventListener('seeked', () => { draw(); updateTime(); });

ui.bigPlay.addEventListener('click', () => playAudio());
ui.playBtn.addEventListener('click', togglePlay);
canvas.addEventListener('click', () => { if (state.started) togglePlay(); });
ui.prevBtn.addEventListener('click', () => loadChapter(state.index - 1, { play: state.started && !audio.paused }));
ui.nextBtn.addEventListener('click', () => loadChapter(state.index + 1, { play: state.started && !audio.paused }));

ui.seek.addEventListener('input', () => { state.seeking = true; ui.cur.textContent = fmt(Number(ui.seek.value)); if (audio.readyState >= 1) { audio.currentTime = Number(ui.seek.value); } draw(); });
ui.seek.addEventListener('change', () => { if (audio.readyState >= 1) audio.currentTime = Number(ui.seek.value); state.seeking = false; draw(); updateTime(); });

ui.vol.addEventListener('input', () => { audio.volume = Number(ui.vol.value); audio.muted = audio.volume === 0; syncMute(); });
ui.muteBtn.addEventListener('click', () => { audio.muted = !audio.muted; syncMute(); });
function syncMute() { ui.muteBtn.textContent = audio.muted || audio.volume === 0 ? '🔇' : (audio.volume < 0.5 ? '🔉' : '🔊'); }

ui.fsBtn.addEventListener('click', () => {
  const el = ui.stageWrap;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  else if (audio.webkitEnterFullscreen) audio.webkitEnterFullscreen();
});
ui.listBtn.addEventListener('click', () => { const open = ui.chapters.classList.toggle('open'); ui.listBtn.setAttribute('aria-expanded', String(open)); });
ui.castBtn.addEventListener('click', () => ui.castDialog.showModal());
ui.castClose.addEventListener('click', () => ui.castDialog.close());
ui.castDialog.addEventListener('click', (e) => { if (e.target === ui.castDialog) ui.castDialog.close(); });

window.addEventListener('keydown', (e) => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.code !== 'Space') return;
  if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); togglePlay(); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); audio.currentTime = Math.min(chapterDuration(), audio.currentTime + 5); draw(); }
  else if (e.code === 'ArrowLeft') { e.preventDefault(); audio.currentTime = Math.max(0, audio.currentTime - 5); draw(); }
  else if (e.code === 'KeyM') ui.muteBtn.click();
  else if (e.code === 'KeyF') ui.fsBtn.click();
  else if (e.code === 'KeyN') ui.nextBtn.click();
  else if (e.code === 'KeyP') ui.prevBtn.click();
});
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  const i = state.chapters.findIndex(c => c.id === id);
  if (i >= 0 && i !== state.index) loadChapter(i, { play: state.started && !audio.paused });
});

// Size the canvas backing store to the displayed size * DPR (capped) for crisp output.
function fitCanvas() {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(640, Math.round(r.width * dpr)), h = Math.round(w * 9 / 16);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; draw(); }
}
new ResizeObserver(fitCanvas).observe(canvas);

async function main() {
  const manifest = await fetch('chapters/manifest.json').then(r => r.json());
  state.manifest = manifest; state.chapters = manifest.chapters;
  renderList();
  ui.totalLen.textContent = 'Total runtime ' + fmt(manifest.chapters.reduce((a, c) => a + c.duration, 0)) + '.';
  const hi = state.chapters.findIndex(c => c.id === location.hash.slice(1));
  await loadChapter(hi >= 0 ? hi : 0);
  fitCanvas();
  requestAnimationFrame(loop);
  window.__swPlayer = { state, audio, canvas, loadChapter };
  document.documentElement.dataset.ready = '1';
}
main().catch(e => { console.error(e); ui.loading.hidden = false; ui.loading.textContent = 'Failed to load: ' + e.message; });
