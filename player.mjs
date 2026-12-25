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
  'back-to-the-future': ['BACK TO THE FUTURE', '1985 · Live animated recreation'],
  'talladega-nights': ['TALLADEGA NIGHTS', 'The Ballad of Ricky Bobby · Live animated recreation'],
  'arrested-development-s1': ['ARRESTED DEVELOPMENT', 'Season 1 · Live animated recreation'],
  'arrested-development-s2': ['ARRESTED DEVELOPMENT', 'Season 2 · Live animated recreation'],
  'arrested-development-s3': ['ARRESTED DEVELOPMENT', 'Season 3 · Live animated recreation'],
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
const shortTitle2 = (t) => String(t || '').replace(/^(Star Wars(: A New Hope)?|Harry Potter( and the Sorcerer's Stone)?|Ghostbusters|Beavis and Butt-Head Do America|Pulp Fiction|Sesame Street|Back to the Future|Talladega Nights(: The Ballad of Ricky Bobby)?|Arrested Development( S\d| Season \d)?|Die Hard|Jingle All the Way|Bad Santa|How the Grinch Stole Christmas|The Grinch)\s*[—–-]\s*/, '').replace(/^Ch(apter)? \d+:\s*/, '');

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
    b.querySelector('.mm').textContent = m.chapterCount + ' ' + unitOf(m) + ' · ' + fmt(m.duration);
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
    b.querySelector('.t').textContent = shortTitle2(ch.title);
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
  ui.chaptersHead.textContent = m.title + ' · ' + UnitOf(m);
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
  const label = (movie.unit === 'episodes' ? 'Ep ' : 'Ch ') + ch.number + ': ' + shortTitle2(ch.title);
  ui.nowTitle.textContent = movie.title + ' · ' + label;
  ui.overlayTitle.textContent = state.started ? label : movie.title;
  if (!state.started) ui.overlaySub.textContent = label + ' · ' + movie.chapterCount + ' ' + unitOf(movie) + ' · rendered live in your browser';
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
audio.addEventListener('pause', () => { updateButtons(); saveProgress(); });
audio.addEventListener('ended', () => {
  updateButtons();
  if (ui.autoNext.checked && state.index < state.chapters.length - 1) loadChapter(state.index + 1, { play: true });
  else if (state.index === state.chapters.length - 1) { ui.overlay.classList.remove('hidden'); ui.overlayTitle.textContent = state.movie.title; ui.overlaySub.textContent = 'The End · press play to watch again'; state.started = false; }
});
audio.addEventListener('seeked', () => { draw(); updateTime(); saveProgress(); });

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
  if (document.body.dataset.view !== 'theater') return;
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
  if (cid) { const mm = cid.match(/^(?:ch|ep)(\d{1,2})$/); const i = mm ? movie.chapters.findIndex(c => c.number === Number(mm[1])) : -1; if (i >= 0) index = i; }
  return { movie, index };
}
window.addEventListener('hashchange', onRoute);

// Size the canvas backing store to the displayed size * DPR (capped) for crisp output.
function fitCanvas() {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(640, Math.round(r.width * dpr)), h = Math.round(w * 9 / 16);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; draw(); }
}
new ResizeObserver(fitCanvas).observe(canvas);

// ---------------- Progress (localStorage) ----------------
const PROG_KEY = 'rizztv.progress.v1';
function readProgress() { try { return JSON.parse(localStorage.getItem(PROG_KEY) || '{}') || {}; } catch { return {}; } }
function writeProgress(p) { try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch {} }
let lastSave = 0;
function saveProgress(force = false) {
  const m = state.movie;
  if (!m || state.index < 0 || !state.started || document.body.dataset.view !== 'theater') return;
  const now = Date.now();
  if (!force && now - lastSave < 3000) return;
  lastSave = now;
  const p = readProgress();
  const before = m.chapters.slice(0, state.index).reduce((a, c) => a + (c.duration || 0), 0);
  const t = audio.currentTime || 0;
  const finished = state.index === m.chapters.length - 1 && audio.ended;
  p[m.id] = { chapter: m.chapters[state.index].id, index: state.index, time: finished ? 0 : Math.round(t * 10) / 10, watched: Math.round(before + t), duration: m.duration, updated: now, finished };
  writeProgress(p);
}
setInterval(() => { if (!audio.paused) saveProgress(); }, 4000);
window.addEventListener('pagehide', () => saveProgress(true));

// ---------------- Routing: browse home vs theater ----------------
const browseEl = document.getElementById('browse');
let routeToken = 0;
async function onRoute() {
  const r = parseHash(location.hash);
  if (!r) { showBrowse(); return; }
  await openTheater(r.movie, r.index >= 0 ? r.index : 0, {});
}
function showBrowse() {
  routeToken++;
  saveProgress(true);
  audio.pause();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.dataset.view = 'browse';
  document.title = 'RizzTV — Live Animated Movies & Series';
  renderBrowse();
  window.scrollTo(0, 0);
}
async function openTheater(movie, index, { play = false, time = 0, chapters = false } = {}) {
  const token = ++routeToken;
  const wasTheater = document.body.dataset.view === 'theater';
  document.body.dataset.view = 'theater';
  if (!wasTheater) window.scrollTo(0, 0);
  const same = state.movie === movie && state.index === index && state.episode;
  if (state.movie !== movie || !state.episode) {
    await selectMovie(movie, index);
  } else if (state.index !== index) {
    await loadChapter(index, { play: false });
  }
  if (token !== routeToken) return;
  if (time > 0) {
    const set = () => { try { audio.currentTime = time; } catch {} draw(); };
    if (audio.readyState >= 1) set(); else audio.addEventListener('loadedmetadata', set, { once: true });
  }
  if (play) await playAudio();
  if (chapters && window.matchMedia('(max-width: 960px)').matches) { ui.chapters.classList.add('open'); ui.listBtn.setAttribute('aria-expanded', 'true'); }
  else if (chapters) { ui.chapters.scrollIntoView({ block: 'nearest' }); }
  fitCanvas();
}
function goBrowse() {
  if (location.hash && location.hash !== '#') history.pushState(null, '', location.pathname + location.search);
  showBrowse();
}
document.getElementById('backBtn').addEventListener('click', goBrowse);

// ---------------- Netflix-style browse ----------------
const FEATURED = ['willy-wonka-tarantino', 'the-room', 'die-hard', 'jingle-all-the-way', 'back-to-the-future', 'the-grinch', 'star-wars', 'bad-santa', 'arrested-development-s1', 'talladega-nights', 'pulp-fiction'];
const HOLIDAY = ['die-hard', 'jingle-all-the-way', 'the-grinch', 'bad-santa'];
const FILMS = ['willy-wonka-tarantino', 'the-room', 'die-hard', 'jingle-all-the-way', 'star-wars', 'back-to-the-future', 'the-grinch', 'pulp-fiction', 'ghostbusters', 'bad-santa', 'talladega-nights', 'harry-potter', 'beavis-and-butthead'];
const SERIES = ['arrested-development-s1', 'arrested-development-s2', 'arrested-development-s3', 'sesame-street'];
const ORIGINALS = ['sub-standard', 'dead-weight', 'nobody-asked', 'carry-on', 'human-in-the-loop'];
const ORDER = [...FILMS, ...SERIES, ...ORIGINALS];
const unitOf = (m) => (m && m.unit === 'episodes') ? 'episodes' : 'chapters';
const UnitOf = (m) => (m && m.unit === 'episodes') ? 'Episodes' : 'Chapters';
const unitShort = (m) => (m && m.unit === 'episodes') ? 'ep' : 'ch';
const ordered = (list) => [...list].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
const bb = { ids: [], idx: 0, timer: null, built: false };
const browseState = { filter: 'home', query: '' };
const byId = (id) => state.movies.find(m => m.id === id);
const mins = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function openTitle(m, opts = {}) {
  const target = '#' + m.id + (opts.chapter ? '/' + opts.chapter : '');
  if (location.hash !== target) history.pushState(null, '', target);
  openTheater(m, opts.index || 0, opts);
}

function cardFor(m, { progress = null } = {}) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'card'; b.dataset.movie = m.id;
  b.setAttribute('aria-label', 'Play ' + m.title);
  const pct = progress ? Math.max(2, Math.min(100, 100 * (progress.watched || 0) / (m.duration || 1))) : 0;
  b.innerHTML = '<img loading="lazy" alt="" src="' + esc(m.cover || ('movies/' + m.id + '/cover.webp')) + '">'
    + '<span class="card-hover"><span class="cplay"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></span>'
    + '<span class="ct">' + esc(m.title) + '</span><span class="cm"><span class="live">▶ Play</span><span>' + m.chapterCount + ' ' + unitShort(m) + ' · ' + mins(m.duration) + '</span></span>'
    + (progress ? '<span class="prog"><i style="width:' + pct.toFixed(1) + '%"></i></span>' : '') + '</span>';
  if (progress) {
    const hover = b.querySelector('.card-hover');
    hover.querySelector('.cm').innerHTML = '<span class="live">▶ Resume</span><span>' + (m.unit === 'episodes' ? 'Ep ' : 'Ch ') + (progress.index + 1) + ' · ' + fmt(progress.time) + '</span>';
    b.addEventListener('click', () => openTitle(m, { play: true, index: progress.index || 0, chapter: progress.chapter, time: progress.time || 0 }));
  } else {
    b.addEventListener('click', () => openTitle(m, { play: true }));
  }
  return b;
}

