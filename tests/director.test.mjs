import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import {
  planDirector, modesPayload, capabilitiesMatrix, modeInfo, normalizeMode, recognizeIntent, analyzeEpisode,
  rankLibrary, trackValue, changedTracks, TEST_COVERAGE, INTENTS, modes, guides, getGuide, stepHref, parseCoach,
  DIRECTOR_VERSION, episodeLocks,
} from '../lib/director.mjs';
import { episode as validateEpisode, transact } from '../lib/network.mjs';
import { pilots } from '../lib/pilots.mjs';
import { createLibrary } from '../server/library.mjs';
import { createDirector } from '../server/director.mjs';
import { createShowrunner } from '../server/showrunner-engine.mjs';
import { enforceLocks } from '../server/revisions.mjs';
import { toStage } from '../lib/stage.mjs';
import { stageRecipe } from '../lib/production-pack.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const ALL = ['edit', 'render', 'schedule', 'editorial', 'moderate', 'continuity', 'protect'];
const tempRoot = () => process.env.TMPDIR || tmpdir();
const clone = v => structuredClone(v);

// ---------------------------------------------------------------------------
// Fixtures: real episodes, a real SQLite library, the real showrunner engine
// and a change() that mirrors server/network.mjs (transact + pins + locks).
// ---------------------------------------------------------------------------
function makeEpisodes() {
  const legacy = validateEpisode(clone(pilots[0]));
  const stage = validateEpisode({
    id: 'stage-cafe', title: 'Stage cafe argument', kind: 'comedy', cast: ['Mara', 'Jo', 'Cal'],
    stage: {
      version: 1, actors: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }, { id: 'cal', name: 'Cal' }],
      scenes: [
        { id: 'cafe', name: 'Cafe', location: 'cafe', lighting: 'day', placements: [{ actorId: 'mara', x: 360, y: 600 }, { actorId: 'jo', x: 640, y: 600 }, { actorId: 'cal', x: 920, y: 600 }], props: [{ id: 'table-1', kind: 'table', x: 640, y: 640, color: '#8c5a3c' }] },
        { id: 'kitchen', name: 'Kitchen', location: 'kitchen', lighting: 'night', placements: [{ actorId: 'jo', x: 500, y: 600 }, { actorId: 'mara', x: 800, y: 600 }], props: [{ id: 'pot-1', kind: 'pot', x: 640, y: 620, label: 'SOUP', color: '#e35643' }] },
      ],
    },
    lines: [
      { speaker: 0, actorId: 'mara', sceneId: 'cafe', text: 'We open in ten minutes.', duration: 3, shot: 'auto' },
      { speaker: 1, actorId: 'jo', sceneId: 'cafe', text: 'The plates are still in the kitchen.', duration: 4, shot: 'wide' },
      { speaker: 2, actorId: 'cal', sceneId: 'cafe', text: 'Then carry three at a time.', duration: 2.5, shot: 'left' },
      { speaker: 0, actorId: 'mara', sceneId: 'cafe', text: 'Nobody drops the soup.', duration: 5, shot: 'auto' },
      { speaker: 1, actorId: 'jo', sceneId: 'kitchen', text: 'Too late.', duration: 3, shot: 'right', acting: { action: 'surprised', reaction: 'deadpan', intensity: 0.6 } },
    ],
  });
  const editorial = validateEpisode({ ...clone(pilots[0]), id: 'pier-editorial', title: 'Pier editorial pilot', editorial: { mode: 'fiction' } });
  return { legacy, stage, editorial };
}

function fixture(t, { overrides = {} } = {}) {
  const dir = mkdtempSync(join(tempRoot(), 'director-'));
  const episodes = makeEpisodes();
  const state = {
    network: {
      version: 1, revision: 1, episodes: [episodes.legacy, episodes.stage, episodes.editorial],
      stations: [{ id: 'ch1', name: 'Harbor One', number: '01', logo: 'H1', accent: '#36dbc4', enabled: true, start: 0, playlist: [episodes.legacy.id] }],
      branches: [],
    },
    locks: [], history: [], presets: { revision: 0, items: [] },
  };
  const library = createLibrary(dir);
  t.after(() => { try { library.close(); } catch {} rmSync(dir, { recursive: true, force: true }); });
  function change(request, scopes, actor = 'operator') {
    if (!scopes.includes('editorial') && Array.isArray(request.operations)) {
      for (const op of request.operations) if (op.type === 'episode.save') {
        const previous = state.network.episodes.find(e => e.id === op.episode?.id);
        if (JSON.stringify(previous?.editorial) !== JSON.stringify(op.episode?.editorial)) throw Object.assign(new Error('Requires editorial permission'), { status: 403 });
      }
    }
    const network = transact(state.network, request, scopes);
    for (const op of request.operations) if (op.type === 'episode.save' && op.episode.resources?.length) {
      const previous = state.network.episodes.find(e => e.id === op.episode.id)?.resources ?? [];
      for (const pin of op.episode.resources) {
        if (previous.some(p => p.id === pin.id && p.version === pin.version)) continue;
        const matches = library(new URLSearchParams({ id: pin.id, version: pin.version }));
        if (!matches.total) throw Error(`Missing published resource ${pin.id}@${pin.version}`);
      }
    }
    enforceLocks(state, network);
    if (request.preview === true) return network;
    const record = { revision: network.revision, actor, at: Date.now(), operations: request.operations.map(o => ({ type: o.type, id: o.station?.id ?? o.episode?.id ?? o.episodeId ?? o.stationId })) };
    state.network = network;
    state.history = [record, ...state.history].slice(0, 200);
    return network;
  }
  // Mirror server/network.mjs: the showrunner's own editorial review stage gates publication.
  const sr = createShowrunner(dir, () => state.network, (request, scopes, actor) => change(request, actor === 'showrunner' ? [...new Set([...scopes, 'editorial'])] : scopes, actor));
  const director = createDirector(dir, () => state.network, change, {
    getLocks: () => state.locks,
    library: (q, b, s) => library(q, b, s),
    runShowrunner: ({ brief, policy }) => sr.run({ brief, policy }),
    ...overrides,
  });
  const ctx = (opts = {}) => {
    const { episodeId = episodes.legacy.id, mode = 'preview', text = '', scope, selection, locks = [], scopes = ALL, options, guide, page } = opts;
    return { mode, text, guide, page, episodeId, scope, selection, options, network: state.network, revision: state.network.revision, locks, scopes, libraryItems: library(new URLSearchParams('status=all&limit=500')).items, libraryRevision: library(new URLSearchParams('status=all&limit=1')).revision, selection: selection || {} };
  };
  async function call(method, path, body, context = { scopes: ALL, agent: false, viewer: false }) {
    const out = {};
    const res = { writeHead(code) { out.code = code; }, end(text) { try { out.data = JSON.parse(text); } catch { out.data = text; } } };
    await director({ method, headers: {} }, res, new URL(path, 'http://localhost'), body, context);
    return out;
  }
  return { dir, state, episodes, library, change, sr, director, ctx, call, network: () => state.network, revision: () => state.network.revision };
}
function lock(f, id, track, { bump = true } = {}) {
  f.state.locks.push({ kind: 'episode', id, track, actor: 'operator' });
  if (bump) f.state.network = { ...f.state.network, revision: f.state.network.revision + 1 };
}
function unlock(f, id, track, { bump = true } = {}) {
  f.state.locks = f.state.locks.filter(l => !(l.kind === 'episode' && l.id === id && l.track === track));
  if (bump) f.state.network = { ...f.state.network, revision: f.state.network.revision + 1 };
}
const changeTracksOf = (before, next, track) => JSON.stringify(trackValue(before, track)) !== JSON.stringify(trackValue(next, track));

// ---------------------------------------------------------------------------
// 1. Modes
// ---------------------------------------------------------------------------
test('modes expose six explicit modes with write, preview, undo and authorization flags', () => {
  const payload = modesPayload();
  assert.equal(payload.version, DIRECTOR_VERSION);
  assert.deepEqual(payload.modes.map(m => m.id), ['teach', 'suggest', 'preview', 'assist', 'co-direct', 'autopilot']);
  assert.deepEqual(payload.modes.map(m => m.short), ['TEACH ME', 'SUGGEST', 'PREVIEW', 'ASSIST', 'CO-DIRECT', 'AUTOPILOT']);
  const byId = Object.fromEntries(payload.modes.map(m => [m.id, m]));
  assert.deepEqual([byId.teach.writes, byId.teach.preview, byId.teach.apply, byId.teach.undo], [false, false, false, false]);
  assert.deepEqual([byId.suggest.writes, byId.suggest.preview, byId.suggest.apply, byId.suggest.undo], [false, true, false, false]);
  assert.deepEqual([byId.preview.writes, byId.preview.preview, byId.preview.apply, byId.preview.undo], [false, true, true, true]);
  for (const id of ['assist', 'co-direct']) assert.deepEqual([byId[id].writes, byId[id].preview, byId[id].apply, byId[id].undo], [true, true, true, true]);
  assert.deepEqual([byId.autopilot.writes, byId.autopilot.preview, byId.autopilot.apply, byId.autopilot.undo], [true, true, true, false]);
  assert.deepEqual(byId.preview.applyScopes, ['edit']);
  assert.match(byId['co-direct'].guardrails, /Locked tracks are never written/i);
  assert.match(byId.autopilot.summary, /showrunner, Factory or season autopilot/i);
  assert.equal(normalizeMode('Teach Me'), 'teach');
  assert.equal(normalizeMode('teach-me'), 'teach');
  assert.equal(normalizeMode('co_direct'), 'co-direct');
  assert.equal(normalizeMode('AUTOPILOT'), 'autopilot');
  assert.throws(() => normalizeMode('director-overlord'), error => error.status === 400 && error.code === 'unknown_mode');
  assert.equal(payload.examples.length, 6);
  assert.deepEqual(payload.examples.map(e => e.intentId), INTENTS.map(i => i.id));
  assert.equal(payload.guides.length, 12);
  assert.deepEqual(payload.guides.map(g => g.id).sort(), ['camera', 'cast', 'dialogue', 'format', 'graphics', 'performance', 'preview', 'publish', 'render', 'reuse', 'schedule', 'sound']);
  for (const g of payload.guides) {
    assert.ok(g.stepCount >= 2, `${g.id} has steps`);
    for (const s of g.steps) assert.ok(s.selector && s.page && s.title && s.text, `${g.id}/${s.id} step is complete`);
  }
  assert.ok(payload.guides.some(g => g.docs.some(d => d.href === '/docs/director.md')));
});

// ---------------------------------------------------------------------------
// 2. TEACH ME
// ---------------------------------------------------------------------------
test('TEACH ME returns contextual guided steps for real controls and never edits', (t) => {
  const f = fixture(t);
  const before = JSON.stringify(f.network());
  const plan = planDirector(f.ctx({ mode: 'teach', guide: 'camera', text: '' }));
  assert.equal(plan.mode, 'teach');
  assert.equal(plan.intent.id, 'teach.walkthrough');
  assert.equal(plan.guide.id, 'camera');
  assert.equal(plan.steps.length, 5);
  assert.deepEqual(plan.steps.map(s => s.page), ['coverage', 'coverage', 'coverage', 'stage', 'coverage']);
  assert.deepEqual(plan.steps.map(s => s.selector), ['#strategy', '#preserve', '#board', '#shot', '#save']);
  for (const step of plan.steps) assert.equal(typeof step.href, 'string');
  assert.equal(plan.operations.length, 0);
  assert.equal(plan.changes.length, 0);
  assert.equal(plan.writes, false);
  assert.equal(plan.applyAllowed, false);
  assert.equal(plan.authorization.readOnly, true);
  assert.deepEqual(plan.authorization.requiredScopes, []);
  assert.equal(plan.reversible.undo, false);
  assert.equal(plan.undo.token, null);
  assert.equal(plan.revision, 1);
  assert.equal(plan.preview.guides.length, 12);
  assert.ok(plan.rationale[0].includes(f.episodes.legacy.title));
  assert.ok(plan.rationale[0].includes('4 lines'));
  // Contextual: text selects a different guide; locks and stage state appear in the preface.
  const render = planDirector(f.ctx({ mode: 'teach', text: 'how do I render an mp4?' }));
  assert.equal(render.guide.id, 'render');
  assert.ok(render.steps.some(s => s.selector === '#export'));
  assert.ok(render.guide.docs.some(d => d.href === '/docs/render.md'));
  const stagePlan = planDirector(f.ctx({ mode: 'teach', episodeId: f.episodes.stage.id, text: 'camera', locks: [{ kind: 'episode', id: f.episodes.stage.id, track: 'camera' }] }));
  assert.ok(stagePlan.rationale[0].includes('staged scenes'));
  assert.ok(stagePlan.rationale.some(r => r.includes('camera')));
  // Coach URLs for each step parse back to the same guide/step.
  const href = stepHref('camera', 2, f.episodes.legacy.id);
  const url = new URL(href, 'http://localhost');
  assert.equal(url.pathname, '/coverage.html');
  assert.equal(url.searchParams.get('episodeId'), f.episodes.legacy.id);
  const parsed = parseCoach(url.searchParams.get('coach'));
  assert.equal(parsed.guide.id, 'camera');
  assert.equal(parsed.index, 2);
  assert.equal(parsed.step.selector, '#board');
  // Coach steps never mutate the network.
  assert.equal(JSON.stringify(f.network()), before);
  // Applying a teach plan is rejected as read-only.
  return f.call('POST', '/api/director/apply', { plan, expectedRevision: 1 }, { scopes: ALL }).then(res => {
    assert.equal(res.code, 403);
    assert.equal(res.data.code, 'mode_read_only');
    assert.equal(JSON.stringify(f.network()), before);
  });
});

