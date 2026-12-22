import { gestures } from '/lib/motions.mjs';

const WORLD_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const CONTEXT_STORAGE_KEY = 'rizztv.unification.context';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function cleanWorld(value) {
  const raw = String(value ?? '').trim().toLowerCase();
  return WORLD_RE.test(raw) ? raw : '';
}

function withWorldQuery(route, world) {
  if (!world) return route;
  return `${route}${route.includes('?') ? '&' : '?'}world=${encodeURIComponent(world)}`;
}

// Initial world: the explicit ?world= query parameter, or (on the dedicated
// Universe page) the world stored in the shared shell context. The legacy
// Control room pane keeps its old behaviour and only honours ?world=.
function initialWorld() {
  const dedicated = location.pathname === '/universe.html';
  let raw = '';
  try {
    const fromUrl = new URLSearchParams(location.search).get('world');
    if (fromUrl !== null && fromUrl !== '') raw = fromUrl;
  } catch { /* ignore malformed URL */ }
  if (!raw && dedicated) {
    try {
      const stored = JSON.parse(localStorage.getItem(CONTEXT_STORAGE_KEY) || 'null');
      if (stored && typeof stored.universeWorld === 'string') raw = stored.universeWorld;
    } catch { /* storage may be unavailable */ }
  }
  if (!raw) return { world: '', invalidUrl: '' };
  const cleaned = cleanWorld(raw);
  return { world: cleaned, invalidUrl: cleaned ? '' : raw };
}

