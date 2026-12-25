// The graphic editor shared by the timeline and the control room: a picker with
// rendered thumbnails, and fields for whatever the chosen template uses.
import { cueCatalog, cueIcons, cueLimits, cueMetrics, cueTypes, sampleCue } from '/lib/graphics.mjs';
import { createPlayer, iconCanvas } from './graphics-preview.mjs';

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const [key, value] of Object.entries(props.attrs ?? {})) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
export const laneNames = { strap: 'Strip above captions', scoreboard: 'Score', corner: 'Corner', side: 'Side panel', full: 'Full screen' };
const nice = text => text[0].toUpperCase() + text.slice(1).replace(/-/g, ' ');

const styles = `
.cue-picker{width:min(1180px,96vw);max-height:92vh;padding:0;border:1px solid #42516a;border-radius:12px;background:#111926;color:#f0f5ff}
.cue-picker::backdrop{background:#04070dcc}
.cue-picker>div{display:flex;flex-direction:column;max-height:92vh}
.cue-picker header{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid #354253;margin:0}
.cue-picker h2{font-size:18px;margin:0 auto 0 0;color:#f0f5ff;text-transform:none;letter-spacing:0}
.cue-picker input{min-width:180px}
.cue-picker .cue-groups{overflow:auto;padding:4px 18px 20px}
.cue-picker h3{font-size:13px;color:#b1bfd1;margin:18px 0 8px;font-weight:600}
.cue-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));gap:12px}
.cue-card,.cue-variant{display:flex;flex-direction:column;gap:3px;text-align:left;padding:6px;border:1px solid #42516a;border-radius:8px;background:#1b2636;color:#f0f5ff;font:inherit;cursor:pointer;min-width:0;white-space:normal}
.cue-card canvas,.cue-variant canvas{display:block;width:100%;aspect-ratio:16/9;border-radius:4px;background:#080f20}
.cue-card b{font-size:14px;padding:4px 3px 0}.cue-card small{font-size:12px;line-height:1.35;color:#b1bfd1;padding:0 3px 3px;font-weight:400}
.cue-card:hover,.cue-variant:hover{border-color:#68ebc9}
.cue-variant[aria-checked=true],.cue-icons [aria-checked=true]{border-color:#68ebc9;box-shadow:0 0 0 1px #68ebc9}
.cue-fields{display:grid;gap:14px;min-width:0}
.cue-fields .cue-variants{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.cue-variant span{font-size:12px;padding:3px}
.cue-fields .cue-row{display:flex;gap:10px;flex-wrap:wrap;align-items:end}
.cue-fields label{display:flex;flex-direction:column;align-items:stretch;gap:4px;font-size:13px;margin:0;flex:1 1 120px;min-width:0}
.cue-fields input{width:100%;min-width:0}
.cue-fields legend,.cue-fields .cue-head{font-size:13px;color:#cedaeb;padding:0;margin:0 0 6px}
.cue-fields fieldset{border:0;margin:0;padding:0;min-width:0}
.cue-icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:4px;max-height:176px;overflow:auto;padding:4px;margin-top:8px}
.cue-icons button{display:grid;place-items:center;height:40px;min-height:40px;padding:0;border:1px solid transparent;border-radius:6px;background:#1b2636;color:#f0f5ff;cursor:pointer;font-size:12px}
.cue-fields summary::after{content:'▾';margin-left:4px;color:#b1bfd1}.cue-fields details[open]>summary::after{content:'▴'}
.cue-fields summary{cursor:pointer;display:flex;align-items:center;gap:8px;min-height:36px;font-size:13px}
.cue-items{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.cue-items li{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.6fr) minmax(0,1.2fr) auto;gap:6px}
.cue-items li.no-value{grid-template-columns:minmax(0,1.2fr) minmax(0,1.2fr) auto}
.cue-items .cue-moves{display:flex;gap:4px}.cue-items button{min-width:36px;padding:0 8px}
@media(max-width:560px){.cue-items li,.cue-items li.no-value{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cue-items .cue-moves{grid-column:1/-1;margin-bottom:6px}}
`;
function installStyles() { if (!document.getElementById('cue-editor-style')) document.head.append(el('style', { id: 'cue-editor-style', textContent: styles })); }

