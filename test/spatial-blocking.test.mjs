import test from 'node:test';
import assert from 'node:assert/strict';
import {
  solveSceneBlocking, validateSpatialPlausibility, runBlockingRepairLoop,
  actorFitsDoorway, perspectiveScale, sceneGeometry, handAnchor, propScaleRatio,
} from '../lib/spatial-blocking.mjs';
import { spreadCastPlacements, applyGazeFacingCoherence } from '../lib/cast-looks.mjs';
import { checkGroundContact, checkDoorwayFit, checkActorHeadroom, inspectBlockingSafety } from '../lib/camera-safety.mjs';

const floorPolygon = [
  { x: 80, y: 490 },
  { x: 1200, y: 490 },
  { x: 1256, y: 680 },
  { x: 24, y: 680 },
];

function baseScene(overrides = {}) {
  return {
    id: 's1',
    location: 'cafe',
    horizonY: 438,
    scaleNear: 1,
    scaleFar: 0.58,
    floorNearY: 680,
    floorFarY: 500,
    floorPolygon,
    walkableRegions: [{ id: 'floor', polygon: floorPolygon }],
    seating: [{ id: 'chair-a', x: 420, y: 610, seatY: 628, facing: 'right' }],
    tablesAndSurfaces: [{ id: 'table-a', x: 640, y: 548, surfaceY: 548, width: 260 }],
    doorsAndEntrances: [{ id: 'door-left', x: 90, y: 590, width: 220, height: 360 }],
    placements: [],
    props: [],
    ...overrides,
  };
}

test('mug-in-hand scale and attachment stay hand-sized on the owner grip', () => {
  const scene = baseScene({
    placements: [{ actorId: 'mira', x: 500, y: 600, scale: 1, facing: 'right' }],
    props: [{ id: 'mug-1', kind: 'cup', label: 'mug', ownerId: 'mira', held: true, x: 400, y: 220, scale: 1.8 }],
  });
  const solved = solveSceneBlocking(scene);
  const mug = solved.props.find(prop => prop.id === 'mug-1');
  const actor = solved.placements.find(item => item.actorId === 'mira');
  const hand = handAnchor(actor);
  assert.equal(mug.ownerId, 'mira');
  assert.equal(mug.held, true);
  assert.ok(mug.scale <= 0.52, `mug scale ${mug.scale} is torso-sized`);
  assert.ok(mug.scale >= 0.18, `mug scale ${mug.scale} is too small`);
  assert.ok(propScaleRatio(mug, actor) <= 0.28, 'mug does not fit a hand');
  assert.ok(Math.abs(mug.x - hand.localX) <= 1, `mug x ${mug.x} missed hand ${hand.localX}`);
  assert.ok(Math.abs(mug.y - hand.localY) <= 1, `mug y ${mug.y} missed hand ${hand.localY}`);
  const report = validateSpatialPlausibility(solved);
  assert.equal(report.findings.some(item => String(item.id).includes('mug-1') && item.severity === 'error'), false);
});

test('plate-on-table snapping rests with zero floating gap and zero penetration', () => {
  const scene = baseScene({
    props: [{ id: 'plate-1', kind: 'plate', x: 650, y: 410, scale: 0.5, surfaceId: 'table-a' }],
  });
  const solved = solveSceneBlocking(scene);
  const plate = solved.props.find(prop => prop.id === 'plate-1');
  assert.equal(plate.y, 548);
  assert.equal(plate.surfaceId, 'table-a');
  assert.ok(plate.x >= 640 - 130 && plate.x <= 640 + 130);
  const report = validateSpatialPlausibility(solved);
  assert.equal(report.findings.some(item => item.evidence?.propId === 'plate-1' && item.severity === 'error'), false);
});

test('seated-actor chair alignment uses seatY and chair facing', () => {
  const scene = baseScene({
    placements: [{ actorId: 'theo', x: 390, y: 560, scale: 1, pose: 'seated', seatedOn: 'chair-a' }],
  });
  const solved = solveSceneBlocking(scene);
  const actor = solved.placements.find(item => item.actorId === 'theo');
  assert.equal(actor.x, 420);
  assert.equal(actor.y, 628);
  assert.equal(actor.facing, 'right');
  assert.equal(actor.flip, false);
  assert.equal(actor.anchor, 'seat');
  const ground = checkGroundContact(actor, solved);
  assert.equal(ground.ok, true);
});

