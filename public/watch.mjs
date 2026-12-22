import { schedule } from '/lib/schedule.mjs';
import { syncAudio, syncSoundCues } from '/core/tv-audio.mjs';
import { updateGuide } from '/guide.mjs';
let audible=false;
document.getElementById('audioToggle').onclick=event=>{
  audible=!audible;
  event.currentTarget.setAttribute('aria-pressed',String(audible));
  event.currentTarget.textContent=audible?'Sound on':'Sound off';
  render(Date.now());
};

const $ = id => document.getElementById(id);
// Audience branch indicators. Kept in this module so the viewer page's markup and
// stylesheet stay untouched; both elements are non-interactive and never take focus.
const branchStyle = document.createElement('style');
branchStyle.textContent = `
  .branchTag { text-transform: uppercase; font-size: 11px; letter-spacing: 1.2px; font-weight: 800; color: #101115; background: var(--accent); border-radius: 6px; padding: 4px 8px; flex: none }
  #branchOverlay { position: absolute; left: 12px; top: 12px; display: flex; align-items: center; gap: 8px; max-width: calc(100% - 96px); padding: 7px 12px; border-radius: 999px; background: #080910c9; color: #f7f7fb; font-size: clamp(11px, 1.1vw, 14px); font-weight: 700; pointer-events: none; z-index: 2 }
  #branchOverlay b { color: var(--accent); text-transform: uppercase; letter-spacing: 1px; font-size: .82em; flex: none }
  #branchOverlay span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
`;
document.head.append(branchStyle);
const branchTag = element('span', 'branchTag', 'Audience branch');
branchTag.hidden = true;
$('live').after(branchTag);
const branchOverlay = element('div', '', '');
branchOverlay.id = 'branchOverlay';
branchOverlay.hidden = true;
branchOverlay.append(element('b', '', 'Audience branch'), element('span', '', ''));
$('screen').insertBefore(branchOverlay, $('standby'));
const canvas = document.querySelector('#screen canvas');
const ctx = canvas.getContext('2d',{alpha:false});
// Match the backing buffer to the screen instead of compositing a full HD
// surface for even the smallest monitor. Keep the program clock independent.
let lowPower=false;
function fitScreen(){
  const width=Math.max(320,Math.min(lowPower?640:1280,Math.ceil(canvas.clientWidth*devicePixelRatio/16)*16));
  if(canvas.width!==width){canvas.width=width;canvas.height=width*9/16;}
}
new ResizeObserver(fitScreen).observe(canvas);
fitScreen();
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let drawFrame;
import('/core/tv-frame.mjs').then(renderer => { drawFrame = renderer.drawFrame; })
  .catch(() => { /* Keep playing the timed dialogue without animation. */ });

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function element(tag, className, value = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`rizztv.${key}`)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(`rizztv.${key}`, JSON.stringify(value)); }
  catch { /* Private browsing: keep the session selection in memory. */ }
}
const saved = read('favorites', []);
const favorites = new Set(Array.isArray(saved) ? saved : []);
let favoriteOnly = false;
let selected = read('station', null);
let channels = [], active, revision, previous;
let guideDue = 0, loaded = false;