// ---------------------------------------------------------------------------
// 3. SUGGEST
// ---------------------------------------------------------------------------
test('SUGGEST analyzes real episode state and evidence changes with the episode', (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy, stage = f.episodes.stage;
  const plan = planDirector(f.ctx({ mode: 'suggest', text: '' }));
  assert.equal(plan.intent.id, 'suggest.analysis');
  assert.equal(plan.mode, 'suggest');
  assert.equal(plan.applyAllowed, false);
  assert.equal(plan.authorization.readOnly, true);
  assert.equal(plan.operations.length, 0);
  const ids = plan.preview.suggestions.map(s => s.id);
  for (const id of ['stage-conversion', 'camera', 'acting', 'template', 'graphics', 'sound']) assert.ok(ids.includes(id), `suggestion ${id} present`);
  for (const s of plan.preview.suggestions) {
    assert.ok(s.title && s.reason && Array.isArray(s.evidence) && s.evidence.length, `${s.id} has reason and evidence`);
  }
  assert.equal(plan.preview.stats.lines, legacy.lines.length);
  assert.equal(plan.preview.stats.duration, legacy.lines.reduce((n, l) => n + l.duration, 0));
  assert.equal(plan.preview.stats.episodeId, legacy.id);
  // Camera evidence equals the actual framing-change count from the camera director plan.
  const cameraPlan = planDirector(f.ctx({ mode: 'preview', text: 'Improve the camera work without changing the script' }));
  const origStaged = toStage(clone(legacy));
  const nextEp = cameraPlan.operations[0].episode;
  let changed = 0;
  for (let i = 0; i < origStaged.lines.length; i++) {
    const a = origStaged.lines[i], b = nextEp.lines[i];
    if ((a.shot ?? 'auto') !== (b.shot ?? 'auto') || JSON.stringify(a.focus ?? []) !== JSON.stringify(b.focus ?? []) || (a.zoom ?? null) !== (b.zoom ?? null) || JSON.stringify(a.camera ?? null) !== JSON.stringify(b.camera ?? null)) changed++;
  }
  const cameraSuggestion = plan.preview.suggestions.find(s => s.id === 'camera');
  assert.ok(changed > 0);
  assert.ok(cameraSuggestion.evidence.includes(`changedLines=${changed}/${legacy.lines.length}`), cameraSuggestion.evidence.join('|'));
  assert.match(cameraSuggestion.reason, new RegExp(`${changed} of ${legacy.lines.length} lines change framing`));
  // Acting evidence equals the real speaker/auto-acting counts.
  const speakerCounts = new Map();
  for (const l of legacy.lines) if (l.speaker >= 0) speakerCounts.set(l.speaker, (speakerCounts.get(l.speaker) || 0) + 1);
  const topSeat = [...speakerCounts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
  const actingSuggestion = plan.preview.suggestions.find(s => s.id === 'acting');
  assert.ok(actingSuggestion.evidence.includes(`actor=${legacy.cast[topSeat]}`));
  assert.ok(actingSuggestion.evidence.includes(`speakerLines=${speakerCounts.get(topSeat)}`));
  assert.ok(actingSuggestion.evidence.includes(`autoActingLines=${speakerCounts.get(topSeat)}`));
  // Template evidence equals the staged scene facts.
  const templateSuggestion = plan.preview.suggestions.find(s => s.id === 'template');
  assert.ok(templateSuggestion.evidence.includes('props=0') && templateSuggestion.evidence.includes('sceneLines=4'));
  // Different episode -> different suggestions and evidence (state-derived, not static text).
  const stagePlan = planDirector(f.ctx({ mode: 'suggest', episodeId: stage.id, text: '' }));
  const stageIds = stagePlan.preview.suggestions.map(s => s.id);
  assert.ok(!stageIds.includes('stage-conversion'), 'stage episode needs no stage conversion suggestion');
  assert.ok(stageIds.includes('lighting'));
  const lighting = stagePlan.preview.suggestions.find(s => s.id === 'lighting');
  assert.ok(lighting.reason.includes('Cafe'));
  assert.ok(lighting.reason.includes('1 of 2 scenes'));
  assert.deepEqual(lighting.evidence, ['Cafe: day (1 props, 3 placements)', 'Kitchen: night (1 props, 2 placements)']);
  const cameraStage = stagePlan.preview.suggestions.find(s => s.id === 'camera');
  assert.notEqual(cameraStage.reason, cameraSuggestion.reason);
  assert.ok(cameraStage.evidence.some(e => e.startsWith('changedLines=')) && cameraStage.evidence.includes('format=sitcom'));
  // Mutating a copy changes the evidence too.
  const mutated = clone(legacy);
  // Give the busiest speaker explicit acting on one line and shorten all lines: evidence must follow.
  const topLineIndexes = legacy.lines.map((l, i) => l.speaker === topSeat ? i : -1).filter(i => i >= 0);
  mutated.lines[topLineIndexes[0]].acting = { action: 'point', reaction: 'nod', intensity: 0.8 };
  for (const line of mutated.lines) line.duration = 2;
  const mutatedAnalysis = analyzeEpisode(mutated, { scope: { kind: 'episode' } });
  const mutatedActing = mutatedAnalysis.suggestions.find(s => s.id === 'acting');
  assert.ok(mutatedActing.evidence.includes(`autoActingLines=${speakerCounts.get(topSeat) - 1}`), mutatedActing.evidence.join('|'));
  assert.ok(mutatedActing.evidence.includes(`lines=${topLineIndexes.slice(1).map(i => i + 1).join(',')}`), mutatedActing.evidence.join('|'));
  assert.equal(mutatedAnalysis.suggestions.some(s => s.id === 'pacing'), false);
  assert.equal(mutatedAnalysis.stats.averageLineSeconds, 2);
  assert.notDeepEqual(mutatedActing.reason, actingSuggestion.reason);
  // Recognized intent in Suggest mode is still read-only.
  const suggested = planDirector(f.ctx({ mode: 'suggest', text: 'Improve the camera work without changing the script' }));
  assert.equal(suggested.intent.id, 'camera.improve');
  assert.equal(suggested.applyAllowed, false);
  assert.equal(suggested.authorization.readOnly, true);
  assert.match(suggested.authorization.reason, /read-only/i);
  assert.ok(suggested.operations.length === 1, 'suggestion still shows the proposed batch');
  const before = JSON.stringify(f.network());
  return f.call('POST', '/api/director/apply', { plan: suggested, expectedRevision: 1 }, { scopes: ALL }).then(res => {
    assert.equal(res.code, 403);
    assert.equal(res.data.code, 'mode_read_only');
    assert.equal(JSON.stringify(f.network()), before);
  });
});

// ---------------------------------------------------------------------------
// 4. PREVIEW: all six intents
// ---------------------------------------------------------------------------
test('PREVIEW plans all six intents without writing and returns complete plan fields', (t) => {
  const f = fixture(t);
  const beforeNetwork = JSON.stringify(f.network());
  const expectations = [
    ['Make this character look more impatient', 'acting.impatient'],
    ['Make this scene more dramatic', 'scene.dramatic'],
    ['Improve the camera work without changing the script', 'camera.improve'],
    ['Create a new restaurant with the same visual style', 'scene.new-restaurant'],
    ['Find a suitable animation for carrying three plates', 'library.find-carry'],
    ['Turn this scene into a reusable template', 'library.template'],
  ];
  const plans = [];
  for (const [text, intentId] of expectations) {
    const intent = recognizeIntent(text, { lineCount: f.episodes.legacy.lines.length });
    assert.equal(intent.id, intentId, `recognizer: ${text}`);
    assert.ok(intent.confidence >= 0.5 && intent.confidence <= 1);
    const plan = planDirector(f.ctx({ mode: 'preview', text }));
    plans.push(plan);
    assert.equal(plan.mode, 'preview');
    assert.equal(plan.intent.id, intentId);
    assert.ok(plan.id.startsWith('dir-'), plan.id);
    assert.ok(plan.target && plan.target.episodeId === f.episodes.legacy.id || plan.target.kind);
    assert.ok(Array.isArray(plan.operations) && plan.operations.length >= 1, `${intentId} has operations`);
    assert.ok(plan.diff && typeof plan.diff.summary === 'string' && Array.isArray(plan.diff.changes) && plan.diff.changes.length === plan.changes.length);
    assert.ok(plan.changes.length >= 1, `${intentId} lists changes`);
    assert.ok(plan.preview && typeof plan.preview === 'object');
    assert.equal(plan.validation.ok, true, `${intentId} valid: ${plan.validation.errors.join('; ')}`);
    assert.equal(plan.validation.revision, 1);
    assert.deepEqual(plan.validation.errors, []);
    assert.ok(plan.locks && plan.locks.checked === true && Array.isArray(plan.locks.blocked));
    assert.ok(plan.authorization && plan.authorization.ok === true && plan.authorization.applyAllowed === true);
    assert.ok(plan.authorization.requiredScopes.includes('edit'));
    assert.equal(plan.reversible.undo, true);
    assert.equal(plan.undo.revision, 1);
    assert.equal(plan.undo.available, true);
    assert.equal(plan.writes, false);
    assert.equal(plan.revision, 1);
    assert.ok(plan.rationale.length >= 1, `${intentId} has rationale`);
    // Every proposed episode passes the real network validator.
    for (const op of plan.operations) {
      if (op.type === 'episode.save') assert.doesNotThrow(() => validateEpisode(clone(op.episode)));
      if (op.type === 'library.import') assert.ok(op.items.length >= 1 && op.items.every(i => i.id && i.version && i.type && i.name && i.status === 'draft'));
    }
    // Plan ids are deterministic.
    assert.equal(planDirector(f.ctx({ mode: 'preview', text })).id, plan.id);
  }
  assert.equal(JSON.stringify(f.network()), beforeNetwork, 'planning wrote nothing to the network');
  // Unknown requests are rejected with examples.
  assert.throws(() => planDirector(f.ctx({ mode: 'preview', text: 'make it nice somehow' })), error => error.status === 400 && error.code === 'unrecognized_intent');
  assert.throws(() => planDirector(f.ctx({ mode: 'preview', text: '' })), error => error.status === 400 && error.code === 'unrecognized_intent');
  assert.throws(() => planDirector({ ...f.ctx({ mode: 'preview', text: 'Make this scene more dramatic' }), episodeId: 'missing-episode' }), error => error.status === 404);
  assert.throws(() => planDirector(f.ctx({ mode: 'preview', text: 'Make this scene more dramatic', scope: { kind: 'nonsense' } })), error => error.status === 400 && error.code === 'unknown_scope');
});

// ---------------------------------------------------------------------------
// 5. Camera
// ---------------------------------------------------------------------------
test('camera improvement preserves the script and uses the camera director', (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy, stage = f.episodes.stage;
  const plan = planDirector(f.ctx({ mode: 'preview', text: 'Improve the camera work without changing the script' }));
  assert.equal(plan.intent.id, 'camera.improve');
  assert.equal(plan.operations.length, 1);
  assert.equal(plan.operations[0].type, 'episode.save');
  const next = plan.operations[0].episode;
  assert.equal(next.id, legacy.id);
  assert.equal(next.lines.length, legacy.lines.length);
  for (let i = 0; i < legacy.lines.length; i++) {
    for (const field of ['text', 'speaker', 'duration', 'silent']) assert.deepEqual(next.lines[i][field], legacy.lines[i][field], `line ${i + 1} ${field} preserved`);
  }
  assert.equal(plan.diff.scriptChanged, false);
  assert.equal(plan.diff.timingChanged, false);
  assert.ok(plan.changes.every(c => c.track === 'camera' || c.track === 'set'), 'only camera (+ stage conversion) changes proposed');
  assert.ok(plan.changes.some(c => c.track === 'camera' && c.path.endsWith('.focus')));
  assert.ok(plan.changes.some(c => c.track === 'camera' && c.path.endsWith('.camera')));
  assert.equal(next.stage.version, 1);
  assert.ok(next.lines[0].focus.length > 0 && next.lines[0].zoom >= 1.5);
  const d = plan.preview.diagnostics;
  assert.equal(d.format, 'news', 'kind news maps to the news camera-director format');
  assert.equal(plan.preview.storyboard.length, legacy.lines.length);
  assert.ok(plan.preview.storyboard.every(s => s.before && s.after && s.after.shotType));
  assert.ok(plan.preview.storyboard[0].after.shotType !== null);
  assert.ok(d.cuts >= 1 && d.averageShotLength > 0);
  assert.equal(plan.target.format, 'news');
  // Stage episodes keep their stage and explicitly requested format.
  const sitcom = planDirector(f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Improve the camera coverage with the sitcom format' }));
  assert.equal(sitcom.intent.id, 'camera.improve');
  assert.equal(sitcom.preview.diagnostics.format, 'sitcom');
  assert.ok(sitcom.changes.every(c => c.track === 'camera'), 'stage episode needs no conversion');
  const sitcomEp = sitcom.operations[0].episode;
  for (let i = 0; i < stage.lines.length; i++) {
    assert.equal(sitcomEp.lines[i].text, stage.lines[i].text);
    assert.equal(sitcomEp.lines[i].duration, stage.lines[i].duration);
    assert.equal(sitcomEp.lines[i].sceneId, stage.lines[i].sceneId);
  }
  assert.doesNotThrow(() => validateEpisode(clone(sitcomEp)));
  // Locked camera: blocked, no conversion side effects, clear error.
  const locked = planDirector(f.ctx({ mode: 'preview', text: 'Improve the camera work without changing the script', locks: [{ kind: 'episode', id: legacy.id, track: 'camera' }], scopes: ['edit'] }));
  assert.equal(locked.validation.ok, false);
  assert.equal(locked.applyAllowed, false);
  assert.deepEqual(locked.validation.errors, ['Blocked by lock: camera locked']);
  assert.equal(locked.operations.length, 0);
  assert.equal(locked.changes.length, 0);
  assert.equal(locked.locks.blocked[0].track, 'camera');
  assert.equal(locked.authorization.applyAllowed, false);
  // Locked set only: stage conversion is skipped and reported; legacy shot sides still apply.
  const setLocked = planDirector(f.ctx({ mode: 'preview', text: 'Improve the camera work without changing the script', locks: [{ kind: 'episode', id: legacy.id, track: 'set' }] }));
  assert.equal(setLocked.validation.ok, true);
  assert.ok(setLocked.changes.every(c => c.track === 'camera' && /\.shot$/.test(c.path)), 'fallback only writes camera shots');
  assert.ok(setLocked.locks.blocked.some(b => b.track === 'set'));
  assert.ok(setLocked.validation.warnings.some(w => /Locked set: Stage conversion/.test(w)));
  const fallbackEp = setLocked.operations[0].episode;
  assert.equal(fallbackEp.stage, undefined, 'locked set prevented stage conversion');
  assert.ok(fallbackEp.lines.some((l, i) => l.shot !== legacy.lines[i].shot));
  // Scope camera on a legacy episode: fallback only, warnings name the ignored tracks.
  const scoped = planDirector(f.ctx({ mode: 'co-direct', text: 'Improve the camera work without changing the script', scope: { kind: 'camera' } }));
  assert.equal(scoped.operations[0].episode.stage, undefined);
  assert.ok(scoped.locks.skipped.some(b => b.track === 'set'));
  // Scope graphics cannot improve camera work.
  const wrongScope = planDirector(f.ctx({ mode: 'preview', text: 'Improve the camera work without changing the script', scope: { kind: 'graphics' } }));
  assert.equal(wrongScope.validation.ok, false);
  assert.match(wrongScope.validation.errors[0], /Scope “graphics” does not permit/);
  assert.equal(wrongScope.operations.length, 0);
});

// ---------------------------------------------------------------------------
// 6. Acting
// ---------------------------------------------------------------------------
test('acting direction makes the selected character impatient on real lines', (t) => {
  const f = fixture(t);
  const stage = f.episodes.stage, legacy = f.episodes.legacy;
  const plan = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text: 'Make Mara look more impatient' }));
  assert.equal(plan.intent.id, 'acting.impatient');
  assert.equal(plan.target.actorId, 'mara');
  assert.equal(plan.target.actorName, 'Mara');
  assert.equal(plan.intent.params.emotion, 'impatient');
  assert.equal(plan.operations[0].type, 'episode.save');
  const next = plan.operations[0].episode;
  const maraLines = stage.lines.map((l, i) => l.actorId === 'mara' ? i : -1).filter(i => i >= 0);
  assert.deepEqual(maraLines, [0, 3]);
  for (const i of maraLines) {
    assert.equal(next.lines[i].acting.emotion, 'impatient');
    assert.equal(next.lines[i].acting.tempo, 1.35);
    assert.equal(next.lines[i].acting.amplitude, 1.05);
    assert.equal(next.lines[i].direction.mara.emotion, 'impatient');
    assert.equal(next.lines[i].direction.mara.listening, 'skeptical');
    assert.equal(next.lines[i].text, stage.lines[i].text);
    assert.equal(next.lines[i].duration, stage.lines[i].duration);
  }
  for (const i of [1, 2, 4]) {
    assert.equal(next.lines[i].direction.mara.emotion, 'impatient');
    assert.equal(next.lines[i].direction.mara.listening, 'skeptical');
    if (i !== 4) assert.equal(next.lines[i].acting, undefined, 'listener lines do not overwrite the speaker acting cue');
    if (i === 4) assert.deepEqual(next.lines[i].acting, stage.lines[i].acting, 'kitchen line acting untouched for Mara as listener');
  }
  assert.ok(plan.changes.every(c => c.track === 'acting'));
  assert.equal(plan.changes.filter(c => /\.acting$/.test(c.path)).length, 2);
  assert.equal(plan.preview.performance.length, 5);
  assert.equal(plan.preview.performance.find(p => p.line === 1).role, 'speaker');
  assert.equal(plan.preview.performance.find(p => p.line === 2).role, 'listener');
  assert.doesNotThrow(() => validateEpisode(clone(next)));
  assert.equal(plan.diff.scriptChanged, false);
  // Scope actor selects the actor even when the request says "this character".
  const jo = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text: 'Make this character look more impatient', scope: { kind: 'actor', id: 'jo' } }));
  assert.equal(jo.target.actorId, 'jo');
  const joEp = jo.operations[0].episode;
  assert.equal(joEp.lines[1].acting.emotion, 'impatient');
  assert.equal(joEp.lines[4].acting.emotion, 'impatient');
  assert.equal(joEp.lines[4].acting.action, 'surprised', 'existing action preset preserved');
  assert.equal(joEp.lines[0].acting, undefined, 'non-Jo speaker keeps acting');
  // Legacy presenter episode: line.acting only, per-speaker emotion + listener reaction.
  const legacyPlan = planDirector(f.ctx({ mode: 'assist', text: 'Make this character look more impatient', selection: { actorId: 'actor-2' } }));
  assert.equal(legacyPlan.target.actorName, legacy.cast[1]);
  const legacyNext = legacyPlan.operations[0].episode;
  assert.equal(legacyNext.stage, undefined, 'presenter layout stays presenter layout');
  legacy.lines.forEach((line, i) => {
    assert.equal(legacyNext.lines[i].text, line.text);
    if (line.speaker === 1) {
      assert.equal(legacyNext.lines[i].acting.emotion, 'impatient');
      assert.equal(legacyNext.lines[i].acting.tempo, 1.35);
    } else {
      assert.equal(legacyNext.lines[i].acting.reaction, 'skeptical');
      assert.equal(legacyNext.lines[i].acting.emotion, 'impatient');
    }
    assert.equal(legacyNext.lines[i].direction, undefined);
  });
  assert.doesNotThrow(() => validateEpisode(clone(legacyNext)));
  // Locked acting -> blocked.
  const locked = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text: 'Make Mara look more impatient', locks: [{ kind: 'episode', id: stage.id, track: 'acting' }] }));
  assert.equal(locked.validation.ok, false);
  assert.deepEqual(locked.validation.errors, ['Blocked by lock: acting locked']);
  assert.equal(locked.changes.length, 0);
  // Wrong scope -> blocked by scope.
  const wrongScope = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text: 'Make Mara look more impatient', scope: { kind: 'graphics' } }));
  assert.equal(wrongScope.validation.ok, false);
  assert.match(wrongScope.validation.errors[0], /Scope “graphics” does not permit/);
  // Scoped lines only touch those lines.
  const linesPlan = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text: 'Make Mara look more impatient', scope: { kind: 'lines', lineIndexes: [0] } }));
  assert.deepEqual(linesPlan.target.lineIndexes, [0]);
  assert.ok(linesPlan.changes.every(c => c.path.startsWith('lines[0]')));
});

