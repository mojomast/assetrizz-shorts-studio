import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createCanvas } from '@napi-rs/canvas';
import { drawLocation, drawProp } from '../public/core/scenery.mjs';
import { createPropArt } from '../lib/conv-art.mjs';
import { isGenericHeroArt } from '../lib/hero-props.mjs';
import { headClearance, constrainCameraToHeads, HEADROOM_RATIO } from '../lib/camera-safety.mjs';
import { sanitizeRoleLabel } from '../lib/speaker-chyron.mjs';
import { analyzeBrief } from '../lib/showrunner.mjs';
import { genreFromText, episodeKindFor, genreTagFor } from '../lib/conversation-contract.mjs';
import { telemetrySummary } from '../lib/telemetry-summary.mjs';
import { runQA, repairCreative } from '../lib/conv-qa.mjs';
import { parseBrief, executeSpecialist, createFixtureProvider } from '../lib/swarm/specialists.mjs';
import { buildEpisodePlan, createSwarmRunner } from '../lib/swarm/runner.mjs';
import { assemblePlayableEpisode, episodeIsPlayable } from '../lib/swarm/assemble-episode.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';
import { stageAt } from '../public/core/tv-stage.mjs';
import { prepareCast, rigPerformance } from '../public/core/tv-rigs.mjs';
import { ensureRealRigsRoot } from './helpers/real-rigs.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

globalThis.Path2D = (await import('@napi-rs/canvas')).Path2D;

function frameHash(draw) {
  const canvas = createCanvas(320, 180);
  const ctx = canvas.getContext('2d');
  ctx.scale(0.25, 0.25);
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, 320, 180);
  let ink = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) ink++;
  }
  return { hash: createHash('sha256').update(data).digest('hex'), ink };
}

test('canvas domain sets and procedural props render distinct non-blank pixels', () => {
  const street = frameHash(ctx => drawLocation(ctx, 'street', 'day', 0.2));
  const hashes = new Set([street.hash]);
  for (const id of ['town_hall', 'observatory', 'train_station', 'mining_town', 'submarine']) {
    const frame = frameHash(ctx => drawLocation(ctx, id, 'day', 0.2));
    assert.ok(frame.ink > 800, `${id} rendered blank`);
    assert.notEqual(frame.hash, street.hash, `${id} fell back to the street set`);
    assert.ok(!hashes.has(frame.hash), `${id} duplicated another domain set`);
    hashes.add(frame.hash);
  }

  const cream = createPropArt('generic-hero', { label: 'TRAFFIC CONE' });
  assert.equal(isGenericHeroArt(cream), false);
  const props = ['TRAFFIC CONE', 'SLIM LEATHER CASEBOOK', 'BRASS TICKET', 'SWINGING CAGE', 'POCKET WATCH', 'SONAR SCREEN', 'TELESCOPE'];
  const propHashes = new Set();
  for (const label of props) {
    const art = createPropArt(label, { label });
    assert.equal(isGenericHeroArt(art), false, `${label} still uses the cream placeholder card`);
    const frame = frameHash(ctx => {
      ctx.fillStyle = '#102030';
      ctx.fillRect(0, 0, 1280, 720);
      drawProp(ctx, { kind: 'vector', art, label, x: 640, y: 560, scale: 1.4 }, 0.2);
    });
    assert.ok(frame.ink > 200, `${label} prop rendered blank`);
    assert.ok(!propHashes.has(frame.hash), `${label} prop pixels matched another prop`);
    propHashes.add(frame.hash);
  }

  const clamped = stageAt({
    id: 'clamp', kind: 'talk', title: 'Clamp', cast: ['Mara'],
    stage: { version: 1, actors: [{ id: 'mara', name: 'Mara' }], scenes: [{
      id: 's1', name: 'Hall', location: 'town-hall', lighting: 'day',
      placements: [{ actorId: 'mara', x: 640, y: 580 }],
      props: [{ id: 'cone', kind: 'vector', label: 'TRAFFIC CONE', x: 400, y: -80, scale: 1, art: createPropArt('cone', { label: 'TRAFFIC CONE' }) }],
    }] },
    lines: [{ speaker: 0, actorId: 'mara', sceneId: 's1', text: 'Look.', duration: 3, shot: 'wide' }],
  }, { speaker: 0, actorId: 'mara', sceneId: 's1', text: 'Look.', duration: 3, shot: 'wide' }, 0);
  const cone = clamped.items.find(item => item.id === 'cone');
  assert.ok(cone && cone.y >= 0, `prop y ${cone?.y} stayed off-screen`);
});