function brand(container, badge, station) {
  const hex = /^#[0-9a-f]{6}$/i.test(station.accent) ? station.accent : '#cbfe61';
  container.style.setProperty('--accent', hex);
  const [r, g, b] = hex.slice(1).match(/../g).map(n => parseInt(n, 16) / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  badge.style.color = r * .2126 + g * .7152 + b * .0722 > .179 ? 'black' : 'white';
  text(badge, station.logo || String(station.number));
}

function channel(network, station) {
  const row = element('div', 'row');
  row.dataset.station = station.id;
  row.setAttribute('role', 'listitem');
  const tune = element('button', 'tune');
  tune.type = 'button';
  tune.dataset.station = station.id;
  tune.setAttribute('aria-label', `Watch channel ${station.number} ${station.name} live`);
  const logo = element('span', 'badge');
  brand(row, logo, station);
  const listing = element('span', 'listing');
  const now = element('span', 'now'), next = element('small', 'next');
  listing.append(element('strong', '', `${station.number} · ${station.name}`), now, next);
  tune.append(logo, listing);
  tune.onclick = () => select(station.id);
  const star = element('button', 'star');
  star.setAttribute('aria-label', `Favorite ${station.name}`);
  star.onclick = () => {
    if (favorites.has(station.id)) favorites.delete(station.id);
    else favorites.add(station.id);
    save('favorites', [...favorites]);
    guide();
    if (row.hidden) $('filter').focus();
  };
  row.append(tune, star);
  return { station, at: schedule(network, station), row, tune, now, next, star };
}

function guide(ms = Date.now()) {
  const query = $('search').value.trim().toLowerCase();
  let matches = 0;
  for (const ch of channels) {
    const { station, at, row, now, next, star, tune } = ch;
    const current = at(ms);
    const following = at(current?.end ?? station.start);
    text(now, current?.episode.title ?? 'Off air');
    text(next, following ? `Next · ${following.episode.title}` : 'No upcoming shows');
    tune.setAttribute('aria-label', `Watch channel ${station.number} ${station.name} live: ${current?.episode.title ?? 'Off air'}`);
    const favorite = favorites.has(station.id);
    text(star, favorite ? '★' : '☆');
    star.setAttribute('aria-pressed', String(favorite));
    tune.setAttribute('aria-current', String(active === ch));
    const titles = [station.number, station.name, station.logo, current?.episode.title, following?.episode.title];
    row.hidden = (favoriteOnly && !favorite) || !titles.join(' ').toLowerCase().includes(query);
    if (!row.hidden) matches++;
  }
  text($('empty'), matches || !loaded ? '' : !channels.length ? 'No channels on this network.' :
    favoriteOnly && !query ? 'Star a channel to see it here.' : 'No matching channels.');
  guideDue = ms + 500;
}
$('search').oninput = () => guide();
$('filter').onclick = () => {
  favoriteOnly = !favoriteOnly;
  $('filter').setAttribute('aria-pressed', String(favoriteOnly));
  guide();
};

function select(id) {
  const ms = Date.now();
  active = channels.find(ch => ch.station.id === id) || channels.find(ch => ch.at(ms)) || channels[0];
  $('info').hidden = !active;
  if (active) {
    const { station } = active;
    selected = station.id;
    save('station', selected);
    brand($('info'), $('logo'), station);
    text($('station'), `${station.number} · ${station.name}`);
  }
  guide(ms);
  render(ms);
}
function step(delta) {
  if (channels.length) select(channels[(channels.indexOf(active) + delta + channels.length) % channels.length].station.id);
}
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);

function render(ms) {
  if (ms >= guideDue || ms < guideDue - 500) guide(ms);
  text($('clock'), clock.format(ms));
  if (!loaded) return;
  const station = active?.station;
  const slot = active?.at(ms);
  const episode = slot?.episode;
  if (!previous || previous.station !== station || previous.start !== slot?.start || previous.episode !== episode) {
    const next = active?.at(slot?.end ?? station.start);
    previous = { station, start: slot?.start, episode };
    $('standby').hidden = Boolean(slot);
    $('live').hidden = $('progress').hidden = !slot;
    $('upcoming').hidden = !next;
    text($('standby'), !station ? 'No channels available' : next ? `Starts at ${clock.format(next.start)}` : 'Off air');
    text($('title'), episode?.title ?? 'Off air');
    text($('times'), slot ? `${clock.format(slot.start)} – ${clock.format(slot.end)}` : '');
    text($('following'), next?.episode.title ?? '');
    text($('remaining'), '');
    text($('dialogue'), '');
    $('dialogue').classList.add('sr');
    const branch = slot?.branch;
    branchTag.hidden = !branch;
    branchOverlay.hidden = !branch;
    if (branch) text(branchOverlay.querySelector('span'), branch.label ? `${branch.label} · ${episode.title}` : episode.title);
    guide(ms);
    window.dispatchEvent(new CustomEvent('tune', { detail: { station, episode } }));
  }
  if (!slot) { syncAudio(null,0,false); syncSoundCues(null,0,false); return; }
  const elapsed = (ms - slot.start) / 1000;
  syncAudio(episode,elapsed,audible);
  syncSoundCues(episode,elapsed,audible,{station});
  $('progress').value = (ms - slot.start) / (slot.end - slot.start);
  text($('remaining'), `${Math.ceil((slot.end - ms) / 1000)}s left`);
  let end = 0;
  const line = episode.lines.find(line => (end += line.duration) > elapsed) ?? episode.lines.at(-1);
  const speaker=episode.cast[line.speaker];
  text($('dialogue'),line.silent?'':speaker?`${speaker}: ${line.text}`:line.text);
  let animated = false;
  if (ctx && drawFrame && !ctx.isContextLost?.() && performance.now() >= (previous.retryAt ?? 0)) {
    ctx.save();
    try {
      drawFrame(ctx, episode, station, elapsed);
      animated = !ctx.isContextLost?.();
      previous.retryDelay = 0;
    } catch {
      // A transient failure needn't disable animation until the next show.
      previous.retryDelay = Math.min(8000, (previous.retryDelay || 500) * 2);
      previous.retryAt = performance.now() + previous.retryDelay;
    }
    finally { ctx.restore(); }
  }
  $('dialogue').classList.toggle('sr', animated);
  if (animated && canvas.hasAttribute('data-soak')) canvas.dispatchEvent(new Event('tvdraw'));
}

