// Wave 4 re-verification gaps: vision token budgets, duration trim, Swarm
// speaker/set assembly, and diagnostics dialogue matching.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readdirSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { repairScreenplay, reviewScreenplay, stripInternalRigIds } from '../lib/conv-writing.mjs';
import { normalizeWrittenScene } from '../server/conversation-engine.mjs';
import {
  tinyProbePngBytes, buildVisionProbeRequest, createLiveVisionInspector,
  VISION_PROBE_MAX_TOKENS, VISION_INSPECT_MAX_TOKENS, PROBE_PNG_SIZE,
} from '../lib/vision-provider.mjs';
import { assemblePlayableEpisode } from '../lib/swarm/assemble-episode.mjs';
import { compileScreenplayToEpisode } from '../lib/canonical-screenplay.mjs';
import { computeCreativeDiagnostics, createBlindComparisonBundle } from '../lib/creative-benchmark.mjs';
import { sanitizeEpisodeForFrame } from '../server/render.mjs';
import { CUE_LANES } from '../public/core/tv-art.mjs';

const GENERIC_FILLER = /A silent beat|The room holds while someone shifts their weight|Someone shifts their weight|A glance passes between the characters/i;

test('vision probe and inspector use a 64x64 PNG and at least 4096 output tokens', async () => {
  const png = tinyProbePngBytes();
  assert.equal(png.readUInt32BE(16), PROBE_PNG_SIZE);
  assert.equal(png.readUInt32BE(20), PROBE_PNG_SIZE);
  assert.equal(PROBE_PNG_SIZE, 64);

  const probe = buildVisionProbeRequest({
    model: { id: 'opencode-go:claude-haiku-5-5', modelId: 'claude-haiku-5-5', provider: 'opencode-go', api: 'msg', base: 'http://127.0.0.1:9/v1' },
    wire: 'msg',
    auth: { apiKey: 'k' },
  });
  assert.ok(probe.body.max_tokens >= 4096);
  assert.equal(probe.body.max_tokens, VISION_PROBE_MAX_TOKENS);
  assert.match(JSON.stringify(probe.body), /64x64/);

  const resp = buildVisionProbeRequest({
    model: { id: 'opencode-go:gpt-6-luna', modelId: 'gpt-6-luna', provider: 'opencode-go', api: 'resp', base: 'http://127.0.0.1:9/v1' },
    wire: 'resp',
    auth: { apiKey: 'k' },
  });
  assert.ok(resp.body.max_output_tokens >= 4096);

  let seenTokens = 0;
  const inspector = createLiveVisionInspector({
    catalog: {
      providers: [{ id: 'opencode-go', name: 'OpenCode Go', configured: true, keyRequired: false }],
      models: [{ id: 'opencode-go:claude-haiku-5-5', modelId: 'claude-haiku-5-5', provider: 'opencode-go', api: 'msg', configured: true, base: 'http://127.0.0.1:9/v1' }],
    },
    settings: {},
    fetcher: async (_url, init) => {
      const body = JSON.parse(init.body);
      seenTokens = body.max_tokens || body.max_output_tokens || 0;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ findings: [] }) }] }),
      };
    },
  });
  await inspector({ frames: [{ t: 0, bytes: png, image: png }] });
  assert.ok(seenTokens >= 4096);
  assert.equal(seenTokens, VISION_INSPECT_MAX_TOKENS);
});

