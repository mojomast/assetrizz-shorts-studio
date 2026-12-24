// RizzTV Live Theater — Star Wars: A New Hope, Harry Potter and the Sorcerer's Stone, Ghostbusters,
// Beavis and Butt-Head Do America, Pulp Fiction, Sesame Street.
// Draws RizzTV frames on <canvas> synced to per-chapter <audio>. No video files.
import { drawFrame } from './engine/public/core/tv-frame.mjs';

const STATION = { id: 'creative-studio', name: 'Creative Studio', number: '00', logo: 'CR', accent: '#56efdb', enabled: true, start: 0, playlist: [] };
const BRAND = {
  'star-wars': ['STAR WARS', 'A New Hope · Live animated recreation'],
  'harry-potter': ['HARRY POTTER', "and the Sorcerer's Stone · Live animated recreation"],
  'ghostbusters': ['GHOSTBUSTERS', '1984 · Live animated recreation'],
  'beavis-and-butthead': ['BEAVIS AND BUTT-HEAD', 'Do America · Live animated recreation'],
  'pulp-fiction': ['PULP FICTION', '1994 · Live animated recreation'],
  'sesame-street': ['SESAME STREET', 'Sunny days · Live animated recreation'],
};

const $ = (id) => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d', { alpha: false });
const audio = $('audio');
const ui = {
  overlay: $('overlay'), bigPlay: $('bigPlay'), overlayTitle: $('overlayTitle'), overlaySub: $('overlaySub'),
  loading: $('loading'), seek: $('seek'), playBtn: $('playBtn'), prevBtn: $('prevBtn'), nextBtn: $('nextBtn'),
  cur: $('cur'), dur: $('dur'), nowTitle: $('nowTitle'), muteBtn: $('muteBtn'), vol: $('vol'), autoNext: $('autoNext'),
  fsBtn: $('fsBtn'), list: $('chapterList'), chapters: $('chapters'), listBtn: $('listBtn'), stageWrap: $('stageWrap'),
  castBtn: $('castBtn'), castDialog: $('castDialog'), castClose: $('castClose'), totalLen: $('totalLen'),
  tabs: $('movieTabs'), brandLogo: $('brandLogo'), brandSub: $('brandSub'), chaptersHead: $('chaptersHead'),
  castTitle: $('castTitle'), castImg: $('castImg'),
};

const state = { manifest: null, movies: [], movie: null, chapters: [], index: -1, episode: null, started: false, loadToken: 0, seeking: false, wantPlay: false, cache: new Map() };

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
  if (episode && episode.episode && !episode.stage) episode = episode.episode;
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
const shortTitle = (t) => String(t || '').replace(/^(Star Wars|Harry Potter|Ghostbusters|Beavis and Butt-Head Do America|Pulp Fiction|Sesame Street)\s*[—–-]\s*/, '').replace(/^Ch(apter)? \d+:\s*/, '');

function fetchChapter(movie, i) {
  const ch = movie.chapters[i];
  const key = movie.id + '/' + ch.id;
  if (!state.cache.has(key)) state.cache.set(key, fetch(ch.data).then(r => { if (!r.ok) throw new Error('chapter ' + key + ' HTTP ' + r.status); return r.json(); }).then(sanitizeEpisode));
  return state.cache.get(key);
}

function renderTabs() {
  ui.tabs.innerHTML = '';
  state.movies.forEach(m => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'movie-tab'; b.setAttribute('role', 'tab'); b.dataset.movie = m.id;
    b.innerHTML = '<span class="mt"></span><span class="mm"></span>';
    b.querySelector('.mt').textContent = m.title;
    b.querySelector('.mm').textContent = m.chapterCount + ' chapters · ' + fmt(m.duration);
    b.addEventListener('click', () => { if (state.movie !== m) selectMovie(m, 0, { play: false }); });
    ui.tabs.appendChild(b);
  });
}
function markTabs() {
  [...ui.tabs.querySelectorAll('.movie-tab')].forEach(b => b.setAttribute('aria-selected', String(state.movie && b.dataset.movie === state.movie.id)));
}

function renderList() {
  ui.list.innerHTML = '';
  state.chapters.forEach((ch, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.index = i;
    b.innerHTML = '<span class="n">' + String(ch.number).padStart(2, '0') + '</span><span class="t"></span><span class="d">' + fmt(ch.duration) + '</span>';
    b.querySelector('.t').textContent = shortTitle(ch.title);
    b.addEventListener('click', () => { loadChapter(i, { play: true }); ui.chapters.classList.remove('open'); });
    li.appendChild(b); ui.list.appendChild(li);
  });
}
function markActive() {
  [...ui.list.querySelectorAll('button')].forEach(b => b.classList.toggle('active', Number(b.dataset.index) === state.index));
}

