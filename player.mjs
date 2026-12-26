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
  topEpisode: $('topEpisode'), back10: $('back10Btn'), fwd10: $('fwd10Btn'), ccBtn: $('ccBtn'), adsBtn: $('adsBtn'),
  adsBtnLabel: $('adsBtnLabel'), listBtnLabel: $('listBtnLabel'), drawerClose: $('drawerClose'), played: $('played'),
  thumb: $('thumb'), marks: $('marks'), timeline: $('timeline'), seekTip: $('seekTip'), settingsBtn: $('settingsBtn'),
  settingsMenu: $('settingsMenu'), watchAdBtn: $('watchAdBtn'), castMenuBtn: $('castMenuBtn'), spinner: $('spinner'),
  adPill: $('adPill'), adName: $('adName'), adCount: $('adCount'), adActions: $('adActions'), skipAdBtn: $('skipAdBtn'),
  adNext: $('adNext'), adFade: $('adFade'),
  bumperPill: $('bumperPill'), bumperName: $('bumperName'), bumperCount: $('bumperCount'), bumperActions: $('bumperActions'), skipBumperBtn: $('skipBumperBtn'),
};
const adAudio = new Audio();
adAudio.preload = 'auto';
adAudio.id = 'adAudio';
document.body.appendChild(adAudio);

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