// Opens the graphics library. Resolves with a sample cue, or null if closed.
export function pickCue({ look, station, title = 'Choose a graphic', start = 0 } = {}) {
  installStyles();
  return new Promise(resolve => {
    const player = createPlayer({ fps: 20 }), groups = el('div', { className: 'cue-groups' });
    const search = el('input', { type: 'search', placeholder: 'Search graphics', attrs: { 'aria-label': 'Search graphics' } }), close = el('button', { type: 'button', textContent: 'Close' });
    const empty = el('p', { textContent: 'No graphic matches that search.', hidden: true }), cards = [];
    const dialog = el('dialog', { className: 'cue-picker', attrs: { 'aria-label': title } }, el('div', {}, el('header', {}, el('h2', { textContent: title }), search, close), groups));
    let hot = null, result = null;
    for (const lane of ['strap', 'side', 'corner', 'full', 'scoreboard']) {
      const grid = el('div', { className: 'cue-grid' }), section = el('section', { style: 'border:0;background:none' }, el('h3', { textContent: laneNames[lane] }), grid);
      for (const type of cueTypes.filter(t => cueCatalog[t].lane === lane)) {
        const { label, purpose, variants } = cueCatalog[type], canvas = el('canvas', { width: 320, height: 180, attrs: { 'aria-hidden': 'true' } }), cue = sampleCue(type);
        const card = el('button', { type: 'button', className: 'cue-card' }, canvas, el('b', { textContent: label }), el('small', { textContent: `${purpose}. ${variants.length} styles.` }));
        card.dataset.type = type; card.dataset.search = `${label} ${purpose} ${type} ${variants.join(' ')}`.toLowerCase();
        card.onpointerenter = card.onfocus = () => { hot = card; player.refresh(); }; card.onpointerleave = card.onblur = () => { hot = null; player.refresh(); };
        card.onclick = () => { result = sampleCue(type, undefined, start); dialog.close(); };
        player.add(canvas, () => cue, { options: () => ({ look, station, close: true }), active: () => hot === card });
        cards.push([card, section]); grid.append(card);
      }
      groups.append(section);
    }
    groups.append(empty);
    search.oninput = () => { const q = search.value.trim().toLowerCase(); for (const [card] of cards) card.hidden = !card.dataset.search.includes(q); for (const [, section] of cards) section.hidden = ![...section.querySelectorAll('.cue-card')].some(c => !c.hidden); empty.hidden = cards.some(([card]) => !card.hidden); };
    close.onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => { player.clear(); dialog.remove(); resolve(result); };
    document.body.append(dialog); dialog.showModal(); search.focus();
  });
}

// Arrow keys move a radio group's selection, as with native radios.
function radios(group, onPick) {
  group.setAttribute('role', 'radiogroup');
  const set = value => { for (const b of group.children) { const on = b.dataset.value === value; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } if (![...group.children].some(b => b.tabIndex === 0) && group.firstElementChild) group.firstElementChild.tabIndex = 0; };
  group.onclick = event => { const b = event.target.closest('[role=radio]'); if (b) { set(b.dataset.value); onPick(b.dataset.value); } };
  group.onkeydown = event => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]; if (!step) return; event.preventDefault(); const all = [...group.children], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length]; next.focus(); next.click(); };
  return set;
}

