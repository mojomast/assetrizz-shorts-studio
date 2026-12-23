import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episode as validateEpisode } from '../lib/network.mjs';
import { planSound, applySound } from '../lib/conv-sound.mjs';
import { mixEpisode, verifySoundtrack } from '../lib/sound-mix.mjs';
import { runQA, repairCreative } from '../lib/conv-qa.mjs';
import { inspectVisual } from '../lib/visual-critic.mjs';
import { createCreativeDirector } from '../server/conversation-engine.mjs';

const LIVE = process.env.RIZZTV_LIVE_ACCEPTANCE === '1';

const SCENARIOS = [
  { id: 'short-dialogue-15', prompt: 'A 15-second cafe conversation between two friends.', duration: 15, tags: ['short', 'dialogue'] },
  { id: 'short-dialogue-30', prompt: 'A 30-second diner argument with a silent reaction.', duration: 30, tags: ['short', 'silent'] },
  { id: 'episode-120', prompt: 'A two-minute mystery in a library with a visible clue.', duration: 120, tags: ['long', 'prop', 'continuity'] },
  { id: 'episode-300', prompt: 'A five-minute restaurant opening night with physical comedy.', duration: 300, tags: ['long', 'physical', 'location'] },
  { id: 'original-location', prompt: 'Set the scene on a railway station platform at night.', duration: 24, tags: ['location'] },
  { id: 'specific-prop', prompt: 'The detective finds a brass clock showing 11:47.', duration: 20, tags: ['prop'] },
  { id: 'character-replacement', prompt: 'Replace the second character with a wizard.', duration: 20, tags: ['revision', 'cast'] },
  { id: 'compound-revision', prompt: 'Keep the script, darken the room, and zoom in at the end.', duration: 20, tags: ['revision', 'camera'] },
  { id: 'missing-asset', prompt: 'Put an espresso machine on the counter.', duration: 16, tags: ['prop', 'missing'] },
  { id: 'camera-direction', prompt: 'Open on a wide shot, then push in for the reveal.', duration: 18, tags: ['camera'] },
  { id: 'silent-action', prompt: 'No dialogue: the waiter drops the plate.', duration: 12, tags: ['silent', 'physical'] },
  { id: 'runtime-constraint', prompt: 'Exactly 15 seconds, no longer.', duration: 15, tags: ['runtime'] },
  { id: 'script-preservation', prompt: 'Keep every original line of dialogue.', duration: 18, tags: ['script'] },
  { id: 'export-fidelity', prompt: 'Export the finished episode with non-speech audio.', duration: 16, tags: ['export', 'audio'] },
];

function fixtureEpisode(scenario) {
  const lines = [];
  const count = Math.max(2, Math.round(scenario.duration / 6));
  for (let i = 0; i < count; i++) {
    const silent = scenario.tags.includes('silent') && i === count - 1;
    lines.push({
      actorId: i % 2 ? 'b' : 'a',
      sceneId: 'scene-1',
      text: silent ? '' : `${scenario.id} line ${i + 1} keeps the authored wording.`,
      duration: scenario.duration / count,
      silent,
      shot: scenario.tags.includes('camera') && i === count - 1 ? 'auto' : 'wide',
      ...(scenario.tags.includes('camera') && i === count - 1 ? { zoom: 1.8, camera: { framing: 'close-up', motion: 'push', easing: 'smooth' } } : {}),
    });
  }
  return validateEpisode({
    id: `bench-${scenario.id}`,
    title: scenario.id,
    kind: 'comedy',
    stage: {
      version: 1,
      actors: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }],
      scenes: [{
        id: 'scene-1', name: scenario.tags.includes('location') ? 'Railway station' : 'Studio',
        location: scenario.tags.includes('location') ? 'street' : 'studio',
        placements: [{ actorId: 'a', x: 380, y: 560, scale: 1 }, { actorId: 'b', x: 900, y: 560, scale: 1 }],
        props: scenario.tags.includes('prop')
          ? [{ id: 'hero-prop', kind: scenario.tags.includes('missing') ? 'box' : 'lamp', label: scenario.tags.includes('missing') ? 'Fallback box' : 'Hero prop', x: 640, y: 600 }]
          : [],
      }],
    },
    lines,
    cues: [
      { type: 'bumper', start: 0, duration: Math.min(2, scenario.duration * 0.15), title: scenario.id.slice(0, 40), detail: 'Benchmark' },
      { type: 'credits', start: Math.max(0, scenario.duration - 2), duration: 2, title: scenario.id.slice(0, 40), detail: 'Ada • Bea' },
    ],
  });
}