test('duration repair trims an over-long authored script without dropping dialogue or inserting filler', () => {
  const characters = [{ id: 'rae', name: 'Rae' }, { id: 'kit', name: 'Kit' }];
  const lines = Array.from({ length: 18 }, (_, i) => ({
    speaker: i % 2 ? 'Kit' : 'Rae',
    text: `We still have to settle the garage ledger before anyone leaves tonight, line ${i + 1}.`,
    duration: 5.2,
    kind: 'dialogue',
  }));
  lines.splice(3, 0, { speaker: null, text: '', silent: true, kind: 'action', action: 'The room holds while someone shifts their weight.', duration: 2.4 });
  lines.splice(8, 0, { speaker: null, text: '', silent: true, kind: 'action', action: 'rigchar_1452_average_workwear glances at the door.', duration: 2.2 });
  const scenes = [{ id: 'scene-1', title: 'Garage', location: 'apartment', lighting: 'night', cast: ['Rae', 'Kit'], lines }];
  const before = reviewScreenplay({ scenes, characters, targetDuration: 75 });
  assert.ok(before.issues.some(issue => issue.code === 'duration_mismatch'));
  const repaired = repairScreenplay({
    scenes, characters, targetDuration: 75, preserveAuthored: true, nonDestructive: true, mode: 'canonical',
  });
  const spoken = repaired.scenes.flatMap(scene => scene.lines).filter(line => String(line.text || '').trim());
  assert.equal(spoken.length, 18);
  assert.deepEqual(spoken.map(line => line.text), lines.filter(line => line.text).map(line => line.text));
  const after = reviewScreenplay({ scenes: repaired.scenes, characters, targetDuration: 75 });
  assert.equal(after.issues.some(issue => issue.code === 'duration_mismatch'), false, JSON.stringify(after.issues));
  const actions = repaired.scenes.flatMap(scene => scene.lines).map(line => `${line.action || ''} ${line.text || ''}`).join('\n');
  assert.doesNotMatch(actions, GENERIC_FILLER);
  assert.doesNotMatch(actions, /rigchar_/);

  const normalized = normalizeWrittenScene({
    lines: [
      { speaker: 'rae', text: 'Keep the name on the ticket.', duration: 3 },
      { speaker: null, silent: true, action: 'rigchar_1452_average_workwear waits by the bench.', duration: 2 },
    ],
  }, { id: 's1', title: 'Garage', location: 'apartment', lighting: 'night', cast: ['rae'], summary: '' }, {
    creative: { characters },
    brief: { raw: 'garage drama' },
    provider: { kind: 'model' },
  }, 12, { allowFixture: false });
  assert.equal(normalized.lines[0].kind, 'dialogue');
  assert.doesNotMatch(JSON.stringify(normalized.lines), /rigchar_|The room holds while someone shifts their weight/);
  assert.equal(stripInternalRigIds('rigchar_1452_average_workwear waits'), 'waits');

  const genericSilent = normalizeWrittenScene({
    lines: [
      { speaker: 'rae', text: 'Keep the name on the ticket.', duration: 3 },
      { speaker: null, silent: true, action: 'A silent beat.', duration: 2 },
    ],
  }, { id: 's1', title: 'Garage', location: 'apartment', lighting: 'night', cast: ['rae'], summary: '' }, {
    creative: { characters },
    brief: { raw: 'garage drama' },
    provider: { kind: 'model' },
  }, 12, { allowFixture: false });
  assert.doesNotMatch(JSON.stringify(genericSilent.lines), GENERIC_FILLER);
});

