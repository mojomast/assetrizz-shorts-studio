const root = document.getElementById('factory');
function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}
root.innerHTML = `<h2>Production factory</h2>
  <p>Render a saved episode locally. Once the MP4 passes verification, the episode joins the end of the station loop. You can close this page while it runs.</p>
  <div class="controls">
    <label>Station<select></select></label>
    <label>Saved episode<select></select></label>
    <button disabled>Render &amp; append</button><button>Refresh inventory</button>
  </div><output role="status"></output><div></div>`;
const [station, episode] = root.querySelectorAll('select');
const [queue, refresh] = root.querySelectorAll('button');
const message = root.querySelector('output');
const list = root.lastElementChild;
let network, jobs = [];
const active = job => ['rendering', 'publishing'].includes(job.status);

async function api(path, body) {
  const response = await fetch('/api/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function programs() {
  const channel = network.stations.find(s => s.id === station.value);
  const unavailable = new Set(channel?.playlist);
  for (const job of jobs) if (active(job) && job.stationId === station.value) unavailable.add(job.episodeId);
  const options = network.episodes.filter(e => channel && !unavailable.has(e.id));
  const previous = episode.value;
  const wanted = [previous, rzPref('episodeId')].find(id => id && options.some(e => e.id === id));
  episode.replaceChildren(...options.map(e => new Option(e.title, e.id, false, e.id === wanted)));
  queue.disabled = !options.length;
  if (!options.length) episode.add(new Option('No eligible episodes', ''));
}

function row(job) {
  const item = document.createElement('div');
  item.className = 'job';
  const channel = network.stations.find(s => s.id === job.stationId);
  const render = job.render;
  item.textContent = [job.title, channel?.name || job.stationId, job.status,
    render && `MP4: ${render.status} (${render.attempts}/3)`,
    job.attempts && `Append: ${job.attempts}/3`, job.error || render?.error].filter(Boolean).join(' · ');
  if (active(job)) {
    const cancel = document.createElement('button');
    cancel.textContent = 'Cancel';
    cancel.onclick = () => submit('cancel', { id: job.id });
    item.append(cancel);
  }
  if (render?.status === 'done') {
    const link = document.createElement('a');
    link.href = '/api/tv/media/' + encodeURIComponent(job.id);
    link.textContent = 'Download MP4';
    item.append(link);
  }
  return item;
}

let request = 0;
async function load(inventory = true) {
  const seq = ++request;
  try {
    const next = await api('factory/status');
    if (JSON.stringify(next) !== JSON.stringify(jobs)) inventory = true;
    if (!inventory && network) return;
    const current = await api('tv');
    if (seq !== request) return;
    network = current;
    jobs = next;
    const previousStation = station.value;
    const wantedStation = [previousStation, rzPref('stationId')].find(id => id && network.stations.some(s => s.enabled && s.id === id));
    station.replaceChildren(...network.stations.filter(s => s.enabled)
      .map(s => new Option(s.name, s.id, false, s.id === wantedStation)));
    programs();
    list.replaceChildren(...jobs.map(row));
    if (!jobs.length) list.textContent = 'No factory jobs yet.';
  } catch (err) { message.textContent = err.message; }
}

async function submit(action, body) {
  try {
    await api('factory/' + action, body);
    message.textContent = action === 'queue' ? 'Queued for local rendering.' : 'Cancelled.';
  } catch (err) { message.textContent = err.message; }
  await load();
}
station.onchange = () => {
  const before = episode.value;
  programs();
  const patch = { stationId: station.value };
  if (episode.value && episode.value !== before) patch.episodeId = episode.value;
  rzSet(patch);
};
episode.onchange = () => rzSet({ episodeId: episode.value });
window.addEventListener('rz:urlchange', event => {
  const context = event.detail?.context || {};
  if (!network) return;
  let changed = false;
  if (context.stationId && context.stationId !== station.value && [...station.options].some(o => o.value === context.stationId)) {
    station.value = context.stationId;
    changed = true;
  }
  if (changed) programs();
  if (context.episodeId && context.episodeId !== episode.value && [...episode.options].some(o => o.value === context.episodeId)) {
    episode.value = context.episodeId;
  }
});
queue.onclick = () => submit('queue', { stationId: station.value, episodeId: episode.value });
refresh.onclick = () => load();
function open() { if (location.hash === '#factory') load(); }
window.addEventListener('hashchange', open);
open();
setInterval(() => { if (!root.hidden && !document.hidden) load(false); }, 3000);
