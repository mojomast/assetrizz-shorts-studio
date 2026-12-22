import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { starterItems } from '../lib/starter.mjs';
import {
  creativeRecords, creativePack, validateCreativeRecord, compileInteraction, compileShowFormat,
  compileEnsemble, stationFromIdentity, coverageSampleEpisode, previewCoverageStrategy,
} from '../lib/creative-pack.mjs';
import { directingPresets, coveragePreset } from '../lib/coverage.mjs';
import { applyLibraryPack } from '../scripts/expand-library.mjs';
import { createLibrary } from '../server/library.mjs';

test('starter and creative packs add unique, valid, versioned records without replacing originals', () => {
  assert.equal(starterItems.length, 159);
  assert.equal(creativeRecords.length, 38);
  const all = [...starterItems, ...creativeRecords];
  const keys = all.map(item => `${item.id}@${item.version}`);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(new Set(all.map(item => item.id)).size, all.length);
  assert.equal(all.filter(item => item.provenance?.pack === 'library-expansion-2').length, 98);
  for (const item of all) {
    assert.equal(item.status, 'published');
    assert.ok(item.id && item.name && item.description && item.data);
  }
  for (const record of creativeRecords) {
    assert.equal(record.type, 'other');
    assert.ok(validateCreativeRecord(record.data));
    assert.ok(record.tags.includes('creative-record'));
  }
  const kinds = Object.fromEntries(Object.entries(creativePack).map(([key, list]) => [key, list.length]));
  assert.deepEqual(kinds, { interactions: 12, coverage: 8, showFormats: 12, ensembles: 2, stations: 4 });
});

test('interaction, show-format and ensemble records compile into valid episodes', () => {
  for (const record of creativePack.interactions) {
    const ep = compileInteraction(record.data);
    assert.ok(ep.id && ep.lines.length > 0 && ep.stage.actors.length >= 2);
    assert.ok(ep.lines.every(line => line.duration > 0));
  }
  for (const record of creativePack.showFormats) {
    const ep = compileShowFormat(record.data);
    assert.ok(ep.id && ep.lines.length > 0);
  }
  for (const record of creativePack.ensembles) {
    const ep = compileEnsemble(record.data);
    assert.ok(ep.cast.length >= 3);
  }
  for (const record of creativePack.stations) {
    const station = stationFromIdentity(record.data);
    assert.ok(station.id && station.name && station.logo && station.accent);
  }
});

test('coverage presets plan meaningfully different framing on the same sample', () => {
  const sample = coverageSampleEpisode();
  const plans = directingPresets.map(preset => previewCoverageStrategy(preset, sample));
  assert.equal(plans.length, 8);
  const signatures = plans.map(plan => JSON.stringify(plan.lines.map(line => [line.shot, line.focus, line.zoom])));
  assert.equal(new Set(signatures).size, 8);
  for (const preset of directingPresets) assert.equal(coveragePreset(preset.id).format, preset.format);
  assert.equal(coveragePreset('missing'), null);
});

test('library pack applies additively, previews without writes and is idempotent', () => {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'library-pack-'));
  try {
    const preview = applyLibraryPack(dir, { pack: 'all', preview: true, silent: true });
    assert.equal(preview.status, 'preview');
    assert.equal(preview.imported, 38);
    const first = applyLibraryPack(dir, { pack: 'all', silent: true });
    assert.equal(first.status, 'applied');
    assert.equal(first.imported, 38);
    assert.equal(first.after.total, 197);
    const second = applyLibraryPack(dir, { pack: 'creative', silent: true });
    assert.equal(second.status, 'already-installed');
    const read = createLibrary(dir);
    try { assert.equal(read(new URLSearchParams('status=published&limit=1')).total, 197); }
    finally { read.close(); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