// ---------------------------------------------------------------------------
// 7. Dramatic scene
// ---------------------------------------------------------------------------
test('dramatic scene composes lighting, camera, pacing and acting while skipping locked or out-of-scope tracks', (t) => {
  const f = fixture(t);
  const stage = f.episodes.stage;
  const plan = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Make this scene more dramatic' }));
  assert.equal(plan.intent.id, 'scene.dramatic');
  assert.equal(plan.target.sceneId, 'cafe');
  assert.equal(plan.target.sceneName, 'Cafe');
  assert.equal(plan.target.location, 'cafe');
  assert.deepEqual(plan.target.lineIndexes, [0, 1, 2, 3]);
  const next = plan.operations[0].episode;
  // lighting day -> dusk
  assert.equal(next.stage.scenes[0].lighting, 'dusk');
  assert.equal(next.stage.scenes[1].lighting, 'night', 'kitchen scene untouched');
  // camera director drama format on cafe lines only
  assert.equal(plan.preview.diagnostics.format, 'drama');
  assert.ok([0, 1, 2, 3].some(i => (next.lines[i].focus?.length ?? 0) > 0 || next.lines[i].camera), 'camera director assigned framing on cafe lines');
  assert.ok(plan.changes.some(c => c.track === 'camera'));
  // pacing: last spoken cafe beat (line 4, index 3) 5s -> 5.5s
  assert.equal(next.lines[3].duration, 5.5);
  assert.equal(next.lines[1].duration, 4, 'other durations untouched');
  // acting: tempo 0.9, amplitude 1.15 on cafe lines
  for (const i of [0, 1, 2, 3]) {
    assert.equal(next.lines[i].acting.tempo, 0.9);
    assert.equal(next.lines[i].acting.amplitude, 1.15);
    assert.equal(next.lines[i].acting.intensity, 1);
  }
  assert.deepEqual(next.lines[4], stage.lines[4], 'kitchen line is completely untouched');
  for (let i = 0; i < stage.lines.length; i++) assert.equal(next.lines[i].text, stage.lines[i].text, 'script text untouched');
  assert.doesNotThrow(() => validateEpisode(clone(next)));
  const counts = plan.diff.counts;
  for (const track of ['set', 'camera', 'timing', 'acting']) assert.ok(counts[track] > 0, `${track} changes listed`);
  assert.equal(plan.preview.storyboard.length, 4);
  assert.ok(plan.preview.storyboard.every(s => s.line <= 4));
  assert.equal(plan.diff.scriptChanged, false);
  assert.equal(plan.diff.timingChanged, true);
  assert.equal(plan.reversible.strategy, 'restore-episode-snapshot');
  // Co-direct with permitted tracks camera + acting only: lighting and pacing are skipped and reported.
  const scoped = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Make this scene more dramatic', scope: { kind: 'tracks', tracks: ['camera', 'acting'] } }));
  assert.equal(scoped.validation.ok, true);
  const scopedEp = scoped.operations[0].episode;
  assert.equal(scopedEp.stage.scenes[0].lighting, 'day');
  assert.equal(scopedEp.lines[3].duration, 5);
  assert.ok(scoped.changes.every(c => c.track === 'camera' || c.track === 'acting'));
  assert.deepEqual(scoped.locks.skipped.map(s => s.track).sort(), ['set', 'timing']);
  assert.ok(scoped.validation.warnings.some(w => /Outside scope \(set\)/.test(w)));
  assert.ok(scoped.validation.warnings.some(w => /Outside scope \(timing\)/.test(w)));
  // Locks on camera + acting: only set (lighting) and timing proceed; locked tracks are never written.
  const locks = [{ kind: 'episode', id: stage.id, track: 'camera' }, { kind: 'episode', id: stage.id, track: 'acting' }];
  const partial = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Make this scene more dramatic', locks }));
  assert.equal(partial.validation.ok, true);
  const partialEp = partial.operations[0].episode;
  assert.equal(partialEp.stage.scenes[0].lighting, 'dusk');
  assert.equal(partialEp.lines[3].duration, 5.5);
  assert.equal(changeTracksOf(stage, partialEp, 'camera'), false, 'locked camera track is byte-identical');
  assert.equal(changeTracksOf(stage, partialEp, 'acting'), false, 'locked acting track is byte-identical');
  assert.deepEqual(partial.locks.blocked.map(b => b.track).sort(), ['acting', 'camera']);
  assert.ok(partial.validation.warnings.some(w => /Locked camera:/.test(w)));
  assert.ok(partial.validation.warnings.some(w => /Locked acting:/.test(w)));
  assert.doesNotThrow(() => validateEpisode(clone(partialEp)));
  // Everything locked -> blocked entirely.
  const allLocked = ['set', 'camera', 'acting', 'timing'].map(track => ({ kind: 'episode', id: stage.id, track }));
  const blocked = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Make this scene more dramatic', locks: allLocked }));
  assert.equal(blocked.validation.ok, false);
  assert.match(blocked.validation.errors[0], /Blocked by lock: .*camera.*acting/);
  assert.equal(blocked.operations.length, 0);
  assert.equal(blocked.changes.length, 0);
  assert.equal(blocked.applyAllowed, false);
  // Scope camera -> only camera track changes.
  const cameraOnly = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Make this scene more dramatic', scope: { kind: 'camera' } }));
  assert.equal(cameraOnly.validation.ok, true);
  assert.ok(cameraOnly.changes.every(c => c.track === 'camera'));
  assert.equal(cameraOnly.operations[0].episode.lines[3].duration, 5);
  assert.equal(cameraOnly.operations[0].episode.stage.scenes[0].lighting, 'day');
  assert.equal(cameraOnly.operations[0].episode.lines[0].acting, undefined);
  // Legacy episode: converts with toStage, lights dusk and directs drama; locked dialogue keeps legacy fallback.
  const legacyPlan = planDirector(f.ctx({ mode: 'co-direct', text: 'Make this scene more dramatic' }));
  assert.equal(legacyPlan.validation.ok, true);
  assert.equal(legacyPlan.operations[0].episode.stage.version, 1);
  assert.ok(legacyPlan.changes.some(c => c.track === 'set' && /lighting/.test(c.path)));
  assert.ok(legacyPlan.rationale.some(r => /toStage/.test(r)));
  const legacyLockedDialogue = planDirector(f.ctx({ mode: 'co-direct', text: 'Make this scene more dramatic', locks: [{ kind: 'episode', id: f.episodes.legacy.id, track: 'dialogue' }] }));
  assert.equal(legacyLockedDialogue.validation.ok, true, 'camera/timing/acting still work without stage conversion');
  assert.equal(legacyLockedDialogue.operations[0].episode.stage, undefined, 'dialogue lock prevented stage conversion');
  assert.ok(legacyLockedDialogue.changes.every(c => c.track !== 'set'));
  assert.ok(legacyLockedDialogue.validation.warnings.some(w => /Locked dialogue: Stage conversion/.test(w)));
});