// Everything beyond title, detail and timing. `onChange` gets a full patched cue.
export function mountCueFields(root, { onChange, numbers = true }) {
  installStyles();
  root.classList.add('cue-fields');
  const player = createPlayer({ fps: 20 }); let cue, context = {}, locked = false, hot = null, shape = '';
  const variants = el('div', { className: 'cue-variants', attrs: { 'aria-label': 'Style' } }), variantBox = el('div', {}, el('p', { className: 'cue-head', textContent: 'Style' }), variants);
  const kicker = el('input', { maxLength: cueLimits.kicker, type: 'text', id: 'cueKicker' }), numberRow = el('div', { className: 'cue-row' });
  const row = el('div', { className: 'cue-row' }, el('label', { textContent: 'Small label above (optional)' }, kicker), numberRow);
  const iconName = el('span'), iconGrid = el('div', { className: 'cue-icons', attrs: { 'aria-label': 'Icon' } }), iconBox = el('details', {}, el('summary', {}, iconName), iconGrid);
  const list = el('ol', { className: 'cue-items' }), add = el('button', { type: 'button', textContent: 'Add row' }), legend = el('legend'), itemBox = el('fieldset', {}, legend, list, el('p', { style: 'margin:8px 0 0' }, add));
  root.replaceChildren(variantBox, row, iconBox, itemBox);

  const send = patch => { const next = { ...cue, ...patch }; for (const key of Object.keys(next)) if (next[key] === undefined || (key === 'kicker' && !next[key]) || (key === 'items' && !next[key].length)) delete next[key]; onChange(next); };
  const setVariant = radios(variants, value => send({ variant: value }));
  iconGrid.append(el('button', { type: 'button', textContent: 'None', attrs: { role: 'radio', 'aria-label': 'No icon', 'data-value': '' } }), ...cueIcons.map(id => el('button', { type: 'button', title: nice(id), attrs: { role: 'radio', 'aria-label': nice(id), 'data-value': id } }, iconCanvas(id, 22))));
  const setIcon = radios(iconGrid, value => send({ icon: value || undefined }));
  kicker.onchange = () => send({ kicker: kicker.value });

  function drawItems() {
    const { copy, items } = cueCatalog[cue.type]; itemBox.hidden = !items; if (!items) return;
    const rows = cue.items ?? [], withValue = !!copy.itemValue || rows.some(r => r.value !== undefined);
    legend.textContent = `${items} (${rows.length} of ${cueLimits.items})`;
    const save = () => send({ items: [...list.children].map(li => { const [label, value, detail] = ['label', 'value', 'detail'].map(k => li.querySelector(`[data-field=${k}]`)?.value ?? ''); return { label: label || ' ', ...(value !== '' && Number.isFinite(Number(value)) ? { value: Number(value) } : {}), ...(detail ? { detail } : {}) }; }).filter(r => r.label.trim() || r.detail || r.value !== undefined).map(r => r.label.trim() ? r : { ...r, label: 'Untitled' }) });
    list.replaceChildren(...rows.map((item, i) => {
      const field = (key, name, props = {}) => { const input = el('input', { type: 'text', value: item[key] ?? '', placeholder: name, disabled: locked, ...props, attrs: { 'aria-label': `${name}, row ${i + 1}`, 'data-field': key } }); input.onchange = save; return input; };
      const move = by => { const next = [...rows]; [next[i], next[i + by]] = [next[i + by], next[i]]; send({ items: next }); };
      const button = (text, name, run, off) => { const b = el('button', { type: 'button', textContent: text, disabled: locked || off, attrs: { 'aria-label': `${name} row ${i + 1}` } }); b.onclick = run; return b; };
      return el('li', { className: withValue ? '' : 'no-value' }, field('label', copy.itemLabel ?? 'Label', { maxLength: cueLimits.itemLabel }), ...(withValue ? [field('value', copy.itemValue ?? 'Value', { type: 'number', step: 'any' })] : []), field('detail', copy.itemDetail ?? 'Note', { maxLength: cueLimits.itemDetail }),
        el('span', { className: 'cue-moves' }, button('↑', 'Move up', () => move(-1), i === 0), button('✕', 'Remove', () => send({ items: rows.filter((_, k) => k !== i) }))));
    }));
    add.disabled = locked || rows.length >= cueLimits.items;
    add.onclick = () => { send({ items: [...rows, { label: `${copy.itemLabel ?? 'Row'} ${rows.length + 1}`.slice(0, 32), ...(copy.itemValue ? { value: 0 } : {}) }] }); list.lastElementChild?.querySelector('input')?.select(); };
  }
  function drawNumbers() {
    const fields = !numbers ? [] : cue.type === 'scoreboard' ? [['scoreA', 'Score A', 0, 999], ['scoreB', 'Score B', 0, 999]] : cueMetrics[cue.type] ? [[cueMetrics[cue.type].key, cueMetrics[cue.type].label, cueMetrics[cue.type].min, cueMetrics[cue.type].max]] : [];
    numberRow.hidden = !fields.length;
    numberRow.replaceChildren(...fields.map(([key, label, min, max]) => { const input = el('input', { type: 'number', min, max, step: 1, value: cue[key], disabled: locked }); input.onchange = () => send({ [key]: input.valueAsNumber }); return el('label', { textContent: label }, input); }));
  }
  function set(next, options = {}) {
    cue = next; context = { ...context, ...options }; locked = !!options.locked;
    const wanted = `${cue.type}|${context.look}|${context.station?.id}`;
    if (wanted !== shape) {
      shape = wanted; player.clear();
      variants.replaceChildren(...cueCatalog[cue.type].variants.map(variant => {
        const canvas = el('canvas', { width: 240, height: 135, attrs: { 'aria-hidden': 'true' } }), b = el('button', { type: 'button', className: 'cue-variant', attrs: { role: 'radio', 'data-value': variant } }, canvas, el('span', { textContent: nice(variant) }));
        b.onpointerenter = () => { hot = b; player.refresh(); }; b.onpointerleave = () => { hot = null; player.refresh(); };
        // Show the author's own copy; a variant built around rows borrows sample rows when there are none.
        player.add(canvas, () => { const own = cueCatalog[cue.type].variantSamples[variant]; return { ...cue, ...(own?.items && !cue.items ? { items: own.items } : {}), variant, start: 0, duration: Math.min(8, Math.max(cueCatalog[cue.type].minDuration, cue.duration)) }; }, { options: () => ({ ...context, close: true }), active: () => hot === b });
        return b;
      }));
    }
    player.refresh();
    setVariant(cue.variant ?? cueCatalog[cue.type].variants[0]);
    kicker.value = cue.kicker ?? ''; setIcon(cue.icon ?? '');
    iconName.replaceChildren('Icon: ', ...(cue.icon ? [iconCanvas(cue.icon, 20), nice(cue.icon)] : ['none']));
    drawNumbers(); drawItems();
    for (const input of [kicker, ...variants.children, ...iconGrid.children]) input.disabled = locked;
  }
  return { set };
}
