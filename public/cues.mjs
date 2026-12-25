import { cueCatalog, cueMetrics, cueTextLimits, cueTypes, normalizeCues } from '../lib/graphics.mjs';
import { resolveArtDirection } from './core/tv-art.mjs';
import { mountCueFields, pickCue } from './cue-editor.mjs';
import { stillTime } from './graphics-preview.mjs';
import { activeCues, cueReadout } from './core/tv-cues.mjs';
import { drawFrame } from './core/tv-frame.mjs';

// Scoreboard keeps its own field names; everything else comes from the catalogue.
const nameOf = type => cueCatalog[type]?.label ?? type;

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

async function request(body) {
  const response = await fetch('/api/tv', body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Network unavailable');
  return data;
}

function mount(root) {
  root.innerHTML = `<style>
    #cues :is(fieldset, label, select, input, .desk > *) {min-width:0}
    #cues fieldset {border:0;padding:0;margin:0}
    #cues .desk {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:22px;margin-top:18px}
    #cues canvas {display:block;width:100%;border-radius:8px;background:#080f20}
    #cues .pair {display:grid;grid-template-columns:1fr 1fr;gap:12px}
    #cues label {margin-bottom:10px}
    #cues button[type=submit] {background:#aaf4dd;color:#0e2420;font-weight:bold}
    #cues button:disabled {opacity:.55;cursor:default}
    #cues [hidden] {display:none}
    #cues [data-clock] {font-variant-numeric:tabular-nums}
    #cues p {overflow-wrap:anywhere}
  </style>
  <h1>Graphics cues</h1>
  <p>Take saves this graphic to the draft. Publish a new cut to update programming. Preview station controls branding only.</p>
  <form><fieldset disabled>
    <div class="pair"><label>Episode<select name="program"></select></label>
      <label>Preview station<select name="station"></select></label></div>
    <div class="desk"><div>
      <canvas width="1280" height="720" role="img" aria-label="Episode preview" aria-describedby="cue-caption"></canvas>
      <label>Preview position in seconds<input name="seek" type="range" min="0" step="0.001" value="0"></label>
      <div class="controls"><button type="button" name="play">Play preview</button>
        <button type="button" name="mark">Set start here</button><span data-clock></span></div>
      <p id="cue-caption"></p>
      <small>Graphics share five places: the strip above captions, the score slot, a side panel, a corner card and full screen. The last active cue in each place wins.</small>
    </div><div>
      <label>Cue list<select name="saved"></select></label>
      <label>Template<select name="kind"></select></label>
      <div class="controls"><button type="button" name="browse">Browse graphics</button><a href="/graphics.html">Open the gallery</a></div>
      <div class="pair"><label>Start (s)<input name="start" required type="number" min="0" step="any"></label>
        <label>Duration (s)<input name="duration" required type="number" min="0.1" max="15000" step="any"></label></div>
      <label><span data-title>Title</span><input name="headline" required></label>
      <label><span data-detail>Detail</span><input name="detail"></label>
      <label data-metric hidden><span></span><input name="metric" type="number" required disabled></label>
      <div class="pair" data-scores><label>Score A<input name="scoreA" type="number" min="0" max="999" required></label>
        <label>Score B<input name="scoreB" type="number" min="0" max="999" required></label></div>
      <div data-extras></div>
      <div class="controls"><button type="submit" name="take">Take cue</button>
        <button type="button" name="remove">Remove cue</button>
        <button type="button" name="resetCue">New cue</button></div>
    </div></div></fieldset></form>
  <output role="status"></output><button type="button" data-reload>Reload saved cues</button>`;
  const get = selector => root.querySelector(selector);
  const form = get('form'), status = get('output'), reload = get('[data-reload]');
  const { program, station, seek, play, mark, saved, kind, start, duration, headline, detail,
    scoreA, scoreB, metric, take, remove, resetCue, browse } = form.elements;
  const ctx = get('canvas').getContext('2d');
  for (const type of cueTypes) kind.add(new Option(nameOf(type), type));
  // Style, small label, icon and rows live here until the cue is taken.
  let extras = {};
  const pickExtras = ({ variant, kicker, icon, items } = {}) => Object.fromEntries(Object.entries({ variant, kicker, icon, items }).filter(([, value]) => value !== undefined));
  const fields = mountCueFields(get('[data-extras]'), { numbers: false, onChange: cue => { extras = pickExtras(cue); edit(); } });
  let network, episode, length, preview, frame;
  let dirty = false;
  function reportCue() {
    if (location.hash === '#cues') window.RizzShell?.setSaveState(dirty ? 'dirty' : 'saved', dirty ? 'Unsaved graphic' : index() < 0 ? 'Template preview' : 'Saved graphic');
  }
  window.addEventListener('hashchange', reportCue);
  window.addEventListener('beforeunload', event => {
    if (dirty) { event.preventDefault(); event.returnValue = true; }
  });
  function discard() { return !dirty || confirm('Discard your unsaved graphic?'); }
  const index = () => Number(saved.value);
  const brand = () => network.stations[station.selectedIndex];

  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    play.textContent = 'Play preview';
  }

  function paint() {
    const t = seek.valueAsNumber;
    drawFrame(ctx, preview, brand(), t);
    get('[data-clock]').textContent = `${t.toFixed(2)} / ${length.toFixed(2)} s`;
    const visible = activeCues(preview.cues, t).map(c => c.type === 'scoreboard'
      ? `${c.title} ${c.scoreA} : ${c.scoreB} ${c.detail}`
      : `${nameOf(c.type)}: ${c.title} ${c.detail} ${cueReadout(c, t)}`.trim());
    get('#cue-caption').textContent = visible.join(' · ') || 'No graphic at this position.';
  }

  function draft() {
    const cues = [...(episode.cues ?? [])];
    const item = { type: kind.value, title: headline.value, detail: detail.value,
      start: start.valueAsNumber, duration: duration.valueAsNumber, ...extras };
    if (item.start >= length) throw new Error('Start must be before the episode ends.');
    if (item.type === 'scoreboard') Object.assign(item, { scoreA: scoreA.valueAsNumber, scoreB: scoreB.valueAsNumber });
    const spec = cueMetrics[item.type];
    if (spec) item[spec.key] = metric.valueAsNumber;
    cues[index() < 0 ? cues.length : index()] = item;
    return { ...episode, cues: normalizeCues(cues) };
  }

  function edit() {
    pause();
    dirty = true;
    reportCue();
    try {
      preview = draft();
      const current = preview.cues[index() < 0 ? preview.cues.length - 1 : index()], station = brand();
      seek.value = Math.min(stillTime(current), length - .001);
      fields.set(current, { station, look: resolveArtDirection(episode.artDirection, station?.artDirection)?.id });
      status.textContent = start.valueAsNumber + duration.valueAsNumber > length
        ? 'Preview only · cue ends at the episode boundary.' : 'Preview only · changes are not yet saved.';
    } catch (error) {
      preview = episode;
      status.textContent = error.message;
    }
    paint();
  }

  function fill(item) {
    const board = kind.value === 'scoreboard';
    const { copy, sample } = cueCatalog[kind.value], limits = cueTextLimits(kind.value);
    extras = pickExtras(item ?? sample);
    get('[data-title]').textContent = copy.title;
    get('[data-detail]').textContent = copy.detail;
    const spec = cueMetrics[kind.value];
    get('[data-metric]').hidden = metric.disabled = !spec;
    if (spec) {
      get('[data-metric] span').textContent = spec.label;
      metric.min = spec.min;
      metric.max = spec.max;
      metric.value = item?.[spec.key] ?? spec.initial;
    }
    get('[data-scores]').hidden = !board;
    scoreA.disabled = scoreB.disabled = !board;
    headline.maxLength = limits.title;
    detail.maxLength = limits.detail;
    detail.required = board;
    headline.value = item?.title ?? sample.title;
    detail.value = item?.detail ?? sample.detail;
    scoreA.value = item?.scoreA ?? 0;
    scoreB.value = item?.scoreB ?? 0;
    edit();
  }

  let previousCue = '-1';
  function choose() {
    previousCue = saved.value;
    const item = episode.cues?.[index()];
    kind.value = item?.type ?? 'lower-third';
    start.value = item?.start ?? 0;
    duration.value = item?.duration ?? Math.min(5, length);
    take.textContent = item ? 'Update cue' : 'Take cue';
    remove.disabled = !item;
    fill(item);
    dirty = false;
    reportCue();
    if (!item) status.textContent = 'Template preview · Take cue to save this graphic.';
    if (item && item.start < length) status.textContent = 'Previewing saved cue.';
  }

  function list(selected) {
    episode = network.episodes[program.selectedIndex];
    length = episode.lines.reduce((sum, line) => sum + line.duration, 0);
    seek.max = Math.max(0, length - .001);
    saved.replaceChildren(new Option('+ New cue', -1));
    episode.cues?.forEach((cue, i) => saved.add(new Option(
      `${i + 1} · ${cue.start}s · ${nameOf(cue.type)} · ${cue.title}`, i)));
    saved.value = String(selected ?? (episode.cues?.length ? 0 : -1));
    choose();
  }

  async function busy(action) {
    pause();
    get('fieldset').disabled = reload.disabled = true;
    try { await action(); }
    catch (error) { status.textContent = error.message; }
    finally {
      reload.disabled = false;
      get('fieldset').disabled = !episode;
    }
  }

  function load() {
    return busy(async () => {
      status.textContent = 'Loading episodes…';
      const data = await request();
      if (!data.episodes.length || !data.stations.length) throw new Error('An episode and preview station are required.');
      network = data;
      const requestedProgram = rzPref('episodeId'), requestedStation = rzPref('stationId');
      const previousStation = station.value;
      program.replaceChildren(...network.episodes.map(ep => new Option(ep.title, ep.id)));
      station.replaceChildren(...network.stations.map(ch => new Option(ch.name, ch.id)));
      if (requestedProgram && network.episodes.some(ep => ep.id === requestedProgram)) program.value = requestedProgram;
      else if (episode && network.episodes.some(ep => ep.id === episode.id)) program.value = episode.id;
      const wantedStation = [requestedStation, previousStation].find(id => id && network.stations.some(ch => ch.id === id));
      if (wantedStation) station.value = wantedStation;
      list();
    });
  }

  function publish(deleting) {
    return busy(async () => {
      const position = index();
      const next = deleting ? { ...episode, cues: episode.cues.filter((_, i) => i !== position) } : draft();
      status.textContent = 'Saving…';
      network = await request({ revision: network.revision, operations: [{ type: 'episode.save', episode: next }] });
      list(deleting ? undefined : position < 0 ? next.cues.length - 1 : position);
      if (deleting) {
        preview = episode;
        paint();
      }
      status.textContent = deleting ? 'Cue removed.' : position < 0 ? 'Cue saved to draft.' : 'Cue updated.';
    });
  }

  program.onchange = () => { if (!discard()) {program.value = episode.id; return;} list(); rzSet({episodeId: program.value}); };
  saved.onchange = () => { if (discard()) choose(); else saved.value = previousCue; };
  resetCue.onclick = () => { if (!discard()) return; saved.value = '-1'; choose(); kind.focus(); };
  kind.onchange = () => fill();
  browse.onclick = async () => { const station = brand(), cue = await pickCue({ station, look: resolveArtDirection(episode.artDirection, station?.artDirection)?.id }); if (cue) { kind.value = cue.type; fill(); headline.focus(); } };
  for (const input of [start, duration, headline, detail, scoreA, scoreB, metric]) input.oninput = edit;
  station.onchange = () => { paint(); rzSet({stationId: station.value}); };
  seek.oninput = () => { pause(); paint(); };
  mark.onclick = () => { start.value = seek.value; edit(); };
  play.onclick = () => {
    if (frame != null) return pause();
    play.textContent = 'Pause preview';
    const origin = performance.now() - seek.valueAsNumber * 1000;
    function tick(now) {
      if (root.hidden || document.hidden) return pause();
      seek.value = ((now - origin) / 1000) % length;
      paint();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
  form.onsubmit = event => { event.preventDefault(); publish(false); };
  remove.onclick = () => { if (discard()) publish(true); };
  reload.onclick = () => { if (discard()) load(); };
  load();
}

const root = document.querySelector('#cues');
if (root) mount(root);
