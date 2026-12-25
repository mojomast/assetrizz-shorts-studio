// Wave 4 live-runtime regressions: import crash, dialogue demotion, Swarm JSON,
// vision evidence honesty, scale repair, and render sanitization.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

import {
  createCreativeDirector, builtinMockTask, normalizeWrittenScene,
} from '../server/conversation-engine.mjs';
import { repairScreenplay, polishScreenplay } from '../lib/conv-writing.mjs';
import { lineIsSilent, protectedDialogueIntact } from '../lib/creative-runtime.mjs';
import { buildDialogueWritingGuidance } from '../lib/character-voice.mjs';
import {
  executeSpecialist, extractJson, maxTokensForSpecialist, createProductionBible,
} from '../lib/swarm/specialists.mjs';
import {
  createVisionReviewEvidence, probeVisionCapability, VisionCapabilityCache,
  tinyProbePngBytes, resolveModelForRole, preferredVisionModelId,
  createLiveVisionInspector, buildVisionProbeRequest,
} from '../lib/vision-provider.mjs';
import { inspectMultimodal, inspectGeometry } from '../lib/visual-critic.mjs';
import { runVisualRepairLoop } from '../lib/visual-repair-loop.mjs';
import { sanitizeEpisodeForFrame } from '../server/render.mjs';
import { CUE_LANES } from '../public/core/tv-art.mjs';

const TINY_PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000020001e221bc330000000049454e44ae426082', 'hex');
const SILENT_FILLER = /A silent beat\.|A silent beat holds\.|A glance passes between the characters, and the moment settles\./i;

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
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
    async storyboard() { return TINY_PNG; },
    async frame() { return TINY_PNG; },
    subtitles() { return ''; },
  };
}

function liveCatalog() {
  return {
    providers: [{ id: 'opencode-go', name: 'OpenCode Go', configured: true, keyRequired: false }],
    models: [
      { id: 'opencode-go:deepseek-v4.1-flash', modelId: 'deepseek-v4.1-flash', provider: 'opencode-go', api: 'cc', configured: true, base: 'http://127.0.0.1:9/v1' },
      { id: 'opencode-go:claude-haiku-5-5', modelId: 'claude-haiku-5-5', provider: 'opencode-go', api: 'msg', configured: true, base: 'http://127.0.0.1:9/v1' },
    ],
  };
}

test('live sequential production executes script.review with protectedDialogueIntact', { timeout: 45000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'wave4-review-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 80 }));
  const catalog = liveCatalog();
  const dir = createCreativeDirector({
    dataDir,
    renderer: stubRenderer(),
    getSettings: async () => ({ model: 'opencode-go:deepseek-v4.1-flash' }),
    getCatalog: async () => catalog,
    createProvider: async (project) => ({
      kind: 'model',
      live: true,
      async complete(args) {
        if (args.task === 'scene.write') {
          const scene = args.input?.scene || {};
          const cast = Array.isArray(scene.cast) && scene.cast.length ? scene.cast : (project.creative.characters || []).map(c => c.id);
          const a = cast[0] || 'c1';
          const b = cast[1] || a;
          const idx = Number(args.input?.sceneIndex) || 0;
          return {
            value: {
              scene: {
                id: scene.id || `s${idx + 1}`,
                title: scene.title || `Scene ${idx + 1}`,
                location: scene.location || 'garage',
                lighting: scene.lighting || 'day',
                cast,
                lines: [
                  { speaker: a, text: `The toolbox is still open from last night, scene ${idx + 1}.`, duration: 3, kind: 'dialogue' },
                  { speaker: b, text: `Then close it before Dad walks in, scene ${idx + 1}.`, duration: 3, kind: 'dialogue' },
                  { speaker: a, text: `I am not the one who hid the receipt, scene ${idx + 1}.`, duration: 3, kind: 'dialogue' },
                  { speaker: b, text: `Fine. We tell him together after dinner, scene ${idx + 1}.`, duration: 3, kind: 'dialogue' },
                ],
              },
            },
            usage: { inputTokens: 4, outputTokens: 8, costUsd: 0 },
          };
        }
        if (args.task) {
          const value = builtinMockTask(args.task, args.input || {}, project);
          return { value, usage: { inputTokens: 4, outputTokens: 8, costUsd: 0 } };
        }
        return { json: { reviewFindings: [] }, text: '{"reviewFindings":[]}', usage: { inputTokens: 2, outputTokens: 2 } };
      },
    }),
  });
  const project = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'model', model: 'opencode-go:deepseek-v4.1-flash' },
    brief: 'A 20-second drama with two scenes and two characters in a garage.',
  });
  const done = await dir.whenIdle(project.id, 35000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError || done.job));
  assert.ok(['done', 'succeeded'].includes(done.stages.find(stage => stage.id === 'script.review')?.status));
  assert.equal(protectedDialogueIntact(done.creative.screenplay.scenes, done.creative.screenplay.scenes), true);
  assert.equal(done.provider.kind, 'model');
});

