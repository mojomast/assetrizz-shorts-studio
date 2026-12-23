// End-to-end creative-quality integration: Conversational Director + Production Swarm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

import {
  createCreativeDirector, builtinMockTask, normalizeWrittenScene, promptForDirectorTask, builtinRepairScreenplay,
} from '../server/conversation-engine.mjs';
import { reviewScreenplay, repairScreenplay } from '../lib/conv-writing.mjs';
import { buildEpisode } from '../lib/conv-scene.mjs';
import { sceneWriteContext, inspectEpisodeVisuals, lineIsSilent, resolveVisionConfig } from '../lib/creative-runtime.mjs';
import { inspectVisual } from '../lib/visual-critic.mjs';
import { runWritersRoomReview } from '../lib/writers-room.mjs';
import { createSwarmRunner } from '../lib/swarm/runner.mjs';
import { assemblePlayableEpisode } from '../lib/swarm/assemble-episode.mjs';
import { executeSpecialist, createFixtureProvider } from '../lib/swarm/specialists.mjs';
import { layerDisplacement } from '../lib/assetrizz/parallax.mjs';
import { constrainCameraToHeads } from '../lib/camera-safety.mjs';
import { detectBackdropSet, createBackdrop, createPropArt } from '../lib/conv-art.mjs';
import { resolveHeroProp } from '../lib/hero-props.mjs';
import { sanitizeStationForFrame } from '../server/render.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';

const FILLER = /let us take it from the top|it can wait|not tonight|we should go|tell me plainly/i;
const LONG_LINE = 'Note: keep the brass key, then explain the whole night: I counted every lamp on this platform twice, walked the timetable back to the dispatcher who swore the last train left at eleven, and I still need you to stay with me until the minute hand actually moves because Rule one is never touch the espresso valve while the boiler is singing and the night porter is already locking the gate.';

function waitFor(fn, { timeout = 25000, interval = 40, label = 'condition' } = {}) {
  const start = Date.now();
  return new Promise(async (resolve, reject) => {
    while (Date.now() - start < timeout) {
      const value = await fn();
      if (value) return resolve(value);
      await new Promise(r => setTimeout(r, interval));
    }
    reject(new Error(`Timed out waiting for ${label}`));
  });
}

function stubRenderer() {
  return {
    submit(episode, station, options) {
      return { id: 'job-1', episodeId: episode.id, stationId: station.id, status: 'done', progress: 1, options };
    },
    list() { return []; },
    file() { return null; },
    manifest() { return null; },
    cancel() { return false; },
    async storyboard() { return Buffer.from('png'); },
    async frame() { return Buffer.from('png'); },
    subtitles() { return ''; },
  };
}

function catalogDeps() {
  return {
    getSettings: async () => ({}),
    getCatalog: async () => ({ models: [], providers: [] }),
  };
}

function spokenCorpus(scenes) {
  return (scenes || []).flatMap(scene => (scene.lines || []).map(line => String(line.text || ''))).join('\n');
}

test('silent visual comedy compiles with zero injected filler and passes script review', async () => {
  const characters = [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }];
  const scenes = [{
    id: 'scene-1', title: 'The kettle', location: 'kitchen', lighting: 'day', cast: ['mara', 'theo'],
    lines: [
      { speaker: null, text: '', duration: 3, silent: true, action: 'Mara freezes as the kettle screams.', kind: 'silent_action' },
      { speaker: null, text: '', duration: 3, silent: true, action: 'Theo hides the sugar bowl behind his back.', kind: 'silent_action' },
      { speaker: null, text: '', duration: 3, silent: true, action: 'The lid rattles; both stare at it.', kind: 'silent_action' },
    ],
  }];
  const review = reviewScreenplay({
    scenes, characters, targetDuration: 9, brief: 'A silent visual comedy in a cozy kitchen.',
    allowSilentEpisode: true, preserveAuthored: true, concept: { genre: 'silent visual comedy' },
  });
  assert.equal(review.verdict, 'accept', JSON.stringify(review.issues));
  const repaired = repairScreenplay({
    scenes, characters, targetDuration: 9, brief: 'A silent visual comedy in a cozy kitchen.',
    allowSilentEpisode: true, preserveAuthored: true, issues: review.issues,
  });
  const repairedText = spokenCorpus(repaired.scenes);
  assert.equal(repairedText.trim(), '');
  assert.doesNotMatch(repairedText, FILLER);
  const builtin = builtinRepairScreenplay({
    scenes, characters, targetDuration: 9, brief: 'silent visual comedy', allowSilentEpisode: true,
  });
  assert.doesNotMatch(spokenCorpus(builtin.scenes), FILLER);

  const assembled = assemblePlayableEpisode({
    productionId: 'prod-silent-comedy',
    title: 'Kettle mime',
    creativeBrief: 'A silent visual comedy in a cozy kitchen.',
    bible: {
      genre: 'silent_visual_comedy',
      characters,
      locations: [{ id: 'kitchen', name: 'Kitchen' }],
      approvedScreenplay: { title: 'Kettle mime', scenes },
    },
  });
  const episode = assembled.episode || assembled;
  assert.ok(episode.lines.every(line => !String(line.text || '').trim()));
  assert.doesNotMatch(episode.lines.map(line => line.text || line.action || '').join(' '), FILLER);
});