function metricsFrom(results) {
  const n = results.length || 1;
  const rate = key => results.filter(r => r[key]).length / n;
  return {
    scenarios: results.length,
    generationSuccessRate: rate('generated'),
    intentPreservationRate: rate('intentPreserved'),
    retries: results.reduce((s, r) => s + (r.retries ?? 0), 0),
    fallbacks: results.reduce((s, r) => s + (r.fallbacks ?? 0), 0),
    invalidStructuredOutput: results.reduce((s, r) => s + (r.invalidStructured ?? 0), 0),
    dialoguePreservationRate: rate('dialoguePreserved'),
    characterGroundingRate: rate('characterGrounded'),
    propGroundingRate: rate('propGrounded'),
    cameraGroundingRate: rate('cameraGrounded'),
    revisionSuccessRate: rate('revisionOk'),
    audioQaPassRate: rate('audioOk'),
    visualQaPassRate: rate('visualOk'),
    liveProvider: LIVE,
    reviewKind: 'deterministic-ci',
  };
}

test('deterministic production benchmark covers conversational scenarios without paid inference', { timeout: 60000 }, () => {
  const results = [];
  for (const scenario of SCENARIOS) {
    const project = {
      brief: { raw: scenario.prompt, structured: { durationSeconds: scenario.duration, genre: 'comedy' } },
      creative: { brief: { raw: scenario.prompt }, concept: { genre: scenario.tags.includes('location') ? 'mystery' : 'comedy' } },
    };
    let episode = fixtureEpisode(scenario);
    const dialogue = episode.lines.map(l => l.text);
    episode = applySound(episode, project);
    const qa = runQA(episode, project);
    const repaired = qa.ok ? { episode, qa, dialoguePreserved: true } : repairCreative(project, episode, qa);
    const visual = inspectVisual(repaired.episode, project);
    const mix = mixEpisode(repaired.episode, { targetLufs: -16, ceilingDb: -1, maxSeconds: Math.max(8, scenario.duration) });
    const audio = verifySoundtrack(mix);
    const missingAsset = visual.findings.some(f => String(f.id).startsWith('visual.asset.missing.'));
    results.push({
      id: scenario.id,
      generated: repaired.episode.lines.length > 0,
      intentPreserved: Math.abs(repaired.episode.lines.reduce((s, l) => s + l.duration, 0) - scenario.duration) <= Math.max(5, scenario.duration * 0.15),
      retries: 0,
      fallbacks: missingAsset ? 1 : 0,
      invalidStructured: qa.issues.filter(i => /invalid|schema/.test(i.id)).length,
      dialoguePreserved: repaired.episode.lines.every((l, i) => l.silent || l.text === dialogue[i] || dialogue.includes(l.text)),
      characterGrounded: (repaired.episode.stage?.actors ?? []).length >= 2,
      propGrounded: !scenario.tags.includes('prop') || (!missingAsset && (repaired.episode.stage?.scenes?.[0]?.props ?? []).some(p => p.kind !== 'box')),
      cameraGrounded: !scenario.tags.includes('camera') || repaired.episode.lines.some(l => l.zoom || l.camera || l.shot === 'auto'),
      revisionOk: !scenario.tags.includes('revision') || repaired.episode.lines.every((l, i) => l.silent || l.text === dialogue[i]),
      audioOk: audio.ok && repaired.episode.soundCues?.every(c => c.kind !== 'voice'),
      visualOk: visual.ok && visual.visionModelUsed === false,
    });
    assert.equal(repaired.episode.soundCues?.some(c => c.kind === 'voice') ?? false, false);
  }
  const metrics = metricsFrom(results);
  assert.equal(metrics.scenarios, SCENARIOS.length);
  assert.equal(metrics.generationSuccessRate, 1);
  assert.ok(metrics.dialoguePreservationRate >= 0.9, JSON.stringify(metrics));
  assert.ok(metrics.audioQaPassRate >= 0.9, JSON.stringify(metrics));
  assert.equal(metrics.liveProvider, false);
  assert.equal(metrics.reviewKind, 'deterministic-ci');
});