// ---------------------------------------------------------------------------
// 8. Library ranking
// ---------------------------------------------------------------------------
test('library ranking explains carrying-three-plates recommendations and applies the top motion', (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy;
  const text = 'Find a suitable animation for carrying three plates';
  const plan = planDirector(f.ctx({ mode: 'preview', text }));
  assert.equal(plan.intent.id, 'library.find-carry');
  const recs = plan.preview.recommendations;
  assert.ok(recs.length >= 3 && recs.length <= 5);
  assert.equal(recs[0].id, 'carry-cup');
  assert.equal(recs[0].type, 'motion');
  assert.ok(recs.every(r => r.type === 'motion' && r.status === 'published'));
  for (let i = 1; i < recs.length; i++) assert.ok(recs[i - 1].score >= recs[i].score, 'sorted by descending score');
  assert.ok(recs[0].rationale.some(r => /carry|carrying/i.test(r)), recs[0].rationale.join('; '));
  assert.ok(recs[0].rationale.some(r => /tag “carrying”|name .*carrying/i.test(r)));
  assert.ok(recs[0].warnings.some(w => /carries one item/.test(w)), 'honest caveat about one cup vs plates');
  assert.equal(recs[0].dataSummary.loop, true);
  assert.deepEqual(plan.preview.applied, { itemId: 'carry-cup', version: '1.0.0', clipId: 'carry-cup', line: 1, actorId: 'actor-1', actorName: legacy.cast[0] });
  assert.equal(plan.operations.length, 1);
  const next = plan.operations[0].episode;
  assert.equal(next.motions.length, 1);
  assert.equal(next.motions[0].id, 'carry-cup');
  assert.deepEqual(next.lines[0].clips, ['carry-cup', 'auto']);
  assert.deepEqual(next.resources, [{ id: 'carry-cup', version: '1.0.0' }]);
  assert.doesNotThrow(() => validateEpisode(clone(next)));
  assert.equal(plan.changes.every(c => c.track === 'acting'), true);
  assert.ok(plan.changes.some(c => c.path === 'lines[0].clips'));
  assert.equal(plan.changes.some(c => /^lines\[\d\]\.(text|duration|speaker)$/.test(c.path)), false);
  // Stage episode with a selected line: motion lands in line.performances and clips via syncStage.
  const stage = f.episodes.stage;
  const stagePlan = planDirector(f.ctx({ mode: 'assist', episodeId: stage.id, text, scope: { kind: 'lines', lineIndexes: [2] }, selection: { actorId: 'cal' } }));
  assert.equal(stagePlan.preview.applied.line, 3);
  assert.equal(stagePlan.preview.applied.actorId, 'cal');
  const stageNext = stagePlan.operations[0].episode;
  assert.ok(stageNext.motions.some(m => m.id === 'carry-cup'));
  assert.equal(stageNext.lines[2].performances.cal, 'carry-cup');
  assert.equal(stageNext.lines[2].clips[2], 'carry-cup');
  assert.doesNotThrow(() => validateEpisode(clone(stageNext)));
  // Ranking is deterministic and pure.
  const lib = f.library(new URLSearchParams('status=all&limit=500')).items;
  assert.deepEqual(rankLibrary(stage, lib, text).recommendations, rankLibrary(stage, lib, text).recommendations);
  assert.equal(rankLibrary(stage, lib, 'find a scene for a restaurant').recommendations[0].type, 'scene');
  // Locked acting blocks episode apply but keeps the recommendation.
  const locked = planDirector(f.ctx({ mode: 'preview', text, locks: [{ kind: 'episode', id: legacy.id, track: 'acting' }] }));
  assert.equal(locked.preview.recommendations[0].id, 'carry-cup');
  assert.equal(locked.applyAllowed, false);
  assert.deepEqual(locked.validation.errors, ['Blocked by lock: acting locked']);
  assert.equal(locked.operations.length, 0);
  // Missing library snapshot is reported, not faked.
  assert.throws(() => planDirector({ ...f.ctx({ mode: 'preview', text }), libraryItems: null }), error => error.status === 503 && error.code === 'library_unavailable');
});