function makeRow(title, items, { grid = false, progressMap = null } = {}) {
  const sec = document.createElement('section');
  sec.className = 'row' + (grid ? ' grid-row' : '');
  sec.innerHTML = '<h2></h2><div class="row-track"></div>';
  sec.querySelector('h2').textContent = title;
  const track = sec.querySelector('.row-track');
  items.forEach(m => track.appendChild(cardFor(m, { progress: progressMap ? progressMap[m.id] : null })));
  if (!grid) {
    for (const dir of ['prev', 'next']) {
      const nb = document.createElement('button');
      nb.type = 'button'; nb.className = 'row-nav ' + dir; nb.setAttribute('aria-label', dir === 'prev' ? 'Scroll left' : 'Scroll right');
      nb.textContent = dir === 'prev' ? '‹' : '›';
      nb.addEventListener('click', () => track.scrollBy({ left: (dir === 'prev' ? -1 : 1) * track.clientWidth * 0.85, behavior: 'smooth' }));
      sec.appendChild(nb);
    }
  }
  return sec;
}

function matchesQuery(m, q) {
  if (!q) return true;
  const hay = [m.title, m.year, m.kind, ...(m.genres || [])].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}

function renderRows() {
  const rows = document.getElementById('rows');
  rows.innerHTML = '';
  const q = browseState.query.trim();
  const f = browseState.filter;
  let pool = state.movies.filter(m => matchesQuery(m, q));
  if (f === 'movies') pool = pool.filter(m => m.kind !== 'series');
  if (f === 'series') pool = pool.filter(m => m.kind === 'series');
  if (f === 'holiday') pool = pool.filter(m => HOLIDAY.includes(m.id) || (m.genres || []).includes('Holiday'));
  document.getElementById('nfEmpty').hidden = pool.length > 0;
  document.getElementById('billboard').style.display = (q || f !== 'home') ? 'none' : '';
  if (q || f !== 'home') {
    rows.style.marginTop = '0';
    rows.style.paddingTop = window.matchMedia('(max-width: 760px)').matches ? '110px' : '96px';
    const label = q ? 'Results for “' + q + '”' : (f === 'movies' ? 'Movies' : f === 'holiday' ? 'Holiday Specials' : 'Series & Specials');
    rows.appendChild(makeRow(label + ' · ' + pool.length, ordered(pool), { grid: true }));
    return;
  }
  rows.style.marginTop = ''; rows.style.paddingTop = '';
  const prog = readProgress();
  const cont = Object.entries(prog).filter(([id, p]) => byId(id) && p && !p.finished && (p.watched || 0) > 2).sort((a, b) => b[1].updated - a[1].updated).map(([id]) => byId(id));
  if (cont.length) rows.appendChild(makeRow('Continue Watching', cont, { progressMap: prog }));
  rows.appendChild(makeRow('🎄 Holiday Specials', HOLIDAY.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('Feature Films', FILMS.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('Series & Specials', SERIES.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('Matthew & Kyle Originals', ORIGINALS.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('All ' + state.movies.length + ' Titles', ordered(state.movies), { grid: true }));
}

function showBillboard(i) {
  if (!bb.ids.length) return;
  bb.idx = (i + bb.ids.length) % bb.ids.length;
  const m = byId(bb.ids[bb.idx]);
  if (!m) return;
  const media = document.getElementById('bbMedia');
  [...media.querySelectorAll('img')].forEach(im => im.classList.toggle('on', im.dataset.movie === m.id));
  document.getElementById('bbKind').textContent = m.kind === 'series' ? 'SERIES' : 'FILM';
  document.getElementById('bbTitle').textContent = m.title;
  const prog = readProgress()[m.id];
  document.getElementById('bbMeta').innerHTML = '<span class="live">Live Canvas2D • Voiced</span><span class="dot">•</span><span>' + esc(m.year || '') + '</span><span class="dot">•</span><span>' + mins(m.duration) + '</span><span class="dot">•</span><span>' + m.chapterCount + ' ' + unitOf(m) + '</span>'
    + (m.maturity ? '<span class="tag">' + esc(m.maturity) + '</span>' : '') + '<span class="dot">•</span><span>' + esc((m.genres || []).join(' · ')) + '</span>';
  document.getElementById('bbSyn').textContent = m.synopsis || '';
  const playBtn = document.getElementById('bbPlay');
  playBtn.querySelector('span').textContent = prog && !prog.finished && (prog.watched || 0) > 2 ? 'Resume' : 'Play';
  playBtn.onclick = () => prog && !prog.finished && (prog.watched || 0) > 2 ? openTitle(m, { play: true, index: prog.index || 0, chapter: prog.chapter, time: prog.time || 0 }) : openTitle(m, { play: true });
  document.getElementById('bbChapters').onclick = () => openTitle(m, { chapters: true });
  [...document.getElementById('bbDots').children].forEach((d, k) => d.classList.toggle('on', k === bb.idx));
}
function startBillboardTimer() {
  clearInterval(bb.timer);
  bb.timer = setInterval(() => { if (document.body.dataset.view === 'browse' && !document.hidden) showBillboard(bb.idx + 1); }, 9000);
}
function buildBillboard() {
  if (bb.built) return;
  bb.built = true;
  bb.ids = FEATURED.filter(byId);
  const media = document.getElementById('bbMedia');
  bb.ids.forEach((id, k) => {
    const m = byId(id);
    const im = document.createElement('img');
    im.src = m.backdrop || ('movies/' + id + '/backdrop.webp'); im.alt = ''; im.dataset.movie = id;
    if (k > 0) im.loading = 'lazy';
    media.appendChild(im);
  });
  const dots = document.getElementById('bbDots');
  bb.ids.forEach((id, k) => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Featured: ' + byId(id).title); d.addEventListener('click', () => { showBillboard(k); startBillboardTimer(); }); dots.appendChild(d); });
  showBillboard(0);
  startBillboardTimer();
}
function renderBrowse() {
  buildBillboard();
  showBillboard(bb.idx);
  renderRows();
}

// Nav pills, search, surprise
document.querySelectorAll('.nf-pill[data-filter]').forEach(b => b.addEventListener('click', () => {
  browseState.filter = b.dataset.filter;
  if (b.dataset.filter === 'home') { browseState.query = ''; document.getElementById('nfSearch').value = ''; }
  document.querySelectorAll('.nf-pill[data-filter]').forEach(x => x.classList.toggle('active', x === b));
  renderRows();
  window.scrollTo({ top: 0 });
}));
document.querySelector('.nf-pill[data-action=surprise]').addEventListener('click', () => {
  const pool = state.movies.filter(m => browseState.filter === 'movies' ? m.kind !== 'series' : browseState.filter === 'series' ? m.kind === 'series' : browseState.filter === 'holiday' ? (HOLIDAY.includes(m.id) || (m.genres || []).includes('Holiday')) : true);
  const m = pool[Math.floor(Math.random() * pool.length)];
  if (m) openTitle(m, { play: true });
});
document.getElementById('nfSearch').addEventListener('input', (e) => { browseState.query = e.target.value; renderRows(); });
document.querySelector('.nf-logo').addEventListener('click', (e) => { e.preventDefault(); browseState.filter = 'home'; browseState.query = ''; document.getElementById('nfSearch').value = ''; document.querySelectorAll('.nf-pill[data-filter]').forEach(x => x.classList.toggle('active', x.dataset.filter === 'home')); goBrowse(); });
window.addEventListener('scroll', () => { document.getElementById('nfTop').classList.toggle('scrolled', window.scrollY > 30); }, { passive: true });

async function main() {
  const manifest = await fetch('movies/manifest.json').then(r => r.json());
  state.manifest = manifest; state.movies = manifest.movies;
  renderTabs();
  const r = parseHash(location.hash);
  if (r) {
    await openTheater(r.movie, r.index >= 0 ? r.index : 0, {});
  } else {
    document.body.dataset.view = 'browse';
    renderBrowse();
  }
  fitCanvas();
  requestAnimationFrame(loop);
  window.__swPlayer = { state, audio, canvas, loadChapter, selectMovie, parseHash, openTheater, showBrowse };
  document.documentElement.dataset.ready = '1';
}
main().catch(e => { console.error(e); ui.loading.hidden = false; ui.loading.textContent = 'Failed to load: ' + e.message; });
