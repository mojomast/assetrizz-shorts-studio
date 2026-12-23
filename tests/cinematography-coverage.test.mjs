import test from 'node:test';
import assert from 'node:assert/strict';
import { episode } from '../lib/network.mjs';
import { normalizeCamera, cameraMoveAmount, isPushMove } from '../lib/camera.mjs';
import { cameraKeys, motions } from '../public/core/tv-camera.mjs';
import {
  applyDirection, applyCinematography, buildShotPlan, planDebateCoverage, planDocumentaryCoverage,
  preserveRequestedCamera, wantsDramaticEndingPush, extendedShotTypes, coveragePack,
} from '../lib/camera-director.mjs';
import { planCoverage } from '../lib/coverage.mjs';
import { documentaryDisclosure, coverageNotesForDocumentary } from '../lib/editorial.mjs';
import { planCamera, resolveLocation } from '../lib/conv-scene.mjs';

function ensemble(kind = 'talk') {
  const names = ['Ari', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay', 'Gus'];
  return episode({
    id: 'coverage-ensemble', title: 'Town hall exchange', kind, cast: names,
    stage: {
      version: 1,
      actors: names.map((name, i) => ({ id: `a${i}`, name })),
      scenes: [{
        id: 'hall', name: 'Town hall', location: 'town-hall', lighting: 'day',
        placements: names.map((_, i) => ({ actorId: `a${i}`, x: 140 + i * 160, y: 585 })),
        props: [
          { id: 'podium', kind: 'podium', x: 640, y: 530 },
          { id: 'map', kind: 'map', x: 1040, y: 500, label: 'WARD MAP' },
        ],
      }],
    },
    lines: names.map((_, i) => ({
      speaker: i, actorId: `a${i}`, sceneId: 'hall',
      text: i === 3 ? 'The map shows the ward boundary.' : `Speaker ${i + 1} takes the floor.`,
      duration: 2.4, shot: 'auto',
    })),
  });
}

test('track motion is a legal camera preset and stays inside the stage', () => {
  assert.equal(motions.includes('track'), true);
  const camera = normalizeCamera({ framing: 'two-shot', motion: 'track' });
  const keys = cameraKeys({ speaker: 1, camera });
  assert.equal(keys.length, 3);
  for (const key of keys) {
    assert.ok(key.x >= 640 / key.zoom && key.x <= 1280 - 640 / key.zoom);
    assert.ok(key.y >= 360 / key.zoom && key.y <= 720 - 360 / key.zoom);
  }
});

test('shot plan exposes editable coverage and preserves a requested ending push-in', () => {
  const ep = ensemble('comedy');
  const directed = applyCinematography(ep, {
    format: 'sitcom',
    request: 'End with a dramatic zoom on the alien.',
  });
  assert.equal(coveragePack().templates, 19);
  assert.deepEqual(applyDirection(ep, { format: 'sitcom' }), applyDirection(ep, { format: 'sitcom' }));
  const plan = buildShotPlan(ep, { format: 'sitcom', request: 'dramatic zoom on the last face' });
  assert.equal(plan.shots.length, ep.lines.length);
  assert.equal(plan.shots.every(shot => shot.editable), true);
  assert.ok(extendedShotTypes.includes('dramatic-push-in'));
  assert.ok(extendedShotTypes.includes('comedy-hold'));
  assert.ok(extendedShotTypes.includes('character-reveal'));
  const last = directed.episode.lines.at(-1);
  assert.ok(last.camera?.keyframes?.length >= 2);
  assert.equal(isPushMove(last.camera), true);
  assert.ok(cameraMoveAmount(last.camera) > 0.05);
  assert.equal(wantsDramaticEndingPush('dramatic zoom on the alien'), true);
  assert.doesNotThrow(() => episode(directed.episode));
});

test('debate and documentary planners cover ensemble, maps and talking heads', () => {
  const debate = planDebateCoverage(ensemble('talk'));
  assert.equal(debate.format, 'debate');
  assert.ok(debate.shots.some(shot => ['wide', 'group', 'establishing', 'audience-reaction'].includes(shot.shotType) || shot.framing === 'wide'));
  const documentary = planDocumentaryCoverage(ensemble('documentary'));
  assert.equal(documentary.format, 'documentary');
  assert.ok(documentary.shots.some(shot => shot.shotType === 'map' || (shot.focus ?? []).includes('map') || shot.shotType === 'talking-head' || shot.shotType === 'insert'));
  assert.match(documentaryDisclosure({ kind: 'documentary', editorial: { mode: 'fiction' } }), /FICTIONAL DOCUMENTARY/);
  assert.ok(coverageNotesForDocumentary().maps);
});

test('requested cameras survive rebuild and conversational planning', () => {
  const ep = ensemble('comedy');
  const first = applyCinematography(ep, { format: 'comedy', request: 'ending zoom' });
  const rebuilt = preserveRequestedCamera(applyCinematography(ep, { format: 'drama' }).episode, first.episode);
  assert.deepEqual(rebuilt.lines.at(-1).camera, first.episode.lines.at(-1).camera);
  const planned = planCamera(ep, { brief: { raw: 'End with a dramatic zoom on the alien.' }, creative: { concept: { genre: 'comedy' } } });
  assert.equal(planned.plan.length, ep.lines.length);
  assert.ok(planned.episode.lines.at(-1).camera?.keyframes?.at(-1).zoom > planned.episode.lines.at(-1).camera.keyframes[0].zoom);
  assert.equal(planCoverage(ep, { strategy: 'sitcom' }).lines.length, ep.lines.length);
});

test('new production locations resolve without collapsing Starship bridge to spacecraft', () => {
  assert.equal(resolveLocation({ location: 'Starship bridge' }), 'studio');
  assert.equal(resolveLocation({ location: 'Cargo bay' }), 'studio');
  assert.equal(resolveLocation({ location: 'Ship galley kitchen' }), 'kitchen');
  assert.equal(resolveLocation({ location: 'Railway station platform' }), 'railway');
  assert.equal(resolveLocation({ location: 'Abandoned mining town' }), 'mining-town');
  assert.equal(resolveLocation({ location: 'Town hall debate stage' }), 'town-hall');
  assert.equal(resolveLocation({ location: 'Detective office' }), 'detective-office');
  assert.equal(resolveLocation({ location: 'Dining room' }), 'dining-room');
  assert.equal(resolveLocation({ location: 'Spacecraft interior' }), 'spacecraft');
  assert.equal(resolveLocation({ location: 'Orbital planet exterior' }), 'orbit');
});
