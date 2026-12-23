import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  inspectVisual, inspectGeometry, inspectMultimodal, validateVisionReviewEvidence,
} from '../lib/visual-critic.mjs';
import {
  selectInspectionFrames, runVisualRepairLoop, VISUAL_REVIEW_STAGES,
} from '../lib/visual-repair-loop.mjs';

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function makeEpisode(overrides = {}) {
  return {
    id: 'ep-visual-ws10',
    title: 'Visual Review Fixture',
    kind: 'comedy',
    stage: {
      version: 1,
      actors: [
        { id: 'a', name: 'Ada' },
        { id: 'b', name: 'Bea' },
      ],
      scenes: [
        {
          id: 'scene-1', name: 'Kitchen', location: 'kitchen', lighting: 'day',
          placements: [
            { actorId: 'a', x: 360, y: 560, scale: 1 },
            { actorId: 'b', x: 920, y: 560, scale: 1 },
          ],
          props: [{ id: 'cake-1', kind: 'cake', label: 'Wedding cake', x: 430, y: 600, scale: 0.7, ownerId: 'a' }],
        },
        {
          id: 'scene-2', name: 'Hall', location: 'kitchen', lighting: 'day',
          placements: [
            { actorId: 'a', x: 400, y: 560, scale: 1, path: [{ at: 6.2, x: 420, y: 560, scale: 1 }] },
            { actorId: 'b', x: 880, y: 560, scale: 1 },
          ],
          props: [{ id: 'cake-2', kind: 'cake', label: 'Wedding cake', x: 500, y: 590, scale: 0.65, ownerId: 'a' }],
        },
      ],
    },
    lines: [
      { actorId: 'a', sceneId: 'scene-1', text: 'Ada enters with the cake.', duration: 3, shot: 'wide', acting: { action: 'enters holding the cake', emotion: 'warm' } },
      { actorId: 'b', sceneId: 'scene-1', text: 'Then nobody touch the icing!', duration: 3, shot: 'auto', zoom: 1.8, acting: { action: 'reveal the cake', emotion: 'surprised' } },
      { actorId: 'a', sceneId: 'scene-2', text: 'The punchline lands at last.', duration: 3, shot: 'auto', zoom: 2.1 },
    ],
    cues: [
      { type: 'bumper', start: 0, duration: 2, title: 'Opening Night', detail: 'Kitchen disaster' },
      { type: 'credits', start: 7, duration: 2, title: 'Opening Night', detail: 'Ada • Bea' },
    ],
    ...overrides,
  };
}

const project = {
  brief: { raw: 'A kitchen comedy with a wedding cake payoff.' },
  creative: { brief: { raw: 'A kitchen comedy with a wedding cake payoff.' }, sceneDirections: { 'scene-1': { placements: [] } } },
};

function renderedFrame(label, t = 0) {
  const image = Buffer.from(`png-bytes:${label}:${t}`);
  return {
    t,
    image,
    imageHash: sha256(image),
    meanLuma: 0.42,
    lumaVariance: 0.08,
    width: 1280,
    height: 720,
  };
}

function validEvidence(frame, extras = {}) {
  return {
    imageHash: frame.imageHash,
    model: 'vision-test-1',
    provider: 'fixture-multimodal',
    reviewPurpose: 'final-visual-review',
    frameTimestamp: frame.t ?? 0,
    structuredFindings: extras.structuredFindings ?? [{ defectType: 'floating_object', severity: 'warning', message: 'prop hover' }],
    ...extras,
  };
}

