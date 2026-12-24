// Draws the build as lanes over real time. Bars are journal entries, curves are
// real dependencies, the amber line is the chain that set the pace.
import { roleLabel } from './model.mjs';
import { heldBy, layoutLanes, pacedBy, peakParallel, slowestChain, timeScale, workMs } from './timeline.mjs';
import { spell } from './playback.mjs';
import { attr, h, keyed, reducedMotion, text } from './dom.mjs';

const PAD = 3;
const NS = 'http://www.w3.org/2000/svg';

export function createLanes(root, { onpick }) {
  const labels = h('div', { class: 'obs-lane-labels' }), plot = h('div', { class: 'obs-lane-plot' });
  const wires = document.createElementNS(NS, 'svg'); wires.setAttribute('class', 'obs-lane-wires'); wires.setAttribute('aria-hidden', 'true');
  const bars = h('div', { class: 'obs-lane-bars' }), marks = h('div', { class: 'obs-lane-marks', 'aria-hidden': 'true' });
  const detail = h('p', { class: 'obs-lane-detail' });
  plot.append(marks, wires, bars);
  root.append(h('div', { class: 'obs-lane-grid' }, labels, plot), detail);
  let visible = true, chosen = null, state = null;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && state) render(state); }).observe(root);

  const sceneName = run => { const i = state?.scenes.findIndex(s => s.sceneId === run.sceneId); return i >= 0 ? `scene ${i + 1}` : ''; };
  function describe(run) {
    const held = pacedBy(run, state.runs), now = state.now;
    const what = [run.task.title || roleLabel(run.task.role), run.end ? { done: `took ${spell(run.end - run.start)}`, failed: 'failed', dropped: 'stopped because its scene changed' }[run.outcome] : `working for ${spell(now - run.start)}`];
    const parts = [`${roleLabel(run.task.role)}. ${what.join(', ')}.`];
    if (run.attempt > 1) parts.push(`Attempt ${run.attempt}.`);
    if (held) parts.push(held.reason === 'crew' ? 'Ready earlier, but the whole crew was busy.' : `Waited for: ${held.from.task.title || roleLabel(held.from.task.role)}.`);
    if (run.task.excerpt && run.outcome !== 'dropped') parts.push(run.task.excerpt);
    if (run.task.error) parts.push(run.task.error);
    return parts.join(' ');
  }
  function makeBar(bar) {
    const label = h('span');
    const node = h('button', { type: 'button', class: 'obs-run', onclick: () => { const r = node.__run; if (r.sceneId) onpick(r.sceneId, r.layer); } }, label);
    const enter = () => { chosen = node.__run.key; render(state); }, leave = () => { chosen = null; render(state); };
    node.addEventListener('pointerenter', enter); node.addEventListener('pointerleave', leave);
    node.addEventListener('focus', enter); node.addEventListener('blur', leave);
    node.__label = label;
    return node;
  }
  function render(next) {
    state = next;
    if (!visible || !next) return;
    const ROW = innerHeight < 1000 ? 12 : 15; root.classList.toggle('is-tight', ROW === 12);
    const { runs, now, affected } = next, lanes = layoutLanes(runs, now), scale = timeScale(runs, now), span = Math.max(scale.span, 12000);
    let y = 0; const top = new Map();
    for (const lane of lanes) { top.set(lane.id, y); lane.height = lane.rows * ROW + PAD * 2; y += lane.height; }
    plot.style.height = `${y}px`;
    keyed(labels, lanes, l => l.id, l => h('div', {}, h('span', {}, l.label), h('b', { class: 'rz-num' })), (node, lane) => {
      node.style.height = `${lane.height}px`; attr(node, 'data-active', lane.active ? 'yes' : null); text(node.lastChild, lane.active || '');
    });
    keyed(marks, lanes, l => l.id, () => h('i'), (node, lane) => { node.style.top = `${top.get(lane.id)}px`; node.style.height = `${lane.height}px`; });
    const width = plot.clientWidth || 1, xy = new Map(), chain = slowestChain(runs, now), onChain = new Set(chain.map(r => r.key));
    // A little air on the right so "now" is visible.
    const px = ms => scale.at(ms) / span * (width - 10);
    keyed(bars, lanes.flatMap(l => l.bars.map(b => ({ ...b, lane: l.id }))), b => b.run.key, makeBar, (node, { run, row, lane }) => {
      node.__run = run;
      const x = px(run.start), w = Math.max(4, px(run.end ?? now) - x - 1), at = top.get(lane) + PAD + row * ROW;
      xy.set(run.key, { x, r: x + w, y: at + (ROW - 2) / 2 });
      node.style.transform = `translate(${x.toFixed(1)}px,${at}px)`; node.style.width = `${w.toFixed(1)}px`;
      attr(node, 'data-dept', run.layer && run.layer !== 'script' ? run.layer : run.department); attr(node, 'data-state', run.end == null ? 'running' : run.outcome);
      attr(node, 'data-chain', onChain.has(run.key) ? 'yes' : null); attr(node, 'data-again', run.attempt > 1 || affected.has(run.taskId) && run.end == null ? 'yes' : null);
      const n = next.scenes.findIndex(s => s.sceneId === run.sceneId);
      text(node.__label, w > 15 ? (n >= 0 ? n + 1 : '') : '');
      attr(node, 'aria-label', describe(run));
    });
    const curves = [];
    const join = (a, b, kind) => { const p = xy.get(a?.key), q = xy.get(b.key); if (p && q) curves.push({ key: `${a.key}>${b.key}>${kind}`, kind, d: `M${p.r} ${p.y}C${p.r + 14} ${p.y} ${q.x - 14} ${q.y} ${q.x} ${q.y}` }); };
    chain.forEach((run, i) => { if (i) join(chain[i - 1], run, 'chain'); });
    for (const run of runs) if (now - run.start < 2200 && run.end == null) join(heldBy(run, runs), run, 'handoff');
    const focus = runs.find(r => r.key === chosen);
    if (focus) for (const id of focus.task.dependsOn || []) { const from = runs.filter(r => r.taskId === id && r.end && r.end <= focus.start + 50).at(-1); if (from) join(from, focus, 'focus'); }
    keyed(wires, curves, c => c.key, c => { const p = document.createElementNS(NS, 'path'); p.dataset.kind = c.kind; if (c.kind === 'handoff' && !reducedMotion.matches) p.setAttribute('pathLength', '1'); return p; }, (p, c) => attr(p, 'd', c.d));
    keyed(marks.__gaps ||= marks.appendChild(h('div')), scale.breaks, (b, i) => i, () => h('em'), (node, b) => { node.style.left = `${b.at / span * (width - 10)}px`; text(node, `${spell(b.ms)} idle`); });
    const queued = chain.filter(r => pacedBy(r, runs)?.reason === 'crew').length, wall = scale.span, work = workMs(runs, now);
    text(detail, focus ? describe(focus) : runs.length
      ? `${spell(work)} of work in ${spell(wall)}. ${peakParallel(runs, now)} at once at the busiest point. The amber line is the chain that set the pace: ${chain.length} ${chain.length === 1 ? 'task' : 'tasks'}${queued ? `, ${queued} of which waited for a free crew member` : ''}.`
      : 'Work appears here as each specialist starts.');
  }
  return { render };
}
