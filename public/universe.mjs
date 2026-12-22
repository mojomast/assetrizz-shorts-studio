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
        <form data-route="characters">
          <label>Name<input name="name" required maxlength="128"></label>
          <label>Biography<textarea name="bio" maxlength="2000"></textarea></label>
          <button>Save character</button>
        </form>
        <ul data-people></ul>
        <h3>Relationships</h3>
        <form data-route="relationships">
          <label>From<select name="from" required></select></label>
          <label>To<select name="to" required></select></label>
          <label>Relationship<input name="label" placeholder="Mentors, trusts, owes…" required maxlength="500"></label>
          <button>Save relationship</button>
        </form>
        <ul data-links></ul>
      </div>
      <div><h3>Propose an event</h3>
        <p>Only the winning episode’s proposals become canon when the poll closes.</p>
        <form data-route="events">
          <label>Episode<select name="episodeId" required></select></label>
          <label>What happens?<textarea name="summary" required maxlength="2000"></textarea></label>
          <fieldset><legend>Witnesses · leave empty for none</legend><div data-witnesses></div></fieldset>
          <button>Propose event</button>
        </form>
        <h3>Proposed</h3><ul data-proposed></ul>
      </div>
      <div><h3>Published canon</h3><ul data-published></ul>
        <h3>Who knows what?</h3>
        <label>Character<select data-viewer></select></label>
        <ul data-knowledge></ul>
      </div>
    </div>`;
  const find = selector => root.querySelector(selector);
  const viewer = find('[data-viewer]');
  const status = find('[role=status]');
  const report = error => { status.textContent = error.message; };
  const profile = find('[data-route=characters]');
  const proposal = find('[data-route=events]');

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

  let knowledgeRequest = 0;
  async function knowledge() {
    const request = ++knowledgeRequest;
    find('[data-knowledge]').textContent = '';
    if (!viewer.value) return;
    const { events } = await api(`knowledge?name=${encodeURIComponent(viewer.value)}`);
    if (request === knowledgeRequest) list('[data-knowledge]', events, e => `${e.episodeTitle}: ${e.summary}`);
  }

  async function refresh() {
    const { characters, relationships, episodes, events } = await api('state');
    const names = characters.map(c => [c.name, c.name]);
    for (const select of [viewer, find('[name=from]'), find('[name=to]')]) options(select, names);
    options(find('[name=episodeId]'), episodes.map(e => [e.id, e.title]));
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
    list('[data-people]', characters, ({ name, bio }) => {
      const edit = document.createElement('button');
      edit.textContent = name;
      edit.onclick = () => {
        profile.elements.namedItem('name').value = name;
        profile.elements.bio.value = bio;
        profile.elements.bio.focus();
      };
      const entry = document.createDocumentFragment();
      entry.append(edit, bio ? ` ${bio}` : '');
      return entry;
    });
    list('[data-links]', relationships, r => `${r.from} → ${r.to}: ${r.label}`);
    for (const stage of ['proposed', 'published']) {
      list(`[data-${stage}]`, events.filter(e => e.status === stage).reverse(),
        e => `${e.episodeTitle}: ${e.summary} · Witnesses: ${e.witnesses.join(', ') || 'none'}`);
    }
    await knowledge();
  }

  root.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    const fields = new FormData(form);
    const body = Object.fromEntries(fields);
    if (form === proposal) body.witnesses = fields.getAll('witnesses');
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
