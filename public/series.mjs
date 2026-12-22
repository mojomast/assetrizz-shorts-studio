export async function seriesCatalog(change) {
  const response = await fetch('/api/series', change ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change),
  } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to access series catalog.');
  return data;
}

export function seriesMembers(catalog, seriesId) {
  return catalog.episodes.filter(e => e.seriesId === seriesId)
    .sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
}

function mount(root, onPublishContext) {
  root.classList.add('rz-card', 'pub-step');
  root.setAttribute('aria-labelledby', 'series-heading');
  root.innerHTML = `
    <div class="pub-step-body">
      <div><h2 id="series-heading">Series &amp; episode metadata</h2>
        <p class="pub-step-sub">Save catalog changes separately from publishing. They apply across stations and cuts.</p></div>
      <strong id="series-source"></strong>
      <div id="series-fields" class="pub-step-body" hidden>
        <label class="rz-field">Series<select id="series-select" class="rz-select"></select></label>
        <details class="pub-details" id="series-manage">
          <summary>Create or edit a series</summary>
          <form id="series-form" class="pub-subform">
            <label class="rz-field">Series title<input class="rz-input" name="seriesTitle" maxlength="120" required></label>
            <label class="rz-field">Series description<textarea class="rz-input" name="description" maxlength="2000"></textarea></label>
            <div class="rz-toolbar">
              <button class="rz-btn rz-btn-primary" value="create">Create new series</button>
              <button class="rz-btn rz-btn-secondary" value="update">Update selected series</button>
            </div>
          </form>
        </details>
        <div id="series-members"></div>
        <form id="series-episode" class="pub-step-body">
          <div class="rz-grid-2" id="series-numbers">
            <label class="rz-field">Season number<input class="rz-input" type="number" min="1" max="9999" name="seasonNumber" required></label>
            <label class="rz-field">Episode number<input class="rz-input" type="number" min="1" max="9999" name="episodeNumber" required></label>
          </div>
          <label class="rz-field">Episode description<textarea class="rz-input" rows="3" name="description" maxlength="2000"></textarea></label>
          <label class="rz-field">Tags (comma-separated)<input class="rz-input" name="tags" placeholder="Comedy, Short"></label>
          <div><button class="rz-btn rz-btn-primary">Save episode metadata</button></div>
        </form>
      </div>
      <div class="rz-toolbar"><button class="rz-btn rz-btn-secondary" id="series-reload">Reload catalog</button>
        <span id="series-message" role="status" aria-live="polite"></span></div>
      <a href="#step-station">↑ Back to station selection</a>
    </div>`;

  const get = id => root.querySelector(`#series-${id}`);
  const select = get('select');
  const series = get('form').elements;
  const episode = get('episode').elements;
  let context, catalog, generation = 0;

  function selectSeries() {
    const selected = catalog.series.find(s => s.id === select.value);
    series.seriesTitle.value = selected?.title ?? '';
    series.description.value = selected?.description ?? '';
    get('form').querySelector('[value="update"]').hidden = !selected;
    get('numbers').hidden = !selected;
    episode.seasonNumber.disabled = episode.episodeNumber.disabled = !selected;
    const members = get('members');
    members.replaceChildren();
    if (!selected) return;
    const rows = seriesMembers(catalog, selected.id);
    const saved = rows.find(e => e.episodeId === context.episodeId);
    episode.seasonNumber.value = saved?.seasonNumber ?? rows.at(-1)?.seasonNumber ?? 1;
    episode.episodeNumber.value = saved?.episodeNumber ?? (rows.at(-1)?.episodeNumber ?? 0) + 1;
    const list = document.createElement('details');
    list.className = 'pub-details';
    const summary = document.createElement('summary');
    summary.textContent = `${selected.title} · ${rows.length} saved episodes`;
    list.append(summary);
    const notes = document.createElement('p');
    notes.textContent = selected.description;
    list.append(notes);
    for (const row of rows) {
      const link = document.createElement('a');
      const title = context.network.episodes.find(e => e.id === row.episodeId)?.title;
      link.href = `/publish.html?episodeId=${encodeURIComponent(row.episodeId)}#series-editor`;
      link.textContent = `S${row.seasonNumber} E${row.episodeNumber} · ${title || row.episodeId}`;
      list.append(link, document.createElement('br'));
    }
    members.append(list);
  }

  async function refresh(change) {
    const request = ++generation;
    const controls = root.querySelectorAll('input,textarea,button,select');
    for (const control of controls) control.disabled = true;
    get('message').textContent = change ? 'Saving…' : 'Reading catalog…';
    try {
      const next = await seriesCatalog(change && { ...change, revision: catalog.revision });
      if (request !== generation) return;
      catalog = next;
      const saved = catalog.episodes.find(e => e.episodeId === context.episodeId);
      select.replaceChildren(new Option('Standalone episode', ''),
        ...catalog.series.map(s => new Option(s.title, s.id)));
      if (!change || change.action === 'assign') {
        select.value = saved?.seriesId ?? '';
        episode.description.value = saved?.description ?? '';
        episode.tags.value = saved?.tags.join(', ') ?? '';
      } else {
        select.value = change.id || catalog.series.at(-1).id;
        get('manage').open = false;
      }
      get('fields').hidden = false;
      selectSeries();
      get('message').textContent = !change ? '' : change.action === 'assign' ? 'Episode metadata saved.' :
        'Series saved. Save episode metadata to confirm membership.';
    } catch (error) {
      if (request === generation) get('message').textContent = error.message;
    } finally {
      if (request === generation) {
        for (const control of controls) control.disabled = false;
        episode.seasonNumber.disabled = episode.episodeNumber.disabled = !select.value;
      }
    }
  }

  select.onchange = selectSeries;
  get('reload').onclick = () => refresh();
  get('form').onsubmit = event => {
    event.preventDefault();
    const action = event.submitter?.value || 'create';
    refresh({ action, id: action === 'update' ? select.value : undefined,
      title: series.seriesTitle.value, description: series.description.value });
  };
  get('episode').onsubmit = event => {
    event.preventDefault();
    refresh({ action: 'assign', episodeId: context.episodeId, seriesId: select.value || null,
      seasonNumber: episode.seasonNumber.valueAsNumber, episodeNumber: episode.episodeNumber.valueAsNumber,
      description: episode.description.value, tags: episode.tags.value.split(',').map(t => t.trim()).filter(Boolean) });
  };
  root.hidden = true;
  onPublishContext(next => {
    const changed = context?.episodeId !== next.episodeId;
    context = next;
    root.hidden = !context.episodeId;
    if (root.hidden) return;
    get('source').textContent = `${context.episode?.title || 'Episode'} · ${context.episodeId}`;
    if (changed) {
      get('fields').hidden = true;
      refresh();
    }
  });
}

const editor = globalThis.document?.getElementById('series-editor');
if (editor) import('./publish.mjs').then(({ onPublishContext }) => mount(editor, onPublishContext));
