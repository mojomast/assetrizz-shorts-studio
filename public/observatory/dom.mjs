// Small DOM helpers. `keyed` updates lists in place so a re-render never
// replaces the element someone is typing in.
import { iconSvg } from '/unification-icons.mjs';

export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'data') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && typeof value !== 'string' && key !== 'list') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
export function glyph(name, size = 16) {
  const holder = document.createElement('span');
  holder.className = 'obs-glyph'; holder.innerHTML = iconSvg(name, { size });
  return holder;
}
export function iconButton(name, label, onclick, extra = {}) {
  return h('button', { type: 'button', class: 'obs-icon', 'aria-label': label, title: label, onclick, ...extra }, glyph(name));
}
export function text(node, value) { const next = String(value ?? ''); if (node.textContent !== next) node.textContent = next; }
export function attr(node, name, value) {
  if (value === null || value === undefined || value === false) { if (node.hasAttribute(name)) node.removeAttribute(name); }
  else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value);
}
export function show(node, on) { if (node.hidden === !!on) node.hidden = !on; }

// Keeps one element per key. `make(item)` returns a node; `update(node, item, i)`
// refreshes it. Nodes are only moved when their order really changed, and focus
// and the text selection are restored if a move had to disturb them.
export function keyed(container, items, keyOf, make, update) {
  const nodes = container.__keyed ||= new Map();
  const active = document.activeElement, holds = container.contains(active) ? active : null;
  const range = holds && 'selectionStart' in holds ? [holds.selectionStart, holds.selectionEnd] : null;
  const keep = new Set(); let place = container.firstChild;
  items.forEach((item, i) => {
    const key = keyOf(item, i); keep.add(key);
    let node = nodes.get(key);
    if (!node) { node = make(item, i); nodes.set(key, node); }
    update?.(node, item, i);
    if (node === place) place = place.nextSibling;
    else container.insertBefore(node, place);
  });
  for (const [key, node] of nodes) if (!keep.has(key)) { node.remove(); nodes.delete(key); }
  if (holds && holds !== document.activeElement && holds.isConnected) {
    holds.focus({ preventScroll: true });
    if (range && range[0] !== null) try { holds.setSelectionRange(...range); } catch { /* not a text field */ }
  }
}
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const typing = target => /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '') || target?.isContentEditable;
