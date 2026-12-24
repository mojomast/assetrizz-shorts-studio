// Turns the journal into lanes: when each piece of work ran, what ran beside it,
// what it waited for, and which chain of work set the finish time. Pure.
import { DEPARTMENTS, departmentOf, eventTime, layerOf } from './model.mjs';

// One entry per attempt, so work that ran twice shows twice.
export function buildRuns(events, tasks = []) {
  const byId = new Map(tasks.map(t => [t.taskId, t])), runs = [], open = new Map();
  for (const event of events) {
    const id = event.taskId; if (!id) continue;
    const at = eventTime(event);
    if (event.type === 'task.started') {
      const known = byId.get(id), task = known || { taskId: id, role: event.role, sceneId: event.metrics?.sceneId || null, title: event.summary, dependsOn: [] };
      const before = open.get(id); if (before) { before.end = at; before.outcome ||= 'dropped'; }
      const run = { key: `${id}#${event.seq}`, taskId: id, task, department: departmentOf(task), layer: layerOf(task), sceneId: task.sceneId, start: at, end: null, outcome: null, attempt: runs.filter(r => r.taskId === id).length + 1 };
      runs.push(run); open.set(id, run);
    } else if (/^task\.(completed|failed|cancelled|invalidated)$/.test(event.type) && open.has(id)) {
      const run = open.get(id);
      run.end = Math.max(run.start, at);
      run.outcome = { 'task.completed': 'done', 'task.failed': 'failed' }[event.type] || 'dropped';
      open.delete(id);
    }
  }
  // Work the snapshot knows about but the journal has not delivered.
  const seen = new Set(runs.map(r => r.taskId));
  for (const task of tasks) if (task.startedAt && !seen.has(task.taskId)) {
    runs.push({ key: `${task.taskId}#0`, taskId: task.taskId, task, department: departmentOf(task), layer: layerOf(task), sceneId: task.sceneId, start: Date.parse(task.startedAt), end: task.endedAt ? Date.parse(task.endedAt) : null, outcome: task.status === 'failed' ? 'failed' : task.endedAt ? 'done' : null, attempt: task.attempts || 1 });
  }
  return runs.sort((a, b) => a.start - b.start || a.key.localeCompare(b.key));
}

export function peakParallel(runs, now = Date.now()) {
  const edges = runs.flatMap(r => [[r.start, 1], [r.end ?? now, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let level = 0, peak = 0;
  for (const [, step] of edges) peak = Math.max(peak, level += step);
  return peak;
}
export const workMs = (runs, now = Date.now()) => runs.reduce((sum, r) => sum + Math.max(0, (r.end ?? now) - r.start), 0);

// The run that a run waited for: the dependency that finished last before it began.
export function heldBy(run, runs) {
  let best = null;
  const before = run.attempt > 1 ? runs.filter(r => r.taskId === run.taskId && r.start < run.start).at(-1) : null;
  for (const id of run.task.dependsOn || []) for (const other of runs) {
    if (other.taskId !== id || other.end == null || other.end > run.start + 50) continue;
    if (!best || other.end > best.end) best = other;
  }
  // A rerun was started by a change, not by a dependency it already had.
  return before && best && best.end <= before.start + 50 ? null : best;
}
// What it really waited for: its last dependency, or, if that was ready long
// before, the work that had to finish to free a pair of hands.
export function pacedBy(run, runs) {
  const from = heldBy(run, runs);
  if (!from) return null;
  if (run.start - from.end < 700) return { from, reason: 'work' };
  const freed = runs.filter(r => r.end != null && r.end <= run.start + 50 && r !== run).reduce((a, b) => (b.end > a.end ? b : a), from);
  return freed === from || run.start - freed.end > 700 ? { from, reason: 'work' } : { from: freed, reason: 'crew' };
}
// Measured, not planned: walk back from the latest work through whatever held it up.
export function slowestChain(runs, now = Date.now()) {
  if (!runs.length) return [];
  let run = runs.reduce((a, b) => ((b.end ?? now) > (a.end ?? now) || (b.end ?? now) === (a.end ?? now) && b.start < a.start ? b : a));
  const chain = [], used = new Set();
  while (run && !used.has(run.key)) { chain.unshift(run); used.add(run.key); run = pacedBy(run, runs)?.from; }
  return chain;
}

// Quiet stretches (you came back an hour later and edited one line) are folded
// to a short break so the work stays readable. Breaks are reported and drawn.
export function timeScale(runs, now, { quiet = 8000, fold = 1500 } = {}) {
  if (!runs.length) return { span: 1, breaks: [], at: () => 0 };
  const busy = [];
  for (const r of runs) {
    const end = r.end ?? now, last = busy.at(-1);
    if (last && r.start <= last[1]) last[1] = Math.max(last[1], end); else busy.push([r.start, end]);
  }
  let cursor = 0; const pieces = [], breaks = [];
  busy.forEach(([start, end], i) => {
    if (i) {
      const gap = start - busy[i - 1][1], shown = gap > quiet ? fold : gap;
      if (gap > quiet) breaks.push({ at: cursor + shown / 2, ms: gap });
      cursor += shown;
    }
    pieces.push({ start, end, from: cursor }); cursor += end - start;
  });
  const span = Math.max(1, cursor);
  return { span, breaks, at(ms) {
    let piece = pieces[0];
    for (const p of pieces) if (ms >= p.start) piece = p;
    return Math.max(0, Math.min(span, piece.from + Math.min(ms, piece.end) - piece.start));
  } };
}

// Runs that overlap in time inside one department are stacked, so width is time
// and height is people working at once.
export function layoutLanes(runs, now) {
  return DEPARTMENTS.map(department => {
    const ends = [], bars = [];
    for (const run of runs) if (run.department === department.id) {
      let row = ends.findIndex(end => end <= run.start);
      if (row < 0) row = ends.length;
      ends[row] = run.end ?? Infinity;
      bars.push({ run, row });
    }
    return { ...department, rows: Math.max(1, ends.length), bars, active: bars.filter(b => b.run.end == null).length };
  });
}
