import { normalizeProgramming, schedule } from '/lib/schedule.mjs';

const panel = document.getElementById('programming');
if (panel) mount(panel);

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

function mount(root) {
  root.innerHTML = `<h1>Station programming</h1>
    <div class="controls"><label>Station<select></select></label><button>Reload inventory</button></div>
    <form hidden>
      <p>Each block repeats its episode until the block ends. Gaps restart the station playlist. Take now interrupts even locked slots.</p>
      <label>Station time zone<input name="zone" required list="station-zones" placeholder="America/New_York"></label>
      <datalist id="station-zones"></datalist>
      <h2>Weekly slots</h2><p>Station local time · Lock to protect a slot from one-time overrides.</p>
      <div data-list="slots"></div><button type="button" data-add="slots">+ Weekly slot</button>
      <h2>One-time overrides</h2><p>Enter dates and times in UTC. Overlapping entries in the same list cannot be saved.</p>
      <div data-list="overrides"></div><button type="button" data-add="overrides">+ Override</button>
      <p>Remove all entries and save to return to a simple loop.</p>
      <div class="controls"><label>Preview from (UTC)<input type="datetime-local" name="from"></label>
      <button type="button" data-preview>Preview guide</button><button type="submit">Save programming</button></div>
      <pre></pre>
    </form><output role="status"></output>`;
  const find = selector => root.querySelector(selector);
  const station = find('select'), form = find('form'), status = find('output'), preview = find('pre');
  const zone = form.elements.zone, from = form.elements.from;
  const utc = ms => new Date(ms).toISOString().slice(0, -1);
  const list = key => find(`[data-list=${key}]`);
  let network, selected;
  let snapshots = {};
  find('datalist').append(...['UTC', ...Intl.supportedValuesOf?.('timeZone') ?? []].map(name => new Option(name, name)));

  function add(key, row = {}) {
    const weekly = key === 'slots';
    const item = document.createElement('div');
    item.className = 'job';
    function field(label, type, value) {
      const wrap = document.createElement('label');
      wrap.textContent = label;
      const control = document.createElement(type === 'select' ? 'select' : 'input');
      if (type !== 'select') control.type = type;
      control.required = type !== 'checkbox';
      if (value !== undefined) control.value = value;
      wrap.append(control);
      item.append(wrap);
      return control;
    }
    const weekday = weekly && field('Day', 'select');
    if (weekly) {
      ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach((name, i) => weekday.add(new Option(name, i)));
      weekday.value = row.day ?? 1;
    }
    const start = weekly ? field('Local start', 'time', row.start ?? '18:00')
      : field('UTC start', 'datetime-local', utc(row.start ?? Math.ceil(Date.now()/60000)*60000));
    if (!weekly) start.step = '0.001';
    const minutes = field('Minutes', 'number', row.minutes ?? 30);
    minutes.min = 1;
    minutes.max = 1440;
    const episode = field('Episode', 'select');
    for (const ep of network.episodes) episode.add(new Option(ep.title, ep.id));
    if (row.episodeId) episode.value = row.episodeId;
    const cut = field('Published cut', 'select');
    cut.required = false;
    const load = document.createElement('button');
    load.type = 'button';
    load.textContent = 'Load cuts';
    const note = document.createElement('span');
    note.setAttribute('role', 'status');
    item.append(load);
    const pins = new Map([[row.episodeId, row.cutId]]);
    function choices(cuts = [], current) {
      const pin = pins.get(episode.value);
      const options = [new Option('Follow episode (unpinned)', '')];
      for (const c of cuts) {
        const label = `${c.id === current ? 'Current' : 'Published'} · r${c.revision} · ${c.id.slice(0,8)} · ${c.title}`;
        options.push(new Option(label, c.id));
      }
      if (pin && !cuts.some(c => c.id === pin)) options.push(new Option(`Pinned · ${pin.slice(0,8)}`, pin));
      cut.replaceChildren(...options);
      cut.value = pin || '';
      note.textContent = '';
    }
    choices();
    episode.onchange = () => choices();
    async function lookup(id) {
      const episodeId = episode.value;
      const params = new URLSearchParams({episodeId});
      if (id) params.set('cutId', id);
      episode.disabled = cut.disabled = load.disabled = true;
      note.textContent = 'Loading…';
      try {
        const res = await fetch(`/api/tv/cuts?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Cut lookup failed');
        if (data.episodeId !== episodeId || !Array.isArray(data.cuts) ||
            (id && (data.episode?.id !== episodeId || !data.cuts.some(c => c.id === id)))) {
          throw new Error('Publication unavailable');
        }
        if (!item.isConnected) return;
        if (id) {
          snapshots[id] = data.episode;
          selectCut(id);
        } else {
          choices(data.cuts, data.publishedCutId);
          if (!data.cuts.length) note.textContent = 'No published cuts';
        }
      } catch (err) {
        cut.value = pins.get(episodeId) || '';
        note.textContent = `${err.message} · Selection unchanged`;
      } finally {
        episode.disabled = cut.disabled = load.disabled = false;
      }
    }
    function selectCut(id) {
      pins.set(episode.value, id);
      note.textContent = id ? `Pinned · ${id.slice(0,8)}` : 'Unpinned';
      changed();
    }
    load.onclick = () => lookup();
    cut.onchange = () => cut.value ? lookup(cut.value) : selectCut('');
    const locked = weekly && field('Locked', 'checkbox');
    if (weekly) locked.checked = row.locked ?? false;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.onclick = () => { item.remove(); changed(); };
    item.append(remove, note);
    item.read = () => ({ episodeId: episode.value, minutes: minutes.valueAsNumber,
      ...(pins.get(episode.value) ? {cutId: pins.get(episode.value)} : {}),
      ...(weekly ? {day: Number(weekday.value), start: start.value, locked: locked.checked} : {start: Date.parse(start.value+'Z')}) });
    list(key).append(item);
  }

  function render() {
    selected = network.stations.find(s => s.id === station.value);
    form.hidden = !selected;
    if (!selected) { status.textContent = 'No stations available.'; return; }
    zone.value = selected.programming?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
    for (const key of ['slots', 'overrides']) {
      list(key).replaceChildren();
      for (const row of selected.programming?.[key] ?? []) add(key, row);
    }
    from.value = '';
    preview.textContent = '';
    status.textContent = `Revision ${network.revision} · ${selected.enabled ? 'Enabled' : 'Disabled'} · ${selected.playlist.length} in loop`;
  }
  function draft() {
    if (form.querySelector('select:disabled')) throw new Error('Wait for cuts to finish loading.');
    const rows = key => Array.from(list(key).children, item => item.read());
    const slots = rows('slots'), overrides = rows('overrides');
    const programming = slots.length || overrides.length ? normalizeProgramming({timeZone: zone.value.trim(), slots, overrides}) : undefined;
    return {...selected, programming};
  }
  async function sync(save = false) {
    root.inert = true;
    status.textContent = save ? 'Saving programming…' : 'Loading inventory…';
    try {
      const res = await fetch('/api/tv', save ? {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({revision: network.revision, operations: [{type: 'station.save', station: draft()}]})
      } : {});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      network = data;
      snapshots = save ? {...snapshots, ...data.scheduledCuts} : {...data.scheduledCuts};
      station.replaceChildren(...data.stations.map(s => new Option(`${s.number} · ${s.name}`, s.id, false, s.id === selected?.id)));
      render();
      if (save) status.textContent = 'Saved · ' + status.textContent;
    } catch (err) { status.textContent = err.message; }
    finally { root.inert = false; }
  }
  station.onchange = () => { render(); rzSet({stationId: station.value}); };
  find('button').onclick = () => sync();
  function changed() {
    preview.textContent = '';
    status.textContent = 'Draft changed · Save programming to apply';
  }
  for (const button of root.querySelectorAll('[data-add]')) button.onclick = () => {
    add(button.dataset.add);
    changed();
  };
  form.oninput = event => {
    if (event.target === from) preview.textContent = '';
    else changed();
  };
  form.onsubmit = event => { event.preventDefault(); sync(true); };
  find('[data-preview]').onclick = () => {
    if (!form.reportValidity()) return;
    try {
      const at = schedule({...network, scheduledCuts: snapshots}, draft());
      let cursor = from.value ? Date.parse(from.value+'Z') : Date.now();
      const lines = [];
      for (let i = 0; i < 10; i++) {
        const slot = at(cursor);
        if (!slot) { lines.push('Off air'); break; }
        const pin = slot.cutId ? ` · Pinned ${slot.cutId.slice(0,8)}` : '';
        lines.push(`${utc(slot.start)} – ${utc(slot.end)} UTC · ${slot.episode.title}${pin}`);
        cursor = slot.end;
      }
      preview.textContent = lines.join('\n');
      status.textContent = `Draft preview · revision ${network.revision}`;
    } catch (err) { status.textContent = err.message; }
  };
  sync().then(() => {
    if (!network) return;
    const wanted = rzPref('episodeId');
    const requestedStation = network.stations.find(s => s.id === rzPref('stationId'));
    if (!wanted || !network.episodes.some(e => e.id === wanted)) {
      if (requestedStation) { station.value = requestedStation.id; render(); }
      return;
    }
    const candidate = requestedStation || network.stations.find(s => s.playlist.includes(wanted)) || network.stations.find(s => s.enabled);
    if (!candidate) return;
    station.value = candidate.id;
    render();
    const empty = !selected.programming?.slots?.length && !selected.programming?.overrides?.length;
    if (empty) {
      add('slots', {episodeId: wanted, minutes: 30, day: 1, start: '18:00', locked: false});
      const title = network.episodes.find(e => e.id === wanted)?.title || wanted;
      status.textContent += ` · Draft weekly slot added for ${title} — review and Save programming`;
    } else {
      status.textContent += ' · Episode linked; add a slot or override below';
    }
  });
}
