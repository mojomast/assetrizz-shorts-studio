import test from 'node:test';
import assert from 'node:assert/strict';
import { episode } from '../lib/network.mjs';
import {
  directEpisode, previewDirection, applyDirection, formats, formatProfiles, formatsForKind,
  coveragePack, searchCoverageLibrary, shotTypes, unsupportedShotTypes,
} from '../lib/camera-director.mjs';
import { planCoverage, strategies } from '../lib/coverage.mjs';

function sample() {
  return episode({
    id: 'camera-test', title: 'Council hears the motion', kind: 'talk', cast: ['Ari', 'Bea', 'Cal'],
    stage: {
      version: 1,
      actors: [{ id: 'ari', name: 'Ari' }, { id: 'bea', name: 'Bea' }, { id: 'cal', name: 'Cal' }],
      scenes: [{
        id: 'main', name: 'Studio', location: 'studio', lighting: 'day',
        placements: [{ actorId: 'ari', x: 340, y: 590 }, { actorId: 'bea', x: 640, y: 590 }, { actorId: 'cal', x: 940, y: 590 }],
        props: [{ id: 'clip', kind: 'clipboard', x: 640, y: 470 }],
      }],
    },
    lines: [0, 1, 2, 1, 0, 2, 1, 0].map((speaker, i) => ({
      speaker, actorId: ['ari', 'bea', 'cal'][speaker], sceneId: 'main',
      text: `Line ${i + 1} of the hearing.`, duration: 3, shot: 'auto',
    })),
  });
}

test('every format produces a deterministic, valid, non-split-screen direction plan', () => {
  const ep = sample();
  for (const format of formats) {
    const first = directEpisode(ep, { format });
    const second = previewDirection(ep, { format });
    assert.deepEqual(first, second, `${format} must be deterministic`);
    assert.equal(first.plan.length, ep.lines.length);
    assert.equal(first.diagnostics.format, format);
    assert.equal(first.diagnostics.coverage.unsupported.includes('split-screen'), true);
    assert.equal(first.plan.some(entry => entry.shotType === 'split-screen'), false);
    assert.equal(first.episode.lines.some(line => line.shot === 'split-screen'), false);
    assert.equal(first.diagnostics.issues.length, 0, `${format}: ${first.diagnostics.issues.join('; ')}`);
    assert.equal(first.diagnostics.composition.safeAreaPassRate, 1);
    assert.ok(first.diagnostics.repetition.maxTemplateRun <= 3);
    assert.ok(first.diagnostics.repetition.uniqueTemplates >= 2);
    assert.doesNotThrow(() => episode(first.episode));
    assert.deepEqual(applyDirection(ep, { format }), first.episode);
  }
  assert.equal(formatProfiles.sitcom.kind, 'comedy');
  assert.equal(formatsForKind('news').includes('news'), true);
  assert.equal(shotTypes.includes('over-the-shoulder'), true);
  assert.deepEqual([...unsupportedShotTypes], ['split-screen']);
});

test('manual pins, overrides and legacy coverage strategies remain respected', () => {
  const ep = sample();
  ep.lines[1].focus = ['bea'];
  ep.lines[1].zoom = 2.4;
  ep.lines[1].shot = 'auto';
  const preserved = directEpisode(ep, { format: 'sitcom', preserve: true });
  assert.deepEqual(preserved.episode.lines[1].focus, ['bea']);
  assert.equal(preserved.episode.lines[1].zoom, 2.4);
  assert.equal(preserved.diagnostics.preservedLines, 1);
  const overridden = directEpisode(ep, { format: 'sitcom', overrides: { 2: { shot: 'wide' } } });
  assert.equal(overridden.episode.lines[2].shot, 'wide');
  assert.equal(overridden.diagnostics.overriddenLines, 1);
  for (const strategy of ['balanced', 'dialogue', 'ensemble', 'reaction']) {
    assert.equal(strategies.includes(strategy), true);
    const planned = planCoverage(ep, { strategy });
    assert.equal(planned.lines.length, ep.lines.length);
  }
  assert.equal(planCoverage(ep, { strategy: 'sitcom' }).lines.length, ep.lines.length);
  assert.throws(() => directEpisode(ep, { format: 'unknown' }), /Invalid coverage options/);
  assert.throws(() => directEpisode(ep, { format: 'sitcom', overrides: { 99: { shot: 'wide' } } }), /Invalid coverage options/);
});

test('coverage library pack is searchable and documents unsupported composites', () => {
  const pack = coveragePack();
  assert.equal(pack.templates, 19);
  assert.equal(pack.items.length, 19);
  assert.equal(pack.items.every(item => item.type === 'other' && item.data.kind === 'coverage-template'), true);
  assert.equal(pack.items.some(item => item.data.shotType === 'split-screen' && item.data.feasible === false), true);
  assert.ok(searchCoverageLibrary('reaction close').length > 0);
  assert.ok(searchCoverageLibrary('', { shotType: 'insert' }).length > 0);
});
