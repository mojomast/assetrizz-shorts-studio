// Overlay cues for one scene. The form is built from the published cue catalog
// when the server has one, and falls back to the basic fields when it does not.
import { attr, glyph, h, iconButton, keyed, show, text } from './dom.mjs';

let library = null;
const loading = import('/lib/graphics.mjs').then(m => { library = m; }).catch(() => { library = { cueTypes: ['lower-third'] }; });
const words = type => String(type).replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
const info = type => library?.cueCatalog?.[type] || null;
const label = type => info(type)?.label || words(type);
const METRICS = () => library?.cueMetrics || {};

export function createCueEditor({ send, previewCue }) {
  let scene = null, open = false, index = null, draft = null, sign = '';
  const list = h('ul', { class: 'obs-cues' });
  const add = h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', id: 'obsAddCueBtn', onclick: () => start(null) }, glyph('plus'), h('span', {}, 'Add an overlay'));
  const form = h('form', { class: 'obs-cue-form', hidden: true });
  const empty = h('p', { class: 'obs-quiet' }, 'No overlays in this scene.');
  const node = h('section', { class: 'obs-cue-box' }, h('div', { class: 'obs-lines-head' }, h('h3', {}, 'Overlays'), add), empty, list, form);

  function sample(type) {
    const base = structuredClone(info(type)?.sample || {}); delete base.start;
    const made = { type, title: 'NEW TITLE', detail: '', duration: Math.max(4, info(type)?.minDuration || 0), ...base, start: 0 };
    if (type === 'scoreboard') Object.assign(made, { title: 'HOME AWAY', detail: '0 - 0', scoreA: 0, scoreB: 0, ...base });
    const metric = METRICS()[type]; if (metric && made[metric.key] === undefined) made[metric.key] = metric.initial;
    return made;
  }
  async function start(at) {
    await loading; open = true; index = at;
    draft = at === null ? sample('lower-third') : structuredClone(scene.cues[at]); delete draft.pending;
    build(); preview(); form.querySelector('select,input')?.focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest' });
  }
  function close() { if (!open) return; open = false; draft = null; form.replaceChildren(); show(form, false); previewCue(null); }
  let timer = 0;
  function preview() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!open) return;
      const error = form.querySelector('.obs-line-error');
      try { const [clean] = library.normalizeCues ? library.normalizeCues([draft]) : [draft]; previewCue(scene.sceneId, clean, index); show(error, false); }
      catch (problem) { show(error, true); text(error, problem.message.replace(/^Cue 1: /, '').replace(/^./, c => c.toUpperCase())); }
    }, 220);
  }
  function field(title, control) { return h('label', { class: 'obs-field' }, h('span', {}, title), control); }
  function input(key, title, props = {}) {
    const box = h('input', { class: 'rz-input', type: 'text', value: String(draft[key] ?? ''), ...props });
    box.addEventListener('input', () => { if (box.type === 'number') draft[key] = Number(box.value); else if (box.value || ['title', 'detail'].includes(key)) draft[key] = box.value; else delete draft[key]; preview(); });
    return field(title, box);
  }
  function select(key, title, options) {
    const box = h('select', { class: 'rz-select' }, options.map(([value, name]) => h('option', { value }, name)));
    box.value = draft[key] ?? ''; box.addEventListener('change', () => { if (box.value) draft[key] = box.value; else delete draft[key]; preview(); });
    return field(title, box);
  }
  function build() {
    const type = draft.type, about = info(type), kind = h('select', { class: 'rz-select', id: 'obsCueType' }, (library.cueTypes || []).map(t => h('option', { value: t }, label(t))));
    kind.value = type; kind.addEventListener('change', () => { const { start: at } = draft; draft = { ...sample(kind.value), start: at }; build(); preview(); form.querySelector('#obsCueType').focus(); });
    const raw = about?.fields, has = name => Array.isArray(raw) ? raw.some(f => (f?.key || f?.name || f) === name) : raw && typeof raw === 'object' ? name in raw : false;
    const board = type === 'scoreboard', metric = METRICS()[type];
    const wants = name => draft[name] !== undefined || has(name);
    const parts = [field('Kind', kind)];
    if (about?.purpose) parts.push(h('p', { class: 'obs-quiet obs-wide' }, about.purpose));
    parts.push(input('title', 'Title', { maxlength: board ? 12 : 48 }), input('detail', 'Detail', { maxlength: board ? 12 : type === 'ticker' ? 240 : 80 }));
    if (wants('kicker')) parts.push(input('kicker', 'Kicker', { maxlength: 24 }));
    if (about?.variants?.length) parts.push(select('variant', 'Style', [['', 'Default'], ...about.variants.map(v => [v?.id || v, words(v?.label || v?.id || v)])])));
    if (wants('icon') && library.cueIcons) parts.push(select('icon', 'Icon', [['', 'None'], ...(Array.isArray(library.cueIcons) ? library.cueIcons : Object.keys(library.cueIcons)).map(i => [i, words(i)])]));
    if (metric) parts.push(input(metric.key, metric.label, { type: 'number', min: metric.min, max: metric.max }));
    if (board) parts.push(input('scoreA', 'First score', { type: 'number', min: 0, max: 999 }), input('scoreB', 'Second score', { type: 'number', min: 0, max: 999 }));
    if (wants('items')) parts.push(items());
    parts.push(input('start', 'Starts at (s)', { type: 'number', min: 0, step: .1 }), input('duration', 'Lasts (s)', { type: 'number', min: .5, step: .1 }));
    form.replaceChildren(...parts, h('p', { class: 'obs-line-error obs-wide', role: 'alert', hidden: true }), h('p', { class: 'obs-quiet obs-wide' }, 'The screen shows this overlay as a preview. It is not in the episode until you save it.'),
      h('div', { class: 'obs-row obs-wide' }, h('button', { type: 'submit', class: 'rz-btn rz-btn-primary rz-btn-sm' }, 'Save overlay'), h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => { close(); add.focus(); } }, 'Cancel')));
    show(form, true);
  }
  function items() {
    draft.items ||= [{ label: 'First' }, { label: 'Second' }];
    const rows = h('div', { class: 'obs-items obs-wide' }, h('span', {}, 'Items'));
    draft.items.forEach((item, i) => {
      const name = h('input', { class: 'rz-input', type: 'text', maxlength: 32, value: item.label || '', 'aria-label': `Item ${i + 1}` });
      name.addEventListener('input', () => { item.label = name.value; preview(); });
      const value = h('input', { class: 'rz-input', type: 'number', value: item.value ?? '', 'aria-label': `Item ${i + 1} value`, placeholder: 'Value' });
      value.addEventListener('input', () => { if (value.value === '') delete item.value; else item.value = Number(value.value); preview(); });
      rows.append(h('div', { class: 'obs-row' }, name, value, iconButton('x', `Remove item ${i + 1}`, () => { draft.items.splice(i, 1); build(); preview(); }, { disabled: draft.items.length < 2 })));
    });
    if (draft.items.length < 6) rows.append(h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => { draft.items.push({ label: `Item ${draft.items.length + 1}` }); build(); preview(); } }, 'Add an item'));
    return rows;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const cue = structuredClone(draft), at = index; let clean = cue;
    try { if (library.normalizeCues) [clean] = library.normalizeCues([cue]); } catch { preview(); return; }
    const body = { action: 'set_cue', sceneId: scene.sceneId, cue: clean, ...(at === null ? {} : { cueIndex: at }) };
    send(body, { failed: message => { open = true; index = at; draft = cue; build(); const error = form.querySelector('.obs-line-error'); show(error, true); text(error, message); } });
    close(); add.focus();
  });
  form.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); add.focus(); } });
  return {
    node, close, refresh: () => { if (open) preview(); },
    update(next) {
      scene = next; add.disabled = scene.locked || !scene.lines.length; show(empty, !scene.cues?.length);
      const now = JSON.stringify([scene.cues, scene.locked, !!library]); if (now === sign) return; sign = now;
      keyed(list, scene.cues || [], (c, i) => i, (c, i) => {
        const name = h('span'), when = h('span', { class: 'obs-quiet rz-num' });
        const edit = h('button', { type: 'button', class: 'obs-cue', onclick: () => start(i) }, name, when);
        const drop = iconButton('trash', 'Remove overlay', () => send({ action: 'remove_cue', sceneId: scene.sceneId, cueIndex: i }));
        return Object.assign(h('li', {}, edit, drop), { __p: { name, when, edit, drop } });
      }, (row, cue) => {
        const p = row.__p; text(p.name, `${label(cue.type)}: ${cue.title}`); text(p.when, `${Number(cue.start).toFixed(1)}s for ${Number(cue.duration).toFixed(1)}s`);
        p.edit.disabled = p.drop.disabled = scene.locked || !!cue.removing; attr(row, 'data-pending', cue.pending ? 'saving' : null);
      });
    },
  };
}
loading.then(() => {});