// ---------------------------------------------------------------------------
// 9. Template capture
// ---------------------------------------------------------------------------
test('scene template capture proposes collision-free library drafts with undo metadata', (t) => {
  const f = fixture(t);
  const stage = f.episodes.stage;
  const beforeNet = JSON.stringify(f.network());
  const plan = planDirector(f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template' }));
  assert.equal(plan.intent.id, 'library.template');
  assert.equal(plan.target.sceneId, 'cafe');
  assert.equal(plan.target.sceneName, 'Cafe');
  assert.equal(plan.validation.ok, true, plan.validation.errors.join('; '));
  assert.equal(plan.operations.length, 1);
  const op = plan.operations[0];
  assert.equal(op.type, 'library.import');
  assert.equal(op.revision, 0);
  const items = op.items;
  const cap = plan.preview.capture;
  assert.equal(cap.sceneId, 'cafe');
  assert.equal(cap.total, items.length);
  assert.ok(items.every(i => i.status === 'draft' && i.version === '1.0.0'));
  const template = items.find(i => i.type === 'scene');
  assert.equal(template.id, 'scene-cafe-template');
  assert.equal(template.data.location, 'cafe');
  assert.equal(template.data.lighting, 'day');
  assert.equal(template.data.props.length, 1);
  assert.ok(template.tags.includes('template') && template.tags.includes('cafe'));
  assert.match(template.license, /confirm rights/i);
  assert.equal(template.provenance.episodeId, stage.id);
  assert.equal(template.provenance.sceneId, 'cafe');
  assert.deepEqual(items.filter(i => i.type === 'character').map(i => i.data.id).sort(), ['cal', 'jo', 'mara']);
  assert.deepEqual(items.filter(i => i.type === 'prop').map(i => i.data.kind), ['table']);
  assert.equal(items.some(i => i.type === 'motion'), false, 'no motions used in the cafe scene');
  assert.equal(cap.counts.scene, 1);
  assert.equal(plan.changes.length, items.length);
  assert.ok(plan.changes.every(c => c.track === 'library' && c.before === null));
  assert.equal(plan.reversible.undo, true);
  assert.equal(plan.reversible.strategy, 'delete-library-drafts');
  assert.equal(plan.undo.strategy, 'delete-library-drafts');
  assert.equal(plan.authorization.applyAllowed, true);
  assert.deepEqual(plan.authorization.requiredScopes, ['edit']);
  assert.equal(JSON.stringify(f.network()), beforeNet, 'planning did not touch the network');
  // The proposed items pass the library's own validator in a rolled-back preview transaction.
  const preview = f.library(new URLSearchParams('status=all'), { revision: 0, action: 'import', items: clone(items), preview: true }, ['edit']);
  assert.equal(preview.preview, true);
  assert.equal(preview.revision, 0);
  assert.equal(f.library(new URLSearchParams('status=all&limit=1')).revision, 0);
  // Existing conflicting content at the same id@version forces a deterministic version bump.
  const conflict = clone(template);
  conflict.name = 'Conflicting cafe draft';
  conflict.data.name = 'Different room';
  f.library(new URLSearchParams(), { revision: 0, action: 'import', items: [{ ...conflict, status: 'draft' }] }, ['edit']);
  const bumped = planDirector(f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template' }));
  assert.equal(bumped.operations[0].revision, 1);
  const bumpedTemplate = bumped.operations[0].items.find(i => i.type === 'scene');
  assert.equal(bumpedTemplate.version, '1.0.1');
  assert.equal(bumpedTemplate.id, 'scene-cafe-template');
  assert.equal(bumped.operations[0].items.filter(i => i.type === 'character').every(i => i.version === '1.0.0'), true);
  assert.equal(bumped.validation.ok, true);
  const repeated = planDirector(f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template' }));
  assert.equal(repeated.operations[0].items.find(i => i.type === 'scene').version, '1.0.1', 'bump is deterministic');
  // Library revision is mandatory for template plans.
  assert.throws(() => planDirector({ ...f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template' }), libraryRevision: null }), error => error.status === 400 && error.code === 'library_revision_required');
});

// ---------------------------------------------------------------------------
// 10. New restaurant
// ---------------------------------------------------------------------------
test('new restaurant copies visual style into a fresh episode without touching the source', (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy, stage = f.episodes.stage;
  const plan = planDirector(f.ctx({ mode: 'preview', text: 'Create a new restaurant with the same visual style' }));
  assert.equal(plan.intent.id, 'scene.new-restaurant');
  assert.equal(plan.intent.params.location, 'restaurant');
  assert.equal(plan.validation.ok, true, plan.validation.errors.join('; '));
  assert.equal(plan.operations.length, 1);
  assert.equal(plan.operations[0].type, 'episode.save');
  const created = plan.operations[0].episode;
  assert.equal(created.id, plan.preview.newEpisode.id);
  assert.notEqual(created.id, legacy.id);
  assert.match(created.id, /^ep-restaurant-[0-9a-f]{8}$/);
  assert.equal(created.kind, legacy.kind);
  assert.ok(created.title.includes('New restaurant'));
  assert.equal(created.title.length <= 120, true);
  assert.doesNotThrow(() => validateEpisode(clone(created)));
  const scene = created.stage.scenes.find(s => s.id === created.lines[0].sceneId);
  assert.equal(scene.location, 'restaurant');
  assert.equal(scene.name, 'New restaurant');
  assert.equal(scene.lighting, 'night', 'presenter source has no scene lighting, so the library recipe night look supplies it');
  assert.ok(scene.props.length > 0);
  assert.ok(scene.placements.length > 0);
  assert.ok(created.lines.every(l => l.sceneId === scene.id));
  assert.equal(created.lines.length, legacy.lines.length);
  assert.equal(created.lines[0].text, legacy.lines[0].text);
  assert.equal(created.lines[0].duration, legacy.lines[0].duration);
  assert.deepEqual(created.decisions, undefined);
  // Published library scene recipe supplies layout/props and is pinned.
  assert.equal(plan.preview.libraryRecipe.id, 'restaurant-night-closing');
  assert.equal(plan.preview.libraryRecipe.version, '1.0.0');
  assert.ok(plan.preview.libraryRecipe.why.some(w => /lighting|shared props|restaurant location/.test(w)), plan.preview.libraryRecipe.why.join('; '));
  assert.deepEqual(created.resources, [{ id: 'restaurant-night-closing', version: '1.0.0' }]);
  assert.ok(plan.changes.every(c => c.track === 'set'));
  assert.match(plan.diff.summary, new RegExp(`Creates new episode ${created.id}`));
  assert.equal(plan.reversible.strategy, 'remove-created-episode');
  assert.equal(plan.preview.storyboard.length, created.lines.length);
  // Source episode is untouched and its locks do not block creating a separate episode.
  assert.deepEqual(plan.target.episodeId, legacy.id);
  const locked = planDirector(f.ctx({ mode: 'co-direct', text: 'Create a new restaurant with the same visual style', locks: [{ kind: 'episode', id: legacy.id, track: 'all' }] }));
  assert.equal(locked.validation.ok, true);
  assert.equal(locked.applyAllowed, true);
  assert.deepEqual(locked.locks.active, ['all']);
  assert.deepEqual(locked.locks.blocked, []);
  // Stage source: source lighting/backdrop win ("same visual style"), recipe contributes the layout.
  const stagePlan = planDirector(f.ctx({ mode: 'co-direct', episodeId: stage.id, text: 'Create a new restaurant with the same visual style' }));
  assert.equal(stagePlan.validation.ok, true, stagePlan.validation.errors.join('; '));
  const stageCreated = stagePlan.operations[0].episode;
  const stageScene = stageCreated.stage.scenes.find(s => s.id === stageCreated.lines[0].sceneId);
  assert.equal(stageScene.location, 'restaurant');
  assert.equal(stageScene.lighting, 'day', 'source cafe lighting carried over the recipe night look');
  assert.ok(stageScene.props.length > 0);
  assert.equal(stageCreated.stage.scenes.some(s => s.id === 'kitchen'), true, 'other source scenes are kept alongside');
  assert.equal(stageCreated.lines.find(l => l.text === 'Too late.').sceneId, 'kitchen', 'kitchen line remains in its scene');
  assert.equal(stageCreated.lines.filter(l => l.sceneId === stageScene.id).length, 4);
  assert.doesNotThrow(() => validateEpisode(clone(stageCreated)));
  // Without a library snapshot the source scene layout/style is copied.
  const noLib = planDirector({ ...f.ctx({ mode: 'preview', episodeId: stage.id, text: 'Create a new restaurant with the same visual style' }), libraryItems: null });
  assert.equal(noLib.validation.ok, true, noLib.validation.errors.join('; '));
  assert.equal(noLib.preview.libraryRecipe, null);
  const noLibScene = noLib.operations[0].episode.stage.scenes.find(s => s.id === noLib.operations[0].episode.lines[0].sceneId);
  assert.equal(noLibScene.location, 'restaurant');
  assert.equal(noLibScene.props[0].kind, 'table');
  assert.equal(noLib.operations[0].episode.resources, undefined);
  assert.doesNotThrow(() => validateEpisode(clone(noLib.operations[0].episode)));
  // Editorial policy requires the editorial scope for agents creating the new episode.
  const editorialPlan = planDirector(f.ctx({ mode: 'preview', episodeId: f.episodes.editorial.id, text: 'Create a new restaurant with the same visual style', scopes: ['edit'] }));
  assert.equal(editorialPlan.validation.ok, true);
  assert.deepEqual(editorialPlan.authorization.requiredScopes, ['edit', 'editorial']);
  assert.equal(editorialPlan.authorization.ok, false);
  assert.equal(editorialPlan.applyAllowed, false);
  assert.match(editorialPlan.authorization.reason, /editorial/);
});

// ---------------------------------------------------------------------------
// 11. Read-only modes + apply enforcement
// ---------------------------------------------------------------------------
test('suggest and teach are read-only and apply enforces edit scope, freshness and locks', async (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy, stage = f.episodes.stage;
  const before = JSON.stringify(f.network());
  // Plan without edit scope (read-only agent): plan is returned, apply is not allowed.
  const planned = await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: legacy.id, text: 'Make this character look more impatient', scope: { kind: 'episode' } }, { scopes: [], agent: true });
  assert.equal(planned.code, 200);
  const plan = planned.data;
  assert.equal(plan.validation.ok, true);
  assert.equal(plan.authorization.ok, false);
  assert.equal(plan.applyAllowed, false);
  assert.deepEqual(plan.authorization.requiredScopes, ['edit']);
  assert.equal(JSON.stringify(f.network()), before, 'plan wrote nothing');
  const denied = await f.call('POST', '/api/director/apply', { proposalId: plan.id, expectedRevision: plan.revision }, { scopes: [], agent: true });
  assert.equal(denied.code, 403);
  assert.equal(denied.data.code, 'insufficient_scope');
  // Operator narrows allowedScopes -> denied too.
  const narrowed = await f.call('POST', '/api/director/apply', { proposalId: plan.id, expectedRevision: plan.revision, allowedScopes: ['render'] }, { scopes: ALL });
  assert.equal(narrowed.code, 403);
  assert.equal(narrowed.data.code, 'insufficient_scope');
  // allowedTracks rejects tracks outside the caller's permission.
  const cameraPlan = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: stage.id, text: 'Improve the camera work without changing the script', frames: false })).data;
  const trackDenied = await f.call('POST', '/api/director/apply', { proposalId: cameraPlan.id, expectedRevision: cameraPlan.revision, allowedTracks: ['acting'] });
  assert.equal(trackDenied.code, 403);
  assert.equal(trackDenied.data.code, 'track_not_allowed');
  assert.equal(JSON.stringify(f.network()), before);
  // Lock added after planning (same revision) blocks apply with 409 locked.
  lock(f, stage.id, 'camera', { bump: false });
  const lockedApply = await f.call('POST', '/api/director/apply', { proposalId: cameraPlan.id, expectedRevision: cameraPlan.revision });
  assert.equal(lockedApply.code, 409);
  assert.equal(lockedApply.data.code, 'locked');
  assert.match(lockedApply.data.error, /camera locked/);
  assert.equal(JSON.stringify(f.network()), before, 'locked track was never overwritten');
  unlock(f, stage.id, 'camera', { bump: false });
  // Edit agent can apply the camera proposal (edit scope only).
  const applied = await f.call('POST', '/api/director/apply', { proposalId: cameraPlan.id, expectedRevision: cameraPlan.revision }, { scopes: ['edit'], agent: true });
  assert.equal(applied.code, 200);
  assert.equal(applied.data.applied, true);
  assert.equal(applied.data.revision, 2);
  // Replaying an applied proposal is rejected.
  const replay = await f.call('POST', '/api/director/apply', { proposalId: cameraPlan.id, expectedRevision: cameraPlan.revision }, { scopes: ['edit'], agent: true });
  assert.equal(replay.code, 409);
  assert.equal(replay.data.code, 'already_applied');
  // Fresh plan, then another writer changes the network -> stale revision is rejected.
  const actingPlan = (await f.call('POST', '/api/director/plan', { mode: 'assist', episodeId: legacy.id, text: 'Make this character look more impatient', frames: false })).data;
  assert.equal(actingPlan.revision, 2);
  const edited = f.network().episodes.find(e => e.id === legacy.id);
  f.change({ revision: f.revision(), operations: [{ type: 'episode.save', episode: { ...clone(edited), title: 'Edited by another writer' } }] }, ['edit'], 'someone-else');
  assert.equal(f.revision(), 3);
  const stale = await f.call('POST', '/api/director/apply', { proposalId: actingPlan.id, expectedRevision: 2 });
  assert.equal(stale.code, 409);
  assert.equal(stale.data.code, 'stale_revision');
  assert.equal(f.network().episodes.find(e => e.id === legacy.id).title, 'Edited by another writer', 'stale apply did not overwrite');
  assert.equal(f.network().episodes.find(e => e.id === legacy.id).lines[0].acting, undefined);
  // expectedRevision mismatch is rejected even if no other write happened.
  const fresh = (await f.call('POST', '/api/director/plan', { mode: 'assist', episodeId: legacy.id, text: 'Make this character look more impatient', frames: false })).data;
  const mismatch = await f.call('POST', '/api/director/apply', { proposalId: fresh.id, expectedRevision: 99 });
  assert.equal(mismatch.code, 409);
  assert.equal(mismatch.data.code, 'stale_revision');
  assert.equal(f.revision(), 3);
  // Read-only modes reject apply (even for operators).
  const teach = (await f.call('POST', '/api/director/plan', { mode: 'teach', episodeId: legacy.id, text: 'camera' })).data;
  assert.equal((await f.call('POST', '/api/director/apply', { plan: teach, expectedRevision: 3 })).data.code, 'mode_read_only');
  const suggest = (await f.call('POST', '/api/director/plan', { mode: 'suggest', episodeId: legacy.id, text: '' })).data;
  assert.equal((await f.call('POST', '/api/director/apply', { plan: suggest, expectedRevision: 3 })).data.code, 'mode_read_only');
  const suggestIntent = (await f.call('POST', '/api/director/plan', { mode: 'suggest', episodeId: stage.id, text: 'Make this scene more dramatic' })).data;
  assert.equal(suggestIntent.applyAllowed, false);
  assert.equal((await f.call('POST', '/api/director/apply', { plan: suggestIntent, expectedRevision: 3 })).data.code, 'mode_read_only');
  // Malformed / unknown proposals.
  assert.equal((await f.call('POST', '/api/director/apply', { proposalId: 'dir-doesnotexist', expectedRevision: 3 })).code, 404);
  assert.equal((await f.call('POST', '/api/director/apply', {})).code, 400);
  // Viewer is denied reads and writes.
  assert.equal((await f.call('GET', '/api/director/modes', undefined, { viewer: true, scopes: ALL })).code, 403);
  assert.equal((await f.call('POST', '/api/director/plan', { mode: 'suggest', text: '' }, { viewer: true, scopes: ALL })).code, 403);
  // Editorial scope is enforced for new episodes carrying editorial policy.
  const editorialPlan = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: f.episodes.editorial.id, text: 'Create a new restaurant with the same visual style', frames: false }, { scopes: ['edit'], agent: true })).data;
  assert.deepEqual(editorialPlan.authorization.requiredScopes, ['edit', 'editorial']);
  const editorialDenied = await f.call('POST', '/api/director/apply', { proposalId: editorialPlan.id, expectedRevision: 3 }, { scopes: ['edit'], agent: true });
  assert.equal(editorialDenied.code, 403);
  assert.equal(editorialDenied.data.code, 'insufficient_scope');
  assert.equal(f.revision(), 3);
  const editorialOk = await f.call('POST', '/api/director/apply', { proposalId: editorialPlan.id, expectedRevision: 3 }, { scopes: ['edit', 'editorial'], agent: true });
  assert.equal(editorialOk.code, 200);
  assert.equal(editorialOk.data.kind, 'network');
});