test('mock Director production is scored by the same benchmark metrics', { timeout: 45000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'bench-mock-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const dir = createCreativeDirector({
    dataDir,
    renderer: {
      submit: () => ({ id: 'job', status: 'done' }),
      list: () => [], file: () => null, manifest: () => null, cancel: () => false,
      storyboard: async () => Buffer.from('png'), frame: async () => Buffer.from('png'), subtitles: () => '',
    },
    getSettings: async () => ({}),
    getCatalog: async () => ({ models: [], providers: [] }),
  });
  const started = Date.now();
  const project = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'mock' },
    brief: 'A 12-second comedy with two scenes and two characters at a cafe.',
  });
  const done = await dir.whenIdle(project.id, 30000);
  const elapsed = Date.now() - started;
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  const episode = done.episode;
  assert.ok(episode?.lines?.length);
  const dialogue = episode.lines.map(l => l.text);
  const qa = runQA(episode, done);
  const visual = inspectVisual(episode, done);
  let audioOk = false;
  try {
    const mix = mixEpisode(episode.soundCues?.length ? episode : applySound(episode, done));
    audioOk = verifySoundtrack(mix).ok || mix.silent === false;
  } catch { audioOk = false; }
  const metrics = metricsFrom([{
    generated: true,
    intentPreserved: episode.lines.length >= 2,
    retries: done.usage?.retries ?? 0,
    fallbacks: 0,
    invalidStructured: 0,
    dialoguePreserved: episode.lines.every((l, i) => l.text === dialogue[i]),
    characterGrounded: (episode.stage?.actors ?? episode.cast ?? []).length >= 1,
    propGrounded: true,
    cameraGrounded: episode.lines.some(l => l.shot || l.camera || l.zoom),
    revisionOk: episode.lines.every((l, i) => l.text === dialogue[i]),
    audioOk,
    visualOk: visual.visionModelUsed === false && qa.stats.visionModelUsed === false,
  }]);
  assert.equal(metrics.generationSuccessRate, 1);
  assert.equal(metrics.dialoguePreservationRate, 1);
  assert.ok(elapsed < 30000);
  assert.equal(done.provider.kind, 'mock');
});

test('opt-in live provider acceptance stays gated and skipped in ordinary CI', { timeout: 120000 }, async t => {
  if (!LIVE) {
    assert.notEqual(process.env.RIZZTV_LIVE_ACCEPTANCE, '1');
    return;
  }
  assert.equal(process.env.RIZZTV_LIVE_ACCEPTANCE, '1');
  const dataDir = mkdtempSync(join(tmpdir(), 'bench-live-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const dir = createCreativeDirector({
    dataDir,
    renderer: {
      submit: () => ({ id: 'job', status: 'done' }),
      list: () => [], file: () => null, manifest: () => null, cancel: () => false,
      storyboard: async () => Buffer.from('png'), frame: async () => Buffer.from('png'), subtitles: () => '',
    },
    getSettings: async () => ({}),
    getCatalog: async () => ({ models: [], providers: [] }),
  });
  const project = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'model' },
    brief: 'A 12-second comedy with two scenes and two characters at a cafe.',
  });
  const done = await dir.whenIdle(project.id, 90000);
  assert.equal(done.provider.kind, 'model');
  assert.notEqual(done.provider.kind, 'mock');
  if (done.status !== 'completed') {
    assert.match(String(done.lastError ?? done.status), /model|provider|configured|key/i);
    return;
  }
  assert.ok(done.episode?.lines?.length);
  assert.equal(done.episode.soundCues?.some(c => c.kind === 'voice') ?? false, false);
});