test('multi-character drama preserves spoken lines and never injects silent-beat filler', () => {
  const characters = [{ id: 'rae', name: 'Rae' }, { id: 'kit', name: 'Kit' }];
  const project = {
    brief: { raw: 'A garage siblings drama.' },
    provider: { kind: 'model' },
    creative: { characters },
  };
  const raw = {
    scene: {
      id: 'scene-1',
      lines: [
        { speaker: 'rae', kind: 'action', silent: true, action: "Not saying keep it. It's got a name on it, so—", duration: 3 },
        { speaker: 'kit', text: '', dialogue: 'Then say that to Dad, not to me.', duration: 3 },
        { speaker: 'rae', text: 'I already did. He hung up.', duration: 3 },
        { speaker: 'kit', kind: 'action', silent: true, text: 'You always do this.', duration: 2 },
      ],
    },
  };
  const normalized = normalizeWrittenScene(raw, { id: 'scene-1', title: 'Garage', location: 'garage', lighting: 'day', cast: ['rae', 'kit'] }, project, 12);
  const spoken = normalized.lines.filter(line => String(line.text || '').trim());
  assert.equal(spoken.length, 4);
  for (const line of spoken) {
    assert.equal(line.kind, 'dialogue');
    assert.notEqual(line.silent, true);
    assert.ok(line.speaker);
  }
  assert.match(spoken.map(line => line.text).join('\n'), /Not saying keep it/);

  const repaired = repairScreenplay({
    scenes: [{ id: 'scene-1', title: 'Garage', location: 'garage', lighting: 'day', cast: ['Rae', 'Kit'], lines: normalized.lines }],
    characters,
    targetDuration: 24,
    brief: 'A garage siblings drama.',
    preserveAuthored: true,
    concept: { genre: 'drama' },
  });
  const repairedLines = repaired.scenes[0].lines;
  const repairedSpoken = repairedLines.filter(line => String(line.text || '').trim());
  assert.equal(repairedSpoken.length, 4);
  for (const line of repairedSpoken) {
    assert.equal(line.silent === true, false);
    assert.notEqual(line.kind, 'action');
  }
  assert.equal(repairedLines.some(line => SILENT_FILLER.test(String(line.action || line.text || ''))), false);

  const polished = polishScreenplay({ scenes: repaired.scenes, characters, concept: { genre: 'drama' } });
  assert.equal(polished.scenes[0].lines.filter(line => String(line.text || '').trim()).length, 4);

  assert.equal(lineIsSilent({ speaker: 'rae', text: "Not saying keep it. It's got a name on it, so—", kind: 'action', silent: true }), false);
  const guidance = buildDialogueWritingGuidance({ characters });
  assert.match(guidance.prompt, /natural human speech/i);
  assert.match(guidance.prompt, /colon-note/);
});

test('head_writer extracts fenced/reasoning JSON and live failure never substitutes fixtures', async () => {
  assert.ok(maxTokensForSpecialist('head_writer', 'opencode-go:deepseek-v4.1-flash') >= 8192);
  assert.ok(maxTokensForSpecialist('script_editor', 'claude-haiku-5-5') >= 4096);

  const screenplay = {
    screenplay: { title: 'Garage', scenes: [{ id: 'scene-01', lines: [{ speaker: 'rae', text: 'Leave the light on.' }] }] },
    sceneObjectives: [{ sceneId: 'scene-01', objective: 'Hold the argument' }],
    dialogue: [{ speaker: 'rae', text: 'Leave the light on.' }],
    sceneBreakdown: [{ sceneId: 'scene-01' }],
  };
  const fenced = 'thinking...\n```json\n' + JSON.stringify(screenplay) + '\n```\n';
  assert.equal(extractJson(fenced).screenplay.title, 'Garage');
  const reasoned = '<think>plan the scenes</think>\n' + JSON.stringify(screenplay);
  assert.equal(extractJson(reasoned).dialogue[0].text, 'Leave the light on.');

  const bible = createProductionBible('A 20-second garage drama with Rae and Kit.');
  let calls = 0;
  const reasoningProvider = {
    kind: 'model',
    live: true,
    model: 'opencode-go:deepseek-v4.1-flash',
    async complete() {
      calls += 1;
      return {
        text: '',
        reasoning: 'I will write the screenplay now.\n```json\n' + JSON.stringify(screenplay) + '\n```',
        json: null,
        finish: 'stop',
        model: 'opencode-go:deepseek-v4.1-flash',
      };
    },
  };
  const live = await executeSpecialist('head_writer', {
    provider: reasoningProvider,
    bible,
    mode: 'live',
    providerMode: 'live',
  });
  assert.equal(live.payload.screenplay.title, 'Garage');
  assert.equal(live.payload.fallback, undefined);
  assert.ok(calls >= 1);

  const emptyProvider = {
    kind: 'model',
    live: true,
    async complete() {
      return { text: '', reasoning: 'still thinking', json: null, finish: 'length' };
    },
  };
  await assert.rejects(
    () => executeSpecialist('head_writer', {
      provider: emptyProvider,
      bible,
      mode: 'live',
      providerMode: 'live',
    }),
    /empty or invalid payload after retry/,
  );
});