test('boolean vision flags without VisionReviewEvidence never claim a vision-model review', async () => {
  const episode = makeEpisode();
  const flagged = inspectVisual(episode, project, { visionModel: true, visionInspected: true });
  assert.equal(flagged.visionModelUsed, false);
  assert.notEqual(flagged.reviewKind, 'vision-model');
  assert.equal(flagged.status, 'geometry_only_reviewed');
  assert.match(String(flagged.visionRejectionReason ?? ''), /boolean vision flags/i);

  const geometry = inspectGeometry(episode, project, { visionModel: true, visionInspected: true });
  assert.equal(geometry.reviewKind, 'geometry-only');
  assert.equal(geometry.visionModelUsed, false);
  assert.equal(geometry.status, 'geometry_only_reviewed');

  const multimodal = await inspectMultimodal(episode, project, { visionModel: true, visionInspected: true });
  assert.equal(multimodal.visionModelUsed, false);
  assert.notEqual(multimodal.reviewKind, 'vision-model');
  assert.equal(multimodal.status, 'geometry_only_reviewed');
  assert.ok(multimodal.visionRejectionReason);
});

test('valid VisionReviewEvidence reports a verified vision-model review', async () => {
  const episode = makeEpisode();
  const frame = renderedFrame('ok', 1.25);
  const evidence = validEvidence(frame);
  const checked = validateVisionReviewEvidence(evidence, [frame]);
  assert.equal(checked.ok, true, checked.reason);

  const report = inspectVisual(episode, project, { frames: [frame], visionEvidence: [evidence] });
  assert.equal(report.reviewKind, 'vision-model');
  assert.equal(report.visionModelUsed, true);
  assert.equal(report.status, 'vision_model_reviewed');
  assert.equal(report.evidence[0].imageHash, frame.imageHash);

  const multimodal = await inspectMultimodal(episode, project, {
    frames: [frame],
    visionInspector: async ({ frames }) => ({
      evidence: [validEvidence(frames[0], { structuredFindings: [] })],
    }),
  });
  assert.equal(multimodal.reviewKind, 'vision-model');
  assert.equal(multimodal.visionModelUsed, true);

  const invalid = inspectVisual(episode, project, {
    frames: [frame],
    visionEvidence: [{ ...evidence, imageHash: 'not-a-hash', model: '', provider: '' }],
    visionModel: true,
    visionInspected: true,
  });
  assert.equal(invalid.visionModelUsed, false);
  assert.notEqual(invalid.reviewKind, 'vision-model');
  assert.equal(invalid.status, 'geometry_only_reviewed');
});

test('selectInspectionFrames samples scene boundaries, entrances, prop interactions, punchlines, and subtitle overlays', () => {
  const episode = makeEpisode();
  const selected = selectInspectionFrames(episode);
  assert.deepEqual(selected.stages, [...VISUAL_REVIEW_STAGES]);
  const reasons = new Set(selected.samples.map(s => s.reason));
  assert.ok(reasons.has('scene_boundary_start') || reasons.has('scene_boundary_end'), [...reasons].join(','));
  assert.ok(reasons.has('character_entrance'), [...reasons].join(','));
  assert.ok(reasons.has('prop_interaction'), [...reasons].join(','));
  assert.ok(reasons.has('punchline'), [...reasons].join(','));
  assert.ok(reasons.has('subtitle_overlay') || reasons.has('title_overlay'), [...reasons].join(','));
  assert.ok(selected.preview.kind === 'resized-preview');
  assert.ok(selected.contactSheet.kind === 'contact-sheet');
  assert.ok(selected.fullResolutionCrops.length > 0);
  assert.ok(selected.samples.some(s => s.reason === 'camera_extreme' || s.reason === 'camera_framing'));
});

