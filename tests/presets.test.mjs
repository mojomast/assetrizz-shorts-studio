import test from 'node:test';
import assert from 'node:assert/strict';
import { capturePreset, importPresets, normalizePresets, presetOperation } from '../lib/presets.mjs';
import { seed, transact } from '../lib/network.mjs';
import { sets } from '../lib/sets.mjs';

const source = {
  id: 'source', kind: 'talk', set: sets[0].id, title: 'Opening', cast: ['A', 'B'],
  lines: [
    { text: 'One', duration: 2, speaker: 0, shot: 'left', acting: { action: 'wave' }, camera: { motion: 'push' } },
    { text: 'Two', duration: 4, speaker: 1, shot: 'wide' },
  ],
  cues: [{ type: 'ticker', title: 'Coming up', start: 1, duration: 4 }],
};
const network = seed([source, { ...source, id: 'target', title: 'Another show', cast: ['M', 'N'], cues: [] }]);
const [program, target] = network.episodes;
const [station, other] = network.stations;
const recipe = (kind, first = 0, last = first) => ({
  version: 1, id: 'original', name: 'Intro', kind, data: capturePreset(kind, { program, station, first, last }),
});
function apply(item, first = 0, last = first) {
  const op = presetOperation(item, { program: target, station: other, first, last });
  return transact(network, { revision: network.revision, operations: [op] }, ['edit', 'schedule']);
}

test('all six recipes produce scoped TV transactions without mutating the selection', () => {
  const before = structuredClone(network);
  assert.deepEqual(apply(recipe('episode')).episodes[1], { ...program, id: target.id, editorial: { mode: 'fiction' } });
  const excerpt = apply(recipe('lines', 0, 1)).episodes[1];
  assert.deepEqual(excerpt.lines, [target.lines[0], ...program.lines, target.lines[1]]);
  assert.deepEqual(excerpt.cast, target.cast);
  const acted = apply(recipe('acting'), 0, 1).episodes[1];
  assert.deepEqual(acted.lines[1], { ...target.lines[1], acting: program.lines[0].acting });
  const directed = apply(recipe('camera', 1)).episodes[1];
  assert.equal(directed.lines[0].shot, 'wide');
  assert.equal(directed.lines[0].camera, undefined);
  assert.deepEqual(directed.lines[0].acting, target.lines[0].acting);
  assert.deepEqual(apply(recipe('graphics')).episodes[1], { ...target, cues: program.cues });
  assert.deepEqual(apply(recipe('branding')).stations[1], { ...other, logo: station.logo, accent: station.accent });
  assert.deepEqual(network, before);
});

test('imports remap IDs and keep variants standalone, favorites intact', () => {
  const base = recipe('acting');
  const child = { ...base, id: 'child', variantOf: base.id, favorite: true, data: { action: 'laugh' } };
  let n = 0;
  const result = importPresets({ format: 'tv-presets', version: 1, items: [child, base] }, [base], () => `copy${++n}`);
  assert.equal(result[1].variantOf, result[2].id);
  assert.notEqual(result[1].variantOf, base.id);
  assert.equal(result[1].favorite, true);
  assert.equal(normalizePresets([result[1]])[0].data.action, 'laugh');
  assert.deepEqual(normalizePresets(JSON.parse(JSON.stringify(result))), result);
});

test('recordings and approvals never travel; scheduled factual drafts stay blocked', () => {
  const item = recipe('episode');
  item.data.lines[0].audio = 'private';
  item.data.editorial = { mode: 'factual', claims: [{ reviewed: true, source: 'private' }] };
  assert.doesNotMatch(JSON.stringify(normalizePresets([item])), /private|reviewed/);
  assert.throws(() => apply(item), /unreviewed factual/);
  const op = presetOperation(recipe('lines'), { program: { ...target, editorial: item.data.editorial } });
  assert.deepEqual(op.episode.editorial, { mode: 'factual' });
});

test('rejects invalid versions, bounds, duplicates and malformed payloads before mutation', () => {
  const base = recipe('acting');
  assert.throws(() => normalizePresets([base, base]), /Duplicate/);
  assert.throws(() => normalizePresets(Array(101).fill(base)), /100/);
  for (const patch of [ { version: 2 }, { kind: 'script' }, { id: '../' }, { favorite: 1 }, { name: ' ' },
    { data: { intensity: 2 } }, { kind: 'branding', data: { accent: 'blue' } },
    { kind: 'camera', data: { camera: { keyframes: [] } } }, { kind: 'graphics', data: { cues: [] } },
    { kind: 'lines', data: { lines: [{ speaker: 3 }] } }, { kind: 'episode', data: {} } ]) {
    assert.throws(() => normalizePresets([{ ...base, ...patch }]));
  }
  assert.throws(() => recipe('lines', 1, 0), /range/);
  assert.throws(() => apply(base, 0, 3), /range/);
  assert.throws(() => presetOperation(recipe('lines'), { program: { lines: Array(500).fill(program.lines[0]) } }), /500/);
});