function cleanEpLabel(movie, ch) {
  let t = shortTitle2(ch.title);
  const esc2 = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  t = t.replace(new RegExp('^' + esc2(movie.title) + '\\s*[—–:-]\\s*', 'i'), '');
  t = t.replace(/^(Episode|Ep|Chapter|Ch)\s*\d+\s*[:—–-]\s*/i, '');
  return t;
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
  if (pl.active) { renderPlaylistQueue(); return; }
  if (ui.playlistTools) ui.playlistTools.hidden = true;
  ui.list.innerHTML = '';
  state.chapters.forEach((ch, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.index = i;
    b.innerHTML = '<span class="n">' + String(ch.number).padStart(2, '0') + '</span><span class="t"></span><span class="d">' + fmt(ch.duration) + '</span>';
    if (isReel(state.movie)) {
      b.querySelector('.t').textContent = '';
      const nm = document.createElement('span'); nm.className = 'reel-name'; nm.textContent = ch.title;
      b.querySelector('.t').appendChild(nm);
      if (ch.tagline) { const tg = document.createElement('span'); tg.className = 'reel-tag'; tg.textContent = '“' + ch.tagline + '” · ' + ch.seconds + 's spot'; b.querySelector('.t').appendChild(tg); }
    } else b.querySelector('.t').textContent = shortTitle2(ch.title);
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
  const unitLabel = pl.active ? 'Playlist' : UnitOf(m);
  ui.chaptersHead.textContent = unitLabel;
  ui.listBtnLabel.textContent = unitLabel;
  ui.listBtn.setAttribute('aria-label', unitLabel);
  ui.chapters.setAttribute('aria-label', pl.active ? 'Playlist queue' : UnitOf(m));
  ui.castTitle.textContent = 'Cast & Assets — ' + m.title;
  ui.castBtn.hidden = !m.castSheet;
  if (m.castSheet) ui.castImg.src = m.castSheet;
  else ui.castImg.removeAttribute('src');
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

// Station specials: branch selections are local to this viewing.
const ballot=document.createElement('section');
ballot.hidden=true;
ballot.setAttribute('aria-label','Choose how the story continues');
ballot.style.cssText='position:absolute;top:6%;left:5%;width:90%;padding:clamp(6px,1vw,15px);border-radius:12px;background:#111525ed;color:white;box-sizing:border-box;text-align:center;z-index:30;font:600 clamp(11px,1.5vw,17px)/1.3 system-ui;pointer-events:auto;';
ui.stageWrap.append(ballot);
let pathSession=null;
function resetChoices(ch){
  ballot.hidden=true; ballot.replaceChildren();
  pathSession=ch?.choices?{ch,current:state.movie.id,offset:0,selected:{},shown:null,busy:false,follow:null}:null;
}
async function takePath(s,id,at,offset,play){
  const part=s.ch.paths[id]; if(!part||s.busy)return;
  s.busy=true;audio.pause();ballot.hidden=true;ui.loading.hidden=false;
  try{
    const ep=await fetchChapter({id:state.movie.id,chapters:[part]},0);
    if(pathSession!==s)return;
    s.current=id;s.offset=offset;state.episode=ep;
    audio.src=part.audio;audio.load();
    if(at>0)audio.currentTime=at;
    ui.nowTitle.textContent=part.title;ui.topEpisode.textContent=part.title;
    ui.seek.max=String(part.duration);
    if(play)await playAudio();
    draw();
  }catch(e){console.error('Story path unavailable',e);if(pathSession===s){resetChoices(null);if(play)await playAudio()}}
  finally{if(pathSession===s){s.busy=false;ui.loading.hidden=true}}
}
function storyTick(){
  const s=pathSession;
  if(!s||s.busy)return;
  if(document.body.dataset.view!=='theater'||ads.active||bumpers.active||!state.started||s.isFollow){ballot.hidden=true;return}
  const t=audio.currentTime+s.offset;
  const d=s.ch.choices.find(c=>t>=c.start&&t<c.end);
  ballot.hidden=!d;
  if(d&&d.id!==s.shown){
    s.shown=d.id;ballot.replaceChildren();
    const question=document.createElement('div');question.textContent=d.prompt;ballot.append(question);
    for(const option of d.options){
      const b=document.createElement('button');b.type='button';b.dataset.choice=option.id;b.textContent=option.label;
      b.style.cssText='border-radius:18px;padding:6px 11px;margin:5px 3px 0;border:none;cursor:pointer;font:inherit;background:white;color:#16192c';
      function mark(on){b.setAttribute('aria-pressed',String(on));b.style.background=on?'#56efdb':'white'}
      mark(s.selected[d.id]===option);
      b.onclick=()=>{s.selected[d.id]=option; for(const btn of ballot.querySelectorAll('button')){btn.style.background='white';btn.setAttribute('aria-pressed','false')}mark(true)};
      ballot.append(b);
    }
  }
  if(!d)s.shown=null;
  for(const c of s.ch.choices){
    const choice=s.selected[c.id];
    if(!choice||t<c.resolveAt||s.resolved?.has(c.id))continue;
    (s.resolved??=new Set()).add(c.id);
    if(choice.followUp)s.follow=choice.followUp;
    if(choice.effect==='continue'||choice.episodeId===s.current)continue;
    const off=c.resolveAt-choice.resumeAt;
    takePath(s,choice.episodeId,Math.max(0,t-off),off,!audio.paused);break;
  }
}
audio.addEventListener('seeking',()=>{
  const s=pathSession;if(!s||s.busy||s.isFollow)return;
  for(const d of s.ch.choices)if(audio.currentTime+s.offset<d.resolveAt)s.resolved?.delete(d.id);
});
audio.addEventListener('timeupdate',storyTick);
function followStory(){
  const s=pathSession;
  if(!s?.follow||s.isFollow)return false;
  s.isFollow=true;takePath(s,s.follow,0,0,true);return true;
}

async function loadChapter(i, { play = false, time = 0 } = {}) {
  i = Math.max(0, Math.min(state.chapters.length - 1, i));
  const token = ++state.loadToken;
  const movie = state.movie;
  const ch = state.chapters[i];
  resetChoices(ch);
  state.index = i;
  markActive();
  ui.loading.hidden = false;
  const reel = isReel(movie);
  const filmCh = !!ch.filmId;
  const short = isShort(movie);
  const label = short ? shortTitle2(ch.title) : (reel ? 'Commercial ' : movie.unit === 'episodes' ? 'Ep ' : 'Ch ') + ch.number + ': ' + shortTitle2(ch.title);
  ui.nowTitle.textContent = movie.title + ' · ' + label;
  ui.topEpisode.textContent = short ? 'Short · ' + cleanEpLabel(movie, ch) : (reel ? 'Commercial ' + ch.number + ' of ' + state.chapters.length + ': ' : movie.unit === 'episodes' ? 'E' + ch.number + ' ' : 'Ch ' + ch.number + ': ') + cleanEpLabel(movie, ch);
  ui.nextBtn.disabled = false;
  ui.nextBtn.title = i < state.chapters.length - 1 ? 'Next ' + (reel ? 'commercial' : movie.unit === 'episodes' ? 'episode' : 'chapter') + ' (N)' : 'Next';
  renderMarks();
  ui.overlayTitle.textContent = state.started ? label : movie.title;
  if (!state.started) ui.overlaySub.textContent = label + ' · ' + movie.chapterCount + ' ' + unitOf(movie) + ' · rendered live in your browser';
  history.replaceState(null, '', pl.active ? playlistHash() : '#' + movie.id + '/' + ch.id);
  let ep;
  if (filmCh) {
    const mod = await filmModule();
    await ensureAdFonts();
    const entry = await mod.loadFilm(ch.filmId);
    if (token !== state.loadToken) return;
    state.filmEntry = entry; state.filmMod = mod;
    state.reelEntry = null; state.reelMeta = null;
    ep = { film: true, lines: [] };
  } else if (reel) {
    await loadAdManifest();
    const mod = await adModule();
    await ensureAdFonts();
    const entry = await mod.loadAd(ch.adId);
    if (token !== state.loadToken) return;
    state.reelEntry = entry; state.reelMod = mod;
    state.reelMeta = (ads.manifest.ads || []).find(a => a.id === ch.adId) || null;
    ep = { reel: true, lines: [] };
  } else {
    state.reelEntry = null; state.reelMeta = null;
    state.filmEntry = null;
    ep = await fetchChapter(movie, i);
  }
  if (token !== state.loadToken) return;
  state.episode = ep;
  if (i + 1 < state.chapters.length) {
    if (reel) adModule().then(mod => mod.loadAd(state.chapters[i + 1].adId)).catch(() => {});
    else if (!state.chapters[i + 1].filmId) fetchChapter(movie, i + 1).catch(() => {});
  }
  audio.pause();
  audio.src = ch.audio;
  audio.load();
  if (time > 0) { const set = () => { try { audio.currentTime = time; } catch {} }; if (audio.readyState >= 1) set(); else audio.addEventListener('loadedmetadata', set, { once: true }); }
  ui.dur.textContent = fmt(ch.duration);
  ui.seek.max = String(ch.duration);
  ui.prevBtn.disabled = i === 0;
  draw();
  ui.loading.hidden = true;
  if (play) await playAudio();
  updateButtons();
}

async function playAudio() {
  if(pathSession && audio.ended && !pathSession.busy)return loadChapter(state.index,{play:true});
  state.started = true;
  ui.overlay.classList.add('hidden');
  try { await audio.play(); state.wantPlay = false; }
  catch (e) { state.wantPlay = true; }
  updateButtons();
}
function togglePlay() {
  if (bumpers.active) { toggleBumperPlay(); return; }
  if (ads.active) { toggleAdPlay(); return; }
  if (!state.started) { playAudio(); return; }
  if (audio.paused || audio.ended) {
    if (audio.ended && pathSession) { loadChapter(state.index,{play:true}); return; }
    if (audio.ended) { if (state.index < state.chapters.length - 1) loadChapter(state.index + 1, { play: true }); else { audio.currentTime = 0; playAudio(); } return; }
    playAudio();
  } else audio.pause();
}
function updateButtons() {
  const playing = state.started && !audio.paused && !audio.ended;
  ui.playBtn.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  ui.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function draw() {
  const ep = state.episode;
  if (!ep) return;
  if (ep.reel) { drawReelFrame(); return; }
  if (ep.film) { drawFilmFrame(); return; }
  const len = episodeLength(ep);
  let t = audio.currentTime || 0;
  if (len > 0) t = Math.min(t, Math.max(0, len - 1 / 120));
  try { drawFrame(ctx, ep, STATION, Math.max(0, t), state.cc === false ? { captions: false } : undefined); }
  catch (e) { console.error('drawFrame failed', e); state.drawError = String(e); }
}
function loop() { draw(); if (!state.seeking) updateTime(); requestAnimationFrame(loop); }
function updateTime() {
  const t = audio.currentTime || 0;
  ui.cur.textContent = fmt(t);
  ui.seek.value = String(t);
  const d = chapterDuration();
  const p = d ? Math.min(100, 100 * t / d) : 0;
  ui.seek.style.setProperty('--p', p + '%');
  ui.played.style.width = p + '%';
  ui.thumb.style.left = p + '%';
}

audio.addEventListener('loadedmetadata', () => { ui.dur.textContent = fmt(audio.duration); ui.seek.max = String(audio.duration); });
audio.addEventListener('play', updateButtons);
audio.addEventListener('pause', () => { updateButtons(); saveProgress(); });
audio.addEventListener('ended', () => {
  updateButtons();
  if(followStory())return;
  if (ads.active) return;
  if (ui.autoNext.checked && state.index < state.chapters.length - 1) advanceTo(state.index + 1, { auto: true });
  else if (ui.autoNext.checked && pl.active && state.index === state.chapters.length - 1 && pl.pos < pl.order.length - 1) advancePlaylist();
  else if (state.index === state.chapters.length - 1) { ui.overlay.classList.remove('hidden'); ui.overlayTitle.textContent = state.movie.title; ui.overlaySub.textContent = pl.active && pl.pos >= pl.order.length - 1 ? 'Playlist complete · press play to watch again' : 'The End · press play to watch again'; state.started = false; }
});
audio.addEventListener('seeked', () => { draw(); updateTime(); saveProgress(); });

ui.bigPlay.addEventListener('click', () => playAudio());
ui.playBtn.addEventListener('click', togglePlay);
canvas.addEventListener('click', () => { if (state.started) togglePlay(); });
ui.prevBtn.addEventListener('click', () => { if (bumpers.active) return; if (!ads.active && state.index > 0) loadChapter(state.index - 1, { play: state.started && !audio.paused }); });
ui.nextBtn.addEventListener('click', () => {
  if (bumpers.active) { skipBumper(); return; }
  if (ads.active) { endAdBreak({ skipped: true }); return; }
  if (state.index < state.chapters.length - 1) advanceTo(state.index + 1, { auto: false });
  else if (pl.active && pl.pos < pl.order.length - 1) advancePlaylist();
  else showUpNext();
});
ui.list.addEventListener('click', () => { if (bumpers.active) return; if (ads.active) endAdBreak({ skipped: true, resume: false }); }, true);

ui.seek.addEventListener('input', () => { if (ads.active || bumpers.active) return; state.seeking = true; ui.cur.textContent = fmt(Number(ui.seek.value)); if (audio.readyState >= 1) { audio.currentTime = Number(ui.seek.value); } draw(); });
ui.seek.addEventListener('change', () => { if (ads.active || bumpers.active) return; if (audio.readyState >= 1) audio.currentTime = Number(ui.seek.value); state.seeking = false; draw(); updateTime(); });

ui.vol.addEventListener('input', () => { audio.volume = Number(ui.vol.value); audio.muted = audio.volume === 0; syncMute(); });
ui.muteBtn.addEventListener('click', () => { audio.muted = !audio.muted; syncMute(); });
function syncMute() {
  const muted = audio.muted || audio.volume === 0;
  ui.muteBtn.innerHTML = muted
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
  adAudio.muted = audio.muted; adAudio.volume = audio.volume;
}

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
  if(ballot.contains(e.target)&&['Space','Enter'].includes(e.code))return;
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.code !== 'Space') return;
  showChrome();
  if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); togglePlay(); }
  else if (bumpers.active && (e.code === 'KeyS' || e.code === 'KeyN' || e.code === 'Escape')) { e.preventDefault(); skipBumper(); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); if (!ads.active && !bumpers.active) { audio.currentTime = Math.min(chapterDuration(), audio.currentTime + 10); draw(); } }
  else if (e.code === 'ArrowLeft') { e.preventDefault(); if (!ads.active && !bumpers.active) { audio.currentTime = Math.max(0, audio.currentTime - 10); draw(); } }
  else if (e.code === 'KeyC') ui.ccBtn.click();
  else if (e.code === 'KeyS' && ads.active) endAdBreak({ skipped: true });
  else if (e.code === 'Escape') { if (ads.active && ads.standalone) endAdBreak({ skipped: true }); else if (ui.chapters.classList.contains('open')) closeDrawer(); else if (!document.fullscreenElement) goBrowse(); }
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
  if (cid) { const mm = cid.match(/^(?:ch|ep|b)(\d{1,2})$/); const i = mm ? movie.chapters.findIndex(c => c.number === Number(mm[1])) : -1; if (i >= 0) index = i; }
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
  if (!m || state.index < 0 || !state.started || document.body.dataset.view !== 'theater' || ads.active) return;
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
function parsePlaylistHash(hash) {
  const h = decodeURIComponent(String(hash || '').replace(/^#/, '')).trim().toLowerCase();
  if (h === 'playlist' || h === 'playlist=all' || h === 'playlist=play') return { shuffle: false };
  if (h === 'playlist=shuffle' || h === 'playlist=random') return { shuffle: true };
  return null;
}
async function onRoute() {
  const ph = parsePlaylistHash(location.hash);
  if (ph) {
    if (pl.active && document.body.dataset.view === 'theater') {
      if (pl.shuffle !== ph.shuffle) setPlaylistShuffle(ph.shuffle);
      return;
    }
    await startPlaylist({ shuffle: ph.shuffle, play: false });
    return;
  }
  if (pl.active) exitPlaylist({ silent: true });
  const r = parseHash(location.hash);
  if (!r) { showBrowse(); return; }
  await openTheater(r.movie, r.index >= 0 ? r.index : 0, {});
}
function showBrowse() {
  ballot.hidden=true;
  routeToken++;
  saveProgress(true);
  if (ads.active) endAdBreak({ skipped: true, resume: false });
  if (bumpers.active) cancelBumper();
  if (pl.active) exitPlaylist({ silent: true });
  audio.pause();
  closeDrawer();
  ui.settingsMenu.hidden = true;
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
const SERIES = ['arrested-development-s1', 'arrested-development-s2', 'arrested-development-s3', 'sesame-street', 'rizztv-commercials'];
const ORIGINALS = ['sub-standard', 'dead-weight', 'nobody-asked', 'carry-on', 'human-in-the-loop', 'rizztv-commercials'];
const RIZZTV_ORIGINALS = ["big-honk", "goose-noir", "high-noon-rinse", "i-agree", "one-take", "tape-four", "the-ham-job", "the-left-sock", "welcome-back", "wild-baggage", "guess-the-wet", "worlds-worst-translator", "the-quiet-hour-with-greg", "csi-food-court", "hive-minded", "still-waters", "grandmas-tactical-kitchen", "extreme-commute-the-musical"];
const RIZZTV_SHORTS = ["captain-lint", "dust-to-dust", "elevator-pitch", "gnome-island", "honk-court", "is-it-ham", "last-muffin", "local-weather", "mandatory-fun", "moon-landlord", "one-crisp", "power-nap", "queue-finals", "return-policy", "silent-running-sandwich", "sock-neighbourhood", "sofa-so-good", "soup-knows", "the-chair-waits", "the-red-stapler-of-destiny"];
const ORDER = [...RIZZTV_ORIGINALS, ...RIZZTV_SHORTS, ...FILMS, ...SERIES, ...ORIGINALS];
const isReel = (m) => !!(m && m.type === 'commercials');
const noMidroll = (m) => isReel(m) || !!(m && m.noMidrollAds);
const isShort = (m) => !!(m && m.type === 'film');
const unitOf = (m) => (m && m.unit === 'shorts') ? 'short' : (m && m.unit === 'commercials') ? 'commercials' : (m && m.unit === 'episodes') ? 'episodes' : 'chapters';
const UnitOf = (m) => (m && m.unit === 'shorts') ? 'Short' : (m && m.unit === 'commercials') ? 'Commercials' : (m && m.unit === 'episodes') ? (m.chapterCount===1?'Episode':'Episodes') : 'Chapters';
const unitShort = (m) => (m && m.unit === 'shorts') ? 'short' : (m && m.unit === 'commercials') ? 'ads' : (m && m.unit === 'episodes') ? 'ep' : 'ch';
const ordered = (list) => [...list].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
const bb = { ids: [], idx: 0, timer: null, built: false };
import { genres,collections,shelves,formats,sorts,selectTitles } from './genres.mjs';
const searchBox=document.getElementById('nfSearch');
const defaults={format:'all',genre:'',sort:'newest',query:'',directory:false};
const browseState={...defaults};
function restoreBrowse(){
  const params=new URLSearchParams(location.search);
  Object.assign(browseState,defaults,{directory:params.get('browse')==='genres',query:params.get('q')||''});
  if(shelves.some(s=>s.id===params.get('genre')))browseState.genre=params.get('genre');
  if(Object.hasOwn(formats,params.get('format')))browseState.format=params.get('format');
  if(Object.hasOwn(sorts,params.get('sort')))browseState.sort=params.get('sort');
  searchBox.value=browseState.query;
}
restoreBrowse();
function browseTo(change,replace=false){
  Object.assign(browseState,change);
  const target=new URL(location.href);target.hash='';
  const {format,genre,sort,query,directory}=browseState;
  for(const [key,value] of Object.entries({format:format!=='all'&&format,genre,sort:sort!=='newest'&&sort,q:query,browse:directory&&'genres'})){
    if(value)target.searchParams.set(key,value);else target.searchParams.delete(key);
  }
  if(target.href!==location.href)history[replace?'replaceState':'pushState'](null,'',target);
  if(searchBox.value!==query)searchBox.value=query;
  renderRows();window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>{
  restoreBrowse();
  if(!location.hash&&document.body.dataset.view==='browse')renderRows();
});
const byId = (id) => state.movies.find(m => m.id === id);
const mins = (s) => { s = Math.round(s || 0); if (s < 600) return fmt(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; };
const newReleases = () => state.movies.filter(m => m.releaseOrder).sort((a,b) => b.releaseOrder - a.releaseOrder);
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

function makeRow(title, items, { grid = false, progressMap = null, playlistActions = false } = {}) {
  const sec = document.createElement('section');
  sec.className = 'row' + (grid ? ' grid-row' : '');
  sec.innerHTML = '<h2></h2><div class="row-track"></div>';
  const h2 = sec.querySelector('h2');
  h2.textContent = title;
  if (playlistActions) {
    h2.classList.add('row-head-actions');
    const acts = document.createElement('span');
    acts.className = 'row-pl-actions';
    acts.innerHTML = '<button type="button" class="row-pl-btn play" data-playlist="play" title="Play all Shorts &amp; Originals back to back, with ad breaks"><span aria-hidden="true">▶</span> Play All Shorts &amp; Originals</button>'
      + '<button type="button" class="row-pl-btn shuffle" data-playlist="shuffle" title="Shuffle all Shorts &amp; Originals"><span aria-hidden="true">🔀</span> Shuffle All</button>';
    h2.appendChild(acts);
  }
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

function chooseShelf(id){browseTo({...defaults,genre:id})}
function directory(){browseTo({...defaults,directory:true})}
function shelfTiles(list,title,rail=false){
  const block=document.createElement('section');block.className=rail?'shelf-block rail':'shelf-block';
  const heading=document.createElement('h2');heading.textContent=title;block.append(heading);
  const tiles=document.createElement('div');tiles.className='shelf-tiles';block.append(tiles);
  if(rail){
    const link=document.createElement('button');link.textContent='All genres ›';link.onclick=directory;heading.append(link);
  }
  for(const s of list){
    const group=selectTitles(state.movies,{genre:s.id});if(!group.length)continue;
    const art=[...new Set([...s.picks.map(byId).filter(Boolean),...group])].slice(0,2);
    const tile=document.createElement('button');tile.type='button';tile.className='genre-tile';tile.dataset.genre=s.id;
    tile.style.setProperty('--color',s.color);
    tile.innerHTML=`<strong>${esc(s.name)}</strong><small>${group.length} ${group.length===1?'title':'titles'}</small>`;
    for(const m of art.reverse()){
      const img=new Image();img.loading='lazy';img.src=m.cover;img.alt='';tile.append(img);
    }
    tile.onclick=()=>chooseShelf(s.id);tiles.append(tile);
  }
  return block;
}
function filterHeader(pool){
  const {genre,format,sort,query}=browseState;
  const box=document.createElement('div');box.className='filter-head';
  const shelf=shelves.find(s=>s.id===genre);
  const options=(items,key)=>Object.entries(items).map(([id,label])=>`<option value="${esc(id)}" ${id===key?'selected':''}>${esc(label)}</option>`).join('');
  const title=shelf?.name||(query.trim()?'Search results':formats[format]);
  box.style.setProperty('--color',shelf?.color||'#aa1925');
  box.innerHTML=`<button type="button" class="directory-link">‹ All genres</button>
    <h1>${esc(title)} <span role="status">${pool.length} ${pool.length===1?'title':'titles'}</span></h1>
    <div class="filter-controls">
      <select aria-label="Genre or collection" data-by="genre"><option value="">All genres</option>${[genres,collections].map((list,i)=>`<optgroup label="${i?'Collections':'Genres'}">${options(Object.fromEntries(list.map(s=>[s.id,s.name])),genre)}</optgroup>`).join('')}</select>
      <select aria-label="Format" data-by="format">${options(formats,format)}</select>
      <select aria-label="Sort by" data-by="sort">${options(sorts,sort)}</select>
    </div>`;
  box.querySelector('button').onclick=directory;
  for(const sel of box.querySelectorAll('select'))sel.onchange=()=>{
    const key=sel.dataset.by;browseTo({[key]:sel.value,directory:false});
    document.querySelector(`[data-by="${key}"]`)?.focus({preventScroll:true});
  };
  return box;
}

function renderRows() {
  const rows = document.getElementById('rows');
  rows.innerHTML = '';
  const q = browseState.query.trim();
  const {format,genre,directory:listing}=browseState;
  const pool=selectTitles(state.movies,browseState);
  const view=listing&&!q?'directory':q||genre||format!=='all'||browseState.sort!=='newest'?'filtered':'home';
  document.getElementById('browse').dataset.page=view;
  const active=listing||genre?'genres':format==='all'?'home':format;
  document.querySelectorAll('.nf-pill[data-filter]').forEach(b=>{
    b.classList.toggle('active',b.dataset.filter===active);
    if(b.dataset.filter===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  document.querySelector('[data-action=surprise]').disabled=!pool.length;
  document.getElementById('nfEmpty').hidden = pool.length > 0;
  document.getElementById('billboard').hidden=view!=='home';
  if(view==='directory'){
    rows.append(shelfTiles(genres,'Genres'),shelfTiles(collections,'Collections'));return;
  }
  if(view==='filtered'){
    rows.append(filterHeader(pool));
    if(pool.length){const grid=makeRow('',pool,{grid:true});grid.querySelector('h2').remove();rows.append(grid)}
    return;
  }
  const prog = readProgress();
  const cont = Object.entries(prog).filter(([id, p]) => byId(id) && p && !p.finished && (p.watched || 0) > 2).sort((a, b) => b[1].updated - a[1].updated).map(([id]) => byId(id));
  if (cont.length) rows.appendChild(makeRow('Continue Watching', cont, { progressMap: prog }));
  const fresh = newReleases();
  if (fresh.length) {
    const recent = [...fresh, ...state.movies.filter(m => !m.releaseOrder && m.type === 'film').reverse()];
    rows.appendChild(makeRow('New on RizzTV', recent.slice(0, 16)));
  }
  rows.append(shelfTiles([...genres.slice(0,4),collections[0],...genres.slice(4)],'Browse by genre',true));
  for(const id of ['interactive','mystery','sci-fi','pilots','moose-crossing','lantern-bay','holiday']){
    const group=selectTitles(state.movies,{genre:id});if(!group.length)continue;
    if(id==='interactive'){
      rows.append(makeRow('Interactive & station specials',[...group,...selectTitles(state.movies,{genre:'broadcast'})]));continue;
    }
    const shelf=shelves.find(s=>s.id===id);
    const row=makeRow(shelf.name,group.slice(0,14));
    const more=document.createElement('button');more.className='more-shelf';more.textContent=`View all ${group.length} ›`;more.onclick=()=>chooseShelf(id);row.querySelector('h2').append(more);rows.append(row);
  }
  const series=fresh.filter(m=>m.kind==='series');
  if(series.length)rows.append(makeRow('RizzTV Original Series',series));
  rows.appendChild(makeRow('Feature Films', FILMS.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('Series & Specials', SERIES.map(byId).filter(Boolean)));
  rows.appendChild(makeRow('RizzTV Originals', rizztvOriginalsRow(), { playlistActions: true }));
  rows.appendChild(makeRow('RizzTV Shorts', rizztvShortsRow(), { playlistActions: true }));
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
  document.getElementById('bbKind').textContent = m.releaseOrder ? 'NEW ORIGINAL' : m.kind === 'series' ? 'SERIES' : 'FILM';
  document.getElementById('bbTitle').textContent = m.title;
  const prog = readProgress()[m.id];
  document.getElementById('bbMeta').innerHTML = '<span class="live">Live Canvas2D • Voiced</span><span class="dot">•</span><span>' + esc(m.year || '') + '</span><span class="dot">•</span><span>' + mins(m.duration) + '</span><span class="dot">•</span><span>' + m.chapterCount + ' ' + (m.chapterCount===1?unitOf(m).replace(/s$/,''):unitOf(m)) + '</span>'
    + (m.maturity ? '<span class="tag">' + esc(m.maturity) + '</span>' : '') + '<span class="dot">•</span><span>' + esc((m.genres || []).join(' · ')) + '</span>';
  document.getElementById('bbSyn').textContent = m.synopsis || '';
  const playBtn = document.getElementById('bbPlay');
  playBtn.querySelector('span').textContent = prog && !prog.finished && (prog.watched || 0) > 2 ? 'Resume' : 'Play';
  playBtn.onclick = () => prog && !prog.finished && (prog.watched || 0) > 2 ? openTitle(m, { play: true, index: prog.index || 0, chapter: prog.chapter, time: prog.time || 0 }) : openTitle(m, { play: true });
  const bbList = document.getElementById('bbChapters');
  bbList.querySelector('span').textContent = UnitOf(m);
  bbList.onclick = () => openTitle(m, { chapters: true });
  [...document.getElementById('bbDots').children].forEach((d, k) => d.classList.toggle('on', k === bb.idx));
}
function startBillboardTimer() {
  clearInterval(bb.timer);
  bb.timer = setInterval(() => { if (document.body.dataset.view === 'browse' && !document.hidden) showBillboard(bb.idx + 1); }, 9000);
}
function buildBillboard() {
  if (bb.built) return;
  bb.built = true;
  bb.ids = [...newReleases().filter(m=>m.chapters.some(c=>c.voicedLines)).slice(0,3).map(m=>m.id), ...FEATURED.filter(byId)].slice(0,11);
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
  const key=b.dataset.filter;
  if(key==='genres')directory();else if(key==='home')browseTo(defaults);
  else browseTo({...defaults,format:key});
}));
document.querySelector('.nf-pill[data-action=surprise]').addEventListener('click', () => {
  const pool = selectTitles(state.movies,browseState);
  const m = pool[Math.floor(Math.random() * pool.length)];
  if (m) openTitle(m, { play: true });
});
searchBox.addEventListener('input',()=>browseTo({query:searchBox.value},true));
document.getElementById('clearBrowse').onclick=()=>browseTo(defaults);
document.querySelector('.nf-logo').addEventListener('click',e=>{e.preventDefault();browseTo(defaults)});
window.addEventListener('scroll', () => { document.getElementById('nfTop').classList.toggle('scrolled', window.scrollY > 30); }, { passive: true });

async function main() {
  const manifest = await fetch('movies/manifest.json').then(r => r.json());
  state.manifest = manifest; state.movies = manifest.movies;
  renderTabs();
  const ph = parsePlaylistHash(location.hash);
  const r = ph ? null : parseHash(location.hash);
  if (ph) {
    document.body.dataset.view = 'browse';
    renderBrowse();
    await startPlaylist({ shuffle: ph.shuffle, play: false });
  } else if (r) {
    await openTheater(r.movie, r.index >= 0 ? r.index : 0, {});
  } else {
    document.body.dataset.view = 'browse';
    renderBrowse();
  }
  fitCanvas();
  requestAnimationFrame(loop);
  syncAdsBtn(); syncCcBtn(); showChrome();
  loadAdManifest().then(() => { renderMarks(); maybeDirectAd(); });
  window.__swPlayer = { state, audio, canvas, loadChapter, selectMovie, parseHash, openTheater, showBrowse, playlist: pl, playlistPool, ads, adAudio };
  document.documentElement.dataset.ready = '1';
}
main().catch(e => { console.error(e); ui.loading.hidden = false; ui.loading.textContent = 'Failed to load: ' + e.message; });

// ======================= Ad breaks (PR #39 commercials) =======================
const ads = { manifest: null, module: null, deck: [], last: null, active: false, standalone: false, meta: null, entry: null,
  resume: null, enabled: true, token: 0, startedAt: 0, ending: false };
try { ads.enabled = localStorage.getItem('rizztv.ads') !== 'off'; } catch {}
try { state.cc = localStorage.getItem('rizztv.cc') !== 'off'; } catch { state.cc = true; }
const AD_KEY = 'rizztv.addeck.v1';

async function loadAdManifest() {
  if (ads.manifest) return ads.manifest;
  try { ads.manifest = await fetch('ads/manifest.json').then(r => { if (!r.ok) throw new Error('ads manifest HTTP ' + r.status); return r.json(); }); }
  catch (e) { console.warn('ads unavailable', e); ads.manifest = { ads: [] }; }
  return ads.manifest;
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function nextAdId() {
  const ids = (ads.manifest?.ads || []).map(a => a.id);
  if (!ids.length) return null;
  if (!ads.deck.length) {
    try { const saved = JSON.parse(localStorage.getItem(AD_KEY) || 'null'); if (saved && Array.isArray(saved.deck)) { ads.deck = saved.deck.filter(id => ids.includes(id)); ads.last = saved.last || null; } } catch {}
  }
  if (!ads.deck.length) {
    ads.deck = shuffle(ids);
    if (ads.deck.length > 1 && ads.deck[0] === ads.last) ads.deck.push(ads.deck.shift());
  }
  const id = ads.deck.shift();
  ads.last = id;
  try { localStorage.setItem(AD_KEY, JSON.stringify({ deck: ads.deck, last: ads.last })); } catch {}
  return id;
}
async function adModule() {
  if (!ads.module) ads.module = await import('./engine/ads/ads-entry.mjs');
  return ads.module;
}
async function ensureAdFonts() {
  if (!document.fonts || ads.fontsReady) return;
  const fams = ['Anton', 'Archivo Black', 'Inter', 'Poppins', 'Montserrat', 'DM Sans', 'Bitter', 'Lora', 'Crimson Text', 'Cardo', 'Gelasio', 'Comic Relief', 'DejaVu Sans Mono', 'Liberation Sans Narrow', 'Courier 10 Pitch', 'Bitstream Charter'];
  try { await Promise.race([Promise.all(fams.flatMap(f => [document.fonts.load(`700 48px "${f}"`, 'Ag0'), document.fonts.load(`400 48px "${f}"`, 'Ag0')])), new Promise(r => setTimeout(r, 2500))]); } catch {}
  ads.fontsReady = true;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function fade(on) { ui.adFade.classList.toggle('on', on); await sleep(280); }

// Move from chapter state.index to chapter target, with a random mid-roll ad if ads are on.
async function advanceTo(target, { auto = false } = {}) {
  if (ads.active) return;
  await loadAdManifest();
  const canAd = ads.enabled && !noMidroll(state.movie) && (ads.manifest.ads || []).length && target >= 0 && target < state.chapters.length;
  if (!canAd) { await loadChapter(target, { play: true }); return; }
  await startAdBreak({ target, standalone: false });
}

async function startAdBreak({ target = null, standalone = false, adId = null, playlistTarget = null } = {}) {
  await loadAdManifest();
  const id = adId || nextAdId();
  const meta = (ads.manifest.ads || []).find(a => a.id === id);
  if (!meta) { if (playlistTarget != null) await switchPlaylistTitle(playlistTarget, { play: true }); else if (!standalone && target != null) await loadChapter(target, { play: true }); return; }
  {
    // going-to-break bumper right before the commercial
    if (bumpers.manifest === null) await loadBumperManifest();
    if ((bumpers.manifest.bumpers || []).length && state.movie?.id !== BUMPER_REEL) await playBumper('pre-ad');
    if (document.body.dataset.view !== 'theater') return;
  }
  const token = ++ads.token;
  const wasPlaying = state.started && !audio.paused;
  ads.resume = { target: standalone ? null : target, playlistTarget, wasPlaying, standalone, index: state.index, time: audio.currentTime };
  audio.pause();
  await fade(true);
  if (token !== ads.token) return;
  ui.loading.hidden = false;
  try {
    const mod = await adModule();
    await ensureAdFonts();
    ads.entry = await mod.loadAd(id);
  } catch (e) {
    console.error('ad load failed', e);
    ui.loading.hidden = true;
    await fade(false);
    if (playlistTarget != null) await switchPlaylistTitle(playlistTarget, { play: true });
    else if (!standalone && target != null) await loadChapter(target, { play: true });
    return;
  }
  if (token !== ads.token) return;
  ads.active = true; ads.standalone = standalone; ads.meta = meta; ads.ending = false;
  ui.loading.hidden = true;
  ui.stageWrap.classList.add('ad-mode');
  ui.overlay.classList.add('hidden');
  ui.adName.textContent = meta.title;
  ui.adPill.hidden = false; ui.adActions.hidden = false;
  if (playlistTarget != null) {
    const nm = byId(pl.order[playlistTarget]);
    ui.adNext.hidden = false;
    ui.adNext.textContent = 'Up next: ' + (nm ? nm.title : '');
  } else if (!standalone && target != null) {
    const ch = state.chapters[target];
    ui.adNext.hidden = false;
    ui.adNext.textContent = 'Up next: ' + (state.movie.unit === 'episodes' ? 'E' + ch.number + ' ' : 'Ch ' + ch.number + ' ') + cleanEpLabel(state.movie, ch);
  } else { ui.adNext.hidden = standalone ? false : true; if (standalone) ui.adNext.textContent = 'Ad preview'; }
  adAudio.src = meta.audio;
  adAudio.muted = audio.muted; adAudio.volume = audio.volume;
  try { adAudio.currentTime = 0; } catch {}
  state.started = true;
  draw();
  await fade(false);
  if (token !== ads.token) return;
  try { await adAudio.play(); } catch (e) { /* autoplay blocked: user can press play */ }
  updateButtons();
  showChrome();
}

function toggleAdPlay() {
  if (adAudio.paused || adAudio.ended) adAudio.play().catch(() => {});
  else adAudio.pause();
  updateButtons();
}

async function endAdBreak({ skipped = false, resume = true } = {}) {
  if (!ads.active || ads.ending) return;
  ads.ending = true;
  const token = ads.token;
  const r = ads.resume || {};
  adAudio.pause();
  await fade(true);
  if (token !== ads.token) return;
  ads.active = false; ads.standalone = false; ads.entry = null; ads.meta = null;
  ui.stageWrap.classList.remove('ad-mode');
  ui.adPill.hidden = true; ui.adActions.hidden = true; ui.adNext.hidden = true;
  if (resume && bumpers.manifest === null) await loadBumperManifest();
  const postBumper = resume && (bumpers.manifest.bumpers || []).length > 0 && state.movie?.id !== BUMPER_REEL && document.body.dataset.view === 'theater';
  if (postBumper) {
    // hold the show until the coming-back bumper has played
    audio.pause();
    draw();
  } else if (resume) {
    if (r.standalone) {
      draw();
      if (r.wasPlaying) await playAudio(); else updateButtons();
    } else if (r.playlistTarget != null) {
      if (pl.active) await switchPlaylistTitle(r.playlistTarget, { play: true });
      else draw();
    } else if (r.target != null) {
      await loadChapter(r.target, { play: true, time: 0 });
    }
  } else {
    draw();
  }
  await fade(false);
  ads.ending = false;
  // coming-back bumper after the commercial (finished or skipped), once the picture is back
  if (postBumper && document.body.dataset.view === 'theater') {
    {
      if (r.playlistTarget != null) bumpers.suppressPreRoll = true;
      audio.pause();
      await playBumper('post-ad');
      if (token === ads.token && document.body.dataset.view === 'theater') {
        if (r.standalone) { if (r.wasPlaying) await playAudio(); }
        else if (r.playlistTarget != null) { if (pl.active) await switchPlaylistTitle(r.playlistTarget, { play: true }); }
        else if (r.target != null && state.index !== r.target) await loadChapter(r.target, { play: true, time: 0 });
        else if (audio.paused) await playAudio();
      }
    }
  }
  updateButtons();
}
adAudio.addEventListener('ended', () => { if (ads.active) endAdBreak({ skipped: false }); });
adAudio.addEventListener('play', updateButtons);
adAudio.addEventListener('pause', updateButtons);
adAudio.addEventListener('error', () => { if (ads.active) endAdBreak({ skipped: true }); });
ui.skipAdBtn.addEventListener('click', (e) => { e.stopPropagation(); endAdBreak({ skipped: true }); });

function updateAdUi() {
  if (!ads.active || !ads.meta) return;
  const d = Number.isFinite(adAudio.duration) && adAudio.duration > 0 ? adAudio.duration : ads.meta.duration;
  const t = adAudio.currentTime || 0;
  const left = Math.max(0, d - t);
  ui.adCount.textContent = fmt(Math.ceil(left)) + ' remaining';
  ui.cur.textContent = fmt(t);
  ui.dur.textContent = fmt(d);
  const p = d ? Math.min(100, 100 * t / d) : 0;
  ui.seek.value = String(t); ui.seek.max = String(d);
  ui.played.style.width = p + '%'; ui.thumb.style.left = p + '%';
  const playing = !adAudio.paused && !adAudio.ended;
  ui.playBtn.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  ui.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

// Draw hook: ads replace the show frame while an ad break is active.
const _drawShow = draw;
function drawAdFrame() {
  if (!ads.entry || !ads.module) return;
  try { ads.module.drawAd(ctx, ads.entry, adAudio.currentTime || 0); }
  catch (e) { console.error('drawAd failed', e); state.drawError = String(e); }
  if (state.cc !== false && ads.meta?.lines?.length) drawAdCaption();
}
function drawAdCaption() {
  const t = adAudio.currentTime || 0;
  const ln = ads.meta.lines.find(l => t >= l.start && t < l.end + 0.15);
  if (!ln) return;
  const W = canvas.width, H = canvas.height, s = W / 1280;
  ctx.save();
  ctx.font = `600 ${Math.round(34 * s)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = ln.text;
  const w = ctx.measureText(text).width;
  const y = H - 215 * s;
  ctx.fillStyle = '#000000b8';
  ctx.fillRect(W / 2 - w / 2 - 18 * s, y - 27 * s, w + 36 * s, 54 * s);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}
draw = function () { if (ads.active) { drawAdFrame(); return; } _drawShow(); };
const _updateTime = updateTime;
updateTime = function () { if (ads.active) { updateAdUi(); return; } _updateTime(); };

// Scrubber markers: chapter is one segment; an amber tick at the end marks the upcoming ad break.
function renderMarks() {
  if (!ui.marks) return;
  ui.marks.innerHTML = '';
  const m = state.movie;
  if (!m || state.index < 0) return;
  const playlistBreak = pl.active && state.index === state.chapters.length - 1 && pl.pos < pl.order.length - 1;
  if (ads.enabled && ((!noMidroll(m) && state.index < state.chapters.length - 1) || playlistBreak) && (ads.manifest?.ads || []).length) {
    const i = document.createElement('i'); i.className = 'ad'; i.style.left = '100%'; i.title = 'Ad break';
    ui.marks.appendChild(i);
  }
}
function syncAdsBtn() {
  ui.adsBtn.setAttribute('aria-pressed', String(ads.enabled));
  ui.adsBtnLabel.textContent = ads.enabled ? 'Ads: On' : 'Ads: Off';
  ui.adsBtn.title = ads.enabled ? 'Ad breaks are on — click to turn ads off' : 'Ad breaks are off — click to turn ads on';
  renderMarks();
}
ui.adsBtn.addEventListener('click', () => {
  ads.enabled = !ads.enabled;
  try { localStorage.setItem('rizztv.ads', ads.enabled ? 'on' : 'off'); } catch {}
  syncAdsBtn();
  if (!ads.enabled && ads.active && !ads.standalone) endAdBreak({ skipped: true });
});
function syncCcBtn() { ui.ccBtn.setAttribute('aria-pressed', String(state.cc !== false)); ui.ccBtn.title = (state.cc !== false ? 'Subtitles on' : 'Subtitles off') + ' (C)'; }
ui.ccBtn.addEventListener('click', () => {
  state.cc = state.cc === false;
  try { localStorage.setItem('rizztv.cc', state.cc ? 'on' : 'off'); } catch {}
  syncCcBtn(); draw();
});

// ±10 s
ui.back10.addEventListener('click', () => { if (ads.active || bumpers.active) return; audio.currentTime = Math.max(0, audio.currentTime - 10); draw(); updateTime(); showChrome(); });
ui.fwd10.addEventListener('click', () => { if (ads.active || bumpers.active) return; audio.currentTime = Math.min(chapterDuration(), audio.currentTime + 10); draw(); updateTime(); showChrome(); });

// Drawer
function closeDrawer() { ui.chapters.classList.remove('open'); ui.listBtn.setAttribute('aria-expanded', 'false'); }
ui.drawerClose.addEventListener('click', closeDrawer);

// Settings menu
ui.settingsBtn.addEventListener('click', (e) => { e.stopPropagation(); const open = ui.settingsMenu.hidden; ui.settingsMenu.hidden = !open; ui.settingsBtn.setAttribute('aria-expanded', String(open)); });
ui.castMenuBtn.addEventListener('click', () => { ui.settingsMenu.hidden = true; ui.castDialog.showModal(); });
ui.watchAdBtn.addEventListener('click', async () => {
  ui.settingsMenu.hidden = true;
  if (ads.active) return;
  await loadAdManifest();
  await startAdBreak({ standalone: true });
});
document.addEventListener('click', (e) => { if (!ui.settingsMenu.hidden && !ui.settingsMenu.contains(e.target) && e.target !== ui.settingsBtn) ui.settingsMenu.hidden = true; });

// Hover time preview on the scrubber
ui.timeline.addEventListener('mousemove', (e) => {
  const r = ui.timeline.getBoundingClientRect();
  const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const d = ads.active ? (adAudio.duration || ads.meta?.duration || 0) : chapterDuration();
  ui.seekTip.hidden = false;
  ui.seekTip.style.left = (f * 100) + '%';
  ui.seekTip.textContent = fmt(f * d);
});
ui.timeline.addEventListener('mouseleave', () => { ui.seekTip.hidden = true; });
ui.seek.addEventListener('pointerdown', () => ui.timeline.classList.add('dragging'));
window.addEventListener('pointerup', () => ui.timeline.classList.remove('dragging'));

// Auto-hiding chrome after ~2.5 s of idle playback
let idleTimer = null;
function playingNow() { return ads.active ? !adAudio.paused : (state.started && !audio.paused); }
function showChrome() {
  ui.stageWrap.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (playingNow() && ui.chapters.classList.contains('open') === false && ui.settingsMenu.hidden && !ui.timeline.classList.contains('dragging')) ui.stageWrap.classList.add('idle');
  }, 2500);
}
['mousemove', 'pointerdown', 'touchstart', 'keydown'].forEach(ev => ui.stageWrap.addEventListener(ev, showChrome, { passive: true }));
audio.addEventListener('pause', () => { if (!ads.active) { ui.stageWrap.classList.remove('idle'); clearTimeout(idleTimer); } });
audio.addEventListener('play', showChrome);
adAudio.addEventListener('pause', () => { if (ads.active && !ads.ending) { ui.stageWrap.classList.remove('idle'); clearTimeout(idleTimer); } });
adAudio.addEventListener('play', showChrome);

// Fullscreen: the whole player (stage + chrome) goes fullscreen.
// (the original handler fullscreens stageWrap, which now contains the chrome)

function showUpNext() {
  ui.overlay.classList.remove('hidden');
  ui.overlayTitle.textContent = state.movie.title;
  ui.overlaySub.textContent = 'The End · press play to watch again';
}

// Direct ad testing: ?ad=<id> plays that commercial; ?ad=random plays a random one.
async function maybeDirectAd() {
  const q = new URLSearchParams(location.search).get('ad');
  if (!q) return;
  await loadAdManifest();
  const id = q === 'random' ? nextAdId() : q;
  if (!(ads.manifest.ads || []).some(a => a.id === id)) { console.warn('unknown ad', q); return; }
  if (document.body.dataset.view !== 'theater') {
    const m = state.movies[0];
    await openTheater(m, 0, {});
  }
  state.started = true;
  await startAdBreak({ standalone: true, adId: id });
}

// ======================= Commercials reel title (all 26 ads back-to-back) =======================
function drawReelFrame() {
  if (!state.reelEntry || !state.reelMod) return;
  try { state.reelMod.drawAd(ctx, state.reelEntry, audio.currentTime || 0); }
  catch (e) { console.error('drawAd failed', e); state.drawError = String(e); }
  if (state.cc !== false && state.reelMeta?.lines?.length) {
    const t = audio.currentTime || 0;
    const ln = state.reelMeta.lines.find(l => t >= l.start && t < l.end + 0.15);
    if (!ln) return;
    const W = canvas.width, H = canvas.height, s = W / 1280;
    ctx.save();
    ctx.font = `600 ${Math.round(34 * s)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(ln.text).width;
    const y = H - 215 * s;
    ctx.fillStyle = '#000000b8';
    ctx.fillRect(W / 2 - w / 2 - 18 * s, y - 27 * s, w + 36 * s, 54 * s);
    ctx.fillStyle = '#fff';
    ctx.fillText(ln.text, W / 2, y);
    ctx.restore();
  }
}

// ======================= RizzTV Originals & shorts (PR #42 film kit, PR #43 asset library) =======================
const films = { module: null };
async function filmModule() { if (!films.module) films.module = await import('./engine/films-entry.mjs'); return films.module; }
function drawFilmFrame() {
  if (!state.filmEntry || !state.filmMod) return;
  try { state.filmMod.drawFilm(ctx, state.filmEntry, audio.currentTime || 0, { captions: state.cc !== false }); }
  catch (e) { console.error('drawFilm failed', e); state.drawError = String(e); }
}

// ======================= Continuous Shorts & Originals playlist (with ad breaks between titles) =======================
const pl = { active: false, shuffle: false, order: [], pos: 0 };
ui.playlistPill = $('playlistPill');
ui.playlistTools = $('playlistTools');
ui.plShuffleBtn = $('plShuffleBtn');
ui.plExitBtn = $('plExitBtn');
ui.plToolsSub = $('plToolsSub');

const playlistHash = () => '#' + (pl.shuffle ? 'playlist=shuffle' : 'playlist');
const rowTags = (m) => [m.row, m.category, m.collection, ...(Array.isArray(m.rows) ? m.rows : []), ...(Array.isArray(m.categories) ? m.categories : [])].filter(Boolean).map(x => String(x).toLowerCase());
const isPlaylistExcluded = (m) => !m || m.id === 'rizztv-commercials' || isReel(m);
// Originals row: the known PR #42 originals, plus any later title tagged for that row.
function rizztvOriginalsRow() {
  const known = RIZZTV_ORIGINALS.map(byId).filter(Boolean);
  const extra = state.movies.filter(m => !RIZZTV_ORIGINALS.includes(m.id) && !RIZZTV_SHORTS.includes(m.id) && !isPlaylistExcluded(m) && rowTags(m).some(t => t.includes('rizztv-originals') || t === 'originals'));
  return [...known, ...extra];
}
function rizztvShortsRow() {
  const known = RIZZTV_SHORTS.map(byId).filter(Boolean);
  const extra = state.movies.filter(m => !RIZZTV_SHORTS.includes(m.id) && !RIZZTV_ORIGINALS.includes(m.id) && !isPlaylistExcluded(m) && rowTags(m).some(t => t.includes('rizztv-shorts')));
  return [...known, ...extra];
}
// Everything in the RizzTV Originals and RizzTV Shorts rows, plus any future short (type "film" / kind "short"), never the commercials reel.
function playlistPool() {
  const out = [], seen = new Set();
  const add = (m) => { if (isPlaylistExcluded(m) || seen.has(m.id)) return; seen.add(m.id); out.push(m); };
  rizztvOriginalsRow().forEach(add);
  rizztvShortsRow().forEach(add);
  state.movies.forEach(m => { if (m.type === 'film' || m.kind === 'short' || m.unit === 'shorts') add(m); });
  return out;
}
function playlistNextTitle() { return pl.active && pl.pos < pl.order.length - 1 ? byId(pl.order[pl.pos + 1]) : null; }

function syncPlaylistUi() {
  const pill = ui.playlistPill;
  if (!pill) return;
  document.body.dataset.playlistMode = pl.active ? (pl.shuffle ? 'shuffle' : 'on') : '';
  if (!pl.active) { pill.hidden = true; if (ui.playlistTools) ui.playlistTools.hidden = true; return; }
  const next = playlistNextTitle();
  const mode = pl.shuffle ? 'SHUFFLE' : 'PLAYLIST';
  pill.hidden = false;
  pill.innerHTML = '<span class="pl-pill-mode">' + mode + '</span><span class="pl-pill-pos">' + (pl.pos + 1) + ' / ' + pl.order.length + '</span>'
    + (next ? '<span class="pl-pill-next">Up next: ' + esc(next.title) + '</span>' : '<span class="pl-pill-next">Last in playlist</span>');
  pill.setAttribute('aria-label', mode + ' ' + (pl.pos + 1) + ' of ' + pl.order.length + (next ? ', up next ' + next.title : '') + '. Open playlist queue');
  if (state.movie) {
    ui.chaptersHead.textContent = 'Playlist';
    ui.listBtnLabel.textContent = 'Playlist';
    ui.listBtn.setAttribute('aria-label', 'Playlist');
    ui.chapters.setAttribute('aria-label', 'Playlist queue');
  }
  if (ui.playlistTools) {
    ui.playlistTools.hidden = false;
    ui.plShuffleBtn.textContent = pl.shuffle ? '🔀 Shuffle: On' : '🔀 Shuffle: Off';
    ui.plShuffleBtn.setAttribute('aria-pressed', String(pl.shuffle));
    ui.plToolsSub.textContent = 'Shorts & Originals · ' + pl.order.length + ' titles · ' + (ads.enabled ? 'ad breaks between titles' : 'ads off');
  }
}

function renderPlaylistQueue() {
  ui.list.innerHTML = '';
  pl.order.forEach((id, k) => {
    const m = byId(id);
    if (!m) return;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.pos = k; b.dataset.movie = id;
    b.className = 'pl-item' + (k === pl.pos ? ' active' : '') + (k < pl.pos ? ' played' : '');
    const tag = k === pl.pos ? 'Now playing' : (k === pl.pos + 1 ? 'Up next' : (RIZZTV_ORIGINALS.includes(id) || rowTags(m).some(t => t.includes('originals')) ? 'RizzTV Original' : 'RizzTV Short'));
    b.innerHTML = '<span class="n">' + (k + 1) + '</span><span class="t"><span class="pl-name"></span><span class="pl-tag">' + esc(tag) + '</span></span><span class="d">' + fmt(m.duration) + '</span>';
    b.querySelector('.pl-name').textContent = m.title;
    b.addEventListener('click', () => { jumpPlaylist(k); closeDrawer(); });
    li.appendChild(b); ui.list.appendChild(li);
  });
  syncPlaylistUi();
  const active = ui.list.querySelector('button.active');
  if (active && ui.chapters.classList.contains('open')) active.scrollIntoView({ block: 'nearest' });
}

async function switchPlaylistTitle(pos, { play = true } = {}) {
  pos = Math.max(0, Math.min(pl.order.length - 1, pos));
  const m = byId(pl.order[pos]);
  if (!m) return;
  pl.pos = pos;
  await openTheater(m, 0, { play });
  renderList();
  syncPlaylistUi();
  history.replaceState(null, '', playlistHash());
}

async function startPlaylist({ shuffle: sh = false, play = true } = {}) {
  const pool = playlistPool();
  if (!pool.length) return;
  if (ads.active) endAdBreak({ skipped: true, resume: false });
  pl.active = true;
  pl.shuffle = !!sh;
  const ids = pool.map(m => m.id);
  pl.order = sh ? shuffle(ids) : ids;
  pl.pos = 0;
  if (location.hash !== playlistHash()) history.pushState(null, '', playlistHash());
  await switchPlaylistTitle(0, { play });
}

// Between two playlist titles: a random voiced commercial if ads are on, otherwise straight to the next title.
async function advancePlaylist() {
  if (!pl.active || ads.active) return;
  const next = pl.pos + 1;
  if (next >= pl.order.length) { showUpNext(); return; }
  await loadAdManifest();
  if (ads.enabled && (ads.manifest.ads || []).length) await startAdBreak({ playlistTarget: next });
  else await switchPlaylistTitle(next, { play: true });
}

async function jumpPlaylist(pos) {
  if (!pl.active) return;
  if (ads.active) await endAdBreak({ skipped: true, resume: false });
  await switchPlaylistTitle(pos, { play: true });
}

function setPlaylistShuffle(on) {
  if (!pl.active || pl.shuffle === !!on) return;
  const current = pl.order[pl.pos];
  pl.shuffle = !!on;
  if (pl.shuffle) {
    pl.order = [current, ...shuffle(pl.order.filter(id => id !== current))];
    pl.pos = 0;
  } else {
    const base = playlistPool().map(m => m.id);
    if (!base.includes(current)) base.unshift(current);
    pl.order = base;
    pl.pos = base.indexOf(current);
  }
  history.replaceState(null, '', playlistHash());
  renderList();
  syncPlaylistUi();
  renderMarks();
}

function exitPlaylist({ silent = false } = {}) {
  if (!pl.active) return;
  pl.active = false;
  syncPlaylistUi();
  if (state.movie) {
    applyMovieChrome();
    renderList();
    renderMarks();
    if (!silent && document.body.dataset.view === 'theater') {
      const ch = state.chapters[state.index];
      history.replaceState(null, '', '#' + state.movie.id + (ch ? '/' + ch.id : ''));
    }
  }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('button[data-playlist]');
  if (!b) return;
  e.preventDefault();
  startPlaylist({ shuffle: b.dataset.playlist === 'shuffle', play: true });
});
if (ui.playlistPill) ui.playlistPill.addEventListener('click', () => {
  ui.chapters.classList.add('open'); ui.listBtn.setAttribute('aria-expanded', 'true');
  renderList(); showChrome();
});
if (ui.plShuffleBtn) ui.plShuffleBtn.addEventListener('click', () => setPlaylistShuffle(!pl.shuffle));
if (ui.plExitBtn) ui.plExitBtn.addEventListener('click', () => { exitPlaylist(); closeDrawer(); });

// ======================= RizzTV promo bumpers (PRs #82/#83) =======================
// A shuffled, no-repeat station ident plays (1) before a show starts, (2) right before a mid-roll or
// playlist commercial, and (3) right after that commercial ends or is skipped. The commercials reel
// (#rizztv-commercials) gets a single opener bumper and no bumpers between its ads; the bumpers reel
// itself never plays bumpers around itself.
const bumperAudio = new Audio();
bumperAudio.preload = 'auto';
bumperAudio.id = 'bumperAudio';
document.body.appendChild(bumperAudio);
const bumpers = { manifest: null, deck: [], last: null, active: false, entry: null, meta: null, finish: null, seq: 0, log: [], suppressPreRoll: false, prerollToken: 0 };
const BUMPER_KEY = 'rizztv.bumperdeck.v1';
const BUMPER_REEL = 'rizztv-bumpers';
async function loadBumperManifest() {
  if (bumpers.manifest) return bumpers.manifest;
  try { bumpers.manifest = await fetch('bumpers/manifest.json').then(r => { if (!r.ok) throw new Error('bumpers manifest HTTP ' + r.status); return r.json(); }); }
  catch (e) { console.warn('bumpers unavailable', e); bumpers.manifest = { bumpers: [] }; }
  return bumpers.manifest;
}
function nextBumperId() {
  const ids = (bumpers.manifest?.bumpers || []).map(b => b.id);
  if (!ids.length) return null;
  if (!bumpers.deck.length) {
    try { const saved = JSON.parse(localStorage.getItem(BUMPER_KEY) || 'null'); if (saved && Array.isArray(saved.deck)) { bumpers.deck = saved.deck.filter(id => ids.includes(id)); bumpers.last = saved.last || null; } } catch {}
  }
  if (!bumpers.deck.length) {
    bumpers.deck = shuffle(ids);
    if (bumpers.deck.length > 1 && bumpers.deck[0] === bumpers.last) bumpers.deck.push(bumpers.deck.shift());
  }
  const id = bumpers.deck.shift();
  bumpers.last = id;
  try { localStorage.setItem(BUMPER_KEY, JSON.stringify({ deck: bumpers.deck, last: bumpers.last })); } catch {}
  return id;
}
function noteBumper(trigger, id, how) {
  bumpers.log.push({ trigger, id, how, at: Math.round(performance.now()) });
  if (bumpers.log.length > 60) bumpers.log.shift();
  try { window.__rizztvBumpers = { log: bumpers.log, active: bumpers.active, deck: bumpers.deck.slice() }; } catch {}
}
// Plays one bumper and resolves when it ends ('ended'), is skipped ('skipped'), or cannot play ('error').
async function playBumper(trigger) {
  await loadBumperManifest();
  if (bumpers.active) return 'busy';
  const id = nextBumperId();
  const meta = (bumpers.manifest.bumpers || []).find(b => b.id === id);
  if (!meta) return 'none';
  let entry;
  try {
    const mod = await filmModule();
    await ensureAdFonts();
    entry = await mod.loadFilm(meta.filmId || meta.id);
  } catch (e) { console.warn('bumper load failed', id, e); noteBumper(trigger, id, 'error'); return 'error'; }
  const seq = ++bumpers.seq;
  bumpers.active = true; bumpers.entry = entry; bumpers.meta = meta;
  audio.pause(); adAudio.pause();
  ui.stageWrap.classList.add('bumper-mode');
  ui.overlay.classList.add('hidden');
  ui.bumperName.textContent = meta.title;
  ui.bumperPill.hidden = false; ui.bumperActions.hidden = false;
  bumperAudio.src = meta.audio;
  bumperAudio.muted = audio.muted; bumperAudio.volume = audio.volume;
  try { bumperAudio.currentTime = 0; } catch {}
  noteBumper(trigger, id, 'start');
  draw();
  updateBumperUi();
  const how = await new Promise(resolve => {
    let done = false;
    const finish = (why) => { if (done) return; done = true; cleanup(); resolve(why); };
    const onEnd = () => finish('ended');
    const onErr = () => finish('error');
    const guard = setTimeout(() => finish('timeout'), (meta.seconds + 6) * 1000);
    function cleanup() { clearTimeout(guard); bumperAudio.removeEventListener('ended', onEnd); bumperAudio.removeEventListener('error', onErr); bumpers.finish = null; }
    bumpers.finish = finish;
    bumperAudio.addEventListener('ended', onEnd);
    bumperAudio.addEventListener('error', onErr);
    bumperAudio.play().catch(() => { /* autoplay blocked: the Skip button or the guard ends the bumper */ });
  });
  if (seq !== bumpers.seq) return how;
  bumperAudio.pause();
  bumpers.active = false; bumpers.entry = null; bumpers.meta = null;
  ui.stageWrap.classList.remove('bumper-mode');
  ui.bumperPill.hidden = true; ui.bumperActions.hidden = true;
  noteBumper(trigger, id, how);
  const ch = state.chapters[state.index];
  if (ch) { ui.dur.textContent = fmt(ch.duration); ui.seek.max = String(ch.duration); }
  draw();
  updateTime();
  updateButtons();
  return how;
}
function skipBumper() { if (bumpers.active && bumpers.finish) bumpers.finish('skipped'); }
function cancelBumper() { bumpers.seq++; if (bumpers.active && bumpers.finish) bumpers.finish('cancelled'); }
function updateBumperUi() {
  if (!bumpers.active || !bumpers.meta) return;
  const d = Number.isFinite(bumperAudio.duration) && bumperAudio.duration > 0 ? bumperAudio.duration : bumpers.meta.seconds;
  const t = bumperAudio.currentTime || 0;
  ui.bumperCount.textContent = fmt(Math.ceil(Math.max(0, d - t)));
  ui.cur.textContent = fmt(t);
  ui.dur.textContent = fmt(d);
  const p = d ? Math.min(100, 100 * t / d) : 0;
  ui.seek.value = String(t); ui.seek.max = String(d);
  ui.played.style.width = p + '%'; ui.thumb.style.left = p + '%';
  const playing = !bumperAudio.paused && !bumperAudio.ended;
  ui.playBtn.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  ui.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}
function drawBumperFrame() {
  if (!bumpers.entry || !films.module) return;
  try { films.module.drawFilm(ctx, bumpers.entry, bumperAudio.currentTime || 0, state.cc === false ? { captions: false } : undefined); }
  catch (e) { console.error('drawFilm failed (bumper)', e); state.drawError = String(e); }
}
function toggleBumperPlay() {
  if (bumperAudio.paused || bumperAudio.ended) bumperAudio.play().catch(() => {});
  else bumperAudio.pause();
  updateButtons();
}
// Pre-roll: only when a title starts from its very beginning (not on resume, not mid-title).
function wantsPreRoll() {
  const m = state.movie;
  if (!m || m.id === BUMPER_REEL || state.started || state.index !== 0) return false;
  if ((audio.currentTime || 0) > 0.5) return false;
  if (bumpers.suppressPreRoll) { bumpers.suppressPreRoll = false; return false; }
  return (bumpers.manifest?.bumpers || []).length > 0;
}
ui.skipBumperBtn.addEventListener('click', (e) => { e.stopPropagation(); skipBumper(); });
canvas.addEventListener('click', (e) => { if (bumpers.active) { e.stopImmediatePropagation(); toggleBumperPlay(); } }, true);
const _drawForBumpers = draw;
draw = function () { if (bumpers.active) { drawBumperFrame(); return; } _drawForBumpers(); };
const _updateTimeForBumpers = updateTime;
updateTime = function () { if (bumpers.active) { updateBumperUi(); return; } _updateTimeForBumpers(); };
const _playAudioForBumpers = playAudio;
playAudio = async function () {
  if (bumpers.active) { toggleBumperPlay(); return; }
  if (bumpers.manifest === null) await loadBumperManifest();
  if (wantsPreRoll()) {
    state.started = true;
    ui.overlay.classList.add('hidden');
    await playBumper('pre-show');
    if (document.body.dataset.view !== 'theater') return;
  }
  return _playAudioForBumpers();
};
const _togglePlayForBumpers = togglePlay;
togglePlay = function () {
  if (bumpers.active) { toggleBumperPlay(); return; }
  return _togglePlayForBumpers();
};