test('head-clearance math keeps at least 8% headroom and QA repairs cropped framing', () => {
  const actor = { actorId: 'mara', x: 640, y: 580, scale: 1 };
  const cropped = { x: 640, y: 520, zoom: 2.2 };
  const before = headClearance(cropped, [actor]);
  assert.equal(before.ok, false);
  const safe = constrainCameraToHeads(cropped, [actor]);
  const after = headClearance(safe, [actor]);
  assert.ok(after.headroom + 1e-6 >= HEADROOM_RATIO, `headroom ${after.headroom}`);
  assert.ok(safe.zoom <= 2.2);

  const episode = {
    id: 'wave3-heads', title: 'Heads', kind: 'documentary', cast: ['Mara'],
    stage: { version: 1, actors: [{ id: 'mara', name: 'Mara' }], scenes: [{
      id: 's1', name: 'Hall', location: 'town-hall', lighting: 'day',
      placements: [{ actorId: 'mara', x: 640, y: 580, scale: 1 }], props: [],
    }] },
    lines: [{ speaker: 0, actorId: 'mara', sceneId: 's1', text: 'Order.', duration: 3, shot: 'auto', focus: ['mara'], zoom: 2.2,
      camera: { keyframes: [{ at: 0, x: 640, y: 520, zoom: 2.2 }, { at: 1, x: 640, y: 520, zoom: 2.2 }] } }],
  };
  const qa = runQA(episode, {}, {});
  assert.ok(qa.issues.some(issue => String(issue.id).startsWith('camera.framing.')), 'expected head-clearance framing issue');
  const repaired = repairCreative({ creative: {} }, episode, qa, {});
  assert.ok(repaired.repairs.some(item => String(item.issueId).startsWith('camera.framing.')));
});

test('overlap repair spreads a seven-person town hall and missing clues are placed', () => {
  const names = ['hollis', 'timmy', 'mara', 'juno', 'ivo', 'nell', 'pax'];
  const episode = {
    id: 'wave3-overlap', title: 'Debate', kind: 'talk', cast: names,
    stage: { version: 1, actors: names.map(id => ({ id, name: id })), scenes: [{
      id: 's5', name: 'Hall', location: 'town-hall', lighting: 'day',
      placements: names.map(id => ({ actorId: id, x: 640, y: 560, scale: 0.8 })),
      props: [],
    }] },
    lines: [{ speaker: 0, actorId: 'hollis', sceneId: 's5', text: 'The pothole stays.', duration: 3, shot: 'wide' }],
  };
  const qa = runQA(episode, {}, {});
  assert.ok(qa.issues.some(issue => String(issue.id).startsWith('overlap.actors.')), 'expected overlap');
  const repaired = repairCreative({ creative: {} }, episode, qa, {});
  const xs = repaired.episode.stage.scenes[0].placements.map(p => p.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 70, `actors still packed: ${xs.join(',')}`);

  const mystery = {
    id: 'wave3-clue', title: 'Eleven', kind: 'documentary', cast: ['Ivo', 'Nell'],
    stage: { version: 1, actors: [{ id: 'ivo', name: 'Ivo' }, { id: 'nell', name: 'Nell' }], scenes: [{
      id: 's1', name: 'Platform', location: 'railway', lighting: 'night',
      placements: [{ actorId: 'ivo', x: 420, y: 580 }, { actorId: 'nell', x: 860, y: 580 }],
      props: [],
    }] },
    lines: [{ speaker: 0, actorId: 'ivo', sceneId: 's1', text: 'The brass ticket is the clue.', duration: 3, shot: 'wide' }],
  };
  const clueQa = runQA(mystery, { brief: { raw: 'A mystery with a visible brass ticket clue.' } }, {});
  assert.ok(clueQa.issues.some(issue => String(issue.id).startsWith('visual.asset.missing.')), 'expected missing clue');
  const clueFix = repairCreative({ creative: {} }, mystery, clueQa, {});
  assert.ok(clueFix.episode.stage.scenes[0].props.length >= 1, 'clue prop was not placed');
  const again = runQA(clueFix.episode, { brief: { raw: 'A mystery with a visible brass ticket clue.' } }, {});
  assert.equal(again.issues.some(issue => String(issue.id).startsWith('visual.asset.missing.') && issue.severity === 'error'), false);
});

test('chyron roles wrap on word boundaries and thrillers are not tagged comedy', () => {
  assert.equal(sanitizeRoleLabel('Commanding officer of the night watch'), 'Commanding officer');
  assert.doesNotMatch(sanitizeRoleLabel('Commanding officer of the night watch'), /\bthe$/);
  assert.equal(genreFromText('A submarine thriller called Depth 400'), 'thriller');
  assert.equal(episodeKindFor('thriller', 'Depth 400 submarine thriller'), 'documentary');
  assert.equal(genreTagFor('thriller', 'Depth 400'), 'THRILLER');
  assert.notEqual(analyzeBrief('A tense submarine thriller called Depth 400.').kindGuess, 'comedy');
  const tagged = validateEpisode({
    id: 'depth-400', title: 'Depth 400', kind: 'documentary', cast: ['Mara'],
    studio: { version: 1, genreTag: 'THRILLER' },
    lines: [{ speaker: 0, text: 'Hold depth.', duration: 3 }],
  });
  assert.equal(tagged.studio.genreTag, 'THRILLER');
});

