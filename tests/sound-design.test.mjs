import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mixEpisode, mixEpisodeWav, applyCueRecipe, cueRecipeList, catalog, searchCatalog, getRecipe,
  deriveSoundCues, soundLimits,
} from '../lib/sound-mix.mjs';
import { normalizeSoundCues, resolveSoundCues, duckEnvelope, soundKeyIntervals } from '../lib/sound-cues.mjs';
import { renderRecipeWav, renderRecipe, SOUND_SAMPLE_RATE } from '../lib/sound-library.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const episode = (extra = {}) => ({
  id: 'sound-test', title: 'Sound test', kind: 'comedy', cast: ['A', 'B'],
  lines: [
    { speaker: 0, text: 'Hello there, welcome to the diner.', duration: 4 },
    { speaker: 1, text: 'Thanks, it smells great in here.', duration: 4 },
    { speaker: 0, text: 'Let us get to work.', duration: 4 },
  ],
  ...extra,
});

test('procedural sound catalog and cue recipes are populated and searchable', () => {
  const all = catalog();
  assert.ok(all.length >= 100, `expected a substantial catalog, got ${all.length}`);
  assert.equal(new Set(all.map(recipe => recipe.id)).size, all.length);
  assert.ok(searchCatalog({ q: 'footstep' }).length > 0);
  assert.ok(searchCatalog({ category: 'music' }).length > 0);
  assert.equal(cueRecipeList().length, 8);
  assert.ok(getRecipe('amb_kitchen_room'));
  assert.equal(SOUND_SAMPLE_RATE, 48000);
});

test('cue packs apply cleanly and mix to deterministic 48 kHz stereo WAV within ceiling', () => {
  const withCues = applyCueRecipe('sitcom_kitchen_scene', episode(), { duration: 12 });
  assert.equal(withCues.soundCues.length, 10);
  assert.equal(resolveSoundCues(withCues).cues.length, 10);
  const mix = mixEpisode(withCues, { targetLufs: -16, ceilingDb: -1 });
  assert.equal(mix.duration, 12);
  assert.equal(mix.sampleRate, 48000);
  assert.equal(mix.channels, 2);
  assert.equal(mix.voice, 'disabled');
  assert.ok(mix.peak <= Math.pow(10, -1 / 20) + 1e-6, `peak ${mix.peak} exceeds ceiling`);
  assert.ok(mix.peakDb <= -0.99);
  assert.ok(Number.isFinite(mix.lufs));
  assert.equal(mix.cues, 10);
  assert.equal(mix.wav.length, 44 + mix.frames * 4);
  const view = new DataView(mix.wav.buffer, mix.wav.byteOffset, mix.wav.byteLength);
  assert.equal(String.fromCharCode(...mix.wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...mix.wav.slice(8, 12)), 'WAVE');
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getUint16(34, true), 16);
  const again = mixEpisode(withCues, { targetLufs: -16, ceilingDb: -1 });
  assert.equal(sha(mix.wav), sha(again.wav));
  assert.equal(sha(mixEpisodeWav(withCues)), sha(mixEpisodeWav(withCues)));
  assert.ok(mix.buses.sfx.cues >= 1 && mix.buses.ambience.cues >= 1 && mix.buses.music.cues >= 1);
});

test('ducking lowers music under speech and can be disabled', () => {
  const ep = episode({ soundCues: [{ recipe: 'music_warm_pad', at: 0, duration: 8, loop: true, bus: 'music', gain: -6 }] });
  const ducked = mixEpisode(ep, { duck: true, targetLufs: -20 });
  const flat = mixEpisode(ep, { duck: false, targetLufs: -20 });
  assert.ok(ducked.buses.music.energy < flat.buses.music.energy * 0.85,
    `expected ducked energy ${ducked.buses.music.energy} < flat ${flat.buses.music.energy}`);
  const intervals = soundKeyIntervals(ep);
  assert.ok(intervals.length >= 1);
  const curve = duckEnvelope(intervals, 8, { depthDb: -8 });
  assert.ok(Math.min(...curve.gain) < 0.5);
});

test('distinct recipes produce distinct deterministic audio and invalid cues are rejected', () => {
  const a = renderRecipeWav('footstep_tile', { weight: 0.9 }, { seed: 11 });
  const b = renderRecipeWav('footstep_tile', { weight: 0.9 }, { seed: 11 });
  const c = renderRecipeWav('plate_clink', {}, { seed: 11 });
  assert.equal(sha(a.wav), sha(b.wav));
  assert.notEqual(sha(a.wav), sha(c.wav));
  const rendered = renderRecipe('footstep_tile', { weight: 0.9 }, { seed: 11 });
  assert.equal(rendered.channels, 2);
  assert.ok(rendered.peak <= 1);
  assert.throws(() => normalizeSoundCues([{ recipe: 'not_a_recipe', at: 0 }]), /unknown recipe/i);
  assert.throws(() => normalizeSoundCues([{ recipe: 'footstep_tile', at: 0, gain: 99 }]), /gain/);
  assert.throws(() => normalizeSoundCues([{ recipe: 'footstep_tile', at: 0, fadeIn: 2, fadeOut: 2 }]), /fade/i);
  assert.throws(() => normalizeSoundCues(Array.from({ length: soundLimits.cues + 1 }, () => ({ recipe: 'footstep_tile', at: 0 }))), /200|limit|exceed/i);
  const derived = deriveSoundCues(episode());
  assert.ok(Array.isArray(derived) && derived.length > 0);
});
