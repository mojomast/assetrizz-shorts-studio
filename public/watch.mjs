import { schedule } from '/lib/schedule.mjs';
import { syncAudio, syncSoundCues } from '/core/tv-audio.mjs';
import { updateGuide } from '/guide.mjs';

const $ = id => document.getElementById(id);
const screen = $('screen');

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

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 600px)');
function guideHint() {
  const hint = document.querySelector('#gridGuide .eg-hint');
  if (hint) text(hint, phone.matches ? 'Tap a channel to watch live or a program for details.' :
    'Choose a program for details. Use the arrow keys to move between shows and channels.');
}
phone.addEventListener('change', guideHint);
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

/* ------------------------------------------------------------------ sound */
let audible = false;
function setAudible(value) {
  audible = Boolean(value);
  const toggle = $('audioToggle');
  toggle.setAttribute('aria-pressed', String(audible));
  toggle.textContent = audible ? 'Sound on' : 'Sound off';
  toggle.title = audible ? 'Mute sound (M)' : 'Unmute sound (M)';
  render(Date.now());
}
$('audioToggle').onclick = () => setAudible(!audible);

/* --------------------------------------------------------- audience branch */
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
screen.insertBefore(branchOverlay, $('standby'));

/* ---------------------------------------------------------------- renderer */
const canvas = document.querySelector('#screen canvas');
const ctx = canvas.getContext('2d', { alpha: false });
// Match the backing buffer to the screen instead of compositing a full HD
// surface for even the smallest monitor. Keep the program clock independent.
let lowPower = false;
function fitScreen() {
  const width = Math.max(320, Math.min(lowPower ? 640 : 1280, Math.ceil(canvas.clientWidth * devicePixelRatio / 16) * 16));
  if (canvas.width !== width) { canvas.width = width; canvas.height = width * 9 / 16; }
}
new ResizeObserver(fitScreen).observe(canvas);
fitScreen();
let drawFrame;
import('/core/tv-frame.mjs').then(renderer => { drawFrame = renderer.drawFrame; })
  .catch(() => { /* Keep playing the timed dialogue without animation. */ });

/* ------------------------------------------------------------- playout data */
const saved = read('favorites', []);
const favorites = new Set(Array.isArray(saved) ? saved : []);
let favoriteOnly = false;
// Deep link from Publish/Network/Guide can select a station explicitly.
const queryParams = new URLSearchParams(location.search);
const queryStation = queryParams.get('stationId');
let selected = queryStation || read('station', null);
let channels = [], active, revision, previous;
let guideDue = 0, loaded = false;

const kindNames = { news: 'News', talk: 'Talk show', comedy: 'Comedy', game: 'Game show', documentary: 'Documentary' };
function kindLabel(kind) {
  if (typeof kind !== 'string' || !kind) return '';
  return kindNames[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1);
}

