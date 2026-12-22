const root = document.querySelector('#hls');
function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}
if (root) mount(root);

function mount(root) {
  root.innerHTML = `<h1>Local HLS playout</h1>
    <p>Play scheduled exports on this computer. Missing renders show a station break. Up to two stations can run; a started station resumes after a server restart until you press Stop.</p>
    <div class="controls"><label>Station<select></select></label>
      <button type="button" disabled>Start</button><a hidden>Local playlist</a></div>
    <p><output role="status"></output></p><p role="alert"></p>
    <p class="hlsSummary"></p>
    <table class="hlsRows"><thead><tr><th>Station</th><th>State</th><th>Source</th><th>Sequence</th><th>Last segment</th><th>Health</th></tr></thead><tbody></tbody></table>
    <p class="hlsDisabled muted"></p>`;
  const select = root.querySelector('select');
  const button = root.querySelector('button');
  const link = root.querySelector('a');
  const output = root.querySelector('output');
  const error = root.querySelector('[role=alert]');
  const summaryLine = root.querySelector('.hlsSummary');
  const tableBody = root.querySelector('.hlsRows tbody');
  const disabledLine = root.querySelector('.hlsDisabled');
  let stations = [], disabled = [], summary = null, busy = false;
  const selected = () => stations.find(s => s.stationId === select.value);
  const cell = (row, text) => { const td = document.createElement('td'); td.textContent = text; row.append(td); };

  function show() {
    const row = selected();
    button.disabled = busy || !row;
    button.textContent = row?.running ? 'Stop' : 'Start';
    link.hidden = !row?.playlist;
    if (row?.playlist) link.href = row.playlist;
    else link.removeAttribute('href');
    const source = row?.source === 'render' ? `Export · ${row.episodeId}` : 'Station break';
    const health = row?.running ? [
      `${row.restarts ?? 0} restarts`,
      row.continuityErrors ? `${row.continuityErrors} continuity errors` : null,
      row.encoderStalled ? 'encoder stalled' : null,
      row.stale ? 'update overdue' : null,
    ].filter(Boolean).join(' · ') : '';
    output.textContent = !row ? 'No enabled stations' : !row.running ? 'Stopped' :
      row.error || (!row.playlist ? 'Starting…' :
        `${source} · ${new Date(row.segmentAt).toLocaleTimeString()} · ${health}${row.autoStart ? ' · auto-resume' : ''}`);
    summaryLine.textContent = summary
      ? `${summary.runningStations}/${summary.maxEncoders} encoders running · ${summary.retainedSegments} retained segments (${Math.round((summary.retainedBytes || 0) / 1024)} KiB) · ${summary.staleStations} stale · ${summary.stalledStations} stalled · ${summary.totalRestarts} restarts`
      : '';
    tableBody.replaceChildren();
    for (const station of stations) {
      const line = document.createElement('tr');
      cell(line, `${station.number ?? ''} ${station.name}`.trim());
      cell(line, station.running ? (station.stale ? 'Running (stale)' : 'Running') : 'Stopped');
      cell(line, station.running ? (station.source === 'render' ? `Export · ${station.episodeId}` : station.source === 'fallback' ? 'Station break' : '—') : '—');
      cell(line, station.sequence !== undefined && station.sequence !== null ? `${station.sequence}` : '—');
      cell(line, station.lastSegmentAt
        ? `${new Date(station.lastSegmentAt).toLocaleTimeString()} · ${station.lastSegmentBytes ?? 0} B · ${Number(station.lastSegmentDuration ?? 0).toFixed(2)} s`
        : '—');
      cell(line, station.running
        ? [station.continuityErrors ? `${station.continuityErrors} continuity errors` : 'continuity ok',
           station.encoderStalled ? 'stalled' : null, station.stale ? 'stale' : null,
           `${station.restarts ?? 0} restarts`, `${station.segmentsRetained ?? 0} seg / ${Math.round((station.retainedBytes || 0) / 1024)} KiB`].filter(Boolean).join(' · ')
        : '—');
      tableBody.append(line);
    }
    disabledLine.textContent = disabled.length
      ? `Disabled stations: ${disabled.map(s => `${s.name}${s.autoStart ? ' (auto-resume pending)' : ''}`).join(', ')}`
      : '';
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
        const wanted = [previous, rzPref('stationId')].find(id => id && data.stations.some(s => s.stationId === id));
        select.replaceChildren(...data.stations.map(s => new Option(s.name, s.stationId, false, s.stationId === wanted)));
        if (data.stations.some(s => s.stationId === previous)) select.value = previous;
      }
      stations = data.stations;
      disabled = data.disabledStations ?? [];
      summary = data.summary ?? null;
      if (action || !previous) error.textContent = '';
    } catch (err) {
      error.textContent = err.message;
      if (!action) {
        stations = [];
        disabled = [];
        summary = null;
        select.replaceChildren();
      }
    } finally {
      busy = false;
      show();
    }
  }
  select.onchange = () => { error.textContent = ''; show(); rzSet({stationId: select.value}); };
  window.addEventListener('rz:urlchange', event => {
    const wanted = event.detail?.context?.stationId || '';
    if (!wanted || wanted === select.value) return;
    if (![...select.options].some(o => o.value === wanted)) return;
    select.value = wanted;
    error.textContent = '';
    show();
  });
  button.onclick = () => update(selected()?.running ? 'stop' : 'start');
  update();
  setInterval(() => { if (!document.hidden && root.getClientRects().length) update(); }, 2500);
}