test('Swarm assembly maps speakers, publishes the real screenplay, and uses scene-matched sets', () => {
  const compiled = compileScreenplayToEpisode({
    characters: [{ id: 'mara', name: 'Mara Bell' }, { id: 'ivo', name: 'Ivo' }],
    scenes: [{
      id: 'scene-1',
      location: 'restaurant',
      lines: [
        { characterName: 'Mara', text: 'The pie is still warm.' },
        { speaker: 'Ivo Chen', text: 'Then we eat before the rush.' },
      ],
    }],
  }, { actors: [{ id: 'mara', name: 'Mara Bell' }, { id: 'ivo', name: 'Ivo Chen' }] });
  assert.equal(compiled.lines[0].speaker, 0);
  assert.equal(compiled.lines[0].actorId, 'mara');
  assert.equal(compiled.lines[1].speaker, 1);
  assert.equal(compiled.lines[1].actorId, 'ivo');

  const screenplay = {
    title: 'Diner rush',
    scenes: [{
      id: 'scene-1',
      title: 'Counter',
      location: 'diner',
      lines: [
        { characterName: 'Mara', text: 'The pie is still warm.' },
        { speaker: 'Ivo', text: 'Then we eat before the rush.' },
      ],
      props: [{ id: 'pie', label: 'pie' }],
    }],
  };
  const assembled = assemblePlayableEpisode({
    productionId: 'prod-diner',
    title: 'Diner rush',
    creativeBrief: 'Two cooks argue over the last pie in a neighborhood diner.',
    bible: {
      genre: 'comedy',
      characters: [{ id: 'mara', name: 'Mara' }, { id: 'ivo', name: 'Ivo' }],
      locations: [{ id: 'studio', name: 'Studio' }],
      props: [{ id: 'pie', label: 'pie', sceneId: 'scene-1' }, { id: 'mug', label: 'mug', sceneId: 'scene-2' }],
      approvedScreenplay: screenplay,
    },
    scenes: {},
  });
  assert.ok(assembled.lines.every(line => line.silent || (line.speaker >= 0 && line.actorId)));
  assert.equal(assembled.lines[0].actorId, 'mara');
  assert.equal(assembled.lines[1].actorId, 'ivo');
  assert.equal(assembled.stage.scenes[0].location, 'restaurant');
  assert.notEqual(assembled.stage.scenes[0].location, 'studio');
  assert.ok(assembled.stage.scenes[0].props.some(prop => /pie/i.test(prop.label || prop.id)));
  assert.equal(assembled.stage.scenes[0].props.some(prop => /mug/i.test(prop.label || prop.id)), false);

  const sanitized = sanitizeEpisodeForFrame({
    title: 'Diner rush',
    cues: [{ type: 'lower-third', start: 0, duration: 2, title: 'Mara', detail: 'Cook' }],
    stage: { scenes: [{ id: 'scene-1', props: [] }] },
  });
  assert.ok(sanitized.cues[0].y >= 508);
  assert.ok(sanitized.cues[0].height <= 36);
  assert.ok(CUE_LANES['lower-third'].y + CUE_LANES['lower-third'].height <= 546);
});

test('diagnostics match preserved lines by text plus character id or display name, and blind media names stay anonymous', () => {
  const diagnostics = computeCreativeDiagnostics({
    characters: [{ id: 'rae', name: 'Rae' }, { id: 'kit', name: 'Kit' }],
    screenplay: {
      scenes: [{
        id: 'scene-1',
        lines: [
          { speaker: 'rae', characterId: 'rae', text: 'Not saying keep it. It\'s got a name on it, so—', duration: 4 },
          { speaker: 'Kit', text: 'Then leave the ticket where she can see it.', duration: 3 },
        ],
      }],
    },
    episode: {
      cast: ['Rae', 'Kit'],
      lines: [
        { speaker: 0, actorId: 'rae', text: 'Not saying keep it. It\'s got a name on it, so—', duration: 4 },
        { speaker: 1, actorId: 'kit', text: 'Then leave the ticket where she can see it.', duration: 3 },
      ],
    },
  });
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.losslessTurnCount, 2);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.turnSurvivalRate, 1);

  const dir = mkdtempSync(join(tmpdir(), 'blind-media-'));
  try {
    const baselineMp4 = join(dir, 'baseline-secret.mp4');
    const afterMp4 = join(dir, 'after-secret.mp4');
    writeFileSync(baselineMp4, 'baseline-bytes');
    writeFileSync(afterMp4, 'after-bytes');
    const bundle = createBlindComparisonBundle({
      baseline: { briefId: 'B', episode: { lines: [] }, media: baselineMp4 },
      candidate: { briefId: 'B', episode: { lines: [] }, media: afterMp4 },
      briefId: 'B',
      seed: 'fixed-seed',
      outDir: join(dir, 'blind-ab'),
    });
    const mediaDir = join(dir, 'blind-ab', 'blind-pack', 'media');
    const names = readdirSync(mediaDir);
    assert.deepEqual(names.sort(), ['production-x.mp4', 'production-y.mp4']);
    assert.equal(names.some(name => /baseline|after|candidate/i.test(name)), false);
    const packed = JSON.stringify(bundle.pack);
    assert.doesNotMatch(packed, /baseline-secret|after-secret/);
    assert.equal(readFileSync(join(mediaDir, 'production-x.mp4'), 'utf8').includes('bytes'), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
