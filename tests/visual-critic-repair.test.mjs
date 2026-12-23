import test from 'node:test';
import assert from 'node:assert/strict';
import { episode as validateEpisode } from '../lib/network.mjs';
import { inspectVisual, repairVisual, runVisualRepairLoop } from '../lib/visual-critic.mjs';
import { runQA, repairCreative } from '../lib/conv-qa.mjs';

function makeEpisode(overrides = {}) {
  return validateEpisode({
    id: 'ep-visual-critic',
    title: 'Visual Critic Fixture',
    kind: 'comedy',
    stage: {
      version: 1,
      actors: [
        { id: 'a', name: 'Ada' },
        { id: 'b', name: 'Bea' },
      ],
      scenes: [{
        id: 'scene-1', name: 'Kitchen', location: 'kitchen', lighting: 'day',
        placements: [{ actorId: 'a', x: 360, y: 560, scale: 1 }, { actorId: 'b', x: 920, y: 560, scale: 1 }],
        props: [{ id: 'cake-1', kind: 'cake', label: 'Wedding cake', x: 640, y: 600, scale: 0.7 }],
      }],
    },
    lines: [
      { actorId: 'a', sceneId: 'scene-1', text: 'The cake is ready for the critic.', duration: 3, shot: 'wide' },
      { actorId: 'b', sceneId: 'scene-1', text: 'Then nobody touch the icing.', duration: 3, shot: 'auto' },
    ],
    cues: [
      { type: 'bumper', start: 0, duration: 2, title: 'Opening Night', detail: 'Kitchen disaster' },
      { type: 'credits', start: 4, duration: 2, title: 'Opening Night', detail: 'Ada • Bea' },
    ],
    ...overrides,
  });
}

const project = {
  brief: { raw: 'A kitchen comedy with a wedding cake payoff.' },
  creative: { brief: { raw: 'A kitchen comedy with a wedding cake payoff.' }, sceneDirections: { 'scene-1': { placements: [] } } },
};

test('visual critic labels deterministic geometry and does not claim a vision model', () => {
  const report = inspectVisual(makeEpisode(), project);
  assert.equal(report.visionModelUsed, false);
  assert.equal(report.subjectiveReview, false);
  assert.match(report.reviewKind, /deterministic/);
  assert.equal(report.ok, true, JSON.stringify(report.findings));
});

test('visual critic detects overlap, off-screen actors, caption-face collisions, missing props and camera jumps', () => {
  const ep = makeEpisode();
  ep.stage.scenes[0].placements[1].x = 400; // severe overlap with Ada at 360
  const overlap = inspectVisual(ep, project);
  assert.ok(overlap.findings.some(f => f.id.startsWith('visual.overlap.') && f.evidence.time !== undefined));

  const off = makeEpisode();
  off.stage.scenes[0].placements[0].x = 1400;
  assert.ok(inspectVisual(off, project).findings.some(f => f.id.startsWith('visual.offscreen.')));

  const face = makeEpisode();
  face.stage.scenes[0].placements[0].y = 700;
  face.stage.scenes[0].placements[0].scale = 1.4;
  const faceReport = inspectVisual(face, project);
  assert.ok(faceReport.findings.some(f => f.id.startsWith('visual.caption.face.') || f.id.startsWith('visual.graphic.face.')),
    JSON.stringify(faceReport.findings.map(f => f.id)));

  const missing = inspectVisual(makeEpisode({
    stage: {
      version: 1,
      actors: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }],
      scenes: [{
        id: 'scene-1', name: 'Kitchen', location: 'kitchen',
        placements: [{ actorId: 'a', x: 360, y: 560, scale: 1 }, { actorId: 'b', x: 920, y: 560, scale: 1 }],
        props: [{ id: 'box-1', kind: 'box', label: 'Fallback box', x: 640, y: 600 }],
      }],
    },
  }), { brief: { raw: 'Show the espresso machine on the counter.' } });
  assert.ok(missing.findings.some(f => f.id.startsWith('visual.asset.missing.')));

  const cam = makeEpisode();
  cam.lines[1] = { ...cam.lines[1], zoom: 3.2, shot: 'auto' };
  assert.ok(inspectVisual(cam, project).findings.some(f => f.id.startsWith('visual.camera.jump.')));

  const frames = inspectVisual(makeEpisode(), project, {
    frames: [{ lumaVariance: 0.0001, hash: 'x' }, { lumaVariance: 0.0001, hash: 'x' }, { lumaVariance: 0.0001, hash: 'x' }],
  });
  assert.ok(frames.findings.some(f => f.id === 'visual.frames.blank'));
  assert.equal(frames.reviewKind, 'deterministic-geometry+frame');
  assert.equal(frames.visionModelUsed, false);

  const contrast = inspectVisual(makeEpisode(), project, {
    theme: {
      legacy: true, fonts: { heading: 'Arial', label: 'Arial', mono: 'monospace' },
      weightHeading: 'bold', weightLabel: 'bold',
      text: '#777777', textAlt: '#777777', panel: '#888888', panelAlt: '#888888',
      paper: '#888888', block: '#888888', onBlock: '#777777', onPaper: '#777777',
      onAlt: '#777777', onAccent: '#777777', accent: '#888888',
    },
    captionInk: '#777777', captionBand: '#888888',
  });
  assert.ok(contrast.findings.some(f => f.id.startsWith('visual.contrast.')), JSON.stringify(contrast.findings.map(f => f.id)));
  assert.equal(contrast.visionModelUsed, false);
});

test('bounded visual repair is surgical, preserves dialogue, and stops after two passes', () => {
  const ep = makeEpisode();
  ep.stage.scenes[0].placements[1].x = 410;
  ep.stage.scenes[0].placements[0].x = 20;
  const before = ep.lines.map(l => l.text);
  const loop = runVisualRepairLoop(project, ep, { maxPasses: 2 });
  assert.ok(loop.passes.length <= 2);
  assert.deepEqual(loop.episode.lines.map(l => l.text), before);
  assert.equal(loop.visionModelUsed, false);
  const after = inspectVisual(loop.episode, project);
  assert.equal(after.findings.some(f => f.id.startsWith('visual.overlap.') && f.severity === 'error'), false,
    JSON.stringify(after.findings));

  const qa = runQA(ep, project);
  const repaired = repairCreative(project, ep, qa);
  assert.equal(repaired.visionModelUsed, false);
  assert.deepEqual(repaired.episode.lines.map(l => l.text), before);
  const direct = repairVisual(project, ep, inspectVisual(ep, project));
  assert.equal(direct.dialoguePreserved, true);
});