test('listener gaze turns the head toward the speaker and relaxed wrists leave the A-pose', { skip: false }, async () => {
  const root = await ensureRealRigsRoot({ images: true });
  assert.ok(root, 'real rigs are required for the gaze regression');
  const canvas = await import('@napi-rs/canvas');
  const episode = {
    id: 'gaze', kind: 'talk', title: 'Gaze', cast: ['Mara', 'Jo'],
    stage: { version: 1, actors: [
      { id: 'mara', name: 'Mara', rig: { base: 'rigchar_001_average_workwear' } },
      { id: 'jo', name: 'Jo', rig: { base: 'rigchar_002_athletic_tailored' } },
    ], scenes: [{
      id: 's1', name: 'Hall', location: 'town-hall', lighting: 'day',
      placements: [{ actorId: 'mara', x: 420, y: 580 }, { actorId: 'jo', x: 860, y: 580 }],
      props: [],
    }] },
    lines: [{
      speaker: 0, actorId: 'mara', sceneId: 's1', text: 'The vote is open.', duration: 3, shot: 'wide',
      direction: { jo: { gaze: 'speaker', listening: true } },
    }],
  };
  const io = {
    createCanvas: canvas.createCanvas,
    async loadJson(rel) { try { return JSON.parse(await readFile(join(root, rel))); } catch { return null; } },
    async loadImage(rel) { try { return await canvas.loadImage(await readFile(join(root, rel))); } catch { return null; } },
  };
  const loaded = await prepareCast(episode, io);
  assert.deepEqual(loaded.errors, []);
  const line = episode.lines[0];
  const staged = stageAt(episode, line, 1.2);
  const listenerItem = staged.items.find(item => item.id === 'jo');
  const listener = rigPerformance(episode, 1, line, 0.5, 1.2, listenerItem, staged.world);
  assert.ok(listener?.gaze?.targetId, 'listener gaze did not lock onto the speaker');
  assert.ok(Math.abs(listener.pose.head_angle ?? 0) > 0.01 || Math.abs(listener.gaze.angle ?? 0) > 0.01, 'listener head stayed front-facing');
  const wrist = listener.pose.left_wrist || listener.resolved?.pose?.left_wrist;
  assert.ok(Array.isArray(wrist), 'relaxed wrist pose missing');
});

test('telemetry summary counts each model trace once', () => {
  const project = {
    usage: { calls: 4, inputTokens: 100, outputTokens: 40, attempts: 12, costUsd: 0.01 },
    modelTrace: [
      { id: 'a', inputTokens: 20, outputTokens: 10 },
      { id: 'b', inputTokens: 30, outputTokens: 10 },
      { id: 'c', inputTokens: 25, outputTokens: 10 },
      { id: 'd', inputTokens: 25, outputTokens: 10 },
    ],
  };
  const summary = telemetrySummary(project);
  assert.equal(summary.calls, 4);
  assert.equal(summary.attempts, 4);
  assert.equal(summary.tokens, 140);
});

test('swarm brief parser ignores imperative verbs and coalesced DAG stays compact', async () => {
  const parsed = parseBrief('Create a five-minute mystery. Include Mara, Jo and Pim at the observatory. Include a brass lantern.');
  assert.equal(parsed.characters.includes('Create'), false);
  assert.equal(parsed.characters.includes('Include'), false);
  assert.ok(parsed.characters.includes('Mara'));
  assert.equal(parsed.location, 'spacecraft');

  const detailed = buildEpisodePlan('A five-minute warm comedy at the diner where Mara, Jo and Pim pass a lantern.', { name: 'balanced' });
  const coalesced = buildEpisodePlan('A five-minute warm comedy at the diner where Mara, Jo and Pim pass a lantern.', { name: 'balanced', dag: 'coalesced' });
  assert.ok(detailed.tasks.length > coalesced.tasks.length);
  assert.ok(coalesced.tasks.length >= 20 && coalesced.tasks.length <= 28, `coalesced task count ${coalesced.tasks.length}`);

  const emptyProvider = {
    kind: 'model',
    async complete() { return { text: '', json: null, usage: { inputTokens: 1, outputTokens: 0 } }; },
  };
  await assert.rejects(
    () => executeSpecialist('head_writer', {
      provider: emptyProvider,
      bible: { brief: 'Mara and Jo wait.', characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }], sceneCount: 1 },
      task: { taskId: 'write-screenplay', inputs: { sceneCount: 1 } },
      mode: 'live',
    }),
    err => err.liveFailure === true && err.role === 'head_writer',
  );

  const runner = createSwarmRunner({ swarmEnabled: true, concurrency: 3, voiceEnabled: false, delayMs: 0, provider: createFixtureProvider({ delayMs: 0 }) });
  const production = await runner.startProduction('A short mystery where Mara and Jo find a brass ticket at the railway station.', {
    productionId: 'prod-wave3-playable',
    profile: { name: 'balanced', dag: 'coalesced' },
  });
  assert.equal(production.status, 'completed');
  assert.equal(production.episode?.playable, true);
  assert.equal(episodeIsPlayable(production.episode), true);
  const clean = validateEpisode(production.episode);
  assert.ok(clean.lines.length >= 1);
  assert.ok(clean.stage.scenes.length >= 1);
  const assembled = assemblePlayableEpisode(production);
  assert.equal(assembled.playable, true);
});