let refreshTimer = 0, refreshing = false, refreshSoon = false;
function scheduleRefresh(delay) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, delay);
}
async function refresh() {
  if (refreshing) { refreshSoon = true; return; }
  refreshing = true;
  try {
    const response = await fetch(loaded?`/api/tv?since=${revision}`:'/api/tv', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const network = await response.json();
    if (!loaded || network.revision !== revision) {
      channels = network.stations.filter(s => s.enabled).sort((a, b) => a.number - b.number).map(s => channel(network, s));
      $('channels').replaceChildren(...channels.map(ch => ch.row));
      revision = network.revision;
      loaded = true;
      select(selected);
      updateGuide(network,select);
    }
    text($('connection'), '');
  } catch {
    if (!loaded) text($('standby'), 'Waiting for the network…');
    text($('connection'), loaded ? 'Playing the last available schedule. Reconnecting…' : 'Unable to load channels. Retrying…');
  } finally {
    refreshing = false;
    scheduleRefresh(refreshSoon ? 50 : 1500);
    refreshSoon = false;
  }
}
// The audience panel polls independently. When it reports a branch that this
// snapshot does not know yet, refresh immediately instead of waiting for the next tick.
window.addEventListener('audience', event => {
  const branch = event.detail?.branch;
  if (!loaded || !branch || !active) return;
  if (active.at(Date.now())?.branch?.pollId === branch.pollId) return;
  if (refreshing) refreshSoon = true;
  else scheduleRefresh(50);
});

const screen = $('screen');
function fullscreenLabel() {
  const expanded = document.fullscreenElement || screen.classList.contains('expanded');
  $('expand').title = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  $('expand').setAttribute('aria-label', $('expand').title);
}
document.addEventListener('fullscreenchange', fullscreenLabel);
$('expand').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (!screen.classList.contains('expanded')) {
    try { await screen.requestFullscreen(); }
    catch { screen.classList.add('expanded'); }
  } else screen.classList.remove('expanded');
  fullscreenLabel();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    screen.classList.remove('expanded');
    fullscreenLabel();
  }
  if (event.target !== document.body && !screen.contains(event.target)) return;
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
});

let last = -Infinity, slowFrames=0, stableFrames=0;
function tick(time) {
  requestAnimationFrame(tick);
  const interval=reduced.matches?250:lowPower?65:40;
  if (time - last < interval) return;
  if(Number.isFinite(last) && !reduced.matches && !document.hidden){
    if(time-last>interval+50){slowFrames++;stableFrames=0;}
    else {stableFrames++;if(stableFrames>30)slowFrames=0;}
    if(!lowPower && slowFrames>=5){lowPower=true;stableFrames=0;fitScreen();}
    else if(lowPower && stableFrames>450){lowPower=false;stableFrames=0;fitScreen();}
  }
  last = time;
  render(Date.now());
}
function resume() {
  if (document.hidden) return;
  last = -Infinity;
  slowFrames = stableFrames = 0;
  if (previous) previous.retryAt = 0;
  render(Date.now());
}
canvas.addEventListener('contextrestored', resume);
document.addEventListener('visibilitychange', resume);
refresh();
requestAnimationFrame(tick);