function brand(container, badge, station) {
  const hex = /^#[0-9a-f]{6}$/i.test(station.accent) ? station.accent : '#cbfe61';
  container.style.setProperty('--accent', hex);
  const [r, g, b] = hex.slice(1).match(/../g).map(n => parseInt(n, 16) / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  badge.style.color = r * .2126 + g * .7152 + b * .0722 > .179 ? 'black' : 'white';
  text(badge, station.logo || String(station.number));
}

// The next slot that actually airs at or after a boundary. For normal loops this
// is simply at(boundary); the scan also skips off-air gaps in weekly schedules.
function nextAfter(ch, from, ms = Date.now()) {
  let probe = Math.max(from, ms);
  for (let i = 0; i < 64; i++) {
    const slot = ch.at(probe);
    if (slot && slot.end > probe && slot.end > ms) return slot;
    const boundary = ch.at.nextBoundary?.(probe);
    if (!Number.isFinite(boundary) || boundary <= probe) break;
    probe = boundary;
  }
  const fallback = ch.at(ch.station.start);
  return fallback && fallback.end > ms && fallback.start > ms ? fallback : null;
}

function setScreenState(state, title = '', detail = '') {
  $('player').dataset.state = state;
  screen.dataset.state = state;
  const overlay = $('standby');
  overlay.hidden = state === 'live';
  if (state !== 'live') {
    overlay.dataset.state = state;
    text($('standbyTitle'), title);
    text($('standbyDetail'), detail);
  }
}

function setProgramMeta(episode) {
  const meta = $('programMeta');
  if (!episode) { meta.replaceChildren(); return; }
  const parts = [];
  const kind = kindLabel(episode.kind);
  if (kind) parts.push(element('span', 'kind-chip', kind));
  const cast = Array.isArray(episode.cast) ? episode.cast.filter(name => typeof name === 'string' && name.trim()) : [];
  if (cast.length) parts.push(element('span', 'cast', cast.join(' · ')));
  meta.replaceChildren(...parts);
}

function setFollowing(next) {
  text($('following'), next?.episode.title ?? '');
  const parts = [];
  const kind = kindLabel(next?.episode.kind);
  if (kind) parts.push(kind);
  if (next) parts.push(`Starts ${clock.format(next.start)}`);
  text($('followingMeta'), parts.join(' · '));
}

/* ------------------------------------------------------------ channel guide */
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
  star.type = 'button';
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
    const following = nextAfter(ch, current?.end ?? station.start, ms);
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

/* ----------------------------------------------------------- tuning/playout */
function select(id) {
  const ms = Date.now();
  active = channels.find(ch => ch.station.id === id) || channels.find(ch => ch.at(ms)) || channels[0];
  $('info').hidden = !active;
  if (active) {
    const { station } = active;
    selected = station.id;
    save('station', selected);
    // Keep station selection deep-linkable without reloading the viewer.
    try {
      if (location.search) {
        const url = new URL(location.href);
        if (url.searchParams.get('stationId') !== station.id) { url.searchParams.set('stationId', station.id); history.replaceState(null, '', url); }
      }
    } catch { /* URL update is optional for restricted viewers */ }
    brand($('info'), $('logo'), station);
    text($('station'), `${station.number} · ${station.name}`);
    document.title = `${station.name} · RizzTV Live`;
  } else {
    text($('station'), '');
    document.title = 'RizzTV · Live TV';
  }
  guide(ms);
  render(ms);
}
function step(delta) {
  if (channels.length) select(channels[(channels.indexOf(active) + delta + channels.length) % channels.length].station.id);
}
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);

function syncPlaybackState(ms) {
  if (!loaded) return;
  const station = active?.station;
  if (!station) {
    setScreenState('empty', 'No channels available', 'There are no live channels on this network yet.');
    return;
  }
  const slot = active.at(ms);
  if (slot) { setScreenState('live'); return; }
  const next = nextAfter(active, ms, ms);
  if (next) {
    setScreenState('offair', `Starts at ${clock.format(next.start)}`,
      `${station.number} · ${station.name} · Up next: ${next.episode.title}`);
  } else {
    setScreenState('offair', 'Off air', `${station.number} · ${station.name} has no programs scheduled right now.`);
  }
}