test('spoken dialogue with colons, sustained length, and concurrent action survives losslessly', () => {
  const project = {
    brief: { raw: 'cafe drama' },
    provider: { kind: 'mock' },
    creative: { characters: [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }] },
  };
  const scene = normalizeWrittenScene({
    scene: {
      id: 'scene-1',
      lines: [
        { speaker: 'Mara', text: LONG_LINE, duration: 12, action: 'She sets the brass key on the counter.', protected: true },
        { speaker: 'Theo', text: 'Then we leave: now.', duration: 3 },
      ],
    },
  }, { id: 'scene-1', title: 'Counter', location: 'cafe', lighting: 'day', cast: ['mara', 'theo'] }, project, 15);
  assert.equal(scene.lines[0].text, LONG_LINE);
  assert.ok(scene.lines[0].text.length > 280);
  assert.match(scene.lines[0].text, /Note:/);
  assert.equal(scene.lines[0].speaker, 'mara');
  assert.equal(scene.lines[0].action, 'She sets the brass key on the counter.');
  assert.equal(scene.lines[0].silent, undefined);
  assert.equal(lineIsSilent({ text: LONG_LINE, action: 'She sets the brass key on the counter.' }), false);

  const built = buildEpisode({
    id: 'cp-lossless',
    title: 'Lossless',
    brief: { raw: 'cafe drama' },
    creative: {
      characters: project.creative.characters,
      screenplay: { scenes: [scene] },
    },
  });
  const episode = built.episode || built;
  validateEpisode(episode);
  const reconstructed = episode.lines.filter(line => !line.silent).map(line => line.authoredText || line.text).join(' ');
  assert.match(reconstructed, /Note:/);
  assert.match(reconstructed, /Rule one/);
  assert.ok(episode.lines.some(line => line.action === 'She sets the brass key on the counter.' || /brass key/.test(line.action || '')));
  assert.ok(episode.lines.every(line => String(line.text || '').length <= 240));
});

test('scene 2 generation context receives actual scene 1 spoken dialogue', () => {
  const project = {
    title: 'Lantern',
    brief: { raw: 'A two-scene mystery', structured: { durationSeconds: 180, sceneCount: 5, genre: 'mystery' } },
    creative: {
      characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
      concept: { title: 'Lantern', logline: 'Who moved the lantern?', premise: 'A lantern vanishes overnight.' },
      outline: { scenes: [{ id: 's1', title: 'Arrival', summary: 'They arrive' }, { id: 's2', title: 'Search', summary: 'They search' }] },
    },
  };
  const written = [{
    id: 's1',
    lines: [
      { speaker: 'mara', text: 'The lantern was on this hook at dusk.', duration: 3 },
      { speaker: 'jo', text: 'Then someone moved it after we locked up.', duration: 3 },
    ],
  }];
  const ctx = sceneWriteContext(project, { sceneIndex: 1, outline: project.creative.outline.scenes, writtenScenes: written });
  assert.equal(ctx.precedingDialogueTurns.length, 2);
  assert.equal(ctx.precedingDialogueTurns[0].text, 'The lantern was on this hook at dusk.');
  assert.equal(ctx.precedingDialogueTurns[1].text, 'Then someone moved it after we locked up.');
  assert.ok(ctx.sequenceHandoff);
  assert.match(JSON.stringify(ctx.sequenceHandoff.precedingDialogueTurns), /lantern was on this hook/);
  const prompt = promptForDirectorTask('scene.write', { dialogueGuidance: ctx.dialogueGuidance });
  assert.doesNotMatch(prompt, /Keep spoken lines short and playable/);
  assert.doesNotMatch(prompt, /punchy/);
});