async function api(route, body) {
  let response;
  try {
    response = await fetch(`/api/universe/${route}`, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    } : { cache: 'no-store' });
  } catch {
    const error = new Error('Could not reach the universe API. Check that Studio is running.');
    error.status = 0;
    throw error;
  }
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok) {
    const error = new Error(data?.error || `Could not complete the universe request (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function mount(root) {
  if (!root || root.dataset.universeMounted === '1') return;
  root.dataset.universeMounted = '1';

  // The pane is also embedded in the legacy Control room, which does not link
  // universe.css in its own <head>; add it once here.
  if (!document.querySelector('link[rel="stylesheet"][href="/universe.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/universe.css';
    document.head.append(link);
  }

  root.innerHTML = `
    <div class="u-top">
      <h2>Story universe</h2>
      <div class="u-world-bar">
        <label class="u-world-label" for="u-world-select">World</label>
        <select data-world id="u-world-select"></select>
        <span class="u-world-new" data-world-new hidden>
          <label class="u-sr-only" for="u-world-input">New world tag</label>
          <input data-world-input id="u-world-input" type="text" maxlength="64" autocomplete="off" spellcheck="false" placeholder="new-world-tag">
          <button type="button" data-world-apply>Use world</button>
          <button type="button" data-world-cancel>Cancel</button>
        </span>
        <button type="button" data-refresh>Refresh</button>
      </div>
    </div>
    <p class="u-world-hint" data-world-hint></p>
    <p class="u-note" data-roster-note hidden></p>
    <p class="u-status" data-status role="status" aria-live="polite"></p>
    <div class="u-empty" data-empty hidden></div>
    <datalist id="u-roster-list" data-roster-list></datalist>
    <div class="u-grid">
      <section class="u-panel" id="u-characters" aria-label="Characters and relationships">
        <h3>Characters</h3>
        <p>Select a name to edit baseline notes. These are direction, not canon. Roster names come from episode cast lists; a profile alone grants no knowledge.</p>
        <ul data-people></ul>
        <form data-route="characters" novalidate>
          <label>Name<input name="name" list="u-roster-list" required maxlength="128" autocomplete="off" placeholder="Type or pick a roster name"></label>
          <label>Biography<textarea name="bio" maxlength="2000"></textarea></label>
          <label>Personality<input name="personality" maxlength="500" placeholder="Reserved, observant"></label>
          <label>Emotion<input name="emotion" maxlength="128"></label>
          <label>Goals<input name="goals" maxlength="500"></label>
          <label>Appearance &amp; wardrobe<input name="appearance" maxlength="500"></label>
          <label>History<textarea name="history" maxlength="2000"></textarea></label>
          <label>Performance direction<input name="direction" maxlength="500" placeholder="Pause before answering"></label>
          <label>Signature gesture<select name="gesture"></select></label>
          <details><summary>Advanced character bible</summary>
            <label>Motivations<input name="motivations" maxlength="1000" placeholder="Keep the diner open through winter"></label>
            <label>Ambitions<input name="ambitions" maxlength="1000"></label>
            <label>Quirks<input name="quirks" maxlength="500"></label>
            <label>Habits<input name="habits" maxlength="500"></label>
            <label>Employment<input name="employment" maxlength="200"></label>
            <label>Skills<input name="skills" maxlength="1000"></label>
            <label>Family<input name="family" maxlength="1000"></label>
            <label>Secrets<input name="secrets" maxlength="1000"></label>
            <label>Reputation<input name="reputation" maxlength="1000"></label>
            <label>Possessions<input name="possessions" maxlength="1000"></label>
            <label>Performance &amp; look preferences<input name="preferences" maxlength="1000"></label>
            <label>Ongoing conflicts<input name="conflicts" maxlength="1000"></label>
            <label>Unresolved arcs<input name="arcs" maxlength="1000"></label>
          </details>
          <button type="submit">Save character</button>
        </form>
        <h3>Relationships</h3>
        <p>One direction per link: May can trust Jo while Jo doubts May. Both names are added to the active world when you save.</p>
        <form data-route="relationships" novalidate>
          <label>From<select name="from" required></select></label>
          <label>To<select name="to" required></select></label>
          <label>Relationship<input name="label" placeholder="Mentors, trusts, owes…" required maxlength="500"></label>
          <button type="submit">Save relationship</button>
        </form>
        <ul data-links></ul>
        <h3>Relationship graph</h3>
        <svg data-graph viewBox="0 0 640 320" role="img" aria-label="Directed character relationship graph"></svg>
      </section>
      <section class="u-panel" id="u-propose" aria-label="Proposed events">
        <h3>Propose an event</h3>
        <p>Only the winning episode’s proposals become canon when the poll closes. Events created here are always proposals; publishing happens when a poll wins in the audience moderation tools.</p>
        <form data-route="events" novalidate>
          <label>Episode<select name="episodeId" required></select></label>
          <label>Caused by<select name="causeId"></select></label>
          <details><summary>Relationship after publication</summary>
            <label>From<select name="changedFrom"></select></label>
            <label>To<select name="changedTo"></select></label>
            <label>New relationship<input name="bond" maxlength="128" placeholder="Select both as witnesses"></label>
          </details>
          <label>What happens?<textarea name="summary" required maxlength="2000"></textarea></label>
          <fieldset><legend>Witnesses · leave empty for none</legend><div data-witnesses class="u-witnesses"></div></fieldset>
          <label>Update one checked witness on publication<select name="reactor"></select></label>
          <label>New emotion<input name="emotion" maxlength="128"></label>
          <label>New goals<input name="goals" maxlength="500"></label>
          <label>New appearance<input name="appearance" maxlength="500"></label>
          <label>New motivations<input name="motivations" maxlength="1000"></label>
          <label>New reputation<input name="reputation" maxlength="1000"></label>
          <label>New unresolved arcs<input name="arcs" maxlength="1000"></label>
          <button type="submit">Propose event</button>
        </form>
        <h3>Proposed</h3><ul data-proposed></ul>
      </section>
      <section class="u-panel" id="u-canon" aria-label="Published canon and continuity">
        <h3>Published canon</h3><ul data-published></ul>
        <h3>Who knows what?</h3>
        <label>Character<select data-viewer></select></label>
        <ul data-knowledge></ul>
        <h3>Performance suggestion</h3>
        <p>Baseline with published changes. Copy the suggested motion for reuse.</p>
        <ul data-performance></ul>
        <label>Motion JSON<textarea readonly rows="4" data-motion></textarea></label>
        <h3>Continuity analysis</h3>
        <ul data-analysis></ul>
        <h3>Revision history</h3>
        <p class="u-revision-row"><span data-revision></span> <button type="button" data-undo>Undo last change</button></p>
        <ul data-history></ul>
      </section>
    </div>`;

  const find = selector => root.querySelector(selector);
  // The dedicated page already has an <h1>Story universe</h1>; keep the legacy
  // Control room pane heading unchanged.
  if (location.pathname === '/universe.html') {
    const heading = root.querySelector('.u-top h2');
    if (heading) heading.textContent = 'World workspace';
  }
  const viewer = find('[data-viewer]');
  const status = find('[data-status]');
  const worldSelect = find('[data-world]');
  const newWorldBox = find('[data-world-new]');
  const worldInput = find('[data-world-input]');
  const profile = find('[data-route=characters]');
  const relationshipForm = find('[data-route=relationships]');
  const proposal = find('[data-route=events]');
  const reactionFields = ['emotion', 'goals', 'appearance', 'motivations', 'reputation', 'employment', 'possessions', 'skills', 'conflicts', 'arcs'];

  const start = initialWorld();
  let world = start.world;
  let worlds = [];
  let revision = 0;
  let hasLoaded = false;
  let lastState = null;
  let lastRefreshError = null;
  let submitting = false;
  let rosterCount = 0;
  let episodeCount = 0;
  let historyCount = 0;

  options(profile.elements.gesture, [['', 'Infer from emotion'], ...gestures.map(g => [g, g])]);
  find('[data-motion]').onclick = event => event.target.select();

  function setStatus(message, tone = '') {
    status.textContent = message || '';
    status.dataset.tone = tone;
  }

  function report(error) {
    const message = error && error.message ? error.message : String(error || 'Unknown error');
    setStatus(message, 'error');
    if (error && error.status !== undefined) status.dataset.httpStatus = String(error.status);
    else delete status.dataset.httpStatus;
  }

  function options(select, choices) {
    if (!select) return;
    const previous = select.value;
    select.replaceChildren(...choices.map(([value, label]) => new Option(label, value)));
    if (choices.some(([value]) => value === previous)) select.value = previous;
  }

  function list(selector, items, render, emptyText = 'None yet.') {
    const ul = find(selector);
    ul.replaceChildren();
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'u-empty-item';
      li.textContent = emptyText;
      ul.append(li);
      return;
    }
    for (const item of items) {
      const li = document.createElement('li');
      li.append(render(item));
      ul.append(li);
    }
  }

  function describe(events) {
    const summaries = new Map(events.map(e => [e.id, e.summary]));
    return e => {
      const cause = e.causeId ? ` · Because: ${summaries.get(e.causeId)}` : '';
      const change = e.reaction ? ` · ${e.reaction.name}: ${reactionFields
        .filter(k => e.reaction[k]).map(k => `${k} → ${e.reaction[k]}`).join('; ')}` : '';
      const bond = e.relationship ? ` · ${e.relationship.from} → ${e.relationship.to}: ${e.relationship.label}` : '';
      return `${e.episodeTitle}: ${e.summary}${cause}${change}${bond}`;
    };
  }

  function publishStats(characters, relationships, events) {
    const counts = {
      characters: characters.length,
      relationships: relationships.length,
      proposed: events.filter(e => e.status === 'proposed').length,
      published: events.filter(e => e.status === 'published').length,
      worlds: worlds.length,
      revision,
    };
    for (const el of document.querySelectorAll('[data-universe-stat]')) {
      const key = el.dataset.universeStat;
      if (Object.hasOwn(counts, key)) el.textContent = String(counts[key]);
    }
    window.dispatchEvent(new CustomEvent('rz:universe-state', { detail: { world, revision, counts } }));
  }

  function renderWorldControls() {
    const choices = [['', 'All worlds'], ...worlds.map(w => [w, w])];
    if (world && !worlds.includes(world)) choices.push([world, `${world} (new — no entries yet)`]);
    choices.push(['__new__', 'New world…']);
    worldSelect.replaceChildren(...choices.map(([value, label]) => new Option(label, value)));
    worldSelect.value = world;
    find('[data-world-hint]').textContent = world
      ? `Showing only entries tagged “${world}”. Characters, relationships and proposals you save here are tagged with this world; character names still come from the full episode roster.`
      : 'Showing every world. Pick a world to filter the view and tag new entries, or choose “New world…” to start a world tag.';
    if (!world) newWorldBox.hidden = true;
  }

  function updateEmptyState(characters, roster) {
    const box = find('[data-empty]');
    const note = find('[data-roster-note]');
    if (roster.length === 0) {
      box.hidden = false;
      box.className = 'u-empty';
      box.innerHTML = '<strong>No roster characters yet.</strong> The roster comes from TV episode cast lists. Add cast in <a href="/produce.html">TV Producer</a> or the Network workspace, then press Refresh — roster names appear here automatically.';
    } else {
      box.hidden = true;
      box.className = 'u-empty';
      box.textContent = '';
    }
    if (world && characters.length === 0 && roster.length > 0) {
      note.hidden = false;
      note.textContent = `No characters are tagged in “${world}” yet. Save a character below, or propose an event or relationship, to bring roster names into this world — ${roster.length} roster names are available.`;
    } else {
      note.hidden = true;
      note.textContent = '';
    }
  }

  let knowledgeRequest = 0;
  async function knowledge() {
    const request = ++knowledgeRequest;
    find('[data-knowledge]').textContent = '';
    find('[data-performance]').textContent = '';
    find('[data-motion]').value = '';
    if (!viewer.value) return;
    const { events: rawEvents, current = {}, sources = {}, suggestion = {} } = await api(withWorldQuery(`performance?name=${encodeURIComponent(viewer.value)}`, world));
    if (request !== knowledgeRequest) return;
    const events = Array.isArray(rawEvents) ? rawEvents : [];
    list('[data-knowledge]', events, describe(events), 'No published events witnessed by this character yet.');
    const notes = ['emotion', 'personality', 'goals', 'motivations', 'ambitions', 'appearance', 'direction',
      'quirks', 'habits', 'employment', 'skills', 'family', 'secrets', 'reputation', 'possessions', 'preferences',
      'conflicts', 'arcs'].filter(k => current[k]).map(k => {
      const source = events.find(e => e.id === sources[k]);
      return `${k}: ${current[k]}${source ? ` (${source.episodeTitle})` : ''}`;
    });
    if (suggestion.gesture) {
      const intensity = Number.isFinite(Number(suggestion.intensity)) ? `${Math.round(Number(suggestion.intensity) * 100)}% intensity` : 'default intensity';
      notes.push(`${suggestion.gesture} · ${intensity}${suggestion.pace ? ` · ${suggestion.pace} pace` : ''}${suggestion.posture ? ` · ${suggestion.posture} posture` : ''}`);
    }
    list('[data-performance]', notes, note => note, 'No profile notes yet.');
    find('[data-motion]').value = suggestion.motion ? JSON.stringify(suggestion.motion, null, 2) : '';
  }

  function renderGraph(characters, relationships, onSelect) {
    const svg = find('[data-graph]');
    const NS = 'http://www.w3.org/2000/svg';
    svg.replaceChildren();
    const add = (name, attrs, text) => {
      const el = document.createElementNS(NS, name);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (text !== undefined) el.textContent = text;
      svg.append(el);
      return el;
    };
    const defs = add('defs', {});
    const marker = document.createElementNS(NS, 'marker');
    Object.entries({ id: 'u-arrow', markerWidth: '8', markerHeight: '8', refX: '7', refY: '3', orient: 'auto', markerUnits: 'userSpaceOnUse' }).forEach(([k, v]) => marker.setAttribute(k, v));
    const arrow = document.createElementNS(NS, 'path');
    arrow.setAttribute('d', 'M0 0L6 3L0 6Z');
    arrow.setAttribute('class', 'u-graph-arrow');
    marker.append(arrow);
    defs.append(marker);
    const title = document.createElementNS(NS, 'title');
    title.textContent = 'Directed relationships; click or press Enter on a node to inspect that character.';
    svg.append(title);
    if (!characters.length) {
      add('text', { x: 16, y: 30, class: 'u-graph-empty' }, world ? `No characters tagged in ${world} yet.` : 'No characters yet.');
      return;
    }
    const shown = characters.slice(0, 24);
    const cx = 320, cy = 160, rx = 250, ry = 116;
    const pos = new Map(shown.map((c, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / shown.length;
      return [c.name, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) }];
    }));
    for (const rel of relationships) {
      if (!pos.has(rel.from) || !pos.has(rel.to)) continue;
      const a = pos.get(rel.from), b = pos.get(rel.to);
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const sx = a.x + dx / len * 25, sy = a.y + dy / len * 25, ex = b.x - dx / len * 28, ey = b.y - dy / len * 28;
      add('line', { x1: sx, y1: sy, x2: ex, y2: ey, class: 'u-edge', 'marker-end': 'url(#u-arrow)' });
      add('text', { x: (sx + ex) / 2, y: (sy + ey) / 2 - 5, class: 'u-edge-label' }, rel.label.slice(0, 24));
    }
    for (const { name } of shown) {
      const p = pos.get(name);
      const circle = add('circle', { cx: p.x, cy: p.y, r: 22, class: 'u-node', tabindex: '0', role: 'button', 'aria-label': `Inspect ${name}` });
      circle.addEventListener('click', () => onSelect?.(name));
      circle.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect?.(name); }
      });
      add('text', { x: p.x, y: p.y + 4, class: 'u-node-label', 'pointer-events': 'none' }, name.split(' ')[0].slice(0, 10));
    }
    if (characters.length > shown.length) {
      add('text', { x: 12, y: 312, class: 'u-graph-empty' }, `+${characters.length - shown.length} more characters not shown in the graph`);
    }
  }

  async function refresh() {
    const refreshBtn = find('[data-refresh]');
    const emptyBox = find('[data-empty]');
    refreshBtn.disabled = true;
    root.setAttribute('aria-busy', 'true');
    if (!hasLoaded) {
      emptyBox.hidden = false;
      emptyBox.className = 'u-empty';
      emptyBox.textContent = 'Loading universe…';
    }
    try {
      const [saved, rosterState] = await Promise.all([
        api(withWorldQuery('state', world)),
        world ? api('state') : Promise.resolve(null),
      ]);
      hasLoaded = true;
      lastRefreshError = null;
      lastState = saved;
      revision = saved.revision || 0;
      worlds = Array.isArray(saved.worlds) ? saved.worlds : [];
      const characters = Array.isArray(saved.characters) ? saved.characters : [];
      const relationships = Array.isArray(saved.relationships) ? saved.relationships : [];
      const events = Array.isArray(saved.events) ? saved.events : [];
      const episodes = Array.isArray(saved.episodes) ? saved.episodes : [];
      const roster = rosterState && Array.isArray(rosterState.characters) ? rosterState.characters : characters;
      const rosterNames = roster.map(c => c.name);
      rosterCount = rosterNames.length;
      episodeCount = episodes.length;

      renderWorldControls();
      const nameChoices = rosterNames.map(name => [name, name]);
      for (const select of [viewer, relationshipForm.elements.from, relationshipForm.elements.to]) options(select, nameChoices);
      options(proposal.elements.episodeId, episodes.map(e => [e.id, e.title]));
      options(proposal.elements.reactor, [['', 'No change'], ...nameChoices]);
      for (const field of ['changedFrom', 'changedTo']) options(proposal.elements[field], [['', 'No change'], ...nameChoices]);
      options(proposal.elements.causeId, [['', 'No linked cause'], ...events.filter(e => e.status === 'published')
        .map(e => [e.id, `${e.episodeTitle}: ${e.summary}`])]);
      find('[data-roster-list]').replaceChildren(...rosterNames.map(name => new Option(name)));
      relationshipForm.querySelector('button').disabled = rosterNames.length < 2;
      proposal.querySelector('button').disabled = !episodes.length;

      const selectedWitnesses = new FormData(proposal).getAll('witnesses');
      const witnessBox = find('[data-witnesses]');
      if (roster.length) {
        witnessBox.replaceChildren(...roster.map(({ name }) => {
          const label = document.createElement('label');
          const input = document.createElement('input');
          Object.assign(input, { type: 'checkbox', name: 'witnesses', value: name, checked: selectedWitnesses.includes(name) });
          label.append(input, name);
          return label;
        }));
      } else {
        const hint = document.createElement('span');
        hint.className = 'u-hint';
        hint.textContent = 'No roster names yet.';
        witnessBox.replaceChildren(hint);
      }

      function loadProfile(character) {
        if (!character) return;
        for (const field of profile.elements) if (field.name) field.value = character[field.name] || '';
      }
      profile.elements.namedItem('name').onchange = event => {
        const existing = characters.find(c => c.name === event.target.value.trim());
        if (existing) loadProfile(existing);
      };
      list('[data-people]', characters, character => {
        const { name, bio } = character;
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.textContent = name;
        edit.className = 'u-person-link';
        edit.onclick = () => {
          loadProfile(character);
          viewer.value = name;
          knowledge().catch(report);
          profile.elements.bio.focus();
        };
        const entry = document.createDocumentFragment();
        entry.append(edit, bio ? ` ${bio}` : '');
        return entry;
      }, world ? `No characters tagged in ${world} yet.` : 'No characters yet.');
      list('[data-links]', relationships, r => `${r.from} → ${r.to}: ${r.label}`, 'No relationships yet.');
      renderGraph(characters, relationships, name => {
        loadProfile(characters.find(c => c.name === name));
        viewer.value = name;
        knowledge().catch(report);
        profile.elements.bio.focus();
      });
      const detail = describe(events);
      for (const stage of ['proposed', 'published']) {
        list(`[data-${stage}]`, events.filter(e => e.status === stage).reverse(),
          e => `${detail(e)} · Witnesses: ${e.witnesses.join(', ') || 'none'}`,
          stage === 'proposed' ? 'No proposed events yet.' : 'No published canon yet.');
      }

      const [analysis, past] = await Promise.all([api(withWorldQuery('analysis', world)), api('history')]);
      const history = Array.isArray(past.history) ? past.history : [];
      historyCount = history.length;
      find('[data-revision]').textContent = `Revision ${revision}${world ? ` · world ${world}` : ''}`;
      find('[data-undo]').disabled = !history.length;
      list('[data-history]', history.slice().reverse(),
        entry => `r${entry.revision} · ${entry.action} · ${new Date(entry.at).toLocaleString()}`, 'No earlier revisions.');
      const counts = analysis.counts || {};
      const analysisLines = [
        `${counts.characters ?? roster.length} cast · ${counts.relationships ?? relationships.length} relationships · ${counts.proposedEvents ?? 0} proposed · ${counts.publishedEvents ?? 0} published${world ? ` · world ${world}` : ''}`,
        ...(analysis.unresolved || []).map(item => `Unresolved arc — ${item.name}: ${Object.values(item.fields).join(' | ')}`),
        ...(analysis.contradictions || []).map(line => `Check: ${line}`),
        ...(analysis.suggestions || [])
      ];
      list('[data-analysis]', analysisLines, line => line, 'No continuity notes.');
      publishStats(characters, relationships, events);
      updateEmptyState(characters, roster);
      await knowledge().catch(report);
    } catch (error) {
      lastRefreshError = error;
      report(error);
      if (!hasLoaded) {
        emptyBox.hidden = false;
        emptyBox.className = 'u-empty u-empty-error';
        emptyBox.innerHTML = `<strong>Could not load the universe.</strong> ${escapeHtml(error.message || String(error))} Press Refresh to try again.`;
      }
    } finally {
      refreshBtn.disabled = false;
      root.removeAttribute('aria-busy');
    }
  }

  function syncWorldUrl() {
    try {
      const shell = window.RizzShell;
      if (shell && typeof shell.setContext === 'function') shell.setContext({ universeWorld: world });
    } catch { /* shell context is convenience */ }
    if (location.pathname !== '/universe.html') return;
    try {
      const url = new URL(location.href);
      if (world) url.searchParams.set('world', world);
      else url.searchParams.delete('world');
      history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
    } catch { /* URL sync is convenience; state stays authoritative */ }
  }

  async function changeWorld(next) {
    const cleaned = cleanWorld(next);
    if (cleaned === world) { renderWorldControls(); return; }
    world = cleaned;
    knowledgeRequest++;
    setStatus('Loading…');
    syncWorldUrl();
    await refresh();
    if (lastRefreshError) return;
    setStatus(world
      ? `Filtered to world “${world}”. Characters, relationships and proposals you save below are tagged with this world.`
      : 'Showing all worlds.', world ? 'info' : '');
  }

  function applyNewWorld() {
    const cleaned = cleanWorld(worldInput.value);
    if (!cleaned) {
      report(new Error('World tags use 1–64 lowercase letters, numbers, hyphens or underscores (for example neon-harbor).'));
      worldInput.focus();
      return;
    }
    newWorldBox.hidden = true;
    worldInput.value = '';
    changeWorld(cleaned).catch(report);
  }

  // Keep the first shell context aligned with the world this pane resolved
  // (for example after an invalid ?world= value was ignored).
  const syncShellWorld = () => {
    try {
      const shell = window.RizzShell;
      if (!shell || typeof shell.getContext !== 'function' || typeof shell.setContext !== 'function') return;
      if (shell.getContext().universeWorld !== world) shell.setContext({ universeWorld: world });
    } catch { /* ignore */ }
  };
  window.addEventListener('rz:shell-ready', syncShellWorld, { once: true });

  worldSelect.addEventListener('change', () => {
    const value = worldSelect.value;
    if (value === '__new__') {
      worldSelect.value = world;
      newWorldBox.hidden = false;
      worldInput.value = '';
      worldInput.focus();
      return;
    }
    newWorldBox.hidden = true;
    changeWorld(value).catch(report);
  });
  find('[data-world-apply]').addEventListener('click', applyNewWorld);
  find('[data-world-cancel]').addEventListener('click', () => {
    newWorldBox.hidden = true;
    worldInput.value = '';
    worldSelect.value = world;
    setStatus('');
  });
  worldInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); applyNewWorld(); }
    else if (event.key === 'Escape') { event.preventDefault(); find('[data-world-cancel]').click(); }
  });

  root.addEventListener('submit', async event => {
    const form = event.target.closest('form[data-route]');
    if (!form || ![profile, proposal, relationshipForm].includes(form)) return;
    event.preventDefault();
    if (submitting) return;
    const fields = new FormData(form);
    const isProposal = form === proposal;
    let body = Object.fromEntries(fields);
    if (isProposal) {
      const { episodeId, summary, causeId, reactor, emotion, goals, appearance,
        motivations, reputation, arcs } = body;
      body = { episodeId, summary, witnesses: fields.getAll('witnesses'), revision };
      if (causeId) body.causeId = causeId;
      if (fields.get('bond')) body.relationship = { from: fields.get('changedFrom'), to: fields.get('changedTo'), label: fields.get('bond') };
      if (reactor && (emotion || goals || appearance || motivations || reputation || arcs)) {
        body.reaction = { name: reactor, emotion, goals, appearance, motivations, reputation, arcs };
      }
    } else {
      body.revision = revision;
    }
    if (world) body.world = world;

    const button = form.querySelector('button[type=submit], button:not([type])');
    const idleLabel = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = isProposal ? 'Proposing…' : 'Saving…'; }
    submitting = true;
    setStatus(isProposal ? 'Proposing event…' : 'Saving…');

    const restore = () => {
      if (!button) return;
      button.textContent = idleLabel;
      button.disabled = isProposal ? episodeCount < 1 : form === relationshipForm ? rosterCount < 2 : false;
    };

    try {
      await api(form.dataset.route, body);
      form.reset();
      await refresh();
      setStatus(isProposal
        ? 'Event proposed. Only the winning episode’s proposals become canon when the poll closes.'
        : `Saved${world ? ` in world “${world}”` : ''}.`, 'success');
    } catch (error) {
      if (error.status === 409) {
        await refresh();
        setStatus(`Universe changed elsewhere (${error.message}). The view was refreshed to revision ${revision || 0} — review your entry and save again.`, 'error');
      } else {
        report(error);
      }
    } finally {
      submitting = false;
      restore();
    }
  });

  find('[data-undo]').onclick = async () => {
    const undoBtn = find('[data-undo]');
    if (undoBtn.disabled || submitting) return;
    undoBtn.disabled = true;
    setStatus('Undoing last change…');
    try {
      await api('undo', { revision, steps: 1 });
      await refresh();
      setStatus('Undid last universe change.', 'success');
    } catch (error) {
      if (error.status === 409) {
        await refresh();
        setStatus(`Could not undo: ${error.message} The view was refreshed to the latest revision — try again.`, 'error');
      } else {
        report(error);
      }
      if (historyCount < 1) undoBtn.disabled = true;
    }
  };

  viewer.onchange = () => knowledge().catch(report);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#universe') refresh().catch(report);
  });
  find('[data-refresh]').onclick = () => {
    setStatus('');
    refresh().catch(report);
  };

  refresh().then(() => {
    if (!start.invalidUrl || lastRefreshError) return;
    setStatus(`Ignored invalid world filter “${start.invalidUrl}”. World tags use 1–64 lowercase letters, numbers, hyphens or underscores.`, 'warning');
  });
}

const root = document.querySelector('#universe');
if ((location.pathname === '/control.html' || location.pathname === '/universe.html') && root) mount(root);

export { mount as mountUniverse };