test('vision plumbing stays honest, preserves findings, and probes real perception', async () => {
  const png = tinyProbePngBytes();
  const frame = { t: 0.2, image: png, imageHash: sha256(png), bytes: png };
  const failed = await inspectMultimodal({ stage: { scenes: [] }, lines: [] }, {}, {
    frames: [frame],
    visionInspector: async () => ({ evidence: [], visionModelUsed: true }),
  });
  assert.equal(failed.visionModelUsed, false);
  assert.notEqual(failed.reviewKind, 'vision-model');

  const evidence = createVisionReviewEvidence({
    imageBytesRaw: png,
    model: 'opencode-go:claude-haiku-5-5',
    provider: 'opencode-go',
    wire: 'msg',
    reviewPurpose: 'final_multimodal_inspection',
    frameTimestamp: 0.2,
    structuredFindings: {
      findings: [{
        defectType: 'incorrect_relative_scale',
        summary: 'mug is too large',
        severity: 'warning',
        propId: 'mug-1',
        actorId: 'rae',
        bounds: { x: 10, y: 20, width: 30, height: 40 },
      }],
    },
    latencyMs: 17,
    requestHadImage: true,
    structuredResponse: true,
  });
  assert.equal(evidence.structuredFindings[0].defectType, 'incorrect_relative_scale');
  assert.equal(evidence.structuredFindings[0].propId, 'mug-1');
  assert.equal(evidence.structuredFindings[0].actorId, 'rae');
  assert.equal(evidence.structuredFindings[0].severity, 'warning');
  assert.deepEqual(evidence.structuredFindings[0].bounds, { x: 10, y: 20, width: 30, height: 40 });
  assert.equal(evidence.latencyMs, 17);

  const seenHeaders = [];
  const probe = await probeVisionCapability({
    model: { id: 'opencode-go:claude-haiku-5-5', modelId: 'claude-haiku-5-5', provider: 'opencode-go', api: 'msg', base: 'http://127.0.0.1:9/v1' },
    provider: { id: 'opencode-go' },
    wire: 'msg',
    cache: new VisionCapabilityCache(),
    auth: { apiKey: 'k', extraHeaders: {} },
    fetcher: async (_url, init) => {
      seenHeaders.push(init.headers);
      const body = JSON.parse(init.body);
      assert.match(JSON.stringify(body), /top-left/);
      assert.doesNotMatch(JSON.stringify(body), /acceptedImage/);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ topLeft: 'red', bottomRight: 'green' }) }] }),
      };
    },
  });
  assert.equal(probe.visionStatus, 'verified');
  assert.equal(seenHeaders[0]['x-opencode-session']?.startsWith('shorts-'), true);

  const echo = await probeVisionCapability({
    model: { id: 'lab:echo', modelId: 'echo', provider: 'lab', api: 'cc', base: 'http://127.0.0.1:9/v1' },
    provider: { id: 'lab' },
    wire: 'cc',
    cache: new VisionCapabilityCache(),
    fetcher: async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ choices: [{ message: { content: '{"acceptedImage":true,"sawPattern":true}' } }] }),
    }),
  });
  assert.equal(echo.visionStatus, 'unverified');

  const respProbe = await probeVisionCapability({
    model: { id: 'opencode-go:gpt-6-luna', modelId: 'gpt-6-luna', provider: 'opencode-go', api: 'resp', base: 'http://127.0.0.1:9/v1' },
    provider: { id: 'opencode-go' },
    wire: 'resp',
    cache: new VisionCapabilityCache(),
    fetcher: async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        output: [{ content: [{ type: 'output_text', text: JSON.stringify({ topLeft: 'red', bottomRight: 'green' }) }] }],
      }),
    }),
  });
  assert.equal(respProbe.visionStatus, 'verified');

  const request = buildVisionProbeRequest({
    model: { id: 'opencode-go:claude-haiku-5-5', modelId: 'claude-haiku-5-5', provider: 'opencode-go', api: 'msg', base: 'http://127.0.0.1:9/v1' },
    wire: 'msg',
    auth: { apiKey: 'k' },
  });
  assert.equal(Boolean(request.headers['x-opencode-session']), true);

  const catalog = liveCatalog();
  assert.equal(preferredVisionModelId(catalog), 'opencode-go:claude-haiku-5-5');
  assert.equal(resolveModelForRole('final_multimodal_inspection', {
    textModel: 'opencode-go:deepseek-v4.1-flash',
    catalog,
  }), 'opencode-go:claude-haiku-5-5');

  const inspector = createLiveVisionInspector({
    catalog,
    settings: {},
    fetcher: async () => ({ ok: false, status: 400, text: async () => 'MissingSessionID' }),
  });
  const inspected = await inspector({ frames: [frame], purpose: 'qa' });
  assert.equal(inspected.evidence.length, 0);
  assert.equal(inspected.visionModelUsed, false);

  const episode = {
    id: 'ep-scale',
    stage: {
      actors: [{ id: 'rae', name: 'Rae' }],
      scenes: [{
        id: 'scene-1',
        placements: [{ actorId: 'rae', x: 400, y: 560, scale: 1 }],
        props: [{ id: 'mug-1', kind: 'mug', x: 430, y: 600, scale: 2.2, ownerId: 'rae' }],
      }],
    },
    lines: [{ actorId: 'rae', sceneId: 'scene-1', text: 'Hold this.', duration: 3 }],
  };
  const geometry = inspectGeometry(episode, {});
  assert.ok(geometry.findings.some(f => f.defectType === 'incorrect_relative_scale' || String(f.id).includes('propscale') || String(f.id).includes('relscale')));

  const loop = await runVisualRepairLoop({
    episode,
    renderFrames: async () => [frame],
    visionInspector: async ({ frames }) => ({
      evidence: [{
        imageHash: frames[0].imageHash,
        model: 'opencode-go:claude-haiku-5-5',
        provider: 'opencode-go',
        reviewPurpose: 'final-visual-review',
        frameTimestamp: frames[0].t,
        latencyMs: 11,
        structuredFindings: [{
          defectType: 'incorrect_relative_scale',
          severity: 'warning',
          message: 'mug scale 2.2',
          propId: 'mug-1',
          actorId: 'rae',
          bounds: { x: 1, y: 2, width: 3, height: 4 },
        }],
      }],
    }),
  });
  assert.equal(loop.visionModelUsed, true);
  assert.ok(loop.evidence.some(item => item.model === 'opencode-go:claude-haiku-5-5' && item.imageHash && item.structuredFindings));
  assert.ok((loop.episode.stage.scenes[0].props[0].scale ?? 1) <= 1.35);
});

test('normal episode renders hide debug prop labels and keep lower-thirds compact at the bottom', () => {
  const sanitized = sanitizeEpisodeForFrame({
    title: 'Garage',
    stage: {
      scenes: [{
        id: 'scene-1',
        props: [{ id: 'counter-1', kind: 'counter', label: 'BUTTER-YELLOW COUNTER', x: 640, y: 560, scale: 1 }],
      }],
    },
    cues: [{ type: 'lower-third', start: 0, duration: 3, title: 'Rae', detail: 'Garage' }],
  });
  assert.equal(sanitized.stage.scenes[0].props[0].label, undefined);
  assert.equal(sanitized.hidePropLabels, true);
  assert.equal(sanitized.cues[0].compact, true);
  assert.ok(sanitized.cues[0].y >= 508);
  // The lane is the shared strap: tall enough for legible copy, clear of faces
  // above and of the caption band below.
  assert.ok(CUE_LANES['lower-third'].y >= 438);
  assert.ok(CUE_LANES['lower-third'].y + CUE_LANES['lower-third'].height <= 546);
  assert.ok(CUE_LANES['lower-third'].height <= 102);
});
