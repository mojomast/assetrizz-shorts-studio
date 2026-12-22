import { drawFrame } from './core/tv-frame.mjs';
import { capturePreset, importPresets, maxPresetBytes, normalizePresets, presetKinds, presetOperation } from '../lib/presets.mjs';

const labels = ['Episode', 'Line sequence', 'Acting', 'Camera', 'Graphics', 'Branding'];
const label = kind => labels[presetKinds.indexOf(kind)];
const newId = () => `p_${crypto.getRandomValues(new Uint32Array(4)).join('_')}`;
const bundle = items => ({ format: 'tv-presets', version: 1, items });
const exchange = [
  { speaker: 0, text: 'Can you name that sound?', duration: 3, acting: { action: 'point' } },
  { speaker: 1, text: 'My last chance ticking away.', duration: 3, shot: 'right' },
];
const samples = bundle([
  ['Beat the clock', 'episode', { title: 'Beat the clock', kind: 'game', cast: ['Alex', 'Jo'], lines: exchange }],
  ['Quick comeback', 'lines', { lines: exchange }],
  ['Double take', 'acting', { action: 'deadpan', reaction: 'surprised' }],
  ['Slow push', 'camera', { camera: { framing: 'speaker', motion: 'push' } }],
  ['Final round', 'graphics', { cues: [{ type: 'scoreboard', title: 'Blue', detail: 'Gold', scoreA: 4, scoreB: 5, start: 0, duration: 6 }] }],
  ['Night shift', 'branding', { logo: 'NITE', accent: '#ef92ff' }],
].map(([name, kind, data]) => ({ id: kind, name, kind, data, version: 1 })));

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

async function request(path, body) {
  const res = await fetch('/api/tv' + path, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Request failed. Refresh and try again.');
  return result;
}

function download(items) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(bundle(items))], { type: 'application/json' }));
  link.download = 'tv-presets.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function preview(canvas, item, target, op) {
  const program = op.episode ?? target.program;
  const index = item.kind === 'episode' ? 0 : target.first + Number(item.kind === 'lines');
  let time = program.lines.slice(0, index).reduce((sum, line) => sum + line.duration, 0)
    + program.lines[index].duration / 2;
  if (item.kind === 'graphics') {
    const cue = program.cues[0];
    time = cue.start + Math.min(1, cue.duration / 2);
  }
  drawFrame(canvas.getContext('2d'), program, op.station ?? target.station, time);
}