// ---------------------------------------------------------------------------
// 12. Apply + undo (network)
// ---------------------------------------------------------------------------
test('apply and undo restore episodes, remove created episodes and reject stale undo', async (t) => {
  const f = fixture(t);
  const legacy = f.episodes.legacy, stage = f.episodes.stage;
  const original = clone(f.network().episodes.find(e => e.id === legacy.id));
  // Camera improvement on the legacy episode.
  const plan = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: legacy.id, text: 'Improve the camera work without changing the script', frames: false })).data;
  const applied = await f.call('POST', '/api/director/apply', { proposalId: plan.id, expectedRevision: plan.revision });
  assert.equal(applied.code, 200);
  assert.equal(applied.data.applied, true);
  assert.equal(applied.data.kind, 'network');
  assert.equal(applied.data.revision, 2);
  assert.match(applied.data.undoToken, /^[0-9a-f-]{36}$/);
  assert.equal(applied.data.undo.available, true);
  assert.equal(applied.data.undo.strategy, 'restore-episode-snapshot');
  assert.equal(applied.data.result.updated[0], legacy.id);
  const changed = f.network().episodes.find(e => e.id === legacy.id);
  assert.equal(changed.stage.version, 1);
  assert.notDeepEqual(changed.lines, original.lines);
  const stored = (await f.call('GET', '/api/director/proposals')).data;
  assert.equal(stored.proposals.find(p => p.id === plan.id).status, 'applied');
  // Undo with a wrong revision is rejected as stale; the network stays changed.
  assert.equal((await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, revision: 1 })).data.code, 'stale_revision');
  assert.equal((await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, revision: 2, allowedScopes: [] })).code, 403);
  const undone = await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, revision: 2 });
  assert.equal(undone.code, 200);
  assert.equal(undone.data.undone, true);
  assert.equal(undone.data.revision, 3);
  assert.deepEqual(undone.data.restored, [legacy.id]);
  assert.deepEqual(f.network().episodes.find(e => e.id === legacy.id), original, 'episode snapshot restored exactly');
  assert.equal(f.state.history[0].operations[0].type, 'episode.save');
  // Token is single-use.
  const again = await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, revision: 3 });
  assert.equal(again.code, 409);
  assert.equal(again.data.code, 'already_undone');
  assert.equal((await f.call('POST', '/api/director/undo', { undoToken: 'nope' })).code, 404);
  assert.equal((await f.call('POST', '/api/director/undo', {})).code, 400);
  // Acting apply + undo on the stage episode.
  const stageOriginal = clone(f.network().episodes.find(e => e.id === stage.id));
  const actPlan = (await f.call('POST', '/api/director/plan', { mode: 'assist', episodeId: stage.id, text: 'Make Jo look more impatient', frames: false })).data;
  const actApplied = await f.call('POST', '/api/director/apply', { proposalId: actPlan.id, expectedRevision: 3 });
  assert.equal(actApplied.data.revision, 4);
  assert.equal(f.network().episodes.find(e => e.id === stage.id).lines[1].acting.emotion, 'impatient');
  // Another writer edits the episode -> undo must not silently overwrite the newer revision.
  const currentStage = f.network().episodes.find(e => e.id === stage.id);
  f.change({ revision: f.revision(), operations: [{ type: 'episode.save', episode: { ...clone(currentStage), title: 'Newer title by a human' } }] }, ['edit'], 'human');
  const staleUndo = await f.call('POST', '/api/director/undo', { undoToken: actApplied.data.undoToken, revision: 4 });
  assert.equal(staleUndo.code, 409);
  assert.equal(staleUndo.data.code, 'stale_revision');
  assert.equal(f.network().episodes.find(e => e.id === stage.id).title, 'Newer title by a human');
  assert.equal(f.network().episodes.find(e => e.id === stage.id).lines[1].acting.emotion, 'impatient', 'stale undo changed nothing');
  // Created episode: apply, lock protection on removal, then undo removes it.
  const beforeCount = f.network().episodes.length, rev = f.revision();
  const createPlan = (await f.call('POST', '/api/director/plan', { mode: 'co-direct', episodeId: legacy.id, text: 'Create a new restaurant with the same visual style', frames: false })).data;
  const boneDry = await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: legacy.id, text: 'Create a new restaurant with the same visual style', frames: false });
  assert.equal(boneDry.code, 200);
  const create = await f.call('POST', '/api/director/apply', { proposalId: boneDry.data.id, expectedRevision: rev });
  assert.equal(create.code, 200);
  const createdId = create.data.result.created[0];
  assert.match(createdId, /^ep-restaurant-/);
  assert.equal(f.network().episodes.length, beforeCount + 1);
  assert.equal(create.data.undo.strategy, 'remove-created-episode');
  // Locking the new episode blocks removal through undo.
  lock(f, createdId, 'all', { bump: false });
  const lockedUndo = await f.call('POST', '/api/director/undo', { undoToken: create.data.undoToken, revision: create.data.revision });
  assert.equal(lockedUndo.code, 409);
  assert.match(lockedUndo.data.error, /locked/);
  assert.equal(f.network().episodes.some(e => e.id === createdId), true);
  unlock(f, createdId, 'all', { bump: false });
  const removed = await f.call('POST', '/api/director/undo', { undoToken: create.data.undoToken, revision: create.data.revision });
  assert.equal(removed.code, 200);
  assert.deepEqual(removed.data.removed, [createdId]);
  assert.equal(removed.data.revision, create.data.revision + 1);
  assert.equal(f.network().episodes.length, beforeCount);
  assert.equal(f.network().episodes.some(e => e.id === createdId), false);
  // Direct episode.remove command protects referenced episodes and requires edit scope.
  assert.throws(() => transact(f.network(), { revision: f.revision(), operations: [{ type: 'episode.remove', episodeId: legacy.id }, { type: 'episode.remove', episodeId: 'stage-cafe' }] }, ['edit']), /Playlist references missing episode|Unknown episode/);
  assert.throws(() => transact(f.network(), { revision: f.revision(), operations: [{ type: 'episode.remove', episodeId: stage.id }] }, ['schedule']), /Requires edit/);
});

// ---------------------------------------------------------------------------
// 13. Library template apply + undo
// ---------------------------------------------------------------------------
test('library template apply imports drafts and undo deletes or deprecates them', async (t) => {
  const f = fixture(t);
  const stage = f.episodes.stage;
  const revBefore = f.revision();
  const plan = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template', frames: false })).data;
  assert.equal(plan.validation.ok, true, plan.validation.errors.join('; '));
  assert.equal(plan.libraryRevision, 0);
  const applied = await f.call('POST', '/api/director/apply', { proposalId: plan.id, expectedRevision: plan.revision, expectedLibraryRevision: 0 });
  assert.equal(applied.code, 200, JSON.stringify(applied.data));
  assert.equal(applied.data.applied, true);
  assert.equal(applied.data.kind, 'library');
  assert.equal(applied.data.libraryRevision, 1);
  assert.equal(applied.data.revision, revBefore, 'network revision unchanged by a library-only apply');
  assert.equal(f.revision(), revBefore);
  assert.equal(applied.data.result.count, plan.operations[0].items.length);
  assert.equal(applied.data.undo.available, true);
  assert.equal(applied.data.undo.strategy, 'delete-library-drafts');
  assert.match(applied.data.message, /draft library items/);
  const after = f.library(new URLSearchParams('status=all&limit=500'));
  assert.equal(after.revision, 1);
  for (const item of plan.operations[0].items) {
    const row = after.items.find(i => i.id === item.id && i.version === item.version);
    assert.ok(row, `${item.id}@${item.version} imported`);
    assert.equal(row.status, 'draft');
  }
  // Library undo without edit scope is rejected.
  assert.equal((await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, libraryRevision: 1 }, { scopes: ['render'], agent: true })).code, 403);
  // Correct library revision deletes the imported drafts as a new library revision.
  const undone = await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, libraryRevision: 1, revision: revBefore });
  assert.equal(undone.code, 200, JSON.stringify(undone.data));
  assert.equal(undone.data.undone, true);
  assert.equal(undone.data.kind, 'library');
  assert.equal(undone.data.deleted.length, applied.data.result.count);
  assert.equal(undone.data.deprecated.length, 0);
  // The library API deletes one draft per checked action, so each deletion advances the library revision.
  const libAfterUndo = applied.data.libraryRevision + undone.data.deleted.length;
  assert.equal(undone.data.libraryRevision, libAfterUndo);
  assert.equal(f.revision(), revBefore, 'network untouched by library undo');
  const cleaned = f.library(new URLSearchParams('status=all&limit=500'));
  assert.equal(cleaned.items.some(i => i.id === 'scene-cafe-template'), false, 'draft template deleted');
  assert.equal(cleaned.revision, libAfterUndo);
  assert.equal((await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, libraryRevision: 1 })).data.code, 'already_undone');
  // Apply again at the new library revision, then change the library -> undo is refused as stale and drafts remain.
  const plan2 = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template', frames: false })).data;
  assert.equal(plan2.libraryRevision, libAfterUndo);
  const apply2 = await f.call('POST', '/api/director/apply', { proposalId: plan2.id, expectedRevision: plan2.revision, expectedLibraryRevision: libAfterUndo });
  assert.equal(apply2.data.kind, 'library');
  const libAfterApply2 = apply2.data.libraryRevision;
  assert.equal(libAfterApply2, libAfterUndo + 1);
  // Another library write advances the library revision.
  f.library(new URLSearchParams(), { revision: libAfterApply2, action: 'import', items: [{ id: 'unrelated-draft', version: '1.0.0', type: 'other', name: 'Unrelated draft', data: { note: 'x' }, tags: ['draft'], status: 'draft' }] }, ['edit']);
  const libAfterUnrelated = libAfterApply2 + 1;
  const staleUndo = await f.call('POST', '/api/director/undo', { undoToken: apply2.data.undoToken, libraryRevision: libAfterApply2 });
  assert.equal(staleUndo.code, 409);
  assert.equal(staleUndo.data.code, 'stale_library_revision');
  const still = f.library(new URLSearchParams('status=all&id=scene-cafe-template'));
  assert.ok(still.items.length >= 1, 'stale library undo did not delete published/changed items');
  // Stale library revision at apply time is rejected before writing.
  const plan3 = (await f.call('POST', '/api/director/plan', { mode: 'preview', episodeId: stage.id, text: 'Turn this scene into a reusable template', frames: false })).data;
  assert.equal(plan3.libraryRevision, libAfterUnrelated);
  const staleApply = await f.call('POST', '/api/director/apply', { proposalId: plan3.id, expectedRevision: plan3.revision, expectedLibraryRevision: libAfterUnrelated - 1 });
  assert.equal(staleApply.code, 409);
  assert.equal(staleApply.data.code, 'stale_library_revision');
  assert.equal(f.library(new URLSearchParams('status=all&limit=1')).revision, libAfterUnrelated, 'stale library apply wrote nothing');
});

