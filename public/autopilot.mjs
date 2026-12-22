const root = document.querySelector('#autopilot');
if (root) mount(root);

async function api(path, body) {
  const res = await fetch('/api/' + path, body ? {method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)} : {cache: 'no-store'});
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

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
  root.innerHTML = `<style>
    #autopilot fieldset{border:0;padding:0;margin:0;min-width:0}#autopilot textarea{width:100%;font:14px/1.5 monospace}
    #autopilot button:disabled{opacity:.5}#autopilot select{max-width:100%}#autopilot [data-start]:enabled{background:#aaf4dd;color:#0e2420}
    #autopilot progress{width:100%;accent-color:#36dbc4}#autopilot pre{white-space:pre-wrap}#autopilot li,#autopilot summary{overflow-wrap:anywhere}
  </style><h1>Season autopilot</h1>
  <p>Save a season, render each episode locally and append successful releases to a station in order. The server keeps working when you leave.</p>
  <section data-inventory></section>
  <fieldset disabled><div class="controls"><label>Saved script<select data-template></select></label>
    <label>Destination station<select data-station></select></label></div>
  <p>Give each season a new prefix. Add one row per episode. Use {{number}}, a row variable like {{topic}}, or seeded choices like {{Hello|Welcome}}. Unchanged lines come from the saved script.</p>
  <label>Season plan · JSON<textarea data-plan rows="13" spellcheck="false">{
  "prefix": "air-1",
  "seed": "studio",
  "shared": {
    "title": "{{number}} · {{topic}}",
    "lines": {"1": {"text": "{{Now playing|Up next}}: {{topic}}."}}
  },
  "rows": [
    {"vars": {"topic": "The midnight train"}},
    {"vars": {"topic": "The missing conductor"}},
    {"vars": {"topic": "The last stop"}}
  ]
}</textarea></label>
  <div class="controls"><label>Season seconds<input type="number" min="1" max="3600" value="600" data-seconds></label>
  <label>Retries per episode<input type="number" min="0" max="3" value="1" data-retries></label>
  <label>Total factory attempts<input type="number" min="1" max="400" value="6" data-attempts></label></div>
  <div class="controls"><button data-preview>Preview season</button><button data-start disabled>Save & start production</button></div></fieldset>
  <output role="status"></output><button data-reload>Refresh library</button><div data-review></div>`;
  const get = key => root.querySelector(`[data-${key}]`);
  const fields = root.querySelector('fieldset'), message = root.querySelector('output');
  let approved, running = false;
  function invalidate() {
    approved = null;
    get('start').disabled = true;
    get('review').replaceChildren();
    message.textContent = 'Preview to check the season and budget.';
  }
  fields.oninput = invalidate;

  async function load() {
    invalidate();
    fields.disabled = true;
    try {
      const network = await api('tv');
      const selected = get('template').value || rzPref('episodeId');
      const destination = get('station').value || rzPref('stationId');
      get('template').replaceChildren(...network.episodes.map(e => new Option(`${e.title} · ${e.id}`, e.id, false, selected === e.id)));
      get('station').replaceChildren(...network.stations.filter(s => s.enabled).map(s => new Option(`${s.number} · ${s.name}`, s.id, false, destination === s.id)));
      if (!get('template').value || !get('station').value) throw new Error('Save a script and enable a station first.');
      fields.disabled = false;
    } catch (error) { message.textContent = error.message; }
  }
  get('reload').onclick = load;
  get('station').onchange = () => rzSet({ stationId: get('station').value });
  get('preview').onclick = async () => {
    invalidate();
    fields.disabled = get('reload').disabled = true;
    try {
      const request = {templateId: get('template').value, stationId: get('station').value,
        plan: JSON.parse(get('plan').value), maxSeconds: get('seconds').valueAsNumber,
        retries: get('retries').valueAsNumber, maxAttempts: get('attempts').valueAsNumber};
      const preview = await api('autopilot/preview', request);
      for (const [i, e] of preview.episodes.entries()) {
        const item = preview.items[i], card = document.createElement('details');
        const title = document.createElement('summary'), copy = document.createElement('pre');
        title.textContent = [e.id, e.title, `${item.seconds}s`, ...item.warnings].join(' · ');
        copy.textContent = e.lines.map(l => `${l.duration}s · ${l.shot} · ${e.cast[l.speaker]}: ${l.text}`).join('\n');
        card.append(title, copy);
        get('review').append(card);
      }
      message.textContent = `${preview.items.length} episodes · ${preview.seconds}/${preview.maxSeconds}s · up to ${preview.maxAttempts} submissions. Expand each script to review.`;
      approved = {...request, revision: preview.revision};
      get('start').disabled = running;
    } catch (error) { message.textContent = error.message; }
    finally { fields.disabled = get('reload').disabled = false; }
  };
  get('start').onclick = async () => {
    const draft = approved;
    invalidate();
    fields.disabled = get('reload').disabled = true;
    try {
      show(await api('autopilot/start', draft));
      message.textContent = 'Season saved. Use a new prefix for the next run.';
    } catch (error) { message.textContent = error.message; }
    finally { fields.disabled = get('reload').disabled = false; }
  };

  function show(run) {
    if (!run) return;
    running = ['running', 'saving'].includes(run.status);
    get('start').disabled = running || !approved;
    const inventory = get('inventory');
    const heading = document.createElement('h3'), bar = document.createElement('progress');
    heading.textContent = `${run.plan.prefix} → ${run.stationId} · ${run.status} · ${run.saved} saved · ${run.scheduled}/${run.items.length} scheduled · ${run.used}/${run.maxAttempts} attempts`;
    bar.max = run.items.length;
    bar.value = run.scheduled;
    bar.setAttribute('aria-label', 'Episodes scheduled');
    const list = document.createElement('ol');
    for (const item of run.items) {
      const li = document.createElement('li');
      li.textContent = [item.title, item.scheduled ? 'in loop' : item.status, item.factory, `attempts: ${item.attempts}`,
        item.retryAt && `retry ${new Date(item.retryAt).toLocaleTimeString()}`, item.error].filter(Boolean).join(' · ');
      list.append(li);
    }
    inventory.replaceChildren(heading, bar, list, run.error || '');
    const button = (label, action) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = async () => {
        b.disabled = true;
        try { await action(); show(await api('autopilot/status')); }
        catch (error) { message.textContent = error.message; }
        finally { b.disabled = false; }
      };
      inventory.append(b);
    };
    const live = item => ['rendering', 'publishing'].includes(item.factory);
    if (running) button('Cancel season', async () => {
      const stopped = await api('autopilot/cancel', {id: run.id});
      show(stopped);
      const job = stopped.items.find(live);
      if (job) await api('factory/cancel', {id: job.jobId});
    });
    else {
      for (const item of run.items.filter(live)) button(`Cancel Factory job · ${item.id}`, () => api('factory/cancel', {id: item.jobId}));
      button('Reuse plan', () => {
        invalidate();
        get('template').value = run.templateId;
        get('station').value = run.stationId;
        get('plan').value = JSON.stringify(run.plan, null, 2);
        get('seconds').value = run.maxSeconds;
        get('retries').value = run.retries;
        get('attempts').value = run.maxAttempts;
        message.textContent = 'Change the prefix before previewing another season.';
      });
    }
  }
  async function refresh() {
    try { if (!root.hidden && !document.hidden) show(await api('autopilot/status')); }
    catch (error) { get('inventory').textContent = `Status unavailable: ${error.message}`; }
    if (root.isConnected) setTimeout(refresh, 3000);
  }
  load();
  refresh();
}