function mount(root) {
  root.innerHTML = `
    <div class="controls"><h1 style="margin:0 auto 0 0">Preset library</h1><button name="refresh">Refresh</button></div>
    <p>Capture from the saved selections below. Change selections to preview and apply elsewhere.</p>
    <div class="controls">
      <label style="flex:1 1 15em;min-width:0">Episode<select name="program"></select></label>
      <label>Station<select name="station"></select></label>
      <label style="flex:1 1 14em;min-width:0">First line<select name="first"></select></label>
      <label>Through<select name="last"></select></label>
    </div>
    <p class="controls"><select name="kind" aria-label="Capture type"></select>
      <input name="name" maxlength="80" placeholder="Preset name" aria-label="Preset name">
      <button name="capture" style="background:#aaf4dd;color:#0e2420;font-weight:bold">Save preset</button></p>
    <p><small>Line sequences use the range. Staged sequences match actor, scene and focus IDs in the target. Acting and camera capture the first line and apply across the range. Recordings and reviews stay out of the library.</small></p>
    <div class="controls" style="border-top:1px solid #495360;padding-top:16px">
      <input type="search" name="query" placeholder="Find a preset" aria-label="Find a preset">
      <select name="filter" aria-label="Filter type"><option value="">All types</option></select>
      <label style="display:flex;margin-right:auto"><input name="stars" type="checkbox">Favorites</label>
      <button name="samples">Add starter pack</button><button name="export">Export all</button>
      <button name="import">Import JSON</button><input hidden name="file" type="file" accept=".json,application/json">
    </div>
    <output role="status"></output>
    <div data-grid style="display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,285px),1fr))"></div>
    <dialog style="width:min(95vw,640px);border:1px solid #495360;border-radius:12px;background:#191e25">
      <h2>Save a variant</h2>
      <label>Name<input name="variant" maxlength="80"></label>
      <label>Recipe JSON<textarea name="data" rows="12" spellcheck="false" style="font:14px monospace"></textarea></label>
      <output role="status"></output>
      <div class="controls"><button name="save">Save variant</button><button name="cancel">Cancel</button></div>
    </dialog>`;
  const field = name => root.querySelector(`[name="${name}"]`);
  const status = root.querySelector('output'), grid = root.querySelector('[data-grid]');
  const dialog = root.querySelector('dialog'), warning = dialog.querySelector('output');
  const program = field('program'), station = field('station'), first = field('first'), last = field('last');
  let network, library, parent, busy = false;
  for (const kind of presetKinds) {
    field('kind').add(new Option(label(kind), kind));
    field('filter').add(new Option(label(kind), kind));
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    status.textContent = 'Working…';
    warning.textContent = '';
    try { status.textContent = await action() ?? ''; }
    catch (error) {
      status.textContent = error.message;
      if (dialog.open) warning.textContent = error.message;
    } finally { busy = false; }
  }

  function target() {
    return { program: network.episodes[program.selectedIndex], station: network.stations[station.selectedIndex],
      first: first.selectedIndex, last: last.selectedIndex };
  }

  function lines(keep) {
    const start = keep ? first.selectedIndex : 0, end = keep ? last.selectedIndex : 0;
    const { lines: rows, cast } = target().program;
    first.replaceChildren(...rows.map((line, i) => new Option(`${i + 1} · ${line.silent ? 'Silent' : cast[line.speaker] ?? 'No actor'} · ${line.text.slice(0, 45)}`)));
    last.replaceChildren(...rows.map((_, i) => new Option(i + 1)));
    first.selectedIndex = Math.max(0, Math.min(start, rows.length - 1));
    last.selectedIndex = Math.max(first.selectedIndex, Math.min(end, rows.length - 1));
    render();
  }

  function inventory() {
    const ep = program.value || rzPref('episodeId'), channel = station.value || rzPref('stationId');
    program.replaceChildren(...network.episodes.map(e => new Option(e.title, e.id, false, e.id === ep)));
    station.replaceChildren(...network.stations.map(s => new Option(s.name, s.id, false, s.id === channel)));
    lines(program.value === ep);
  }

  async function persist(items, reveal = false) {
    library = await request('/presets', { revision: library.revision, items: normalizePresets(items) });
    if (reveal) {
      field('query').value = field('filter').value = '';
      field('stars').checked = false;
    }
    render();
    return 'Library saved.';
  }

  function render() {
    if (!library) return;
    const selection = target();
    grid.replaceChildren();
    const query = field('query').value.toLowerCase().trim(), filter = field('filter').value;
    for (const item of [...library.items].reverse()) {
      const { name, kind, favorite, variantOf, data } = item;
      if (!name.toLowerCase().includes(query) || (filter && filter !== kind) || (field('stars').checked && !favorite)) continue;
      const card = document.createElement('article');
      card.style.cssText = 'background:#101318;border-radius:10px;padding:12px;min-width:0';
      card.innerHTML = `<canvas width="480" height="270" style="width:100%;border-radius:6px"></canvas>
        <small></small><h3 style="margin:4px 0"></h3><p></p><div class="controls" style="gap:6px"></div>`;
      grid.append(card);
      const source = library.items.find(p => p.id === variantOf);
      card.querySelector('small').textContent = `${label(kind)} · v1` + (variantOf ? ` · Variant of ${source?.name ?? variantOf}` : '');
      card.querySelector('h3').textContent = name;
      function button(text, action) {
        const b = document.createElement('button');
        b.textContent = text;
        b.onclick = () => run(action);
        card.querySelector('.controls').append(b);
        return b;
      }
      const { program: ep, station: channel, first: from, last: to } = selection;
      const span = from === to ? `line ${from + 1}` : `lines ${from + 1}–${to + 1}`;
      const effect = {
        episode: `Replace ${ep.title} with “${data.title}” (${data.lines?.length} lines), including cast, stage, resources and graphics. Existing recordings and reviews will be removed.`,
        lines: `Insert ${data.lines?.length} lines after line ${from + 1} of ${ep.title} by ${data.stage?'stable ID':'cast order'}. Stage and cue times stay fixed.`,
        acting: `Set acting on ${span} of ${ep.title}.`, camera: `Replace shots and paths on ${span} of ${ep.title}.`,
        graphics: `Replace graphics on ${ep.title} with ${data.cues?.length} cues.`,
        branding: `Set ${channel.name} logo to ${data.logo} and accent to ${data.accent}.`,
      }[kind];
      const info = card.querySelector('p');
      info.textContent = effect;
      try {
        const operation = presetOperation(item, selection);
        preview(card.querySelector('canvas'), item, selection, operation);
        button('Apply', async () => {
          if (!confirm(effect + '\nSave this change now?')) return;
          network = await request('', { revision: network.revision, operations: [operation] });
          inventory();
          return `Applied ${name}.`;
        }).style.color = '#aaf4dd';
      } catch (error) {
        info.textContent = error.message;
        card.querySelector('canvas').hidden = true;
      }
      const star = button(favorite ? '★' : '☆', () => persist(library.items.map(p => p === item ? { ...p, favorite: !favorite } : p)));
      star.setAttribute('aria-label', `Favorite ${name}`);
      star.setAttribute('aria-pressed', String(favorite));
      button('Variant', () => {
        parent = item;
        field('variant').value = `${name.slice(0, 70)} variant`;
        field('data').value = JSON.stringify(data, null, 2);
        dialog.showModal();
      });
      button('Export', () => download([item]));
      button('Delete', () => {
        if (confirm(`Delete “${name}” from the library?`)) return persist(library.items.filter(p => p !== item));
      });
    }
    if (!grid.children.length) grid.textContent = library.items.length ? 'No matching presets.' : 'Save a preset or add six starter recipes.';
  }

  program.onchange = () => { lines(false); rzSet({episodeId: program.value}); };
  station.onchange = () => { render(); rzSet({stationId: station.value}); };
  field('filter').onchange = field('stars').onchange = field('query').oninput = render;
  window.addEventListener('rz:urlchange', event => {
    const ctx = event.detail?.context || {};
    if (!network) return;
    if (ctx.stationId && ctx.stationId !== station.value && [...station.options].some(o => o.value === ctx.stationId)) {
      station.value = ctx.stationId;
      render();
    }
    if (ctx.episodeId && ctx.episodeId !== program.value && [...program.options].some(o => o.value === ctx.episodeId)) {
      program.value = ctx.episodeId;
      lines(false);
    }
  });
  first.onchange = () => { last.selectedIndex = first.selectedIndex; render(); };
  last.onchange = () => { if (last.selectedIndex < first.selectedIndex) first.selectedIndex = last.selectedIndex; render(); };
  field('capture').onclick = () => run(async () => {
    const kind = field('kind').value;
    const item = { version: 1, id: newId(), name: field('name').value, kind, data: capturePreset(kind, target()) };
    await persist([...library.items, item], true);
    field('name').value = '';
    return `Saved ${item.name}.`;
  });
  field('save').onclick = () => run(async () => {
    const variant = { version: 1, id: newId(), name: field('variant').value, kind: parent.kind,
      variantOf: parent.id, data: JSON.parse(field('data').value) };
    await persist([...library.items, variant], true);
    dialog.close();
    return 'Variant saved.';
  });
  field('cancel').onclick = () => dialog.close();
  field('samples').onclick = () => run(() => persist(importPresets(samples, library.items, newId), true));
  field('export').onclick = () => run(() => download(library.items));
  field('import').onclick = () => field('file').click();
  field('file').onchange = () => run(async () => {
    const [file] = field('file').files;
    field('file').value = '';
    if (!file) return;
    if (file.size > maxPresetBytes + 1024) throw new Error('Choose a preset bundle up to 2 MB');
    return persist(importPresets(JSON.parse(await file.text()), library.items, newId), true);
  });
  field('refresh').onclick = () => run(async () => {
    const [tv, saved] = await Promise.all([request(''), request('/presets')]);
    if (!tv.episodes.length || !tv.stations.length) throw new Error('Create a station and an episode first.');
    network = tv;
    library = saved;
    inventory();
  });
  field('refresh').click();
}

const root = document.getElementById('presets');
if (root) mount(root);