function applyMovieChrome() {
  const m = state.movie;
  document.body.dataset.movie = m.id;
  const [logo, sub] = BRAND[m.id] || [m.title.toUpperCase(), m.subtitle || ''];
  ui.brandLogo.textContent = logo; ui.brandSub.textContent = sub;
  document.title = m.title + ' — RizzTV Live Theater';
  canvas.setAttribute('aria-label', m.title + ' animation stage');
  ui.chaptersHead.textContent = m.title + ' · Chapters';
  ui.castTitle.textContent = 'Cast & Assets — ' + m.title;
  ui.castImg.src = m.castSheet;
  ui.castImg.alt = m.title + ' chosen AssetRizz cast and props sheet';
  ui.totalLen.textContent = m.title + ' total runtime ' + fmt(m.duration) + '.';
  markTabs();
}

async function selectMovie(movie, chapterIndex = 0, { play = false } = {}) {
  audio.pause();
  state.movie = movie; state.chapters = movie.chapters; state.started = false; state.episode = null;
  ui.overlay.classList.remove('hidden');
  applyMovieChrome();
  renderList();
  await loadChapter(chapterIndex, { play });
}

async function loadChapter(i, { play = false, time = 0 } = {}) {
  i = Math.max(0, Math.min(state.chapters.length - 1, i));
  const token = ++state.loadToken;
  const movie = state.movie;
  const ch = state.chapters[i];
  state.index = i;
  markActive();
  ui.loading.hidden = false;
  const label = 'Ch ' + ch.number + ': ' + shortTitle(ch.title);
  ui.nowTitle.textContent = movie.title + ' · ' + label;
  ui.overlayTitle.textContent = state.started ? label : movie.title;
  if (!state.started) ui.overlaySub.textContent = label + ' · ' + movie.chapterCount + ' chapters · rendered live in your browser';
  history.replaceState(null, '', '#' + movie.id + '/' + ch.id);
  const ep = await fetchChapter(movie, i);
  if (token !== state.loadToken) return;
  state.episode = ep;
  if (i + 1 < state.chapters.length) fetchChapter(movie, i + 1).catch(() => {});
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
  else if (state.index === state.chapters.length - 1) { ui.overlay.classList.remove('hidden'); ui.overlayTitle.textContent = state.movie.title; ui.overlaySub.textContent = 'The End · press play to watch again'; state.started = false; }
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

// Hash routes: #movie, #movie/chNN, and legacy #chNN (Star Wars).
function parseHash(hash) {
  const h = decodeURIComponent(String(hash || '').replace(/^#/, '')).trim().toLowerCase();
  if (!h) return null;
  const legacy = h.match(/^ch(\d{1,2})$/);
  if (legacy) { const sw = state.movies.find(m => m.id === 'star-wars') || state.movies[0]; return { movie: sw, index: sw.chapters.findIndex(c => c.number === Number(legacy[1])) }; }
  const [mid, cid] = h.split('/');
  const movie = state.movies.find(m => m.id === mid);
  if (!movie) return null;
  let index = 0;
  if (cid) { const mm = cid.match(/^ch(\d{1,2})$/); const i = mm ? movie.chapters.findIndex(c => c.number === Number(mm[1])) : -1; if (i >= 0) index = i; }
  return { movie, index };
}
window.addEventListener('hashchange', () => {
  const r = parseHash(location.hash);
  if (!r) return;
  const idx = r.index >= 0 ? r.index : 0;
  const play = state.started && !audio.paused;
  if (r.movie !== state.movie) selectMovie(r.movie, idx, { play });
  else if (idx !== state.index) loadChapter(idx, { play });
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
  const manifest = await fetch('movies/manifest.json').then(r => r.json());
  state.manifest = manifest; state.movies = manifest.movies;
  renderTabs();
  const r = parseHash(location.hash);
  const movie = r ? r.movie : state.movies[0];
  const idx = r && r.index >= 0 ? r.index : 0;
  await selectMovie(movie, idx);
  fitCanvas();
  requestAnimationFrame(loop);
  window.__swPlayer = { state, audio, canvas, loadChapter, selectMovie, parseHash };
  document.documentElement.dataset.ready = '1';
}
main().catch(e => { console.error(e); ui.loading.hidden = false; ui.loading.textContent = 'Failed to load: ' + e.message; });