test('live specialist failure never injects fixture dialogue or a pass verdict', async () => {
  const project = {
    brief: { raw: 'live cafe scene' },
    provider: { kind: 'model' },
    creative: { characters: [{ id: 'mara', name: 'Mara' }] },
  };
  assert.throws(
    () => normalizeWrittenScene({ scene: { id: 'scene-1', lines: [] } }, { id: 'scene-1', title: 'Empty', location: 'cafe', lighting: 'day', cast: ['mara'] }, project, 8),
    /retry the live writer/,
  );

  const liveFail = {
    kind: 'model',
    live: true,
    async complete() { throw new Error('upstream writer unavailable'); },
  };
  const room = await runWritersRoomReview({
    screenplay: { title: 'Live', scenes: [{ id: 's1', lines: [{ speaker: 'mara', text: 'Stay.', duration: 2 }] }] },
    provider: liveFail, mode: 'live', providerMode: 'live',
  });
  assert.equal(room.liveFailure, true);
  assert.notEqual(room.verdict, 'pass');
  assert.equal(room.status, 'failed');

  await assert.rejects(
    () => executeSpecialist('head_writer', {
      role: 'head_writer',
      provider: liveFail,
      mode: 'live',
      providerMode: 'live',
    }),
    /unavailable|failed|live/i,
  );
});

test('approved specialist blocking, camera, lighting and props change assembled output', () => {
  const screenplay = {
    title: 'Two marks',
    scenes: [{
      id: 'scene-01', title: 'Hall', location: 'town-hall', lighting: 'day',
      lines: [
        { speaker: 'mara', text: 'Stand where I can see the door.', duration: 3 },
        { speaker: 'jo', text: 'I am already watching it.', duration: 3 },
      ],
    }],
  };
  const base = {
    productionId: 'prod-blocking-a',
    title: 'Two marks',
    creativeBrief: 'Mara and Jo in the town hall.',
    bible: { genre: 'drama', characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }], approvedScreenplay: screenplay },
    scenes: {
      'scene-01': {
        lighting: 'day',
        blocking: { placements: [{ actorId: 'mara', x: 320, y: 580, scale: 0.9 }, { actorId: 'jo', x: 900, y: 580, scale: 0.9 }] },
        props: [{ id: 'lantern', kind: 'lamp', label: 'brass lantern', x: 640, y: 560 }],
        cameraPlan: { shots: [{ shotType: 'wide', zoom: 1.05, lineIndices: [0, 1] }] },
      },
    },
  };
  const shifted = structuredClone(base);
  shifted.productionId = 'prod-blocking-b';
  shifted.scenes['scene-01'].lighting = 'night';
  shifted.scenes['scene-01'].blocking.placements = [{ actorId: 'mara', x: 240, y: 590, scale: 1 }, { actorId: 'jo', x: 1040, y: 590, scale: 1 }];
  shifted.scenes['scene-01'].props = [{ id: 'periscope', kind: 'vector', label: 'brass periscope', x: 700, y: 540 }];
  const a = assemblePlayableEpisode(base).episode || assemblePlayableEpisode(base);
  const b = assemblePlayableEpisode(shifted).episode || assemblePlayableEpisode(shifted);
  assert.notEqual(a.stage.scenes[0].lighting, b.stage.scenes[0].lighting);
  assert.notDeepEqual(a.stage.scenes[0].placements.map(p => p.x), b.stage.scenes[0].placements.map(p => p.x));
  assert.notDeepEqual(a.stage.scenes[0].props.map(p => p.label || p.kind), b.stage.scenes[0].props.map(p => p.label || p.kind));
});

test('inspectVisual without VisionReviewEvidence never claims visionModelUsed', async () => {
  const episode = {
    id: 'ep-visual', title: 'Visual', kind: 'comedy', cast: ['Mara'],
    stage: { version: 1, actors: [{ id: 'mara', name: 'Mara' }], scenes: [{ id: 's1', name: 'Room', location: 'studio', lighting: 'day', placements: [{ actorId: 'mara', x: 640, y: 580, scale: 1 }], props: [] }] },
    lines: [{ speaker: 0, actorId: 'mara', sceneId: 's1', text: 'Hello.', duration: 3, shot: 'auto' }],
  };
  const geometry = inspectVisual(episode, {}, { visionModel: true, visionInspected: true });
  assert.equal(geometry.visionModelUsed, false);
  assert.equal(geometry.status, 'geometry_only_reviewed');
  const hooked = await inspectEpisodeVisuals({ episode, visionConfig: { mode: 'automatic' }, frames: [], visionInspector: async () => ({ findings: [] }) });
  assert.equal(hooked.visionModelUsed, false);
  assert.equal(hooked.reviewKind, 'geometry-only');
  assert.equal(hooked.status, 'geometry_only_reviewed');
  const mapped = resolveVisionConfig({
    project: { creativeControls: { visionMode: 'disabled' } },
    visionConfig: { visionMode: 'disabled' },
  });
  assert.equal(mapped.mode, 'disabled');
  const disabled = await inspectEpisodeVisuals({
    episode,
    project: { creativeControls: { visionMode: 'disabled' } },
    frames: [{ bytes: Buffer.from('not-a-real-frame') }],
    visionInspector: async () => ({ findings: [], visionModelUsed: true }),
  });
  assert.equal(disabled.visionModelUsed, false);
  assert.equal(disabled.status, 'geometry_only_reviewed');
});