test('runVisualRepairLoop repairs floating oversized props and head clipping, respects locks, and rolls back regressions', async () => {
  const episode = makeEpisode();
  episode.stage.scenes[0].placements[0].y = 180;
  episode.stage.scenes[0].placements[0].scale = 1.45;
  episode.stage.scenes[0].placements[1].locked = true;
  episode.stage.scenes[0].placements[1].x = 910;
  episode.stage.scenes[0].props[0].y = 210;
  episode.stage.scenes[0].props[0].scale = 3.4;
  delete episode.stage.scenes[0].props[0].ownerId;
  const lockedX = episode.stage.scenes[0].placements[1].x;

  const before = inspectGeometry(episode, project);
  assert.ok(before.findings.some(f => f.defectType === 'floating_object' || String(f.id).startsWith('visual.floating.')),
    JSON.stringify(before.findings.map(f => f.id)));
  assert.ok(before.findings.some(f => f.defectType === 'head_clipping' || String(f.id).startsWith('visual.headclip.')),
    JSON.stringify(before.findings.map(f => f.id)));

  const renderFrames = async (ep) => {
    const scene = ep.stage.scenes[0];
    const payload = Buffer.from(JSON.stringify({
      ay: scene.placements[0].y, as: scene.placements[0].scale,
      py: scene.props[0].y, ps: scene.props[0].scale,
    }));
    return [{
      t: 0.2,
      image: payload,
      imageHash: sha256(payload),
      meanLuma: 0.4,
      lumaVariance: 0.07,
    }];
  };

  const repaired = await runVisualRepairLoop({
    episode, project, renderFrames, maxIterations: 3, mode: 'review_and_repair',
  });
  assert.equal(repaired.visionModelUsed, false);
  assert.ok(repaired.appliedRepairs.length > 0, JSON.stringify(repaired));
  assert.equal(repaired.episode.stage.scenes[0].placements[1].locked, true);
  assert.equal(repaired.episode.stage.scenes[0].placements[1].x, lockedX);
  const after = inspectGeometry(repaired.episode, project);
  assert.equal(after.findings.some(f => f.id === 'visual.floating.scene-1.cake-1'), false,
    JSON.stringify(after.findings));
  assert.equal(after.findings.some(f => String(f.id).startsWith('visual.headclip.') && f.evidence?.actorId === 'a'), false,
    JSON.stringify(after.findings));
  assert.ok((repaired.episode.stage.scenes[0].props[0].scale ?? 1) <= 2.2);
  assert.ok((repaired.episode.stage.scenes[0].props[0].y ?? 0) >= 470);

  let inspectCalls = 0;
  const regressingInspector = async ({ frames }) => {
    inspectCalls++;
    const frame = frames[0];
    if (inspectCalls === 1) {
      return { evidence: [validEvidence(frame, { structuredFindings: [{ id: 'visual.vision.float', defectType: 'floating_object', severity: 'error', message: 'floating', evidence: { sceneId: 'scene-1', propId: 'cake-1' } }] })] };
    }
    return {
      evidence: [validEvidence(frame, {
        structuredFindings: [
          { id: 'visual.vision.a', defectType: 'floating_object', severity: 'error', message: 'worse a' },
          { id: 'visual.vision.b', defectType: 'head_clipping', severity: 'error', message: 'worse b' },
          { id: 'visual.vision.c', defectType: 'unintended_occlusion', severity: 'error', message: 'worse c' },
          { id: 'visual.vision.d', defectType: 'incorrect_relative_scale', severity: 'error', message: 'worse d' },
        ],
      })],
    };
  };

  const regressionEpisode = makeEpisode();
  regressionEpisode.stage.scenes[0].props[0].y = 200;
  regressionEpisode.stage.scenes[0].props[0].scale = 3.2;
  delete regressionEpisode.stage.scenes[0].props[0].ownerId;
  const rolled = await runVisualRepairLoop({
    episode: regressionEpisode,
    project,
    renderFrames,
    visionInspector: regressingInspector,
    maxIterations: 3,
    mode: 'review_and_repair',
  });
  assert.ok(rolled.rejectedRepairs.some(r => /rolled back/i.test(r.reason ?? '')), JSON.stringify(rolled.rejectedRepairs));
  assert.equal(rolled.episode.stage.scenes[0].props[0].y, 200);
  assert.ok(rolled.unresolvedDefects.length > 0);
});
