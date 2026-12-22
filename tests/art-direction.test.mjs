import test from 'node:test';
import assert from 'node:assert/strict';
import { episode } from '../lib/network.mjs';
import {
  ART_DIRECTIONS, artDirectionIds, getArtDirection, resolveArtDirection, normalizeArtDirection,
  cueTheme, frameTheme, contrastRatio, ensureContrast, pickTextColor, auditGraphics, artDirectionPack,
  SAFE_AREAS,
} from '../lib/art-direction.mjs';

function sample(extra = {}) {
  return episode({
    id: 'art-test', title: 'Evening report', kind: 'news', cast: ['Ari'],
    stage: {
      version: 1, actors: [{ id: 'ari', name: 'Ari' }],
      scenes: [{ id: 'main', name: 'Studio', location: 'studio', lighting: 'day', placements: [{ actorId: 'ari', x: 640, y: 590 }], props: [] }],
    },
    lines: [{ speaker: 0, actorId: 'ari', sceneId: 'main', text: 'Good evening from the newsroom.', duration: 3 }],
    cues: [{ type: 'lower-third', start: 0, duration: 3, title: 'Good evening', detail: 'Council report' }],
    ...extra,
  });
}

test('art direction profiles normalize, resolve by precedence and reject unknown ids', () => {
  assert.equal(ART_DIRECTIONS.length, 12);
  assert.equal(artDirectionIds.includes('retro-1990s-tv'), true);
  assert.equal(normalizeArtDirection('noir'), 'noir');
  assert.equal(normalizeArtDirection('default'), 'default');
  assert.equal(normalizeArtDirection(undefined), undefined);
  assert.throws(() => normalizeArtDirection('unknown-look'), /Unknown art direction/);
  assert.equal(getArtDirection('default'), null);
  assert.equal(getArtDirection('noir').id, 'noir');
  assert.equal(resolveArtDirection('noir', { artDirection: 'cartoon' }, 'retro-1990s-tv').id, 'noir');
  assert.equal(resolveArtDirection(null, { artDirection: 'cartoon' }, 'retro-1990s-tv').id, 'cartoon');
  assert.equal(resolveArtDirection('unknown', 'default'), null);
  assert.equal(artDirectionPack().items.length, 12);
});

test('episode and station art direction are validated and preserved', () => {
  const ep = sample({ artDirection: 'retro-1990s-tv' });
  assert.equal(ep.artDirection, 'retro-1990s-tv');
  assert.throws(() => sample({ artDirection: 'not-a-look' }), /Unknown art direction/);
  assert.equal(sample().artDirection, undefined);
});

test('contrast helpers meet WCAG thresholds and cue themes stay legible', () => {
  assert.equal(Math.round(contrastRatio('#ffffff', '#000000')), 21);
  assert.equal(contrastRatio('#777777', '#ffffff') < 4.5, true);
  const fixed = ensureContrast('#777777', '#ffffff', 4.5);
  assert.equal(contrastRatio(fixed, '#ffffff') >= 4.5, true);
  assert.equal(contrastRatio(pickTextColor('#000000', '#111111', 4.5), '#000000') >= 4.5, true);
  for (const id of artDirectionIds) {
    const theme = cueTheme(id, { accent: '#56efdb' });
    assert.equal(theme.legacy, false);
    for (const [fg, bg] of [[theme.text, theme.panel], [theme.textAlt, theme.panel], [theme.onAccent, theme.accent], [theme.onBlock, theme.block]]) {
      assert.equal(contrastRatio(fg, bg) >= 4.5, true, `${id}: ${fg} on ${bg}`);
    }
    assert.ok(frameTheme(getArtDirection(id), { accent: '#56efdb' }).panel);
  }
  assert.equal(cueTheme(null).legacy, true);
  assert.notEqual(cueTheme('noir').panel, cueTheme('retro-1990s-tv').panel);
});

test('graphics audit reports safe areas, contrast checks and simultaneous collisions', () => {
  const ep = sample();
  const audit = auditGraphics(ep, { accent: '#56efdb' }, { artDirection: 'retro-1990s-tv' });
  assert.equal(audit.ok, true);
  assert.equal(audit.look, 'retro-1990s-tv');
  assert.equal(audit.checks.length, 1);
  assert.equal(audit.checks[0].safeArea, true);
  assert.equal(audit.checks[0].pairs.every(pair => pair.pass), true);
  assert.ok(SAFE_AREAS.graphics.width < SAFE_AREAS.action.width);
  const colliding = sample({ cues: [
    { type: 'lower-third', start: 0, duration: 3, title: 'One', detail: 'First' },
    { type: 'lower-third', start: 1, duration: 3, title: 'Two', detail: 'Second' },
  ] });
  const overlap = auditGraphics(colliding, { accent: '#56efdb' }, { artDirection: 'noir' });
  assert.equal(overlap.collisions.length, 1);
  assert.equal(overlap.collisions[0].reason, 'keyer preemption (last active wins)');
  assert.equal(overlap.collisions[0].preempted, 'lower-third');
});