test('render sanitizer, parallax depths, zoom-1 pan, SVG fallbacks, and voice default hold', () => {
  const dirty = sanitizeStationForFrame({ name: undefined, logo: undefined, number: undefined });
  assert.equal(dirty.name, '');
  assert.equal(dirty.logo, '');
  assert.equal(dirty.number, '');
  assert.equal(String(dirty.logo), '');
  assert.doesNotMatch(`${dirty.name}${dirty.logo}${dirty.number}`, /undefined/);

  const sky = Math.abs(layerDisplacement('sky', { x: 760 }).x);
  const far = Math.abs(layerDisplacement('far', { x: 760 }).x);
  const mid = Math.abs(layerDisplacement('mid', { x: 760 }).x);
  const near = Math.abs(layerDisplacement('near', { x: 760 }).x);
  assert.ok(sky < far && far < mid && mid < near, `depths ${sky} < ${far} < ${mid} < ${near}`);

  const panned = constrainCameraToHeads({ x: 700, y: 360, zoom: 1 }, [{ actorId: 'mara', x: 640, y: 580, scale: 1 }]);
  assert.equal(panned.zoom, 1);
  assert.notEqual(panned.x, 640);

  const cozy = detectBackdropSet({ description: 'a cozy interior room with a sofa and lamp', location: 'studio' });
  assert.equal(cozy.set, 'interior');
  const art = createBackdrop({ description: 'a cozy interior room with a sofa and lamp', location: 'studio' });
  const labels = (art.items || []).filter(item => item.kind === 'text').map(item => String(item.text || '')).join(' ');
  assert.doesNotMatch(labels, /OPEN HOUSE|OPEN/);

  assert.equal(resolveHeroProp('antique brass submarine periscope').art, 'periscope');
  const peri = createPropArt('periscope', { label: 'antique brass submarine periscope' });
  const diamond = (peri.items || []).some(item => item.kind === 'polygon' && Array.isArray(item.points) && item.points.length === 4 && item.points[0][1] === 40);
  assert.equal(diamond, false);

  const runner = createSwarmRunner({ swarmEnabled: true, concurrency: 1, delayMs: 0, provider: createFixtureProvider({ delayMs: 0 }) });
  assert.equal(runner.voiceEnabled === true, false);
});

test('conversational director mock path keeps silent comedy, lossless dialogue context, and honest visual review', { timeout: 45000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'cq-director-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 80 }));
  const seen = [];
  const dir = createCreativeDirector({
    dataDir,
    renderer: stubRenderer(),
    ...catalogDeps(),
    mockComplete: async args => {
      seen.push(args);
      return builtinMockTask(args.task, args.input, args.project);
    },
  });
  const project = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'mock' },
    brief: 'A 16-second silent visual comedy with two scenes and two characters in a cozy interior room.',
  });
  const done = await dir.whenIdle(project.id, 30000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError || done.job));
  const spoken = (done.creative.screenplay?.scenes || []).flatMap(scene => scene.lines || []).filter(line => String(line.text || '').trim());
  if (/silent/i.test(done.brief.raw) || done.creative.genreRecipe?.id === 'silent_visual_comedy') {
    assert.equal(spoken.length, 0);
  }
  assert.doesNotMatch(spokenCorpus(done.creative.screenplay?.scenes), FILLER);
  assert.equal(done.creative.qa?.review?.visionModelUsed === true, false);
  assert.ok(!JSON.stringify(done.episode || {}).includes('"undefined"'));
  const sceneWrites = seen.filter(call => call.task === 'scene.write');
  if (sceneWrites.length > 1) {
    const second = sceneWrites[1].input || {};
    assert.ok(Array.isArray(second.precedingDialogueTurns));
  }
});

test('production swarm fixture path assembles a playable episode without claiming vision', { timeout: 45000 }, async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 2,
    voiceEnabled: false,
    delayMs: 0,
    provider: createFixtureProvider({ delayMs: 0 }),
  });
  const production = await runner.startProduction('A 20-second comedy with two characters in a cafe.', {
    productionId: 'prod-cq-swarm',
    profile: { name: 'balanced', concurrency: 2 },
  });
  const episode = production.episode || assemblePlayableEpisode(production).episode;
  assert.ok(episode?.lines?.length);
  validateEpisode(episode);
  assert.equal(production.voiceEnabled === true, false);
  const visual = inspectVisual(episode, production, { visionModel: true });
  assert.equal(visual.visionModelUsed, false);
});