function render(ms) {
  if (ms >= guideDue || ms < guideDue - 500) guide(ms);
  text($('clock'), clock.format(ms));
  if (!loaded) return;
  const station = active?.station;
  const slot = active?.at(ms);
  const episode = slot?.episode;
  const cutId = slot?.cutId;
  if (!previous || previous.station !== station || previous.start !== slot?.start || previous.end !== slot?.end ||
      previous.episode !== episode || previous.cutId !== cutId) {
    if (previous && previous.cutId !== cutId) {
      syncAudio(null, 0, false);
      syncSoundCues(null, 0, false);
    }
    const next = active ? nextAfter(active, slot?.end ?? station.start, ms) : null;
    previous = { station, start: slot?.start, end: slot?.end, episode, cutId };
    $('live').hidden = $('progress').hidden = !slot;
    $('upcoming').hidden = !next;
    text($('title'), episode?.title ?? (station ? 'Off air' : ''));
    text($('times'), slot ? `${clock.format(slot.start)} – ${clock.format(slot.end)}` : '');
    setProgramMeta(episode);
    setFollowing(next);
    text($('remaining'), '');
    text($('dialogue'), '');
    $('dialogue').classList.add('sr');
    syncPlaybackState(ms);
    const branch = slot?.branch;
    branchTag.hidden = !branch;
    branchOverlay.hidden = !branch;
    if (branch) text(branchOverlay.querySelector('span'), branch.label ? `${branch.label} · ${episode.title}` : episode.title);
    guide(ms);
    window.dispatchEvent(new CustomEvent('tune', { detail: { station, episode, cutId } }));
  }
  if (!slot) { syncAudio(null, 0, false); syncSoundCues(null, 0, false); return; }
  const elapsed = (ms - slot.start) / 1000;
  syncAudio(episode, elapsed, audible);
  syncSoundCues(episode, elapsed, audible, { station });
  $('progress').value = Math.min(1, Math.max(0, (ms - slot.start) / (slot.end - slot.start)));
  text($('remaining'), `${Math.max(0, Math.ceil((slot.end - ms) / 1000))}s left`);
  let end = 0;
  const line = episode.lines.find(line => (end += line.duration) > elapsed) ?? episode.lines.at(-1);
  const speaker = episode.cast[line.speaker];
  text($('dialogue'), line.silent ? '' : speaker ? `${speaker}: ${line.text}` : line.text);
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

/* ------------------------------------------------- schedule fetch / statuses */
let refreshTimer = 0, refreshing = false, refreshSoon = false, refreshAbort = null, refreshRun = 0, failures = 0, statusTimer = 0;

function scheduleRefresh(delay) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => refresh(), delay);
}
function setConnection(message, tone = '') {
  clearTimeout(statusTimer);
  const node = $('connection');
  text(node, message);
  node.dataset.tone = tone;
  $('retry').hidden = tone !== 'error';
}
function flashConnection(message) {
  setConnection(message, 'ok');
  statusTimer = setTimeout(() => { if (!failures) setConnection('', ''); }, 3000);
}
function setRetrying(busy) {
  const retry = $('retry');
  retry.disabled = busy;
  text(retry, busy ? 'Retrying…' : 'Retry now');
}
function showLoadError() {
  $('info').hidden = true;
  setScreenState('error', 'Channel lineup unavailable', 'RizzTV could not be reached. Check your connection, then try again.');
  setConnection('Unable to load channels. Retrying automatically…', 'error');
}

async function refresh(immediate = false) {
  if (refreshing) {
    if (!immediate) { refreshSoon = true; return; }
    refreshAbort?.abort();
    clearTimeout(refreshTimer);
  }
  const run = ++refreshRun;
  refreshing = true;
  const abort = refreshAbort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 8000);
  const hadFailures = failures > 0;
  if (immediate) {
    setRetrying(true);
    if (!loaded) setScreenState('loading', 'Reconnecting to RizzTV…', 'Trying to reach the live schedule again.');
  }
  try {
    const url = loaded ? `/api/tv?playout=1&since=${revision}` : '/api/tv?playout=1';
    const response = await fetch(url, { cache: 'no-store', signal: abort.signal });
    if (!response.ok) throw new Error(`Schedule request failed (${response.status})`);
    const network = await response.json();
    if (run !== refreshRun) return;
    if (!network || typeof network !== 'object') throw new Error('Unexpected schedule response');
    if (!loaded || network.revision !== revision) {
      if (!Array.isArray(network.stations) || !Array.isArray(network.episodes)) throw new Error('Unexpected schedule response');
      channels = network.stations.filter(s => s.enabled)
        .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }) || String(a.name).localeCompare(String(b.name)))
        .map(s => channel(network, s));
      $('channels').replaceChildren(...channels.map(ch => ch.row));
      revision = network.revision;
      loaded = true;
      failures = 0;
      select(selected);
      updateGuide(network, select, active?.station.id);
      guideHint();
    }
    failures = 0;
    if (hadFailures || immediate) flashConnection('Reconnected. Schedule is up to date.');
    else setConnection('', '');
  } catch {
    if (run !== refreshRun) return;
    failures++;
    if (!loaded) showLoadError();
    else setConnection('Connection lost. Showing the last available schedule. Reconnecting…', 'error');
  } finally {
    clearTimeout(timeout);
    if (run === refreshRun) {
      refreshing = false;
      refreshAbort = null;
      setRetrying(false);
      scheduleRefresh(refreshSoon ? 50 : failures ? Math.min(8000, 1500 * 2 ** Math.min(failures - 1, 3)) : 1500);
      refreshSoon = false;
    }
  }
}
$('retry').onclick = () => refresh(true);

// The audience panel polls independently. When it reports a branch that this
// snapshot does not know yet, refresh immediately instead of waiting for the next tick.
window.addEventListener('audience', event => {
  const branch = event.detail?.branch;
  if (!loaded || !branch || !active) return;
  if (active.at(Date.now())?.branch?.pollId === branch.pollId) return;
  if (refreshing) refreshSoon = true;
  else scheduleRefresh(50);
});

