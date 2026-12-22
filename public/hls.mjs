const root = document.querySelector('#hls');
if (root) mount(root);

function mount(root) {
  root.innerHTML = `<h1>Local HLS playout</h1>
    <p>Play scheduled exports on this computer. Missing renders show a station break. Up to two stations can run; a started station resumes after a server restart until you press Stop.</p>
    <div class="controls"><label>Station<select></select></label>
      <button type="button" disabled>Start</button><a hidden>Local playlist</a></div>
    <p><output role="status"></output></p><p role="alert"></p>`;
  const select = root.querySelector('select');
  const button = root.querySelector('button');
  const link = root.querySelector('a');
  const output = root.querySelector('output');
  const error = root.querySelector('[role=alert]');
  let stations = [], busy = false;
  const selected = () => stations.find(s => s.stationId === select.value);

  function show() {
    const row = selected();
    button.disabled = busy || !row;
    button.textContent = row?.running ? 'Stop' : 'Start';
    link.hidden = !row?.playlist;
    if (row?.playlist) link.href = row.playlist;
    else link.removeAttribute('href');
    const source = row?.source === 'render' ? `Export · ${row.episodeId}` : 'Station break';
    output.textContent = !row ? 'No enabled stations' : !row.running ? 'Stopped' :
      row.error || (!row.playlist ? 'Starting…' : `${source} · ${new Date(row.segmentAt).toLocaleTimeString()} · ${row.restarts} restarts${row.autoStart ? ' · auto-resume' : ''}`);
  }

  async function update(action) {
    if (busy) return;
    busy = button.disabled = true;
    try {
      const res = await fetch(`/api/hls/${action || 'status'}`, action ? {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({stationId:select.value})
      } : {cache:'no-store'});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      const previous = select.value;
      if (data.stations.length !== stations.length || data.stations.some((s,i) =>
        stations[i].stationId !== s.stationId || stations[i].name !== s.name)) {
        select.replaceChildren(...data.stations.map(s => new Option(s.name,s.stationId)));
        if (data.stations.some(s => s.stationId === previous)) select.value = previous;
      }
      stations = data.stations;
      if (action || !previous) error.textContent = '';
    } catch (err) {
      error.textContent = err.message;
      if (!action) {
        stations = [];
        select.replaceChildren();
      }
    } finally {
      busy = false;
      show();
    }
  }
  select.onchange = () => { error.textContent = ''; show(); };
  button.onclick = () => update(selected()?.running ? 'stop' : 'start');
  update();
  setInterval(() => { if (!document.hidden && root.getClientRects().length) update(); }, 2500);
}