// ---------------------------------------------------------------------------
// 14. Autopilot handoff
// ---------------------------------------------------------------------------
test('autopilot handoff is labeled with engine, budgets and permissions and runs mock showrunner on apply', async (t) => {
  // Season autopilot is stubbed here; the real season engine is exercised by its own tests.
  const f = fixture(t, { overrides: {
    autopilotStart: async request => ({ status: 202, data: { id: 'run-test-1', status: 'saving', plan: request.plan, stationId: request.stationId, items: request.plan.rows.map((_, i) => ({ id: `${request.plan.prefix}-${i + 1}`, status: 'waiting' })), maxAttempts: request.maxAttempts } }),
  } });
  const legacy = f.episodes.legacy;
  // Showrunner handoff plan.
  const text = 'Autopilot: a warm comedy at the harbor diner about a lost pie before the ferry leaves';
  const plan = (await f.call('POST', '/api/director/plan', { mode: 'autopilot', episodeId: legacy.id, text, options: { maxProviderCalls: 24 } })).data;
  assert.equal(plan.mode, 'autopilot');
  assert.equal(plan.intent.id, 'autopilot.handoff');
  assert.equal(plan.intent.params.engine, 'showrunner');
  assert.equal(plan.handoff.engine, 'showrunner');
  assert.equal(plan.handoff.state, 'not_started');
  assert.match(plan.handoff.label, /AUTOPILOT HANDOFF · SHOWRUNNER/);
  assert.match(plan.handoff.provider, /mock.*\$0/i);
  assert.equal(plan.handoff.budgets.maxCostUsd, 0);
  assert.equal(plan.handoff.budgets.maxProviderCalls, 24);
  assert.deepEqual(plan.authorization.requiredScopes, ['edit']);
  assert.equal(plan.authorization.applyAllowed, true);
  assert.equal(plan.applyAllowed, true);
  assert.equal(plan.operations.length, 1);
  assert.equal(plan.operations[0].type, 'showrunner.start');
  assert.equal(plan.operations[0].policy.provider.kind, 'mock');
  assert.equal(plan.operations[0].policy.schedule, true, 'showrunner saves the episode; no stationId means no scheduling');
  assert.equal(plan.operations[0].policy.stationId, undefined);
  assert.equal(plan.operations[0].policy.budgets.maxCostUsd, 0);
  assert.match(plan.operations[0].brief, /lost pie/);
  assert.equal(plan.rationale.some(r => /handoff/i.test(r)), true);
  assert.equal(plan.validation.ok, true);
  assert.ok(plan.validation.warnings.some(w => /automation handoff/i.test(w)));
  assert.equal(plan.diff.changes.length, 0);
  assert.equal(plan.reversible.undo, true);
  assert.equal(plan.undo.available, true);
  // Read-only agent cannot start the handoff.
  const agentPlan = (await f.call('POST', '/api/director/plan', { mode: 'autopilot', episodeId: legacy.id, text }, { scopes: [], agent: true })).data;
  assert.equal(agentPlan.applyAllowed, false);
  assert.match(agentPlan.authorization.reason, /edit/);
  const denied = await f.call('POST', '/api/director/apply', { proposalId: agentPlan.id, expectedRevision: agentPlan.revision }, { scopes: [], agent: true });
  assert.equal(denied.code, 403);
  // Apply runs the real mock showrunner engine, saves an episode and returns a reversible undo token.
  const beforeCount = f.network().episodes.length;
  const applied = await f.call('POST', '/api/director/apply', { proposalId: plan.id, expectedRevision: plan.revision });
  assert.equal(applied.code, 200, JSON.stringify(applied.data));
  assert.equal(applied.data.applied, true);
  assert.equal(applied.data.kind, 'handoff');
  assert.equal(applied.data.engine, 'showrunner');
  assert.equal(applied.data.result.status, 'succeeded');
  assert.equal(applied.data.result.provider, 'mock');
  assert.equal(applied.data.result.usage.costUsd, 0);
  assert.equal(applied.data.result.scheduled, false);
  assert.ok(applied.data.result.stages.length >= 10);
  assert.equal(applied.data.undo.available, true);
  assert.match(applied.data.message, /mock provider, \$0 cost/);
  assert.equal(f.network().episodes.length, beforeCount + 1);
  const createdId = applied.data.result.episodeId;
  assert.ok(f.network().episodes.some(e => e.id === createdId));
  assert.equal(applied.data.revision, f.revision());
  const undone = await f.call('POST', '/api/director/undo', { undoToken: applied.data.undoToken, revision: applied.data.revision });
  assert.equal(undone.code, 200, JSON.stringify(undone.data));
  assert.deepEqual(undone.data.removed, [createdId]);
  assert.equal(f.network().episodes.length, beforeCount);
  // Forged plan asking for a real model provider is refused; no paid provider is ever called.
  const forged = clone(plan);
  forged.id = 'dir-forged-paid';
  forged.revision = f.revision();
  forged.validation.revision = f.revision();
  forged.operations[0].policy.provider = { kind: 'model' };
  const paid = await f.call('POST', '/api/director/apply', { plan: forged, expectedRevision: f.revision() });
  assert.equal(paid.code, 403);
  assert.equal(paid.data.code, 'paid_provider_blocked');
  // Factory handoff plan.
  const factory = (await f.call('POST', '/api/director/plan', { mode: 'autopilot', episodeId: legacy.id, text: 'Hand off to Factory to render and publish this episode' })).data;
  assert.equal(factory.intent.params.engine, 'factory');
  assert.match(factory.handoff.label, /AUTOPILOT HANDOFF · FACTORY/);
  assert.deepEqual(factory.authorization.requiredScopes, ['edit', 'render', 'schedule']);
  assert.equal(factory.operations[0].type, 'factory.queue');
  assert.equal(factory.operations[0].stationId, 'ch1');
  assert.equal(factory.operations[0].episodeId, legacy.id);
  assert.equal(factory.reversible.undo, false);
  assert.equal(factory.undo.available, false);
  assert.match(factory.reversible.reason, /asynchronous/i);
  assert.equal(factory.handoff.state, 'not_started');
  assert.match(factory.handoff.note, /Nothing is queued until you press Start handoff/);
  const factoryAgent = (await f.call('POST', '/api/director/plan', { mode: 'autopilot', episodeId: legacy.id, text: 'Hand off to Factory to render and publish this episode' }, { scopes: ['edit', 'render'], agent: true })).data;
  assert.equal(factoryAgent.authorization.ok, false);
  assert.match(factoryAgent.authorization.reason, /schedule/);
  // Season autopilot handoff plan.
  const season = (await f.call('POST', '/api/director/plan', { mode: 'autopilot', episodeId: legacy.id, text: 'Start a season autopilot with 3 episodes about the harbor festival' })).data;
  assert.equal(season.intent.params.engine, 'autopilot');
  assert.match(season.handoff.label, /AUTOPILOT HANDOFF · SEASON/);
  assert.equal(season.handoff.budgets.rows, 3);
  assert.equal(season.handoff.budgets.maxTotalSeconds, 3 * legacy.lines.reduce((n, l) => n + l.duration, 0));
  assert.equal(season.operations[0].type, 'autopilot.start');
  assert.equal(season.operations[0].request.plan.rows.length, 3);
  assert.equal(season.operations[0].request.stationId, 'ch1');
  assert.match(season.operations[0].request.plan.prefix, /^dir-pier-launch-/);
  assert.deepEqual(season.authorization.requiredScopes, ['edit', 'render', 'schedule']);
  assert.equal(season.reversible.undo, false);
  // Asynchronous handoffs cannot be undone from the Director.
  const seasonApplied = await f.call('POST', '/api/director/apply', { proposalId: season.id, expectedRevision: season.revision });
  assert.equal(seasonApplied.code, 200, JSON.stringify(seasonApplied.data));
  assert.equal(seasonApplied.data.kind, 'handoff');
  assert.equal(seasonApplied.data.engine, 'autopilot');
  assert.equal(seasonApplied.data.undo.available, false);
  const noUndo = await f.call('POST', '/api/director/undo', { undoToken: seasonApplied.data.undoToken, revision: seasonApplied.data.revision });
  assert.equal(noUndo.code, 409);
  assert.equal(noUndo.data.code, 'not_reversible');
  // Factory/season deps unavailable are reported honestly at apply time.
  const factoryApplied = await f.call('POST', '/api/director/apply', { proposalId: factory.id, expectedRevision: factory.revision });
  assert.equal(factoryApplied.code, 503);
  assert.equal(factoryApplied.data.code, 'engine_unavailable');
});

// ---------------------------------------------------------------------------
// 15. Capability matrix
// ---------------------------------------------------------------------------
test('capability matrix reports human controls, agent endpoints, preview/undo/auth and tests', async (t) => {
  const f = fixture(t);
  const matrix = capabilitiesMatrix();
  assert.equal(matrix.version, DIRECTOR_VERSION);
  assert.equal(matrix.surfaces.human.entry, '/director.html');
  assert.match(matrix.surfaces.human.links.join(' '), /\/produce\.html/);
  assert.match(matrix.surfaces.human.links.join(' '), /\/control\.html/);
  assert.match(matrix.surfaces.human.coach, /coach\.mjs/);
  assert.equal(matrix.surfaces.agent.entry, '/api/director/*');
  assert.equal(matrix.surfaces.agent.auth, 'Authorization: Bearer <TV_AGENT_TOKEN>');
  assert.match(matrix.surfaces.agent.viewer, /denied/);
  // Modes matrix.
  assert.deepEqual(Object.keys(matrix.modes).sort(), ['assist', 'autopilot', 'co-direct', 'preview', 'suggest', 'teach']);
  for (const id of Object.keys(matrix.modes)) {
    const row = matrix.modes[id];
    assert.equal(row.id, id);
    assert.equal(row.human.ui, true);
    assert.equal(row.human.entry, `/director.html?mode=${id}`);
    assert.equal(row.agent.plan, 'POST /api/director/plan');
    assert.equal(row.agent.auth, 'Bearer TV_AGENT_TOKEN');
    assert.equal(row.locksRespected, true);
    assert.equal(row.staleRevisionProtected, true);
    assert.ok(Array.isArray(row.tests) && row.tests.length >= 1, `${id} has tests`);
    const def = modes.find(m => m.id === id);
    assert.equal(row.preview, def.preview);
    assert.equal(row.apply, def.apply);
    assert.equal(row.undo, def.undo);
    assert.equal(row.writes, def.writes);
    assert.deepEqual(row.auth.apply, def.applyScopes);
    assert.equal(row.agent.apply, def.apply ? 'POST /api/director/apply' : null);
    assert.equal(row.agent.undo, def.undo ? 'POST /api/director/undo' : null);
  }
  assert.equal(matrix.modes.teach.agent.apply, null);
  assert.equal(matrix.modes.suggest.agent.apply, null);
  assert.equal(matrix.modes.preview.preview, true);
  assert.equal(matrix.modes.preview.undo, true);
  assert.deepEqual(matrix.modes.preview.auth.apply, ['edit']);
  assert.equal(matrix.modes.autopilot.apply, true);
  assert.equal(matrix.modes.autopilot.undo, false);
  assert.equal(matrix.modes['co-direct'].agent.apply, 'POST /api/director/apply');
  // Intents matrix.
  assert.deepEqual(matrix.intents.map(i => i.id), INTENTS.map(i => i.id));
  for (const row of matrix.intents) {
    assert.ok(row.engines.length >= 1 && row.tracks.length >= 1);
    assert.ok(row.human.control.length > 10);
    assert.equal(row.agent.apply, 'POST /api/director/apply');
    assert.equal(row.preview, true);
    assert.equal(row.undoable, true);
    assert.ok(row.tests.length >= 1);
    assert.deepEqual(row.allowedModes, ['suggest', 'preview', 'assist', 'co-direct']);
  }
  // Endpoints + tests + gaps.
  const paths = matrix.endpoints.map(e => `${e.method} ${e.path}`);
  for (const expected of ['GET /api/director/modes', 'GET /api/director/capabilities', 'POST /api/director/plan', 'POST /api/director/apply', 'POST /api/director/undo']) assert.ok(paths.includes(expected), expected);
  assert.equal(matrix.tests.length, TEST_COVERAGE.length);
  for (const entry of matrix.tests) {
    assert.equal(existsSync(join(ROOT, entry.file)), true, `${entry.file} exists`);
    assert.ok(entry.name.length > 10 && entry.covers.length >= 1);
  }
  for (const mode of Object.values(matrix.modes)) for (const name of mode.tests) assert.ok(TEST_COVERAGE.some(e => e.name === name), `mode test name is real: ${name}`);
  for (const intent of matrix.intents) for (const name of intent.tests) assert.ok(TEST_COVERAGE.some(e => e.name === name), `intent test name is real: ${name}`);
  assert.ok(matrix.gaps.length >= 4);
  // HTTP parity: modes, capabilities and proposals payloads.
  const modesRes = await f.call('GET', '/api/director/modes', undefined, { scopes: [], agent: true });
  assert.equal(modesRes.code, 200);
  assert.deepEqual(modesRes.data.modes.map(m => m.id), ['teach', 'suggest', 'preview', 'assist', 'co-direct', 'autopilot']);
  assert.equal(modesRes.data.guides.length, 12);
  const capRes = await f.call('GET', '/api/director/capabilities', undefined, { scopes: [], agent: true });
  assert.equal(capRes.code, 200);
  assert.deepEqual(capRes.data.modes, matrix.modes);
  const proposals = await f.call('GET', '/api/director/proposals', undefined, { scopes: [], agent: true });
  assert.equal(proposals.code, 200);
  assert.ok(Array.isArray(proposals.data.proposals) && Array.isArray(proposals.data.undo));
  assert.equal((await f.call('GET', '/api/director/unknown')).code, 404);
});