test('actor-fits-doorway check rejects a body wider or taller than the opening', () => {
  const door = { id: 'door-left', x: 90, y: 590, width: 160, height: 280 };
  const bulky = { actorId: 'bruno', x: 90, y: 590, scale: 1.15 };
  const petite = { actorId: 'nia', x: 90, y: 590, scale: 0.7 };
  const blocked = actorFitsDoorway(bulky, door);
  const fits = actorFitsDoorway(petite, door);
  assert.equal(blocked.ok, false);
  assert.equal(fits.ok, true);
  assert.equal(checkDoorwayFit(bulky, door).ok, false);

  const scene = baseScene({
    doorsAndEntrances: [door],
    placements: [{ actorId: 'bruno', x: 200, y: 590, scale: 1.15, entering: true, doorwayId: 'door-left' }],
  });
  const report = validateSpatialPlausibility(scene);
  assert.ok(report.findings.some(item => item.id === 'spatial.doorway.bruno'));
  const solved = solveSceneBlocking(scene);
  const fitted = solved.placements.find(item => item.actorId === 'bruno');
  assert.equal(actorFitsDoorway(fitted, door).ok, true);
});

test('perspective height scaling makes the far actor smaller than the near actor', () => {
  const geometry = sceneGeometry(baseScene());
  const farScale = perspectiveScale(510, geometry);
  const nearScale = perspectiveScale(660, geometry);
  assert.ok(farScale < nearScale, `far ${farScale} should be smaller than near ${nearScale}`);

  const solved = solveSceneBlocking(baseScene({
    placements: [
      { actorId: 'far', x: 360, y: 510, scale: 1 },
      { actorId: 'near', x: 900, y: 660, scale: 1 },
    ],
  }));
  const far = solved.placements.find(item => item.actorId === 'far');
  const near = solved.placements.find(item => item.actorId === 'near');
  assert.ok(far.scale < near.scale, `solved far scale ${far.scale} vs near ${near.scale}`);
  assert.ok(far.zIndex < near.zIndex);
  assert.equal(far.layer, 'background');
  assert.equal(near.layer, 'foreground');
});

test('gaze toward addressee sets facing and gazeTarget', () => {
  const solved = solveSceneBlocking(baseScene({
    placements: [
      { actorId: 'ana', x: 340, y: 600, facing: 'left', flip: true, addressing: 'ben' },
      { actorId: 'ben', x: 860, y: 600, facing: 'right', addressing: 'ana' },
    ],
  }));
  const ana = solved.placements.find(item => item.actorId === 'ana');
  const ben = solved.placements.find(item => item.actorId === 'ben');
  assert.equal(ana.gazeTarget, 'ben');
  assert.equal(ana.facing, 'right');
  assert.equal(ana.flip, false);
  assert.equal(ben.gazeTarget, 'ana');
  assert.equal(ben.facing, 'left');
  assert.equal(ben.flip, true);

  const spread = spreadCastPlacements(['ana', 'ben', 'cy']);
  assert.equal(spread.length, 3);
  assert.ok(spread.every(item => item.facing === 'left' || item.facing === 'right'));
  assert.ok(spread.every(item => item.gazeTarget));
  const coherent = applyGazeFacingCoherence([
    { actorId: 'ana', x: 300, y: 600, addressing: 'ben' },
    { actorId: 'ben', x: 900, y: 600, addressing: 'ana' },
  ]);
  assert.equal(coherent[0].facing, 'right');
  assert.equal(coherent[1].facing, 'left');
});

test('cartoon-exaggeration style allowance keeps intentional oversized staging', () => {
  const mug = { id: 'gag-mug', kind: 'cup', label: 'mug', ownerId: 'mira', held: true, x: 62, y: -150, scale: 0.95 };
  const realistic = baseScene({
    artStyle: 'realistic',
    placements: [{ actorId: 'mira', x: 500, y: 600, scale: 1, addressing: 'audience' }],
    props: [{ ...mug }],
  });
  const cartoon = baseScene({
    artStyle: 'cartoon',
    cartoonExaggeration: true,
    placements: [{ actorId: 'mira', x: 500, y: 600, scale: 1, addressing: 'audience' }],
    props: [{ ...mug }],
  });
  const realisticReport = validateSpatialPlausibility(realistic);
  const cartoonReport = validateSpatialPlausibility(cartoon);
  assert.ok(realisticReport.findings.some(item => item.evidence?.propId === 'gag-mug' && item.severity === 'error'));
  assert.equal(cartoonReport.findings.some(item => item.evidence?.propId === 'gag-mug' && item.severity === 'error'), false);
  const solvedCartoon = solveSceneBlocking(cartoon);
  assert.ok(solvedCartoon.props[0].scale >= 0.9, 'cartoon solver preserved exaggerated mug scale');
});

