// A mock of the live swarm API described in docs/production-swarm/live-contract.md.
// It answers /api/swarm/* itself (timed tasks, a real SSE journal, edits, undo,
// 400/409 errors, dropped connections) and proxies everything else to the real
// server, so the Observatory runs with its normal shell, renderer and rig files.
// Episodes come from the repo's own assembler, so the pictures are real.
//
// Run by hand:  PORT=8903 node tests/fixtures/swarm-live-mock.mjs
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assemblePlayableEpisode } from '../../lib/swarm/assemble-episode.mjs';
import { normalizeCues } from '../../lib/graphics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LAYERS = ['script', 'blocking', 'animation', 'camera', 'sound', 'graphics'];
const CAST = [
  { id: 'mara', name: 'Mara', role: 'Owner' },
  { id: 'jo', name: 'Jo', role: 'Night cook' },
  { id: 'pim', name: 'Pim', role: 'Regular' },
];
const SCRIPT = [
  { title: 'The light goes out', location: 'restaurant', lighting: 'dusk', lines: [
    ['mara', 'That lantern has been lit for forty years. Who touched it?', 3.4],
    ['jo', 'I dusted it. Gently. With a wet rag.', 2.8],
    ['pim', 'So the fire got a bath.', 2.2],
    ['mara', 'The boats steer by that light, Jo. Every one of them.', 3.2] ] },
  { title: 'Borrowed matches', location: 'kitchen', lighting: 'night', lines: [
    ['jo', 'Drawer one, spoons. Drawer two, more spoons.', 2.8],
    ['pim', 'You run a kitchen with no matches?', 2.4],
    ['jo', 'It is electric, Pim. We joined the century.', 2.8] ] },
  { title: 'Down to the water', location: 'street', lighting: 'night', lines: [
    ['mara', 'Three boats out. I can hear them, I cannot see them.', 3.2],
    ['pim', 'Then they cannot see us either.', 2.4],
    ['mara', 'Hold the lantern up anyway.', 2.2],
    ['jo', 'It is not lit.', 1.8],
    ['mara', 'Hold it up like it is.', 2.2] ] },
  { title: 'Pim has an idea', location: 'garage', lighting: 'night', lines: [
    ['pim', 'My scooter has one headlamp and a very loud horn.', 3],
    ['jo', 'That is the worst lighthouse I have ever heard.', 2.8],
    ['pim', 'Heard. Exactly.', 1.8] ] },
  { title: 'Home by breakfast', location: 'restaurant', lighting: 'day', lines: [
    ['mara', 'Three boats, eleven people, and not one dry sock.', 3],
    ['jo', 'I found the matches. They were in the lantern.', 2.8],
    ['mara', 'Light it, Jo.', 1.8],
    ['pim', 'Gently.', 1.6] ] },
];
const SHOTS = [['wide', 'left', 'right', 'auto'], ['auto', 'right', 'left'], ['wide', 'left', 'auto', 'right', 'left']];
const WAIT = ms => new Promise(resolve => setTimeout(resolve, ms));
const iso = ms => new Date(ms).toISOString();
const bad = (message, status = 400) => Object.assign(new Error(message), { status });
const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function createLiveSwarmMock({ speed = 1, liveAvailable = false } = {}) {
  const productions = new Map();
  let made = 0;

  function emit(p, type, fields = {}, metrics = {}) {
    const event = { seq: ++p.cursor, ts: iso(Date.now()), type, productionId: p.productionId, taskId: null, role: null, status: null, durationMs: null, summary: '', ...fields, metrics };
    p.events.push(event);
    for (const send of p.listeners) send(event);
    return event;
  }

  function create(body) {
    const productionId = `prod-mock-${++made}`;
    let seed = 7 + made;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wantsLive = body.live === true;
    const p = {
      productionId, brief: clean(body.brief, 2000), title: 'The Last Lantern', status: 'running', rev: 1, cursor: 0, episodeRev: 0,
      provider: { kind: wantsLive && liveAvailable ? 'live' : 'demo', model: wantsLive && liveAvailable ? 'mock-model' : null,
        fallbackReason: wantsLive && !liveAvailable ? 'No model key is set for the swarm, so this run uses scripted demo specialists.' : null },
      profile: body.profile || 'balanced', limit: Math.max(1, Math.min(12, Number(body.concurrency) || 5)), startedAt: Date.now(), endedAt: null,
      pace: body.pace === 'watch' ? 1 : 0.12, usage: { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 },
      events: [], listeners: new Set(), scenes: [], tasks: [], edits: [], history: new Map(), nextLine: 100, assets: [], findings: [], random, episode: null,
    };
    SCRIPT.forEach((source, index) => p.scenes.push({ sceneId: `scene-0${index + 1}`, index, title: source.title, location: source.location, lighting: source.lighting,
      locked: false, rev: 0, approved: false, previewed: false, priority: 0, lockedLayers: new Set(), stale: new Set(), landed: new Set(), lines: [], cues: [], takes: {} }));
    const add = (taskId, role, department, title, dependsOn = [], ms = 2200, extra = {}) =>
      p.tasks.push({ taskId, role, department, title, dependsOn, ms: ms * (0.7 + random() * 0.9), sceneId: null, layer: null, status: 'pending', attempts: 0, startedAt: null, endedAt: null, excerpt: '', error: null, run: 0, ...extra });
    add('brief-lock', 'executive_director', 'direction', 'Lock the brief', [], 900);
    add('showrunner-plan', 'showrunner', 'direction', 'Plan the episode', ['brief-lock'], 1500);
    add('cast-approved', 'casting_director', 'art', 'Cast the parts', ['showrunner-plan'], 2400);
    add('sets-plan', 'set_designer', 'art', 'Choose the sets', ['showrunner-plan'], 2000);
    add('art-style', 'art_director', 'art', 'Set the look', ['showrunner-plan'], 1700);
    add('sound-palette', 'sound_designer', 'audio', 'Choose the sound palette', ['showrunner-plan'], 1500);
    add('write-screenplay', 'head_writer', 'writing', 'Write the screenplay', ['showrunner-plan'], 4200);
    add('script-review', 'script_editor', 'writing', 'Read the script for pace', ['write-screenplay'], 1700);
    add('asset-lantern', 'prop_artist', 'art', 'Draw the lantern', ['write-screenplay', 'art-style'], 2600);
    for (const scene of p.scenes) {
      const sid = scene.sceneId, n = scene.index + 1, on = { sceneId: sid };
      add(`${sid}-blocking`, 'blocking_director', 'direction', `Block scene ${n}`, ['write-screenplay', 'cast-approved', 'sets-plan'], 2200, { ...on, layer: 'blocking' });
      add(`${sid}-animation`, 'animator', 'animation', `Animate scene ${n}`, [`${sid}-blocking`], 4200, { ...on, layer: 'animation' });
      add(`${sid}-camera`, 'cinematographer', 'camera', `Shoot scene ${n}`, [`${sid}-blocking`, 'art-style'], 3000, { ...on, layer: 'camera' });
      add(`${sid}-sound`, 'sound_designer', 'audio', `Score scene ${n}`, [`${sid}-blocking`, 'sound-palette'], 2600, { ...on, layer: 'sound' });
      add(`${sid}-graphics`, 'graphics_designer', 'art', `Letter scene ${n}`, [`${sid}-blocking`, 'art-style'], 2400, { ...on, layer: 'graphics' });
      add(`${sid}-preview`, 'editor', 'assembly', `Cut scene ${n}`, ['animation', 'camera', 'sound', 'graphics'].map(l => `${sid}-${l}`), 1500, on);
      add(`${sid}-review`, 'visual_reviewer', 'review', `Review scene ${n}`, [`${sid}-preview`], 1700, on);
      add(`${sid}-approved`, 'executive_director', 'direction', `Approve scene ${n}`, [`${sid}-review`], 700, on);
    }
    add('continuity-pass', 'continuity_supervisor', 'review', 'Check continuity', p.scenes.map(s => `${s.sceneId}-approved`), 1700);
    add('assemble-episode', 'editor', 'assembly', 'Assemble the episode', ['continuity-pass'], 1500);
    p.tasks.forEach(t => { t.critical = ['brief-lock', 'showrunner-plan', 'write-screenplay', 'continuity-pass', 'assemble-episode'].includes(t.taskId) || t.sceneId === 'scene-05' && ['animation'].includes(t.layer) || /^scene-05-(blocking|preview|review|approved)$/.test(t.taskId); });
    productions.set(productionId, p);
    emit(p, 'production.created', { summary: `Created ${p.title}` });
    for (const t of p.tasks) emit(p, 'task.created', { taskId: t.taskId, role: t.role, summary: t.title }, { sceneId: t.sceneId, layer: t.layer });
    emit(p, 'production.started', { summary: 'The floor is open' });
    pump(p);
    return p;
  }

  const taskOf = (p, id) => p.tasks.find(t => t.taskId === id);
  function pump(p) {
    if (p.status !== 'running') return;
    const ready = p.tasks.filter(t => t.status === 'pending' && t.dependsOn.every(id => taskOf(p, id)?.status === 'completed'))
      .sort((a, b) => (scene(p, b.sceneId)?.priority || 0) - (scene(p, a.sceneId)?.priority || 0));
    let room = p.limit - p.tasks.filter(t => t.status === 'running').length;
    for (const task of ready) {
      if (room-- <= 0) break;
      run(p, task);
    }
    if (!p.tasks.some(t => !['completed', 'cancelled'].includes(t.status))) {
      p.status = 'completed'; p.endedAt = Date.now();
      for (const edit of p.edits) if (edit.status === 'applying') edit.status = 'done';
      emit(p, 'production.completed', { status: 'completed', summary: 'The episode is finished' });
    }
  }
  const scene = (p, id) => p.scenes.find(s => s.sceneId === id);

  async function run(p, task) {
    const run = ++task.run;
    Object.assign(task, { status: 'running', startedAt: Date.now(), endedAt: null, attempts: task.attempts + 1, error: null });
    emit(p, 'task.started', { taskId: task.taskId, role: task.role, status: 'running', summary: task.title }, { sceneId: task.sceneId, layer: task.layer });
    const total = task.ms * p.pace / speed;
    await WAIT(total * 0.55);
    if (task.run !== run || p.status === 'cancelled') return;
    task.excerpt = excerptFor(p, task);
    emit(p, 'task.progress', { taskId: task.taskId, role: task.role, status: 'running', summary: task.excerpt }, { taskId: task.taskId, excerpt: task.excerpt, sceneId: task.sceneId });
    await WAIT(total * 0.45);
    if (task.run !== run || p.status === 'cancelled') return;
    task.status = 'completed'; task.endedAt = Date.now();
    p.usage.requests++; p.usage.inputTokens += 900; p.usage.outputTokens += 240;
    land(p, task);
    emit(p, 'task.completed', { taskId: task.taskId, role: task.role, status: 'completed', durationMs: task.endedAt - task.startedAt, summary: task.excerpt || task.title }, { sceneId: task.sceneId, layer: task.layer, excerpt: task.excerpt });
    for (const edit of p.edits) if (edit.status === 'applying' && edit.affectedTasks.every(id => taskOf(p, id)?.status === 'completed')) edit.status = 'done';
    pump(p);
  }

  function excerptFor(p, task) {
    const s = scene(p, task.sceneId), first = s?.lines[0];
    switch (task.role) {
      case 'head_writer': return `Mara: “${SCRIPT[0].lines[0][1]}”`;
      case 'casting_director': return 'Mara owns the diner, Jo cooks, Pim never leaves.';
      case 'set_designer': return 'Diner, back kitchen, quay road, workshop.';
      case 'art_director': return 'Dusk to daylight, one warm light in every frame.';
      case 'prop_artist': return 'Brass lantern with a glass door.';
      case 'script_editor': return 'Scene 3 earns its pause. Keep it.';
      case 'blocking_director': return s ? `${CAST.map(c => c.name)[s.index % 3]} holds centre, the others split.` : '';
      case 'animator': return first ? `${nameOf(first.actorId)} plays “${first.text.slice(0, 44)}”` : '';
      case 'cinematographer': return s?.index % 2 ? 'Opens close, then widens on the reply.' : 'Wide to open, singles for the exchange.';
      case 'sound_designer': return s ? 'Room tone low, one bell far off.' : 'Harbour air, a kettle, no score until dawn.';
      case 'graphics_designer': return s ? `Title: ${s.title}` : '';
      case 'visual_reviewer': return 'Faces clear, nothing crosses the captions.';
      case 'continuity_supervisor': return 'Lantern stays unlit until scene 5.';
      case 'editor': return s ? `${s.lines.length} lines, ${total(s).toFixed(1)} seconds.` : 'Five scenes joined.';
      default: return task.title;
    }
  }
  const nameOf = id => CAST.find(c => c.id === id)?.name || 'Narrator';
  const total = s => s.lines.reduce((sum, line) => sum + line.duration, 0);

  function land(p, task) {
    if (task.taskId === 'write-screenplay') {
      SCRIPT.forEach((source, i) => {
        const s = p.scenes[i];
        if (s.locked) return;
        s.lines = source.lines.map(([actorId, text, duration]) => ({ lineId: `line-${++p.nextLine}`, actorId, text, duration, silent: false }));
        s.landed.add('script'); s.rev++;
        emit(p, 'scene.updated', { role: task.role, summary: `Script for ${s.title}` }, { sceneId: s.sceneId, layer: 'script', rev: s.rev });
      });
      rebuild(p);
    }
    if (task.taskId === 'asset-lantern') p.assets.push({ id: 'lantern', kind: 'prop', label: 'Brass lantern', source: 'generated', status: 'published' });
    const s = scene(p, task.sceneId);
    if (!s) return;
    if (task.layer) {
      s.landed.add(task.layer); s.stale.delete(task.layer); s.rev++;
      s.takes[task.layer] = (s.takes[task.layer] || 0) + 1;
      if (task.layer === 'graphics' && !s.cues.length) s.cues = [{ type: s.index ? 'location' : 'bumper', start: 0.2, duration: 2.4, title: s.title.toUpperCase().slice(0, 48), detail: s.index ? 'Lantern Bay' : 'A demo episode' }];
      emit(p, 'scene.updated', { taskId: task.taskId, role: task.role, summary: task.excerpt }, { sceneId: s.sceneId, layer: task.layer, rev: s.rev });
      rebuild(p);
    } else if (task.taskId.endsWith('-preview')) { s.previewed = true; emit(p, 'scene.preview_ready', { taskId: task.taskId, role: task.role }, { sceneId: s.sceneId }); }
    else if (task.taskId.endsWith('-approved')) { s.approved = true; emit(p, 'scene.approved', { taskId: task.taskId, role: task.role }, { sceneId: s.sceneId }); }
  }

  function rebuild(p) {
    if (!p.scenes.some(s => s.lines.length)) return;
    const scenes = {};
    for (const s of p.scenes) {
      const take = s.takes, order = CAST.map(c => c.id);
      scenes[s.sceneId] = { location: s.location, lighting: s.lighting, props: [] };
      if (s.landed.has('blocking')) scenes[s.sceneId].blocking = { placements: order.map((id, i) => ({ actorId: id, x: [340, 660, 960][(i + s.index + (take.blocking || 0)) % 3], y: 560, scale: 0.92, flip: (i + s.index + (take.blocking || 0)) % 3 === 2 })) };
      if (s.landed.has('animation')) scenes[s.sceneId].motionTracks = order.map((id, i) => ({ characterId: id, clip: i === (take.animation || 0) % 3 ? 'wave' : 'idle' }));
      if (s.landed.has('camera')) scenes[s.sceneId].cameraPlan = { shots: SHOTS[(s.index + (take.camera || 1) - 1) % 3].map(type => ({ type, zoom: type === 'wide' ? 1 : 1.5 })) };
      if (s.landed.has('sound')) scenes[s.sceneId].soundCues = [{ recipe: 'amb_restaurant' }];
    }
    const production = { productionId: p.productionId, episodeId: `episode-${p.productionId}`, title: p.title, creativeBrief: p.brief,
      bible: { genre: 'comedy', characters: CAST, props: [{ id: 'lantern', label: 'lantern', kind: 'lamp' }], approvedScreenplay: { title: p.title, scenes: p.scenes.filter(s => s.lines.length).map(s => ({ id: s.sceneId, title: s.title, location: s.location, lines: s.lines.map(l => ({ turnId: l.lineId, speaker: l.actorId, text: l.text, duration: l.duration })) })) } }, scenes };
    const built = assemblePlayableEpisode(production);
    const { id, title, kind, cast, rigs, stage, studio, soundCues, lines } = built;
    let at = 0, index = 0; const cues = [];
    for (const s of p.scenes) {
      for (const cue of s.cues) cues.push({ ...cue, start: Math.round((at + cue.start) * 100) / 100 });
      for (const line of s.lines) { lines[index].duration = line.duration; lines[index].lineId = line.lineId; index++; }
      at += total(s);
    }
    p.episode = { id, title, kind, cast, rigs, stage, studio, soundCues, lines, ...(cues.length ? { cues: normalizeCues(cues) } : {}) };
    p.episodeRev++;
    emit(p, 'episode.updated', {}, { rev: p.episodeRev });
  }

  function layerState(p, s, layer) {
    if (s.locked || s.lockedLayers.has(layer)) return 'locked';
    if (p.tasks.some(t => t.status === 'running' && (layer === 'script' ? t.taskId === 'write-screenplay' || t.sceneId === s.sceneId && t.layer === 'script' : t.sceneId === s.sceneId && t.layer === layer))) return 'working';
    return s.stale.has(layer) ? 'stale' : s.landed.has(layer) ? 'done' : 'none';
  }

  function live(p) {
    const running = p.tasks.filter(t => t.status === 'running').length, done = p.tasks.filter(t => t.status === 'completed').length;
    const elapsedMs = (p.endedAt || Date.now()) - p.startedAt;
    return { productionId: p.productionId, title: p.title, brief: p.brief, status: p.status, rev: p.rev, cursor: p.cursor, provider: p.provider,
      progress: p.tasks.length ? done / p.tasks.length : 0, elapsedMs, etaMs: done > 4 && p.status === 'running' ? Math.round(elapsedMs / done * (p.tasks.length - done)) : null,
      concurrency: { running, limit: p.limit, max: 12 }, usage: p.usage, episodeRev: p.episodeRev, episodeReady: Boolean(p.episode),
      tasks: p.tasks.map(({ ms, run, ...t }) => ({ ...t, startedAt: t.startedAt && iso(t.startedAt), endedAt: t.endedAt && iso(t.endedAt), durationMs: t.endedAt && t.startedAt ? t.endedAt - t.startedAt : null })),
      scenes: p.scenes.map(s => ({ sceneId: s.sceneId, index: s.index, title: s.lines.length ? s.title : '', location: s.lines.length ? s.location : '', locked: s.locked, rev: s.rev, durationSeconds: total(s),
        status: !s.lines.length ? 'empty' : s.stale.size ? 'stale' : s.approved ? 'approved' : s.previewed ? 'preview' : 'building', canUndo: Boolean(p.history.get(s.sceneId)?.length),
        layers: Object.fromEntries(LAYERS.map(l => [l, layerState(p, s, l)])), lines: s.lines.map(l => ({ ...l, speaker: nameOf(l.actorId) })), cues: s.cues })),
      cast: CAST, assets: p.assets, findings: p.findings, edits: p.edits.slice(-30) };
  }

  function rerun(p, s, layers, { all = false } = {}) {
    const ids = [];
    const want = new Set(layers.filter(l => !s.lockedLayers.has(l) && !s.locked).map(l => `${s.sceneId}-${l}`));
    if (all) for (const l of ['animation', 'camera', 'sound', 'graphics']) if (!s.lockedLayers.has(l)) want.add(`${s.sceneId}-${l}`);
    for (const suffix of ['preview', 'review', 'approved']) want.add(`${s.sceneId}-${suffix}`);
    want.add('continuity-pass'); want.add('assemble-episode');
    for (const t of p.tasks) {
      if (!want.has(t.taskId)) continue;
      if (['completed', 'running'].includes(t.status)) {
        t.run++; t.status = 'pending'; t.excerpt = ''; ids.push(t.taskId);
        if (t.layer && s.landed.has(t.layer)) s.stale.add(t.layer);
        emit(p, 'task.invalidated', { taskId: t.taskId, role: t.role, status: 'pending', summary: `${t.title} runs again` }, { sceneId: t.sceneId, layer: t.layer });
      }
    }
    s.approved = s.previewed = false;
    if (p.status === 'completed' && ids.length) { p.status = 'running'; p.endedAt = null; emit(p, 'production.resumed', { status: 'running' }); }
    return ids;
  }

  function control(p, body) {
    const { action } = body;
    if (action === 'pause') { if (p.status === 'running') { p.status = 'paused'; emit(p, 'production.paused', { status: 'paused' }); } return null; }
    if (action === 'resume') { if (p.status === 'paused') { p.status = 'running'; emit(p, 'production.resumed', { status: 'running' }); pump(p); } return null; }
    if (action === 'cancel') { p.status = 'cancelled'; p.endedAt = Date.now(); for (const t of p.tasks) if (t.status !== 'completed') { t.run++; t.status = 'cancelled'; } emit(p, 'production.cancelled', { status: 'cancelled' }); return null; }
    if (action === 'set_concurrency') {
      const n = Number(body.n);
      if (!Number.isInteger(n) || n < 1 || n > 12) throw bad('Crew size must be a whole number from 1 to 12.');
      p.limit = n; pump(p); return null;
    }
    if (action === 'retry_task' || action === 'cancel_task') return null;
    if (action === 'intervene') {
      if (!clean(body.instruction, 400)) throw bad('Write a note first.');
      const ids = p.scenes.filter(s => !s.locked && s.lines.length).flatMap(s => { s.rev++; return rerun(p, s, ['blocking', 'camera']); });
      return finish(p, null, action, `Note to the whole episode: ${clean(body.instruction, 80)}`, [...new Set(ids)]);
    }
    const s = scene(p, body.sceneId);
    if (!s) throw bad(`There is no scene called ${clean(body.sceneId, 40) || '(blank)'}.`);
    const n = s.index + 1;
    if (action === 'prioritize_scene') { p.scenes.forEach(o => { o.priority = 0; }); s.priority = 1; pump(p); return finish(p, s, action, `Scene ${n} goes first`, []); }
    if (action === 'unlock_scene') { s.locked = false; return finish(p, s, action, `Scene ${n} unlocked`, []); }
    if (action === 'lock_scene') { s.locked = true; return finish(p, s, action, `Scene ${n} locked`, []); }
    if (s.locked) throw bad(`Scene ${n} is locked. Unlock it to make changes.`, 409);
    const layer = body.layer;
    if (/layer$/.test(action) && !LAYERS.includes(layer)) throw bad(`Unknown layer: ${clean(layer, 30) || '(blank)'}.`);
    if (action === 'lock_layer') { s.lockedLayers.add(layer); return finish(p, s, action, `${layer} locked on scene ${n}`, []); }
    if (action === 'unlock_layer') { s.lockedLayers.delete(layer); return finish(p, s, action, `${layer} unlocked on scene ${n}`, []); }
    const save = () => { const stack = p.history.get(s.sceneId) || []; stack.push(structuredClone({ lines: s.lines, cues: s.cues })); p.history.set(s.sceneId, stack.slice(-20)); };
    if (action === 'undo') {
      const last = p.history.get(s.sceneId)?.pop();
      if (!last) throw bad(`Nothing to undo in scene ${n}.`);
      Object.assign(s, last); return changed(p, s, action, `Undid the last change to scene ${n}`, ['animation']);
    }
    if (s.lockedLayers.has('script') && /_line$/.test(action)) throw bad(`The script for scene ${n} is locked.`, 409);
    const index = s.lines.findIndex(l => l.lineId === body.lineId), line = s.lines[index];
    if (['edit_line', 'delete_line', 'move_line', 'rewrite_line'].includes(action) && !line) throw bad('That line is no longer in the scene.');
    const actor = () => { if (body.actorId !== undefined && !CAST.some(c => c.id === body.actorId)) throw bad('That speaker is not in the cast.'); };
    if (action === 'edit_line') {
      actor();
      if (body.text !== undefined && !clean(body.text, 999)) throw bad('A line needs words. Delete it instead.');
      if (body.text !== undefined && String(body.text).length > 240) throw bad('Lines can be up to 240 characters.');
      const duration = Number(body.duration);
      if (body.duration !== undefined && !(duration >= 1 && duration <= 30)) throw bad('A line lasts from 1 to 30 seconds.');
      save();
      if (body.text !== undefined) line.text = clean(body.text, 240);
      if (body.duration !== undefined) line.duration = duration;
      if (body.actorId !== undefined) line.actorId = body.actorId;
      return changed(p, s, action, `Line ${index + 1} of scene ${n} changed`, body.actorId !== undefined || body.duration !== undefined ? ['animation', 'camera'] : ['animation']);
    }
    if (action === 'add_line') {
      actor();
      const text = clean(body.text, 240); if (!text) throw bad('Write the line first.');
      save();
      const after = body.afterLineId ? s.lines.findIndex(l => l.lineId === body.afterLineId) : s.lines.length - 1;
      s.lines.splice(after + 1, 0, { lineId: `line-${++p.nextLine}`, actorId: body.actorId || CAST[0].id, text, duration: Number(body.duration) || Math.max(1.6, Math.round(text.length / 1.6) / 10), silent: false });
      return changed(p, s, action, `Line added to scene ${n}`, ['animation', 'camera']);
    }
    if (action === 'delete_line') {
      if (s.lines.length < 2) throw bad('A scene needs at least one line.');
      save(); s.lines.splice(index, 1); return changed(p, s, action, `Line removed from scene ${n}`, ['animation', 'camera']);
    }
    if (action === 'move_line') {
      const to = Number(body.to); if (!Number.isInteger(to) || to < 0 || to >= s.lines.length) throw bad('That position is outside the scene.');
      save(); s.lines.splice(index, 1); s.lines.splice(to, 0, line); return changed(p, s, action, `Line moved in scene ${n}`, ['animation', 'camera']);
    }
    if (action === 'rewrite_line') {
      if (!clean(body.instruction, 400)) throw bad('Say how the line should change.');
      save();
      line.text = /short/i.test(body.instruction) ? `${line.text.split(/[.,?]/)[0]}.` : `${line.text.replace(/[.]$/, '')}, and that is final.`.slice(0, 240);
      return changed(p, s, action, `Line ${index + 1} of scene ${n} rewritten`, ['animation']);
    }
    if (action === 'redo_layer') {
      if (s.lockedLayers.has(layer)) throw bad(`${layer} is locked on scene ${n}.`, 409);
      const next = layer === 'blocking' ? ['blocking', 'animation', 'camera'] : [layer];
      return finish(p, s, action, `Redo ${layer} on scene ${n}`, rerun(p, s, next), 'applying');
    }
    if (action === 'note_scene') {
      if (!clean(body.instruction, 400)) throw bad('Write a note first.');
      return finish(p, s, action, `Note to scene ${n}: ${clean(body.instruction, 80)}`, rerun(p, s, layer ? [layer] : ['blocking', 'animation', 'camera']), 'applying');
    }
    if (action === 'set_cue') {
      let cue; try { cue = normalizeCues([body.cue])[0]; } catch (error) { throw bad(error.message); }
      save();
      if (body.cueIndex !== undefined && body.cueIndex !== null) { if (!s.cues[body.cueIndex]) throw bad('That overlay is no longer in the scene.'); s.cues[body.cueIndex] = cue; } else s.cues.push(cue);
      return changed(p, s, action, `Overlay saved on scene ${n}`, []);
    }
    if (action === 'remove_cue') {
      if (!s.cues[body.cueIndex]) throw bad('That overlay is no longer in the scene.');
      save(); s.cues.splice(body.cueIndex, 1); return changed(p, s, action, `Overlay removed from scene ${n}`, []);
    }
    throw bad(`Unknown action: ${clean(action, 40)}.`);
  }
  function changed(p, s, action, summary, layers) {
    s.rev++;
    const ids = rerun(p, s, layers);
    rebuild(p);
    emit(p, 'scene.updated', { role: 'human', summary }, { sceneId: s.sceneId, layer: /cue/.test(action) ? 'graphics' : 'script', rev: s.rev });
    return finish(p, s, action, summary, ids, ids.length ? 'applying' : 'done');
  }
  function finish(p, s, action, summary, affectedTasks, status = affectedTasks.length ? 'applying' : 'done') {
    const edit = { editId: `edit-${p.edits.length + 1}`, action, sceneId: s?.sceneId || null, summary, status, affectedTasks, at: iso(Date.now()) };
    p.edits.push(edit); p.rev++;
    emit(p, 'edit.queued', { summary }, { editId: edit.editId, sceneId: edit.sceneId, action });
    emit(p, 'edit.applied', { summary }, { editId: edit.editId, sceneId: edit.sceneId, action });
    setTimeout(() => pump(p), 0);
    return edit;
  }

  async function handle(req, res, url) {
    const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
    const read = async () => { let text = ''; for await (const chunk of req) text += chunk; return text ? JSON.parse(text) : {}; };
    const view = p => ({ productionId: p.productionId, title: p.title, brief: p.brief, status: p.status, profile: p.profile, progress: live(p).progress, updatedAt: iso(Date.now()), createdAt: iso(p.startedAt), startedAt: iso(p.startedAt), usage: p.usage, locks: { scenes: p.scenes.filter(s => s.locked).map(s => s.sceneId), characters: [] }, observatory: {} });
    try {
      if (url.pathname === '/api/swarm/productions') {
        if (req.method !== 'POST') return send(200, { productions: [...productions.values()].reverse().map(view) });
        const body = await read();
        if (!clean(body.brief, 10)) throw bad('Write a brief first.');
        const p = create(body); return send(201, { production: view(p), live: live(p) });
      }
      const match = url.pathname.match(/^\/api\/swarm\/productions\/([\w-]+)(?:\/(live|episode|events|control|report|creative-controls))?$/);
      if (!match) return false;
      const p = productions.get(match[1]);
      if (!p) throw bad('production not found', 404);
      if (match[2] === 'live') return send(200, { live: live(p) });
      if (match[2] === 'creative-controls') return send(200, { controls: { preset: 'balanced_production' } });
      if (match[2] === 'report') return send(200, { production: view(p), events: p.events, usage: p.usage });
      if (match[2] === 'episode') {
        if (!p.episode) return send(404, { error: 'not_ready' });
        return send(200, { rev: p.episodeRev, episode: p.episode, station: { id: 'studio', name: 'Lantern Bay TV', number: '9', logo: 'LBTV', accent: '#f5b942' }, sceneRevs: Object.fromEntries(p.scenes.map(s => [s.sceneId, s.rev])) });
      }
      if (match[2] === 'control') {
        const edit = control(p, await read());
        return send(200, { live: live(p), edit: edit ? { editId: edit.editId, affectedTasks: edit.affectedTasks } : null, production: view(p) });
      }
      if (match[2] === 'events') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        const write = e => res.write(`id: ${e.seq}\nevent: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
        const cursor = Number(url.searchParams.get('cursor') || req.headers['last-event-id'] || 0);
        res.write(': open\n\n');
        p.events.filter(e => e.seq > cursor).forEach(write);
        p.listeners.add(write); write.end = () => res.end();
        res.on('close', () => p.listeners.delete(write));
        return true;
      }
      return send(200, { production: view(p) });
    } catch (error) { return send(error.status || 500, { error: error.message }); }
  }
  return { handle, live, control, create, productions, dropStreams() { for (const p of productions.values()) for (const l of [...p.listeners]) l.end(); } };
}

// Starts the real server on a private port and puts the mock in front of it.
export async function startLiveMockServer({ port = 0, speed = 1, liveAvailable = false, root = ROOT } = {}) {
  const data = mkdtempSync(path.join(tmpdir(), 'observatory-mock-'));
  const upstreamPort = await new Promise(resolve => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port: free } = s.address(); s.close(() => resolve(free)); }); });
  const child = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(upstreamPort), DATA_DIR: data }, stdio: 'ignore' });
  for (let i = 0; i < 150; i++) { try { await fetch(`http://127.0.0.1:${upstreamPort}/observatory.html`); break; } catch { await WAIT(100); } }
  const mock = createLiveSwarmMock({ speed, liveAvailable });
  let refuseStreams = false;
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/api/swarm/')) {
      if (refuseStreams && url.pathname.endsWith('/events')) { res.writeHead(503); return res.end(); }
      if (await mock.handle(req, res, url) !== false) return;
    }
    const proxy = http.request({ host: '127.0.0.1', port: upstreamPort, path: req.url, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${upstreamPort}`, ...(req.headers.origin ? { origin: `http://127.0.0.1:${upstreamPort}` } : {}) } }, up => { res.writeHead(up.statusCode, up.headers); up.pipe(res); });
    proxy.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(proxy);
  });
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
  return { mock, url: `http://127.0.0.1:${server.address().port}`, refuseStreams: value => { refuseStreams = value; if (value) mock.dropStreams(); },
    async close() { server.closeAllConnections(); server.close(); child.kill(); await WAIT(200); rmSync(data, { recursive: true, force: true, maxRetries: 5 }); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const running = await startLiveMockServer({ port: Number(process.env.PORT || 8903), speed: Number(process.env.SPEED || 1) });
  console.log(`Observatory mock: ${running.url}/observatory.html`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await running.close(); process.exit(0); });
}