// ---------------------------------------------------------------------------
// 16. Real HTTP server: agent scopes, frame preview, stale revisions, locks, undo
// ---------------------------------------------------------------------------
async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return port;
}
test('HTTP director routes enforce agent scopes, stale revisions, locks, frame preview and undo', { timeout: 90000 }, async t => {
  const data = await mkdtemp(join(tempRoot(), 'director-http-'));
  const [port, viewerPort, agentPort, roPort, roAgentPort] = await Promise.all([freePort(), freePort(), freePort(), freePort(), freePort()]);
  const token = randomUUID(), roToken = randomUUID();
  const envBase = { ...process.env, TMPDIR: process.env.TMPDIR || tmpdir(), HOSTS: '127.0.0.1', ASSETRIZZ_SHA: '', TV_SHOWRUNNER_ALLOW_REAL: '' };
  const children = new Set();
  let activeErr = () => '';
  t.after(async () => {
    for (const child of children) if (child.exitCode === null) { const exited = once(child, 'exit'); child.kill(); await exited.catch(() => {}); }
    await rm(data, { recursive: true, force: true });
  });
  // Start one disposable server at a time to keep memory bounded while the full suite runs in parallel.
  async function startServer({ dataDir, serverPort, vPort, aPort, bearerToken, scopes }) {
    let out = '', err = '';
    const child = spawn(process.execPath, ['server.mjs'], {
      cwd: ROOT,
      env: { ...envBase, DATA_DIR: dataDir, PORT: String(serverPort), VIEWER_PORT: vPort ? String(vPort) : '', TV_AGENT_PORT: String(aPort), TV_AGENT_TOKEN: bearerToken, TV_AGENT_SCOPES: scopes },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    children.add(child);
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline && child.exitCode === null && !out.includes(`listening on 127.0.0.1:${serverPort}`)) await delay(50);
    assert(out.includes(`listening on 127.0.0.1:${serverPort}`), `server on ${serverPort} failed to start: ${err.slice(0, 400)}`);
    activeErr = () => err;
    return {
      child,
      out: () => out, err: () => err,
      async stop() {
        if (child.exitCode === null) { const exited = once(child, 'exit'); child.kill(); await exited.catch(() => {}); }
        children.delete(child);
      },
    };
  }
  async function request(host, path, { body, token: bearer, expected = 200, method } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    let res;
    try {
      res = await fetch(`http://127.0.0.1:${host}${path}`, { method: method || (body !== undefined ? 'POST' : 'GET'), headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (error) {
      throw new Error(`${path} on ${host} failed: ${error.message} | server stderr: ${activeErr().slice(-400)}`);
    }
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    assert.equal(res.status, expected, `${path} on ${host}: expected ${expected}, got ${res.status} ${text.slice(0, 300)}`);
    return json;
  }

  // Phase 1: a read-only agent (no scopes) can read and plan, but apply is denied.
  const ro = await startServer({ dataDir: join(data, 'ro'), serverPort: roPort, vPort: '', aPort: roAgentPort, bearerToken: roToken, scopes: '' });
  const roAgent = (path, body, expected) => request(roAgentPort, '/api' + path, { body, token: roToken, expected });
  const roOp = (path, body, expected) => request(roPort, '/api' + path, { body, expected });
  assert.equal((await fetch(`http://127.0.0.1:${roAgentPort}/api/director/modes`)).status, 401, 'agent port requires the bearer token');
  const roCaps = await roAgent('/director/capabilities', undefined, 200);
  assert.equal(roCaps.tests.length, TEST_COVERAGE.length);
  assert.equal(roCaps.modes.preview.agent.apply, 'POST /api/director/apply');
  const roTv = await roOp('/tv');
  const roEpisode = roTv.episodes.find(e => e.id === 'pier-launch');
  const roPlan = await roAgent('/director/plan', { mode: 'preview', episodeId: roEpisode.id, text: 'Make this character look more impatient', frames: false }, 200);
  assert.equal(roPlan.validation.ok, true);
  assert.equal(roPlan.applyAllowed, false);
  assert.deepEqual(roPlan.authorization.requiredScopes, ['edit']);
  const roApply = await roAgent('/director/apply', { proposalId: roPlan.id, expectedRevision: roTv.revision }, 403);
  assert.equal(roApply.code, 'insufficient_scope');
  assert.equal((await roOp('/tv')).revision, roTv.revision, 'read-only agent apply wrote nothing');
  await ro.stop();

  // Phase 2: operator + edit-scope agent on the main disposable server.
  const main = await startServer({ dataDir: data, serverPort: port, vPort: viewerPort, aPort: agentPort, bearerToken: token, scopes: 'edit' });
  const op = (path, body, expected) => request(port, '/api' + path, { body, expected });
  const agent = (path, body, expected) => request(agentPort, '/api' + path, { body, token, expected });
  await request(viewerPort, '/api/director/modes', { expected: 403 });
  await request(viewerPort, '/api/director/plan', { body: { mode: 'suggest', text: '' }, expected: 403 });
  const modes = await agent('/director/modes', undefined, 200);
  assert.equal(modes.modes.length, 6);
  assert.equal(modes.guides.length, 12);
  const caps = await agent('/director/capabilities', undefined, 200);
  assert.equal(caps.tests.length, TEST_COVERAGE.length);
  const tv0 = await op('/tv');
  const episode = tv0.episodes.find(e => e.id === 'pier-launch');
  // Preview mode renders before/after PNG frames without writing anything.
  const beforeEpJson = JSON.stringify(episode);
  const preview = await agent('/director/plan', { mode: 'preview', episodeId: episode.id, text: 'Improve the camera work without changing the script', scope: { kind: 'episode' }, frames: true }, 200);
  assert.equal(preview.intent.id, 'camera.improve');
  assert.equal(preview.validation.ok, true);
  assert.equal(preview.preview.frames.length, 1);
  assert.match(preview.preview.frames[0].before, /^data:image\/png;base64,iVBOR/);
  assert.match(preview.preview.frames[0].after, /^data:image\/png;base64,iVBOR/);
  assert.notEqual(preview.preview.frames[0].before, preview.preview.frames[0].after);
  const tvAfterPlan = await op('/tv');
  assert.equal(tvAfterPlan.revision, tv0.revision);
  assert.equal(JSON.stringify(tvAfterPlan.episodes.find(e => e.id === episode.id)), beforeEpJson, 'preview wrote nothing');
  // Agent applies with edit scope after a stale attempt, then undoes.
  const stale = await agent('/director/apply', { proposalId: preview.id, expectedRevision: tv0.revision + 7 }, 409);
  assert.equal(stale.code, 'stale_revision');
  const applied = await agent('/director/apply', { proposalId: preview.id, expectedRevision: tv0.revision, allowedScopes: ['edit'] }, 200);
  assert.equal(applied.applied, true);
  assert.equal(applied.revision, tv0.revision + 1);
  assert.equal(typeof applied.undoToken, 'string');
  const tvApplied = await op('/tv');
  assert.equal(tvApplied.episodes.find(e => e.id === episode.id).lines[0].focus[0], 'actor-1');
  const undone = await agent('/director/undo', { undoToken: applied.undoToken, revision: applied.revision }, 200);
  assert.equal(undone.undone, true);
  assert.equal(undone.revision, tvApplied.revision + 1);
  assert.equal(JSON.stringify((await op('/tv')).episodes.find(e => e.id === episode.id)), beforeEpJson, 'undo restored the exact episode');
  // Locks: operator locks camera -> plan is blocked; unlocking allows planning again; a lock added after planning makes apply stale.
  let index = await op('/tv/revisions', { kind: 'episode', id: episode.id, revision: undone.revision, action: 'lock', track: 'camera' });
  const lockedPlan = await agent('/director/plan', { mode: 'preview', episodeId: episode.id, text: 'Improve the camera work without changing the script', frames: false }, 200);
  assert.equal(lockedPlan.validation.ok, false);
  assert.deepEqual(lockedPlan.validation.errors, ['Blocked by lock: camera locked']);
  assert.equal(lockedPlan.applyAllowed, false);
  index = await op('/tv/revisions', { kind: 'episode', id: episode.id, revision: index.revision, action: 'unlock', track: 'camera' });
  const plan2 = await agent('/director/plan', { mode: 'preview', episodeId: episode.id, text: 'Improve the camera work without changing the script', frames: false }, 200);
  assert.equal(plan2.validation.ok, true);
  index = await op('/tv/revisions', { kind: 'episode', id: episode.id, revision: index.revision, action: 'lock', track: 'camera' });
  const staleLock = await agent('/director/apply', { proposalId: plan2.id, expectedRevision: plan2.revision }, 409);
  assert.equal(staleLock.code, 'stale_revision');
  assert.equal((await op('/tv/revisions', { kind: 'episode', id: episode.id, revision: index.revision, action: 'unlock', track: 'camera' })).revision, index.revision + 1);
  // Library template through the real SQLite library: edit-scope agent imports drafts and undo deletes them.
  let tv = await op('/tv');
  const stageEp = tv.episodes.find(e => e.id === 'stage-cafe') || tv.episodes.find(e => e.stage) || tv.episodes.find(e => e.id !== episode.id);
  const libBefore = await op('/tv/library?status=all&limit=1');
  const template = await agent('/director/plan', { mode: 'preview', episodeId: stageEp.id, text: 'Turn this scene into a reusable template', frames: false }, 200);
  assert.equal(template.validation.ok, true, template.validation.errors.join('; '));
  assert.equal(template.libraryRevision, libBefore.revision);
  const templateApplied = await agent('/director/apply', { proposalId: template.id, expectedRevision: tv.revision, expectedLibraryRevision: libBefore.revision }, 200);
  assert.equal(templateApplied.kind, 'library');
  assert.equal(templateApplied.libraryRevision, libBefore.revision + 1);
  assert.equal((await op('/tv')).revision, tv.revision, 'library apply leaves the network revision unchanged');
  const exported = await op('/tv/library?status=all&type=scene&q=' + encodeURIComponent(template.preview.capture.templateId));
  assert.ok(exported.items.some(i => i.id === template.preview.capture.templateId && i.status === 'draft'));
  const templateUndone = await agent('/director/undo', { undoToken: templateApplied.undoToken, libraryRevision: templateApplied.libraryRevision }, 200);
  assert.equal(templateUndone.kind, 'library');
  assert.ok(templateUndone.deleted.length >= 1);
  const gone = await op('/tv/library?status=all&type=scene&q=' + encodeURIComponent(template.preview.capture.templateId));
  assert.equal(gone.items.some(i => i.id === template.preview.capture.templateId && i.version === template.preview.capture.version), false);
  // Showrunner autopilot handoff through the real server: mock only, saves an unscheduled episode and undo removes it.
  tv = await op('/tv');
  const beforeCount = tv.episodes.length;
  const handoff = await agent('/director/plan', { mode: 'autopilot', episodeId: episode.id, text: 'Autopilot: a warm comedy at the harbor diner about a lost ferry ticket' }, 200);
  assert.equal(handoff.handoff.engine, 'showrunner');
  assert.equal(handoff.applyAllowed, true);
  const handoffApplied = await agent('/director/apply', { proposalId: handoff.id, expectedRevision: tv.revision }, 200);
  assert.equal(handoffApplied.kind, 'handoff');
  assert.equal(handoffApplied.engine, 'showrunner');
  assert.equal(handoffApplied.result.status, 'succeeded');
  assert.equal(handoffApplied.result.provider, 'mock');
  assert.equal(handoffApplied.result.usage.costUsd, 0);
  assert.equal(handoffApplied.result.scheduled, false);
  assert.equal(handoffApplied.undo.available, true);
  const tvHandoff = await op('/tv');
  assert.equal(tvHandoff.episodes.length, beforeCount + 1, 'showrunner episode saved');
  assert.equal(tvHandoff.stations.some(s => s.playlist.includes(handoffApplied.result.episodeId)), false, 'showrunner handoff did not schedule on a station');
  const handoffUndone = await agent('/director/undo', { undoToken: handoffApplied.undoToken, revision: handoffApplied.revision }, 200);
  assert.deepEqual(handoffUndone.removed, [handoffApplied.result.episodeId]);
  assert.equal((await op('/tv')).episodes.length, beforeCount, 'undo removed the showrunner episode');
  // Static docs are served for guide links.
  const doc = await fetch(`http://127.0.0.1:${port}/docs/director.md`);
  assert.equal(doc.status, 200);
  assert.match(await doc.text(), /Guided Director/);
  await main.stop();
});
