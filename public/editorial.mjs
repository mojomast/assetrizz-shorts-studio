import {broadcastable, disclosure, editorial} from '/lib/editorial.mjs';

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

const root = document.getElementById('editorial');
root.innerHTML = `<h1>Editorial review</h1>
  <p>Every program starts as fiction. For factual news and documentaries, verify the title and every line against the cited evidence. Sources are stored as text and never fetched.</p>
  <form autocomplete="off">
    <div class="controls">
      <label>Program<select name="program"></select></label>
      <label>On-air label<select name="mode">
        <option value="fiction">Fiction</option><option value="satire">Satire</option>
        <option value="factual">Factual</option></select></label>
      <button type="button" data-refresh>Reload inventory</button>
    </div>
    <div data-lines></div>
    <p data-preview aria-live="polite"></p>
    <button type="submit">Save editorial review</button>
  </form><output role="status"></output>`;
const get = selector => root.querySelector(selector);
const form = get('form'), program = get('[name=program]'), mode = get('[name=mode]');
const lines = get('[data-lines]'), status = get('output'), save = get('[type=submit]');
let network, current, rows, dirty = false;

function draft() {
  if (mode.value !== 'factual') return {mode: mode.value};
  return editorial({mode: 'factual', title: current.title, claims: rows.map(({speaker, text, citation, review}) =>
    ({speaker, text, source: citation.value, reviewed: review.checked}))});
}

function preview() {
  lines.hidden = mode.value !== 'factual';
  const episode = {...current, editorial: draft()};
  const state = broadcastable(episode) ? 'Eligible for broadcast' : 'Held for review';
  get('[data-preview]').textContent = `${disclosure(episode)} · ${state}${dirty ? ' · Unsaved' : ''}`;
}

function selectProgram() {
  dirty = false;
  current = network.episodes[program.selectedIndex];
  save.disabled = mode.disabled = !current;
  lines.replaceChildren();
  if (!current) {
    get('[data-preview]').textContent = 'No programs available.';
    return;
  }
  const record = current.editorial;
  mode.value = record?.mode ?? 'fiction';
  mode.options[2].disabled = !['news','documentary'].includes(current.kind);
  rows = current.lines.map((line, i) => {
    const speaker = current.cast[line.speaker], text = line.text;
    const claim = record?.claims?.[i];
    const matches = claim?.text === text && claim.speaker === speaker;
    const group = document.createElement('fieldset');
    group.style.cssText = 'margin:1em 0;min-width:0;overflow-wrap:anywhere';
    group.innerHTML = `<legend></legend>
      <label>Source (publication, date, page or URL)<input maxlength="500"></label>
      <label class="controls"><input type="checkbox"> I checked this line against the source</label>`;
    group.querySelector('legend').textContent = `${i+1}. ${speaker}: ${text}`;
    const [citation, review] = group.querySelectorAll('input');
    citation.value = matches ? claim.source : '';
    review.disabled = !citation.value.trim();
    review.checked = matches && !review.disabled && record.title === current.title &&
      record.claims.length === current.lines.length && claim.reviewed;
    citation.oninput = () => {
      review.checked = false;
      review.disabled = !citation.value.trim();
    };
    lines.append(group);
    return {speaker, text, citation, review};
  });
  preview();
}

async function request(body) {
  const response = await fetch('/api/tv', body ? {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
  } : {});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Inventory unavailable');
  return data;
}

function wantedEpisode(network) {
  return [current?.id, rzPref('episodeId')].find(id => id && network.episodes.some(e => e.id === id)) || '';
}

async function sync(write = false) {
  form.inert = true;
  status.textContent = write ? 'Saving…' : 'Loading…';
  try {
    if (write) {
      const episode = {...current, editorial: draft()};
      await request({revision: network.revision, operations:[{type:'episode.save', episode}]});
      dirty = false;
    }
    network = await request();
    const requested = wantedEpisode(network);
    program.replaceChildren(...network.episodes.map(e => new Option(`${e.title} · ${e.kind}`, e.id, false, e.id === requested)));
    selectProgram();
    status.textContent = `${write ? 'Saved · ' : ''}Revision ${network.revision}`;
  } catch (error) {
    status.textContent = error.message;
  } finally {
    form.inert = false;
  }
}

const discard = () => !dirty || confirm('Discard unsaved editorial changes?');
program.onchange = () => {
  if (discard()) { selectProgram(); rzSet({episodeId: program.value}); }
  else program.value = current.id;
};
window.addEventListener('rz:urlchange', event => {
  const wanted = event.detail?.context?.episodeId || '';
  if (!wanted || wanted === program.value) return;
  if (![...program.options].some(o => o.value === wanted)) return;
  if (!discard()) return;
  program.value = wanted;
  selectProgram();
});
form.oninput = event => {
  if (event.target === program) return;
  dirty = true;
  status.textContent = '';
  preview();
};
get('[data-refresh]').onclick = () => { if (discard()) sync(); };
form.onsubmit = event => {
  event.preventDefault();
  if (current.editorial?.mode === 'factual' && mode.value !== 'factual' &&
    !confirm('Changing this label removes the factual review and its citations. Continue?')) return;
  sync(true);
};
save.disabled = mode.disabled = true;
sync();