test('runBlockingRepairLoop repairs an oversized floating mug', async () => {
  const scene = baseScene({
    placements: [{ actorId: 'mira', x: 520, y: 610, scale: 0.95, addressing: 'audience' }],
    props: [{ id: 'float-mug', kind: 'cup', label: 'mug', ownerId: 'mira', x: 980, y: 240, scale: 2.4 }],
  });
  const seen = [];
  const result = await runBlockingRepairLoop(scene, {
    renderComposite: (current) => {
      seen.push(current.props[0].scale);
      return { width: 1280, height: 720, props: current.props };
    },
    inspect: (composite, current) => ({
      findings: current.props[0].scale > 0.6 || current.props[0].y > 0
        ? [{ id: 'vision.mug', propId: 'float-mug', actorId: 'mira', severity: 'error', message: 'mug is oversized and floating', op: { type: 'attach_to_hand', propId: 'float-mug', actorId: 'mira' } }]
        : [],
      operations: current.props[0].scale > 0.6
        ? [{ type: 'resize_prop', propId: 'float-mug' }, { type: 'attach_to_hand', propId: 'float-mug', actorId: 'mira' }]
        : [],
    }),
  });
  const mug = result.scene.props.find(prop => prop.id === 'float-mug');
  assert.ok(seen.length >= 1, 'rough composite render was not invoked');
  assert.ok(mug.scale <= 0.52, `repaired mug scale ${mug.scale}`);
  assert.equal(mug.ownerId, 'mira');
  assert.ok(Math.abs(mug.x) <= 80);
  assert.ok(mug.y < 0);
  assert.ok(result.score >= 70);
});

test('runBlockingRepairLoop respects locked placements', async () => {
  const scene = baseScene({
    placements: [
      { actorId: 'locked-hero', x: 180, y: 430, scale: 1.2, facing: 'left', flip: true, locked: true, addressing: 'free' },
      { actorId: 'free', x: 860, y: 610, scale: 0.9, addressing: 'locked-hero' },
    ],
    props: [{ id: 'locked-plate', kind: 'plate', x: 200, y: 300, scale: 0.4, locked: true, surfaceId: 'table-a' }],
  });
  const solved = solveSceneBlocking(scene);
  const lockedActor = solved.placements.find(item => item.actorId === 'locked-hero');
  const lockedPlate = solved.props.find(prop => prop.id === 'locked-plate');
  assert.equal(lockedActor.x, 180);
  assert.equal(lockedActor.y, 430);
  assert.equal(lockedActor.scale, 1.2);
  assert.equal(lockedPlate.x, 200);
  assert.equal(lockedPlate.y, 300);

  const result = await runBlockingRepairLoop(scene, {
    inspect: () => ({
      operations: [
        { type: 'separate_overlap', actorId: 'locked-hero', distance: 120 },
        { type: 'snap_to_surface', propId: 'locked-plate' },
        { type: 'adjust_facing', actorId: 'locked-hero', facing: 'right' },
      ],
    }),
  });
  const afterActor = result.scene.placements.find(item => item.actorId === 'locked-hero');
  const afterPlate = result.scene.props.find(prop => prop.id === 'locked-plate');
  assert.equal(afterActor.x, 180);
  assert.equal(afterActor.y, 430);
  assert.equal(afterActor.facing, 'left');
  assert.equal(afterPlate.x, 200);
  assert.equal(afterPlate.y, 300);
});

test('runBlockingRepairLoop rolls back if a proposed repair worsens the spatial score', async () => {
  const scene = solveSceneBlocking(baseScene({
    placements: [
      { actorId: 'ana', x: 360, y: 610, addressing: 'ben' },
      { actorId: 'ben', x: 880, y: 610, addressing: 'ana' },
    ],
  }));
  const before = validateSpatialPlausibility(scene);
  assert.equal(scene.placements[0].facing, 'right');
  const result = await runBlockingRepairLoop(scene, {
    maxPasses: 1,
    inspect: () => ({
      findings: [{ id: 'vision.gaze', actorId: 'ana', severity: 'warning', message: 'try flipping Ana' }],
      operations: [{ type: 'adjust_facing', actorId: 'ana', facing: 'left' }],
    }),
  });
  assert.equal(result.rolledBack, true);
  assert.equal(result.scene.placements.find(item => item.actorId === 'ana').facing, 'right');
  assert.ok(result.score >= before.score - 1e-6);
  assert.ok(result.passes.some(pass => pass.rolledBack));
});

test('camera safety reports ground-contact, doorway, and headroom findings', () => {
  const scene = baseScene({
    placements: [{ actorId: 'mira', x: 40, y: 200, scale: 1.3, entering: true, doorwayId: 'door-left' }],
  });
  const ground = checkGroundContact(scene.placements[0], scene);
  assert.equal(ground.ok, false);
  const head = checkActorHeadroom({ actorId: 'mira', x: 640, y: 560, scale: 1 }, { zoom: 1, y: 360 });
  assert.equal(typeof head.headroom, 'number');
  const safety = inspectBlockingSafety(scene, { zoom: 1, y: 360 });
  assert.equal(safety.ok, false);
  assert.ok(safety.findings.some(item => String(item.id).startsWith('safety.ground.') || String(item.id).startsWith('safety.doorway.')));
});
