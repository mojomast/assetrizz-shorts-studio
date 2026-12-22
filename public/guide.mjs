import { schedule } from '/lib/schedule.mjs';

const span = 120000;
const step = 15000;
const key = 'rizztv.reminders';
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium', hourCycle: 'h23' });
const day = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const liveStart = () => Math.floor(Date.now() / step) * step;
const label = station => `${station.number} · ${station.name}`;
const range = (start, end) => `${clock.format(start)} – ${clock.format(end)}`;
const idOf = ({ station, start, episode }) => `${station.id}:${start}:${episode.id}`;

function node(tag, cls, text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}

function loadReminders() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return new Set(saved.filter(id => typeof id === 'string'));
  } catch { return new Set(); }
}

function mount(root) {
  root.innerHTML = `
    <details>
      <summary aria-keyshortcuts="g">Program schedule</summary>
      <div class="eg-tools">
        <strong class="eg-range" role="status"></strong>
        <div class="eg-actions">
          <button type="button" class="eg-back" aria-label="Previous two minutes">‹ Earlier</button>
          <button type="button" class="eg-now" aria-label="Jump to now">Now</button>
          <button type="button" class="eg-forward" aria-label="Next two minutes">Later ›</button>
        </div>
      </div>
      <div class="eg-scroll" role="region" aria-label="Program timeline" tabindex="0">
        <div class="eg-table"></div>
      </div>
      <p class="eg-hint">Choose a program for details. Use the arrow keys to move between shows and channels.</p>
    </details>
    <dialog aria-labelledby="eg-title">
      <p class="eg-station"></p>
      <h2 id="eg-title"></h2>
      <p class="eg-when"></p>
      <p class="eg-cast"></p>
      <div class="eg-actions">
        <button type="button" class="eg-watch">Watch channel live</button>
        <button type="button" class="eg-remind"></button>
        <button type="button" class="eg-close">Close</button>
      </div>
      <p class="eg-note" role="status"></p>
    </dialog>
    <div class="eg-alerts" role="region" aria-label="Program reminders" aria-live="polite"></div>`;
  const find = selector => root.querySelector(selector);
  const details = find('details'), dialog = find('dialog'), table = find('.eg-table');
  const scroll = find('.eg-scroll'), remind = find('.eg-remind'), alerts = find('.eg-alerts');
  let channels = [], select, selected, rows = [], start = liveStart(), follow = true, tunedId = null;
  let reminders = loadReminders();

  function save() {
    try { localStorage.setItem(key, JSON.stringify([...reminders])); }
    catch { find('.eg-note').textContent = 'Browser storage unavailable. Reminders last until this page closes.'; }
  }

  function resolve(id) {
    const [stationId, time] = id.split(':');
    const channel = channels.find(ch => ch.station.id === stationId);
    const slot = channel?.at(Number(time));
    if (!slot) return null;
    const program = { ...slot, station: channel.station };
    return idOf(program) === id ? program : null;
  }

  function notify(program) {
    const card = node('div', 'eg-alert');
    const watch = node('button', 'eg-watch', 'Watch live');
    const dismiss = node('button', '', 'Dismiss');
    const refresh = () => {
      const live = Date.now() < program.end;
      card.firstChild.textContent = `${live ? 'Starting now' : 'Ended'} · ${program.episode.title} on ${program.station.name}`;
      watch.hidden = !live;
    };
    card.append(node('strong', ''), watch, dismiss);
    watch.onclick = () => { select(program.station.id); card.remove(); };
    dismiss.onclick = () => card.remove();
    refresh();
    alerts.append(card);
    setTimeout(refresh, Math.max(0, program.end - Date.now()));
  }

  function checkReminders(now) {
    let changed = false;
    for (const id of reminders) {
      const program = resolve(id);
      if (program && now < program.start) continue;
      if (program && now < program.end) notify(program);
      reminders.delete(id);
      changed = true;
    }
    if (changed) save();
  }

  function updateDetail(now) {
    const future = selected.start > now;
    const status = future ? 'Upcoming' : selected.end > now ? 'On air' : 'Ended';
    find('.eg-when').textContent = `${status} · ${day.format(selected.start)} · ${range(selected.start, selected.end)}`;
    remind.hidden = !future;
    remind.textContent = reminders.has(idOf(selected)) ? 'Cancel reminder' : 'Remind me';
    if (!future) find('.eg-note').textContent = '';
  }

  function show(program) {
    selected = program;
    find('.eg-station').textContent = label(program.station);
    find('#eg-title').textContent = program.episode.title;
    find('.eg-cast').textContent = `${program.episode.kind} · ${program.episode.cast.join(' & ')}`;
    find('.eg-note').textContent = 'Reminders appear in this viewer while the page is open.';
    updateDetail(Date.now());
    if (!dialog.open) dialog.showModal();
  }

  remind.onclick = () => {
    if (Date.now() >= selected.start) return;
    const id = idOf(selected);
    if (!reminders.delete(id)) reminders.add(id);
    find('.eg-note').textContent = reminders.has(id) ? 'Reminder set. Keep the viewer open.' : 'Reminder canceled.';
    save();
    tick();
  };
  find('.eg-close').onclick = () => dialog.close();
  find('.eg-watch').onclick = () => { dialog.close(); select(selected.station.id); };
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });

  // Keep the currently tuned channel marked in the timeline without re-rendering it.
  function markTuned() {
    for (const button of table.querySelectorAll('.eg-channel[data-station]')) {
      const on = button.dataset.station === tunedId;
      button.classList.toggle('eg-tuned', on);
      if (button.dataset.label) button.setAttribute('aria-label', button.dataset.label + (on ? ', currently tuned' : ''));
    }
  }
  window.addEventListener('tune', event => {
    tunedId = event.detail?.station?.id ?? null;
    markTuned();
  });

  function buildRow({ station, at }) {
    const row = node('div', 'eg-row');
    row.style.setProperty('--brand', station.accent);
    const tune = node('button', 'eg-channel', label(station));
    tune.dataset.station = station.id;
    tune.dataset.label = `Watch ${label(station)} live`;
    tune.setAttribute('aria-label', tune.dataset.label);
    tune.onclick = () => select(station.id);
    const track = node('div', 'eg-track');
    row.append(tune, track);
    const cells = [];
    // Very thin slivers at the window edges are not usable touch targets; leave them out.
    const minVisible = span * 24 / 820;
    let cursor = Math.max(start, station.start);
    while (cursor < start + span) {
      const slot = at(cursor);
      if (!slot || slot.end <= cursor) break;
      const program = { station, ...slot };
      const end = Math.min(slot.end, start + span);
      const narrow = end - cursor < minVisible && (cursor === start || end === start + span);
      if (narrow && !(slot.start <= Date.now() && Date.now() < slot.end)) { cursor = end; continue; }
      const cell = node('button', 'eg-cell');
      if (narrow) cell.classList.add('eg-edge');
      cell.style.left = `${100 * (cursor - start) / span}%`;
      cell.style.width = `${100 * (end - cursor) / span}%`;
      cell.title = `${station.name} · ${slot.episode.title} · ${range(slot.start, slot.end)}`;
      cell.setAttribute('aria-haspopup', 'dialog');
      cell.append(node('strong', '', slot.episode.title), node('small', '', clock.format(slot.start)));
      cell.onclick = () => show(program);
      cells.push({ cell, program, id: idOf(program) });
      track.append(cell);
      cursor = end;
    }
    if (!cells.length) track.append(node('span', 'eg-off', 'Off air'));
    table.append(row);
    return cells;
  }

  function render(reset = false) {
    const focused = document.activeElement;
    const prior = rows.flat().find(item => item.cell === focused);
    find('.eg-range').textContent = `${day.format(start)} · ${range(start, start + span)}`;
    const axis = node('div', 'eg-row eg-axis');
    const ruler = node('div', 'eg-ruler');
    for (let t = start; t < start + span; t += step) ruler.append(node('span', '', clock.format(t)));
    axis.append(node('span', 'eg-channel', 'Local time'), ruler);
    table.replaceChildren(axis);
    rows = channels.map(buildRow);
    if (!rows.length) table.append(node('p', 'eg-off', 'No channels available.'));
    if (reset) scroll.scrollLeft = 0;
    if (prior) (rows.flat().find(item => item.id === prior.id)?.cell ?? scroll).focus();
    markTuned();
    paint(Date.now());
  }

  function paint(now) {
    table.classList.toggle('eg-live', now >= start && now < start + span);
    table.style.setProperty('--position', `${100 * (now - start) / span}%`);
    for (const row of rows) {
      for (const { cell, program, id } of row) {
        const current = program.start <= now && now < program.end;
        const saved = reminders.has(id);
        if (cell.getAttribute('aria-current') === String(current) && cell.classList.contains('eg-saved') === saved) continue;
        cell.setAttribute('aria-current', String(current));
        cell.classList.toggle('eg-saved', saved);
        cell.setAttribute('aria-label', `${cell.title}${current ? ', on air' : ''}${saved ? ', reminder set' : ''}`);
      }
    }
  }

  function tick() {
    const now = Date.now();
    checkReminders(now);
    if (dialog.open) updateDetail(now);
    if (!details.open) return;
    if (follow && (now < start || now >= start + span) && !dialog.open && !table.contains(document.activeElement)) {
      start = liveStart();
      render(true);
    } else paint(now);
  }

  table.onkeydown = event => {
    const y = rows.findIndex(row => row.some(item => item.cell === event.target));
    if (y < 0 || !event.key.startsWith('Arrow')) return;
    event.preventDefault();
    const row = rows[y], x = row.findIndex(item => item.cell === event.target);
    const t = Math.max(row[x].program.start, start);
    const direction = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
    const target = ['ArrowLeft', 'ArrowRight'].includes(event.key) ? row[x + direction]
      : rows[y + direction]?.find(item => item.program.end > t);
    target?.cell.focus();
  };
  function move(delta) {
    follow = delta === 0;
    start = follow ? liveStart() : start + delta;
    render(true);
  }
  find('.eg-back').onclick = () => move(-span);
  find('.eg-forward').onclick = () => move(span);
  find('.eg-now').onclick = () => move(0);
  details.ontoggle = () => {
    if (details.open) {
      if (follow) start = liveStart();
      render(true);
    }
  };
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { reminders = loadReminders(); tick(); }
  });
  setInterval(tick, 500);

  return (network, callback, tuned) => {
    select = callback;
    if (typeof tuned === 'string') tunedId = tuned;
    channels = network.stations.filter(station => station.enabled).sort((a, b) => a.number - b.number)
      .map(station => ({ station, at: schedule(network, station) }));
    if (dialog.open) {
      const program = resolve(idOf(selected));
      if (program) show(program);
      else dialog.close();
    }
    if (details.open) render();
    tick();
  };
}

let update;
export function updateGuide(network, selectChannelIdCallback, tunedStationId) {
  const root = document.getElementById('gridGuide');
  if (!root) return;
  update ??= mount(root);
  update(network, selectChannelIdCallback, tunedStationId);
}