/* -------------------------------------------- fullscreen, help and shortcuts */
function fullscreenLabel() {
  const expanded = document.fullscreenElement || screen.classList.contains('expanded');
  $('expand').title = expanded ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)';
  $('expand').setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
}
document.addEventListener('fullscreenchange', fullscreenLabel);
async function toggleFullscreen() {
  if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch { /* Already leaving. */ } }
  else if (!screen.classList.contains('expanded')) {
    try { await screen.requestFullscreen(); }
    catch { screen.classList.add('expanded'); }
  } else screen.classList.remove('expanded');
  fullscreenLabel();
}
$('expand').onclick = toggleFullscreen;

const helpDialog = $('helpDialog');
function openHelp() {
  if (!helpDialog || helpDialog.open) return;
  if (typeof helpDialog.showModal === 'function') helpDialog.showModal();
  else helpDialog.setAttribute('open', '');
}
function closeHelp() {
  if (!helpDialog?.open) return;
  if (typeof helpDialog.close === 'function') helpDialog.close();
  else helpDialog.removeAttribute('open');
}
$('helpButton').onclick = openHelp;
$('helpClose').onclick = closeHelp;
$('helpDone').onclick = closeHelp;
helpDialog?.addEventListener('click', event => {
  if (event.target !== helpDialog) return;
  const box = helpDialog.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) closeHelp();
});

function toggleGuide() {
  const details = document.querySelector('#gridGuide details');
  const summary = details?.querySelector('summary');
  if (!details || !summary) return;
  if (details.open) {
    const hadFocus = details.contains(document.activeElement);
    summary.click();
    if (hadFocus) summary.focus();
  } else {
    summary.click();
    requestAnimationFrame(() => details.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' }));
  }
}

function isTyping(target) {
  if (!(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  const field = target.closest('input, textarea, select');
  if (!field) return false;
  if (field instanceof HTMLInputElement) {
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image'].includes(field.type);
  }
  return true;
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (screen.classList.contains('expanded')) { screen.classList.remove('expanded'); fullscreenLabel(); }
    return;
  }
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.key === '?' && helpDialog?.open) { event.preventDefault(); closeHelp(); return; }
  // Native modal dialogs (shortcut list and program details) keep their own keys.
  if (document.querySelector('dialog[open]')) return;
  if (isTyping(event.target)) return;
  const target = event.target instanceof Element ? event.target : document.body;
  const key = event.key;
  if (key === '?') { event.preventDefault(); openHelp(); return; }
  if (key === 'g' || key === 'G') { event.preventDefault(); toggleGuide(); return; }
  if (key === 'm' || key === 'M') { event.preventDefault(); setAudible(!audible); return; }
  if (key === 'f' || key === 'F') { event.preventDefault(); toggleFullscreen(); return; }
  // Channel keys work anywhere except the guide rail, timeline and audience panel.
  if (target.closest('aside, #gridGuide, dialog, #audience')) return;
  if (key === 'ArrowLeft' || key === 'PageUp') { event.preventDefault(); step(-1); }
  else if (key === 'ArrowRight' || key === 'PageDown') { event.preventDefault(); step(1); }
});

/* --------------------------------------------------------------- frame loop */
let last = -Infinity, slowFrames = 0, stableFrames = 0;
function tick(time) {
  requestAnimationFrame(tick);
  const interval = reduced.matches ? 250 : lowPower ? 65 : 40;
  if (time - last < interval) return;
  if (Number.isFinite(last) && !reduced.matches && !document.hidden) {
    if (time - last > interval + 50) { slowFrames++; stableFrames = 0; }
    else { stableFrames++; if (stableFrames > 30) slowFrames = 0; }
    if (!lowPower && slowFrames >= 5) { lowPower = true; stableFrames = 0; fitScreen(); }
    else if (lowPower && stableFrames > 450) { lowPower = false; stableFrames = 0; fitScreen(); }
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
// Optional ?guide=1 (used by Publish "Open program guide") opens the full schedule once it is available.
if (queryParams.get('guide') === '1') {
  (async () => {
    for (let i = 0; i < 50; i++) {
      const details = document.querySelector('#gridGuide details');
      if (details) { if (!details.open) toggleGuide(); break; }
      await new Promise(resolve => setTimeout(resolve, 120));
    }
  })();
}
requestAnimationFrame(tick);
