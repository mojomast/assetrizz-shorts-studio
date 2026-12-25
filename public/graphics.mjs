// Every graphic, playing over a real scene in any look.
import { cueCatalog, cueIcons, cueTextLimits, cueTypes, normalizeCues, sampleCue } from '/lib/graphics.mjs';
import { ART_DIRECTIONS } from './core/tv-art.mjs';
import { drawFrame } from './core/tv-frame.mjs';
import { createPlayer, demoEpisode, demoStation, iconCanvas, prefersStill, scenes, stillTime } from './graphics-preview.mjs';
import { laneNames } from './cue-editor.mjs';

const $ = id => document.getElementById(id);
const player = createPlayer({ fps: 15 }), query = new URLSearchParams(location.search);
const nice = text => text[0].toUpperCase() + text.slice(1).replace(/-/g, ' ');
let cue, episode, playing = !prefersStill(), started = performance.now(), frame = 0;

$('look').append(new Option('No look (house style)', 'default'), ...ART_DIRECTIONS.map(look => new Option(look.name, look.id)));
$('scene').append(...Object.entries(scenes).map(([id, name]) => new Option(name, id)));
if (query.get('look') && [...$('look').options].some(o => o.value === query.get('look'))) $('look').value = query.get('look');
const station = () => ({ ...demoStation, accent: $('accent').value });
const options = () => ({ look: $('look').value, location: $('scene').value, station: station() });

const hero = $('hero').getContext('2d');
function paint(now = performance.now()) {
  const t = playing ? ((now - started) / 1000) % (cue.duration + .8) : stillTime(cue);
  drawFrame(hero, episode, station(), Math.min(t, 59));
}
let last = 0;
function loop(now) {
  frame = 0;
  if (!playing || document.hidden) return;
  if (now - last > 30) { last = now; paint(now); }
  frame = requestAnimationFrame(loop);
}
const run = () => { if (playing && !frame) frame = requestAnimationFrame(loop); else if (!playing) paint(); };
document.addEventListener('visibilitychange', run);

function rebuild() {
  episode = demoEpisode({ look: $('look').value, location: $('scene').value, caption: $('caption').checked, cues: [cue], seconds: 60 });
  started = performance.now(); paint(); run();
}
function select(type, variant, scroll) {
  const { label, purpose, lane, minDuration, variants, copy } = cueCatalog[type], limits = cueTextLimits(type), chosen = variant ?? variants[0];
  cue = sampleCue(type, chosen);
  $('name').textContent = label; $('purpose').textContent = `${purpose}.`; $('lane').textContent = laneNames[lane]; $('least').textContent = `${minDuration} seconds`;
  $('styles').replaceChildren(...variants.map(v => { const b = document.createElement('button'); b.textContent = nice(v); b.setAttribute('aria-pressed', v === chosen); b.onclick = () => select(type, v); return b; }));
  for (const [id, key] of [['headline', 'title'], ['support', 'detail']]) { $(id).value = cue[key]; $(id).maxLength = limits[key]; $(id).parentNode.firstChild.textContent = `${copy[key]} `; }
  for (const card of document.querySelectorAll('.card')) card.setAttribute('aria-pressed', card.dataset.id === `${type}/${chosen}`);
  history.replaceState(null, '', `?${new URLSearchParams({ look: $('look').value, graphic: type, style: chosen })}`);
  rebuild();
  if (scroll) scrollTo({ top: 0, behavior: prefersStill() ? 'auto' : 'smooth' });
}
for (const [id, key] of [['headline', 'title'], ['support', 'detail']]) $(id).oninput = () => {
  try { [cue] = normalizeCues([{ ...cue, [key]: $(id).value }]); $('status').textContent = 'Ready'; rebuild(); } catch (error) { $('status').textContent = error.message.replace('Cue 1: ', ''); }
};

for (const lane of ['strap', 'side', 'corner', 'full', 'scoreboard']) {
  const section = document.createElement('section'), shelf = document.createElement('div'), title = document.createElement('h2');
  title.className = 'group'; title.textContent = laneNames[lane]; shelf.className = 'shelf'; section.append(title, shelf);
  for (const type of cueTypes.filter(t => cueCatalog[t].lane === lane)) for (const variant of cueCatalog[type].variants) {
    const card = document.createElement('button'), canvas = document.createElement('canvas'), foot = document.createElement('span'), small = document.createElement('small'), sample = sampleCue(type, variant);
    Object.assign(canvas, { width: 480, height: 270 }); canvas.setAttribute('aria-hidden', 'true');
    card.className = 'card'; card.dataset.id = `${type}/${variant}`; card.dataset.search = `${cueCatalog[type].label} ${type} ${variant} ${cueCatalog[type].purpose}`.toLowerCase();
    small.textContent = nice(variant); foot.append(cueCatalog[type].label, small); card.append(canvas, foot);
    card.onclick = () => select(type, variant, true);
    player.add(canvas, () => sample, { options: () => ({ ...options(), close: true }) }); shelf.append(card);
  }
  $('gallery').append(section);
}
$('icons').append(...cueIcons.map(id => { const li = document.createElement('li'); li.append(iconCanvas(id, 34), id); return li; }));

for (const id of ['look', 'scene', 'accent']) $(id).onchange = () => { player.refresh(); select(cue.type, cue.variant); };
$('caption').onchange = rebuild;
$('find').oninput = () => { const q = $('find').value.trim().toLowerCase(); for (const section of $('gallery').children) { for (const card of section.querySelectorAll('.card')) card.hidden = !card.dataset.search.includes(q); section.hidden = !section.querySelector('.card:not([hidden])'); } };
$('motion').onclick = () => { playing = player.playing = !playing; started = performance.now(); $('motion').textContent = playing ? 'Pause all' : 'Play all'; run(); };
$('motion').textContent = playing ? 'Pause all' : 'Play all';
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(cue, null, 2)); $('status').textContent = 'Cue JSON copied'; } catch { $('status').textContent = 'The browser blocked copying'; } };

const wanted = Object.hasOwn(cueCatalog, query.get('graphic') ?? '') ? query.get('graphic') : 'title-card';
select(wanted, cueCatalog[wanted].variants.includes(query.get('style')) ? query.get('style') : undefined);
$('status').textContent = 'Ready';
