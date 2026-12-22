import { gestures } from '/lib/motions.mjs';

async function api(route, body) {
  const response = await fetch(`/api/universe/${route}`, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not load universe.');
  return data;
}

function mount(root) {
  root.innerHTML = `
    <style>
      #universe .u-grid {display:grid;gap:1.25rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));overflow-wrap:anywhere}
      #universe .u-grid > div {min-width:0}
      #universe form,#universe label {display:grid;gap:.45rem;margin-bottom:.5rem}
      #universe :is(select,textarea,input:not([type=checkbox])) {box-sizing:border-box;width:100%;min-width:0;font:inherit}
      #universe fieldset {min-width:0;border:1px solid #8886}
      #universe fieldset label {display:inline-flex;align-items:center;margin-right:1rem}
      #universe input[type=checkbox] {width:auto}
      #universe ul {padding-left:1.2em;max-height:17rem;overflow:auto}
      #universe li {margin-bottom:.5rem}
      #universe h2 {display:flex;align-items:center;justify-content:space-between;gap:1em}
    </style>
    <h2>Story universe <button type="button" data-refresh>Refresh</button></h2>
    <p role="status"></p>
    <div class="u-grid">
      <div><h3>Characters</h3>
        <p>Select a name to edit baseline notes. These are direction, not canon.</p>
        <ul data-people></ul>
        <form data-route="characters">
          <label>Name<input name="name" required maxlength="128"></label>
          <label>Biography<textarea name="bio" maxlength="2000"></textarea></label>
          <label>Personality<input name="personality" maxlength="500" placeholder="Reserved, observant"></label>
          <label>Emotion<input name="emotion" maxlength="128"></label>
          <label>Goals<input name="goals" maxlength="500"></label>
          <label>Appearance & wardrobe<input name="appearance" maxlength="500"></label>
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
          <button>Save character</button>
        </form>
        <h3>Relationships</h3>
        <form data-route="relationships">
          <label>From<select name="from" required></select></label>
          <label>To<select name="to" required></select></label>
          <label>Relationship<input name="label" placeholder="Mentors, trusts, owes…" required maxlength="500"></label>
          <button>Save relationship</button>
        </form>
        <ul data-links></ul>
        <h3>Relationship graph</h3>
        <svg data-graph viewBox="0 0 640 320" role="img" aria-label="Directed character relationship graph" style="width:100%;height:auto;background:#111827;border-radius:8px"></svg>
      </div>
      <div><h3>Propose an event</h3>
        <p>Only the winning episode’s proposals become canon when the poll closes.</p>
        <form data-route="events">
          <label>Episode<select name="episodeId" required></select></label>
          <label>Caused by<select name="causeId"></select></label>
          <details><summary>Relationship after publication</summary>
            <label>From<select name="changedFrom"></select></label>
            <label>To<select name="changedTo"></select></label>
            <label>New relationship<input name="bond" maxlength="128" placeholder="Select both as witnesses"></label>
          </details>
          <label>What happens?<textarea name="summary" required maxlength="2000"></textarea></label>
          <fieldset><legend>Witnesses · leave empty for none</legend><div data-witnesses></div></fieldset>
          <label>Update one checked witness on publication<select name="reactor"></select></label>
          <label>New emotion<input name="emotion" maxlength="128"></label>
          <label>New goals<input name="goals" maxlength="500"></label>
          <label>New appearance<input name="appearance" maxlength="500"></label>
          <label>New motivations<input name="motivations" maxlength="1000"></label>
          <label>New reputation<input name="reputation" maxlength="1000"></label>
          <label>New unresolved arcs<input name="arcs" maxlength="1000"></label>
          <button>Propose event</button>
        </form>
        <h3>Proposed</h3><ul data-proposed></ul>
      </div>
      <div><h3>Published canon</h3><ul data-published></ul>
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
        <p><span data-revision></span> <button type="button" data-undo>Undo last change</button></p>
        <ul data-history></ul>
      </div>
    </div>`;
  const find = selector => root.querySelector(selector);
  const viewer = find('[data-viewer]');
  const status = find('[role=status]');
  let revision = 0;
  const report = error => { status.textContent = error.message; };
  const reactionFields = ['emotion', 'goals', 'appearance', 'motivations', 'reputation', 'employment', 'possessions', 'skills', 'conflicts', 'arcs'];
  const profile = find('[data-route=characters]');
  const proposal = find('[data-route=events]');
  options(profile.elements.gesture, [['', 'Infer from emotion'], ...gestures.map(g => [g, g])]);
  find('[data-motion]').onclick = event => event.target.select();

  function options(select, choices) {
    const previous = select.value;
    select.replaceChildren(...choices.map(([value, label]) => new Option(label, value)));
    if (choices.some(([value]) => value === previous)) select.value = previous;
  }

  function list(selector, items, render) {
    const ul = find(selector);
    ul.replaceChildren();
    if (!items.length) ul.textContent = 'None yet.';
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
      const bond=e.relationship?` · ${e.relationship.from} → ${e.relationship.to}: ${e.relationship.label}`:'';
      return `${e.episodeTitle}: ${e.summary}${cause}${change}${bond}`;
    };
  }

  let knowledgeRequest = 0;
  async function knowledge() {
    const request = ++knowledgeRequest;
    find('[data-knowledge]').textContent = '';
    find('[data-performance]').textContent = '';
    find('[data-motion]').value = '';
    if (!viewer.value) return;
    const { events, current, sources, suggestion } = await api(`performance?name=${encodeURIComponent(viewer.value)}`);
    if (request !== knowledgeRequest) return;
    list('[data-knowledge]', events, describe(events));
    const notes = ['emotion', 'personality', 'goals', 'motivations', 'ambitions', 'appearance', 'direction',
      'quirks', 'habits', 'employment', 'skills', 'family', 'secrets', 'reputation', 'possessions', 'preferences',
      'conflicts', 'arcs'].filter(k => current[k]).map(k => {
      const source = events.find(e => e.id === sources[k]);
      return `${k}: ${current[k]}${source ? ` (${source.episodeTitle})` : ''}`;
    });
    notes.push(`${suggestion.gesture} · ${suggestion.intensity * 100}% intensity${suggestion.pace ? ` · ${suggestion.pace} pace` : ''}${suggestion.posture ? ` · ${suggestion.posture} posture` : ''}`);
    list('[data-performance]', notes, note => note);
    find('[data-motion]').value = JSON.stringify(suggestion.motion);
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
    Object.entries({id:'arrow', markerWidth:'7', markerHeight:'7', refX:'6', refY:'3', orient:'auto'}).forEach(([k,v]) => marker.setAttribute(k, v));
    marker.append(document.createElementNS(NS, 'path'));
    marker.firstChild.setAttribute('d', 'M0 0L6 3L0 6Z');
    marker.firstChild.setAttribute('fill', '#8bd3ff');
    defs.append(marker);
    if (!characters.length) return add('text', {x: 16, y: 28, fill: '#9ca3af', 'font-size': 14}, 'No characters yet.');
    const list = characters.slice(0, 24);
    const cx = 320, cy = 160, rx = 250, ry = 118;
    const pos = new Map(list.map((c, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / list.length;
      return [c.name, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) }];
    }));
    for (const rel of relationships) {
      if (!pos.has(rel.from) || !pos.has(rel.to)) continue;
      const a = pos.get(rel.from), b = pos.get(rel.to);
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const sx = a.x + dx / len * 25, sy = a.y + dy / len * 25, ex = b.x - dx / len * 28, ey = b.y - dy / len * 28;
      add('line', {x1: sx, y1: sy, x2: ex, y2: ey, stroke: '#60a5fa', 'stroke-width': 1.6, 'stroke-opacity': .7, 'marker-end': 'url(#arrow)'});
      add('text', {x: (sx + ex) / 2, y: (sy + ey) / 2 - 4, fill: '#dbeafe', 'font-size': 8.5, 'text-anchor': 'middle'}, rel.label.slice(0, 22));
    }
    for (const { name, bio } of list) {
      const p = pos.get(name);
      const circle = add('circle', {cx: p.x, cy: p.y, r: 21, fill: '#1f3b5b', stroke: '#93c5fd', 'stroke-width': 1.5, style: 'cursor:pointer'});
      circle.onclick = () => onSelect?.(name);
      add('text', {x: p.x, y: p.y + 4, fill: '#fff', 'font-size': 11, 'text-anchor': 'middle', 'pointer-events': 'none'}, name.split(' ')[0].slice(0, 10));
    }
    svg.append(document.createElementNS(NS, 'title')).textContent = 'Directed relationships; click a node to inspect that character.';
  }

  async function refresh() {
    const { revision: savedRevision, characters, relationships, episodes, events } = await api('state');
    revision = savedRevision || 0;
    const names = characters.map(c => [c.name, c.name]);
    for (const select of [viewer, find('[name=from]'), find('[name=to]')]) options(select, names);
    options(find('[name=episodeId]'), episodes.map(e => [e.id, e.title]));
    options(proposal.elements.reactor, [['', 'No change'], ...names]);
    for(const field of ['changedFrom','changedTo'])options(proposal.elements[field],[['','No change'],...names]);
    options(proposal.elements.causeId, [['', 'No linked cause'], ...events.filter(e => e.status === 'published')
      .map(e => [e.id, `${e.episodeTitle}: ${e.summary}`])]);
    find('[data-route=relationships] button').disabled = names.length < 2;
    proposal.querySelector('button').disabled = !episodes.length;
    const selected = new FormData(proposal).getAll('witnesses');
    find('[data-witnesses]').replaceChildren(...characters.map(({ name }) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      Object.assign(input, { type: 'checkbox', name: 'witnesses', value: name, checked: selected.includes(name) });
      label.append(input, name);
      return label;
    }));
    function loadProfile(character) {
      for (const field of profile.elements) if (field.name) field.value = character[field.name] || '';
    }
    profile.elements.namedItem('name').onchange = event => {
      const existing = characters.find(c => c.name === event.target.value.trim());
      if (existing) loadProfile(existing);
    };
    list('[data-people]', characters, character => {
      const { name, bio } = character;
      const edit = document.createElement('button');
      edit.textContent = name;
      edit.onclick = () => {
        loadProfile(character);
        viewer.value = name;
        knowledge().catch(report);
        profile.elements.bio.focus();
      };
      const entry = document.createDocumentFragment();
      entry.append(edit, bio ? ` ${bio}` : '');
      return entry;
    });
    list('[data-links]', relationships, r => `${r.from} → ${r.to}: ${r.label}`);
    renderGraph(characters, relationships, name => {
      loadProfile(characters.find(c => c.name === name));
      viewer.value = name;
      knowledge().catch(report);
      profile.elements.bio.focus();
    });
    const detail = describe(events);
    for (const stage of ['proposed', 'published']) {
      list(`[data-${stage}]`, events.filter(e => e.status === stage).reverse(),
        e => `${detail(e)} · Witnesses: ${e.witnesses.join(', ') || 'none'}`);
    }
    const [analysis, past] = await Promise.all([api('analysis'), api('history')]);
    find('[data-revision]').textContent = `Revision ${revision}`;
    find('[data-undo]').disabled = !past.history?.length;
    list('[data-history]', (past.history || []).slice().reverse(),
      entry => `r${entry.revision} · ${entry.action} · ${new Date(entry.at).toLocaleString()}`);
    const analysisLines = [
      `${analysis.counts.characters} cast · ${analysis.counts.relationships} relationships · ${analysis.counts.proposedEvents} proposed · ${analysis.counts.publishedEvents} published`,
      ...(analysis.unresolved || []).map(item => `Unresolved arc — ${item.name}: ${Object.values(item.fields).join(' | ')}`),
      ...(analysis.contradictions || []).map(line => `Check: ${line}`),
      ...(analysis.suggestions || [])
    ];
    list('[data-analysis]', analysisLines, line => line);
    await knowledge();
  }

  root.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    const fields = new FormData(form);
    let body = Object.fromEntries(fields);
    if (form === proposal) {
      const { episodeId, summary, causeId, reactor, emotion, goals, appearance,
        motivations, reputation, arcs } = body;
      body = { episodeId, summary, witnesses: fields.getAll('witnesses'), revision };
      if (causeId) body.causeId = causeId;
      if(fields.get('bond'))body.relationship={from:fields.get('changedFrom'),to:fields.get('changedTo'),label:fields.get('bond')};
      if (reactor && (emotion || goals || appearance || motivations || reputation || arcs)) {
        body.reaction = { name: reactor, emotion, goals, appearance, motivations, reputation, arcs };
      }
    } else if (form === profile) {
      body.revision = revision;
    } else if (form.dataset.route === 'relationships') {
      body.revision = revision;
    }
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      await api(form.dataset.route, body);
      form.reset();
      status.textContent = form === proposal ? 'Event proposed.' : 'Saved.';
      await refresh();
    } catch (error) { report(error); }
    finally { button.disabled = false; }
  });
  find('[data-undo]').onclick = async () => {
    try {
      await api('undo', { revision, steps: 1 });
      status.textContent = 'Undid last universe change.';
      await refresh();
    } catch (error) { report(error); }
  };
  viewer.onchange = () => knowledge().catch(report);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#universe') refresh().catch(report);
  });
  find('[data-refresh]').onclick = () => {
    status.textContent = '';
    refresh().catch(report);
  };
  refresh().catch(report);
}

const root = document.querySelector('#universe');
if (location.pathname === '/control.html' && root) mount(root);
