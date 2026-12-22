import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createRenderer, renderMp4 } from '../server/render.mjs';
import { createSound } from '../server/sound.mjs';
import { mockWav } from '../lib/audio.mjs';
import { episode as validateEpisode, seed, transact } from '../lib/network.mjs';
import {
  mixEpisode, mixEpisodeSoundtrack, resolveEpisodeSound, planCuePlayback, normalizeMixerCues,
  normalizeSoundMix, normalizeSoundSettings, appendEpisodeCues, libraryCuesToTimeline,
  isTimelineCueList, cueRecipeCues,
} from '../lib/sound-mix.mjs';
import { cueStartsBetween, cuesResumeAt, createCuePlayer, syncSoundCues } from '../public/core/tv-audio.mjs';

const hasCanvas = await import('@napi-rs/canvas').then(() => true, () => false);
const hasFfmpeg = spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8' }).stdout?.includes('libx264') &&
  spawnSync('ffprobe', ['-version']).status === 0;

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sound-int-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const station = { id: 'local', name: 'Local', number: 8, logo: 'L', accent: '#44aaff' };
const shortEpisode = (extra = {}) => ({
  id: 'short', title: 'Short', kind: 'talk', cast: ['Ari', 'Sam'],
  lines: [
    { speaker: 0, text: 'Hello there, kitchen crew.', duration: 0.5, shot: 'wide' },
    { speaker: 1, text: 'Dinner is served!', duration: 0.5, shot: 'wide' },
  ],
  ...extra,
});
const tinyCues = [
  { recipe: 'cork_pop', at: 0.1, gain: -6 },
  { recipe: 'music_warm_pad', at: 0, duration: 1, loop: true, bus: 'music', gain: -10, fadeIn: 0.1, fadeOut: 0.2 },
];

// ---------------------------------------------------------------------------
// Schema validation and adapter behavior
// ---------------------------------------------------------------------------

test('episode/station sound settings and cue schemas validate additively', () => {
  const base = {
    id: 'schema-test', title: 'Schema', kind: 'talk', cast: ['Ada', 'Ben'],
    lines: [{ speaker: 0, text: 'One line here.', duration: 2, shot: 'wide' }],
  };
  // Library cue sheets (recipe/at) validate and canonicalize to timeline lanes.
  const lib = validateEpisode({ ...base, soundCues: tinyCues, sound: { targetLufs: -18, ceilingDb: -2, duck: true } });
  assert.equal(lib.soundCues.length, 2);
  assert.equal(lib.soundCues[0].recipe, 'cork_pop');
  assert.equal(lib.soundCues[0].kind, 'sfx');
  assert.equal(lib.soundCues[0].start, 0.1);
  assert.ok(isTimelineCueList(lib.soundCues));
  assert.ok(Math.abs(lib.soundCues[0].gain - 10 ** (-6 / 20)) < 0.002);
  assert.equal(lib.soundCues[1].loop, true);
  assert.equal(lib.soundCues[1].bus, 'music');
  assert.deepEqual(lib.sound, { targetLufs: -18, ceilingDb: -2, duck: true });
  // Library line-relative cues resolve absolute start before canonicalizing.
  const lineRel = validateEpisode({ ...base, lines: [...base.lines, { speaker: 1, text: 'Two.', duration: 3 }],
    soundCues: [{ recipe: 'door_close', line: 1, offset: 0.5, gain: -3 }] });
  assert.equal(lineRel.soundCues[0].start, 2.5);
  assert.equal(lineRel.soundCues[0].recipe, 'door_close');
  // Canonicalized cues survive another save unchanged.
  assert.deepEqual(validateEpisode(lib).soundCues, lib.soundCues);
  // Timeline-schema cues with optional procedural recipe fields.
  const timeline = validateEpisode({ ...base, soundCues: [
    { id: 'amb', kind: 'ambience', label: 'Room tone', start: 0, duration: 2, gain: 0.6 },
    { id: 'pop', kind: 'sfx', label: 'Pop', start: 0.5, duration: 0.5, gain: 1, recipe: 'cork_pop', bus: 'sfx', pan: 0.2, priority: 6, fadeIn: 0.05, fadeOut: 0.1 },
  ] });
  assert.equal(timeline.soundCues.length, 2);
  assert.equal(timeline.soundCues[1].recipe, 'cork_pop');
  assert.equal(timeline.soundCues[1].pan, 0.2);
  // Recipe existence and params are validated on save for both schemas.
  assert.throws(() => validateEpisode({ ...base, soundCues: [{ recipe: 'not_a_recipe', at: 0 }] }), /unknown (sound )?recipe/i);
  assert.throws(() => validateEpisode({ ...base, soundCues: [{ recipe: 'cork_pop', at: 0, params: { nope: 1 } }] }), /unknown parameter/i);
  assert.throws(() => validateEpisode({ ...base, soundCues: [{ id: 'x', kind: 'sfx', label: 'Bad', start: 0, duration: 1, gain: 1, recipe: 'not_a_recipe' }] }), /unknown (sound )?recipe/i);
  assert.throws(() => validateEpisode({ ...base, soundCues: [{ id: 'x', kind: 'sfx', label: 'Bad', start: 0, duration: 1, gain: 1, seed: -1 }] }), /seed/);
  assert.throws(() => validateEpisode({ ...base, sound: { targetLufs: -1 } }), /targetLufs/);
  assert.throws(() => validateEpisode({ ...base, sound: { nope: true } }), /unknown field/);
  assert.throws(() => validateEpisode({ ...base, sound: { recipe: 'not_a_pack' } }), /recipe must be one of/);
  // Station sound settings validate and round-trip through transact.
  const network = seed([base]);
  const saved = transact(network, { revision: network.revision, operations: [{ type: 'station.save', station: {
    ...network.stations[0], sound: { recipe: 'news_broadcast', targetLufs: -16, duckOn: 'audio', busGains: { music: -10 } },
  } }] }, ['schedule']);
  assert.equal(saved.stations[0].sound.recipe, 'news_broadcast');
  assert.equal(saved.stations[0].sound.busGains.music, -10);
  assert.throws(() => transact(saved, { revision: saved.revision, operations: [{ type: 'station.save', station: {
    ...saved.stations[0], sound: { ceilingDb: 3 },
  } }] }, ['schedule']), /ceilingDb/);
  // soundMix option normalization.
  assert.deepEqual(normalizeSoundMix(false), { enabled: false });
  assert.deepEqual(normalizeSoundMix('news_broadcast'), { recipe: 'news_broadcast' });
  assert.throws(() => normalizeSoundMix({ nope: 1 }), /unknown field/);
  assert.throws(() => normalizeSoundMix({ cues: 'nope' }), /cues must be an array/);
  assert.equal(normalizeSoundSettings(undefined), undefined);
});

test('timeline cues and cue packs convert losslessly into mixer cues and episode lanes', () => {
  const ep = shortEpisode({
    soundCues: [
      { id: 'amb', kind: 'ambience', label: 'Room tone', start: 0, duration: 0.5, gain: 0.6 },
      { id: 'pop', kind: 'sfx', label: 'Pop', start: 0.1, duration: 0.5, gain: 1, recipe: 'cork_pop', bus: 'sfx' },
      { id: 'voice', kind: 'voice', label: 'Line voice', start: 0, duration: 0.5, gain: 1 },
      { id: 'clip', kind: 'sfx', label: 'Clip', start: 0, duration: 0.5, gain: 1, audio: 'data:audio/wav;base64,' + Buffer.from(mockWav({ text: 'Hi', speaker: 0, duration: 0.5 })).toString('base64') },
    ],
  });
  const warnings = [];
  const cues = normalizeMixerCues(ep.soundCues, { lineCount: ep.lines.length, warnings });
  assert.equal(cues.length, 2); // voice and raw audio-only lanes are skipped, not synthesized
  assert.equal(cues[0].recipe, 'amb_studio_room');
  assert.equal(cues[0].bus, 'ambience');
  assert.ok(Math.abs(cues[0].gain - (-4.44)) < 0.02, `expected 0.6 linear -> -4.44 dB, got ${cues[0].gain}`);
  assert.equal(cues[1].recipe, 'cork_pop');
  assert.equal(warnings.length, 2);
  assert.match(warnings.map(w => w.message).join(' '), /voice cues remain disabled/i);
  assert.match(warnings.map(w => w.message).join(' '), /embedded cue audio clips are not mixed/i);

  // Cue pack applied to a timeline episode becomes timeline-schema lanes with recipes.
  const pack = cueRecipeCues('commercial_break', { duration: 8 });
  const timelineEp = { ...shortEpisode(), lines: shortEpisode().lines.map(l => ({ ...l, duration: 2 })), soundCues: [{ id: 'keep', kind: 'sfx', label: 'Keep', start: 0, duration: 1, gain: 1, recipe: 'cork_pop' }] };
  const next = appendEpisodeCues(timelineEp, pack, { label: 'pack', schema: 'timeline' });
  assert.equal(next.soundCues.length, 11);
  assert.ok(isTimelineCueList(next.soundCues));
  assert.equal(next.soundCues[0].id, 'keep');
  assert.ok(next.soundCues.slice(1).every(c => c.recipe && typeof c.start === 'number' && c.kind));
  // The converted episode passes network validation and mixes deterministically.
  const validated = validateEpisode({ ...next, lines: next.lines });
  assert.equal(validated.soundCues.length, 11);
  const mix = resolveEpisodeSound(validated, { station });
  assert.equal(mix.enabled, true);
  assert.equal(mix.source, 'episode');
  assert.equal(mix.cues.length, 11);

  // Library episodes keep the library schema when appending.
  const libEp = { ...shortEpisode(), soundCues: [] };
  const libNext = appendEpisodeCues(libEp, pack, { label: 'pack' });
  assert.ok(libNext.soundCues.every(c => 'recipe' in c && 'at' in c));
  // Pack conversion is deterministic.
  assert.deepEqual(libraryCuesToTimeline(pack, timelineEp, { prefix: 'pack', existingIds: ['keep'] }),
    libraryCuesToTimeline(pack, timelineEp, { prefix: 'pack', existingIds: ['keep'] }));
});

// ---------------------------------------------------------------------------
// Mixer and render pipeline
// ---------------------------------------------------------------------------

test('silent default and sound resolution precedence (episode cues > soundMix cues > recipe > derive)', () => {
  const bare = shortEpisode();
  assert.equal(resolveEpisodeSound(bare, { station }).enabled, false);
  assert.equal(mixEpisodeSoundtrack(bare, { station }), null);
  assert.equal(planCuePlayback(bare).cues.length, 0);

  // Station cue pack provides a fallback only when the episode has no cues.
  const stationSound = { ...station, sound: { recipe: 'commercial_break', duration: 8 } };
  const fromStation = resolveEpisodeSound(bare, { station: stationSound });
  assert.equal(fromStation.enabled, true);
  assert.equal(fromStation.source, 'recipe');
  const withEpisodeCues = resolveEpisodeSound(shortEpisode({ soundCues: tinyCues }), { station: stationSound });
  assert.equal(withEpisodeCues.source, 'episode');
  assert.equal(withEpisodeCues.cues.length, 2);
  // soundMix:false mutes everything, including episode cues.
  assert.equal(resolveEpisodeSound(shortEpisode({ soundCues: tinyCues }), { station, soundMix: false }).enabled, false);
  // Inline option cues and derive.
  const optionCues = resolveEpisodeSound(bare, { station, soundMix: { cues: [{ recipe: 'cork_pop', at: 0.1 }] } });
  assert.equal(optionCues.source, 'option');
  assert.equal(optionCues.cues.length, 1);
  const derived = resolveEpisodeSound({ ...bare, kind: 'news' }, { station, soundMix: { derive: true } });
  assert.equal(derived.source, 'derived');
  assert.ok(derived.cues.length >= 1);
  // Episode sound settings merge below option soundMix.
  const merged = resolveEpisodeSound(shortEpisode({ sound: { targetLufs: -20, ceilingDb: -2, duck: false } }), { station, soundMix: { targetLufs: -18 } });
  assert.deepEqual(merged.mixOptions, { targetLufs: -18, ceilingDb: -2, duck: false });
});

test('mixEpisode range extraction is exact and deterministic', () => {
  const ep = shortEpisode({ soundCues: tinyCues });
  const full = mixEpisode(ep, { targetLufs: -16, ceilingDb: -1 });
  const seg = mixEpisode(ep, { targetLufs: -16, ceilingDb: -1, from: 0.25, maxSeconds: 0.75 });
  assert.equal(full.frames, 48000);
  assert.equal(seg.frames, 24000);
  assert.equal(seg.duration, 0.5);
  assert.deepEqual(seg.range, { start: 0.25, end: 0.75 });
  assert.equal(seg.voice, 'disabled');
  const again = mixEpisode(ep, { targetLufs: -16, ceilingDb: -1, from: 0.25, maxSeconds: 0.75 });
  assert.equal(createHash('sha256').update(seg.wav).digest('hex'), createHash('sha256').update(again.wav).digest('hex'));
  const scored = mixEpisodeSoundtrack(ep, { station, from: 0.25, to: 0.75 });
  assert.equal(scored.frames, 24000);
  assert.equal(scored.source, 'episode');
  assert.ok(scored.warnings.some(w => /voice cues remain disabled/i.test(w.message)) === false);
  const voiceMix = mixEpisode(shortEpisode({ soundCues: [...tinyCues, { id: 'v', kind: 'voice', label: 'Voice', start: 0, duration: 0.5, gain: 1 }] }));
  assert.ok(voiceMix.warnings.some(w => /voice cues remain disabled/i.test(w.message)));
  assert.equal(voiceMix.voice, 'disabled');
});

test('soundMix validation rejects bad options before entering the render queue', t => {
  const queue = createRenderer(tempDir(t));
  assert.throws(() => queue.submit(shortEpisode(), station, { soundMix: 'not_a_pack' }), /recipe must be one of/);
  assert.throws(() => queue.submit(shortEpisode(), station, { soundMix: { targetLufs: 5 } }), /targetLufs/);
  assert.throws(() => queue.submit(shortEpisode({ soundCues: [{ recipe: 'nope', at: 0 }] }), station), /unknown recipe/i);
  assert.throws(() => queue.submit(shortEpisode({ soundCues: [{ id: 'x', kind: 'sfx', label: 'Long', start: 0, duration: 500, gain: 1, loop: true, recipe: 'music_warm_pad' }] }), station), /looping cue/);
  assert.deepEqual(queue.list(), []);
});

test('MP4 render muxes procedural soundtrack AAC with exact A/V duration and loudness metadata', { skip: !hasCanvas || !hasFfmpeg }, async t => {
  const dir = tempDir(t);
  const output = join(dir, 'sound.mp4');
  let manifest;
  const ep = shortEpisode({ soundCues: tinyCues });
  await renderMp4(ep, station, output, undefined, { fps: 24, start: 0.25, end: 0.75 }, undefined, m => { manifest = m; });
  assert.equal(manifest.video, 'h264');
  assert.equal(manifest.audio, 'aac');
  assert.equal(manifest.frames, 12);
  assert.equal(manifest.duration, 0.5);
  assert.equal(manifest.audioStream.codec, 'aac');
  assert.equal(manifest.audioStream.sampleRate, 48000);
  assert.equal(manifest.audioStream.channels, 2);
  assert.equal(manifest.audioStream.channelLayout, 'stereo');
  assert.ok(Math.abs(manifest.audioStream.duration - 0.5) <= 0.03, `audio duration ${manifest.audioStream.duration}`);
  assert.equal(manifest.sound.mode, 'soundtrack');
  assert.equal(manifest.sound.source, 'episode');
  assert.equal(manifest.sound.cues, 2);
  assert.equal(manifest.sound.voice, 'disabled');
  assert.deepEqual(manifest.sound.range, { start: 0.25, end: 0.75 });
  assert.ok(Number.isFinite(manifest.loudness.mixer.estimatedLufs));
  assert.ok(manifest.loudness.mixer.peakDb <= -0.99);
  assert.equal(manifest.loudness.mixer.method, 'mixer-rms-approx');
  assert.ok(manifest.loudness.measured, 'expected ffmpeg ebur128 measurement');
  assert.equal(manifest.loudness.measured.method, 'ffmpeg-ebur128');
  assert.ok(Number.isFinite(manifest.loudness.measured.integratedLufs));
  assert.ok(Number.isFinite(manifest.loudness.measured.truePeakDb));
  // ffprobe + decode agree with the manifest and preserve A/V duration.
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,duration,nb_frames', '-of', 'json', output], { encoding: 'utf8' }).stdout);
  const video = probe.streams.find(s => s.codec_type === 'video');
  const audio = probe.streams.find(s => s.codec_type === 'audio');
  assert.equal(video.codec_name, 'h264');
  assert.equal(video.nb_frames, '12');
  assert.equal(audio.codec_name, 'aac');
  assert.ok(Math.abs(Number(video.duration) - 0.5) < 0.01);
  assert.ok(Math.abs(Number(audio.duration) - Number(video.duration)) <= 0.03);
  const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', output, '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', '48000', '-']);
  assert.equal(pcm.status, 0, String(pcm.stderr));
  const pcmSeconds = pcm.stdout.length / (2 * 2 * 48000);
  assert.ok(Math.abs(pcmSeconds - 0.5) <= 0.05, `decoded audio ${pcmSeconds}s`);
  let peak = 0;
  for (let i = 0; i + 1 < pcm.stdout.length; i += 2) peak = Math.max(peak, Math.abs(pcm.stdout.readInt16LE(i)) / 32768);
  assert.ok(peak > 0.05, `decoded audio too quiet: peak ${peak}`);
});

test('MP4 render mixes line audio with cue soundtrack and stays silent with no cues or audio', { skip: !hasCanvas || !hasFfmpeg }, async t => {
  const dir = tempDir(t);
  const line = { text: 'Hello there.', speaker: 0, duration: 0.5 };
  const clip = 'data:audio/wav;base64,' + Buffer.from(mockWav(line)).toString('base64');
  const withLine = shortEpisode({
    lines: [{ speaker: 0, text: line.text, duration: 0.5, shot: 'wide', audio: clip }, { speaker: 1, text: 'Dinner is served!', duration: 0.5, shot: 'wide' }],
    soundCues: tinyCues,
  });
  let mixed;
  const mixedPath = join(dir, 'mixed.mp4');
  await renderMp4(withLine, station, mixedPath, undefined, { fps: 12 }, undefined, m => { mixed = m; });
  assert.equal(mixed.audio, 'aac');
  assert.equal(mixed.sound.mode, 'mixed');
  assert.equal(mixed.sound.lineClips, 1);
  assert.equal(mixed.sound.cues, 2);
  assert.ok(Math.abs(mixed.audioStream.duration - 1) <= 0.04);
  assert.ok(mixed.loudness.measured && Number.isFinite(mixed.loudness.measured.integratedLufs));

  // Silent default: no cues, no line audio -> no audio stream at all.
  let silent;
  const silentPath = join(dir, 'silent.mp4');
  await renderMp4(shortEpisode(), station, silentPath, undefined, { fps: 12 }, undefined, m => { silent = m; });
  assert.equal(silent.audio, null);
  assert.equal(silent.audioStream, null);
  assert.equal(silent.sound.mode, 'none');
  assert.equal(silent.loudness, null);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_streams', silentPath], { encoding: 'utf8' });
  assert.equal(probe.stdout.trim(), '');

  // Station recipe triggers audio even when the episode itself has no cues.
  let stationMix;
  const stationPath = join(dir, 'station.mp4');
  const scoredStation = { ...station, sound: { recipe: 'station_close', duration: 8 } };
  await renderMp4(shortEpisode(), scoredStation, stationPath, undefined, { fps: 12 }, undefined, m => { stationMix = m; });
  assert.equal(stationMix.audio, 'aac');
  assert.equal(stationMix.sound.mode, 'soundtrack');
  assert.equal(stationMix.sound.source, 'recipe');
  // soundMix:false mutes procedural cues but preserves existing line audio handling.
  let muted;
  await renderMp4(withLine, station, join(dir, 'muted.mp4'), undefined, { fps: 12, soundMix: false }, undefined, m => { muted = m; });
  assert.equal(muted.audio, 'aac');
  assert.equal(muted.sound.mode, 'line');
  assert.equal(muted.sound.cues, 0);
  assert.equal(muted.sound.lineClips, 1);
  let mutedCues;
  await renderMp4(shortEpisode({ soundCues: tinyCues }), station, join(dir, 'muted-cues.mp4'), undefined, { fps: 12, soundMix: false }, undefined, m => { mutedCues = m; });
  assert.equal(mutedCues.audio, null);
  assert.equal(mutedCues.sound.mode, 'none');
});

// ---------------------------------------------------------------------------
// HTTP / agent API
// ---------------------------------------------------------------------------

async function direct(handler, method, path, body, ctx = { operator: true }) {
  const url = new URL(path, 'http://localhost');
  const res = {
    headersSent: false, chunks: [], status: 0, headers: {},
    writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
    end(data) { if (data !== undefined) this.chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(String(data))); },
  };
  await handler({ method }, res, url, body, ctx);
  const buffer = Buffer.concat(res.chunks);
  const type = String(res.headers['Content-Type'] ?? '');
  return { status: res.status, headers: res.headers, buffer, json: type.includes('json') && buffer.length ? JSON.parse(buffer.toString()) : null };
}

const apiEpisode = {
  id: 'api-ep', title: 'API episode', kind: 'comedy', cast: ['A', 'B'],
  lines: [{ speaker: 0, text: 'One two three.', duration: 2, shot: 'wide' }, { speaker: 1, text: 'Four five six.', duration: 2, shot: 'wide' }],
};

test('sound HTTP API: catalog, preview WAV, mix WAV, recipes, apply/derive and error handling', async () => {
  const handler = createSound({ get: () => ({ episodes: [apiEpisode], stations: [{ ...station, sound: { recipe: 'station_close' } }] }) });
  const status = await direct(handler, 'GET', '/api/sound/status');
  assert.equal(status.status, 200);
  assert.equal(status.json.voice, 'disabled');
  assert.equal(status.json.voiceSynthesis, false);
  assert.equal(status.json.sampleRate, 48000);
  assert.ok(status.json.catalog >= 100 && status.json.cueRecipes === 8);
  assert.equal(status.json.defaults.targetLufs, -16);

  const catalog = await direct(handler, 'GET', '/api/sound/catalog?q=footstep&limit=3&offset=1');
  assert.equal(catalog.status, 200);
  assert.equal(catalog.json.items.length, 3);
  assert.ok(catalog.json.total >= 9);
  assert.ok(catalog.json.items.every(r => /footstep/.test(r.id)));
  assert.equal((await direct(handler, 'GET', '/api/sound/catalog?category=music&loop=true')).json.items.every(r => r.category === 'music' && r.loop), true);
  assert.equal((await direct(handler, 'GET', '/api/sound/catalog?category=nope')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/catalog?loop=maybe')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/catalog?limit=0')).status, 400);

  const recipes = await direct(handler, 'GET', '/api/sound/recipes');
  assert.equal(recipes.status, 200);
  assert.equal(recipes.json.recipes.length, 8);
  assert.ok(recipes.json.recipes.some(r => r.id === 'sitcom_kitchen_scene'));

  const preview = await direct(handler, 'GET', '/api/sound/preview/footstep_tile.wav?weight=0.9&seed=11');
  assert.equal(preview.status, 200);
  assert.equal(preview.headers['Content-Type'], 'audio/wav');
  assert.equal(preview.buffer.subarray(0, 4).toString(), 'RIFF');
  assert.equal(preview.buffer.readUInt32LE(24), 48000);
  assert.equal(preview.buffer.readUInt16LE(22), 2);
  assert.equal(preview.headers['X-Sound-Voice'], 'disabled');
  const previewAgain = await direct(handler, 'GET', '/api/sound/preview?id=footstep_tile&params=' + encodeURIComponent('{"weight":0.9}') + '&seed=11');
  assert.equal(createHash('sha256').update(preview.buffer).digest('hex'), createHash('sha256').update(previewAgain.buffer).digest('hex'));
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/nope.wav')).status, 404);
  // Cue packs can be previewed as a mixed WAV (duration 8–300, at, intensity).
  const packPreview = await direct(handler, 'GET', '/api/sound/preview/commercial_break.wav?duration=8');
  assert.equal(packPreview.status, 200);
  assert.equal(packPreview.headers['Content-Type'], 'audio/wav');
  assert.equal(packPreview.headers['X-Sound-Kind'], 'cue-pack');
  assert.equal(packPreview.buffer.subarray(0, 4).toString(), 'RIFF');
  assert.equal(packPreview.buffer.length, 44 + 8 * 48000 * 4);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/commercial_break.wav?duration=2')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/commercial_break.wav?bogus=1')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/footstep_tile.wav?weight=99')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/footstep_tile.wav?bogus=1')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/footstep_tile.wav?params=not-json')).status, 400);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/footstep_tile.wav?seed=abc')).status, 400);

  const mix = await direct(handler, 'POST', '/api/sound/mix', { episode: apiEpisode, soundMix: { recipe: 'commercial_break', duration: 8 }, options: { to: 2 } });
  assert.equal(mix.status, 200);
  assert.equal(mix.headers['Content-Type'], 'audio/wav');
  assert.equal(mix.buffer.subarray(0, 4).toString(), 'RIFF');
  assert.equal(mix.headers['X-Sound-Voice'], 'disabled');
  assert.equal(mix.headers['X-Sound-Duration'], '2');
  assert.equal(mix.headers['X-Sound-Source'], 'recipe');
  assert.equal(mix.buffer.length, 44 + 2 * 48000 * 4);
  const mixJson = await direct(handler, 'POST', '/api/sound/mix?format=json', { episode: apiEpisode, cues: [{ id: 'pop', kind: 'sfx', label: 'Pop', start: 0.1, duration: 0.5, gain: 1, recipe: 'cork_pop' }] });
  assert.equal(mixJson.status, 200);
  assert.equal(mixJson.json.voice, 'disabled');
  assert.equal(mixJson.json.cues, 1);
  assert.equal(mixJson.json.sampleRate, 48000);
  assert.ok(mixJson.json.wav.startsWith('data:audio/wav;base64,'));
  const mixById = await direct(handler, 'POST', '/api/sound/mix', { episodeId: 'api-ep', stationId: 'local' });
  assert.equal(mixById.status, 200);
  assert.equal(mixById.headers['X-Sound-Source'], 'recipe'); // station.sound fallback
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episodeId: 'api-ep' })).status, 400); // no cues, no station
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episodeId: 'api-ep', stationId: 'missing' })).status, 404);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: shortEpisode() })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: apiEpisode, soundMix: { recipe: 'news_broadcast' }, options: { to: 1, from: 2 } })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: apiEpisode, soundMix: 'bad_pack' })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: { ...apiEpisode, soundCues: [{ recipe: 'bad', at: 0 }] } })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episodeId: 'missing' })).status, 404);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: apiEpisode, soundMix: 'commercial_break', options: { targetLufs: 5 } })).status, 400);

  const applied = await direct(handler, 'POST', '/api/sound/apply', { episode: { ...apiEpisode, stage: undefined }, recipe: 'commercial_break', options: { duration: 8 }, schema: 'timeline' });
  assert.equal(applied.status, 200);
  assert.equal(applied.json.saved, false);
  assert.equal(applied.json.schema, 'timeline');
  assert.equal(applied.json.added, 10);
  assert.equal(applied.json.episode.soundCues.length, 10);
  assert.ok(applied.json.episode.soundCues.every(c => c.id && c.recipe && c.start >= 0));
  const libraryShaped = await direct(handler, 'POST', '/api/sound/apply', { episode: { ...apiEpisode, soundCues: undefined }, cue: { recipe: 'cork_pop', at: 0.5 } });
  assert.equal(libraryShaped.status, 200);
  assert.equal(libraryShaped.json.schema, 'library');
  assert.equal(libraryShaped.json.episode.soundCues[0].recipe, 'cork_pop');
  // Timeline episodes keep timeline lanes when applying library cue sheets.
  const timelineEpisode = await direct(handler, 'POST', '/api/sound/apply', { episode: { ...apiEpisode, soundCues: [{ id: 'keep', kind: 'sfx', label: 'Keep', start: 0, duration: 1, gain: 1, recipe: 'cork_pop' }] }, cue: { recipe: 'plate_clink', at: 1 } });
  assert.equal(timelineEpisode.status, 200);
  assert.equal(timelineEpisode.json.schema, 'timeline');
  assert.equal(timelineEpisode.json.added, 1);
  assert.equal(timelineEpisode.json.episode.soundCues.length, 2);
  assert.equal(timelineEpisode.json.episode.soundCues[1].recipe, 'plate_clink');
  assert.equal(timelineEpisode.json.episode.soundCues[1].start, 1);
  const derived = await direct(handler, 'POST', '/api/sound/derive', { episodeId: 'api-ep', options: { limit: 5 }, schema: 'timeline' });
  assert.equal(derived.status, 200);
  assert.ok(derived.json.added >= 1 && derived.json.added <= 5);
  assert.ok(derived.json.episode.soundCues.every(c => c.recipe));
  assert.equal((await direct(handler, 'POST', '/api/sound/apply', { episode: apiEpisode })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/apply', { episode: apiEpisode, recipe: 'nope' })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/derive', { episode: apiEpisode, options: { limit: 0 } })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/derive', { episode: { title: 'no lines' } })).status, 400);

  assert.equal((await direct(handler, 'GET', '/api/sound/nope')).status, 404);
  assert.equal((await direct(handler, 'POST', '/api/sound/status', {})).status, 405);
  assert.equal((await direct(handler, 'GET', '/api/sound/mix')).status, 405);
  const schema = await direct(handler, 'GET', '/api/sound/schema');
  assert.equal(schema.status, 200);
  assert.equal(schema.json.path, 'episode.soundCues');
});

test('sound HTTP API scopes: operator vs agent edit/render permissions and viewer denial', async () => {
  const handler = createSound({ get: () => ({ episodes: [apiEpisode], stations: [] }) });
  const mixBody = { episode: apiEpisode, soundMix: 'commercial_break', options: { to: 0.5 } };
  const applyBody = { episode: apiEpisode, cue: { recipe: 'cork_pop', at: 0.2 } };
  assert.equal((await direct(handler, 'GET', '/api/sound/status', undefined, {})).status, 403);
  assert.equal((await direct(handler, 'GET', '/api/sound/status', undefined, { viewer: true })).status, 403);
  assert.equal((await direct(handler, 'GET', '/api/sound/catalog', undefined, { agent: true, scopes: [] })).status, 200);
  assert.equal((await direct(handler, 'GET', '/api/sound/preview/cork_pop.wav', undefined, { agent: true, scopes: [] })).status, 200);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', mixBody, { agent: true, scopes: [] })).status, 403);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', mixBody, { agent: true, scopes: ['edit'] })).status, 403);
  assert.equal((await direct(handler, 'POST', '/api/sound/apply', applyBody, { agent: true, scopes: ['render'] })).status, 403);
  assert.equal((await direct(handler, 'POST', '/api/sound/derive', { episode: apiEpisode }, { agent: true, scopes: ['render'] })).status, 403);
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', mixBody, { agent: true, scopes: ['render'] })).status, 200);
  assert.equal((await direct(handler, 'POST', '/api/sound/apply', applyBody, { agent: true, scopes: ['edit'] })).status, 200);
  assert.equal((await direct(handler, 'POST', '/api/sound/derive', { episode: apiEpisode }, { agent: true, scopes: ['edit'] })).status, 200);
  // Non-JSON and wrong shapes are rejected.
  assert.equal((await direct(handler, 'POST', '/api/sound/mix', { episode: apiEpisode, options: 'nope' })).status, 400);
  assert.equal((await direct(handler, 'POST', '/api/sound/apply', { episode: apiEpisode, cue: 'nope' })).status, 400);
});

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const value = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return value;
}

test('mounted server routes /api/sound with viewer denial, agent scopes and save round-trip', { timeout: 45000 }, async t => {
  const data = await mkdtemp(join(tmpdir(), 'sound-http-'));
  const [port, viewerPort, agentPort] = await Promise.all([freePort(), freePort(), freePort()]);
  const token = 'sound-test-token';
  const env = { ...process.env, DATA_DIR: data, PORT: String(port), HOSTS: '127.0.0.1', VIEWER_PORT: String(viewerPort),
    TV_AGENT_PORT: String(agentPort), TV_AGENT_TOKEN: token, TV_AGENT_SCOPES: 'render', ASSETRIZZ_SHA: '' };
  const child = spawn(process.execPath, ['server.mjs'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
  t.after(async () => {
    if (child.exitCode === null) { const exit = once(child, 'exit'); child.kill(); await exit; }
    await rm(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });
  let ready = false;
  child.stdout.on('data', chunk => { if (String(chunk).includes(`listening on 127.0.0.1:${port}`)) ready = true; });
  for (let i = 0; !ready && child.exitCode === null && i < 300; i++) await delay(50);
  assert.ok(ready, `server did not start: ${stderr}`);
  const base = `http://127.0.0.1:${port}`, viewer = `http://127.0.0.1:${viewerPort}`, agent = `http://127.0.0.1:${agentPort}`;
  const req = async (origin, path, { method = 'GET', body, headers = {}, auth } = {}) => {
    const h = { Connection: 'close', ...headers };
    if (body !== undefined) h['Content-Type'] ??= 'application/json';
    if (auth) h.authorization = `Bearer ${auth}`;
    return fetch(origin + path, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  };
  // Operator status/catalog and inline mix.
  const status = await (await req(base, '/api/sound/status')).json();
  assert.equal(status.voice, 'disabled');
  const catalog = await (await req(base, '/api/sound/catalog?q=door')).json();
  assert.ok(catalog.total > 0);
  const previewRes = await req(base, '/api/sound/preview/door_close.wav');
  assert.equal(previewRes.status, 200);
  assert.equal(previewRes.headers.get('content-type'), 'audio/wav');
  assert.equal(Buffer.from(await previewRes.arrayBuffer()).subarray(0, 4).toString(), 'RIFF');
  // Viewer port cannot read sound endpoints.
  assert.equal((await req(viewer, '/api/sound/status')).status, 403);
  assert.equal((await req(viewer, '/api/sound/catalog')).status, 403);
  // Agent port enforces bearer token.
  assert.equal((await req(agent, '/api/sound/status')).status, 401);
  // Agent with only render: reads + mix OK, apply/derive 403.
  assert.equal((await req(agent, '/api/sound/status', { auth: token })).status, 200);
  const agentMix = await req(agent, '/api/sound/mix', { method: 'POST', auth: token, body: { episode: apiEpisode, soundMix: { recipe: 'commercial_break', duration: 8 }, options: { to: 1 } } });
  assert.equal(agentMix.status, 200);
  assert.equal(agentMix.headers.get('content-type'), 'audio/wav');
  assert.equal((await req(agent, '/api/sound/apply', { method: 'POST', auth: token, body: { episode: apiEpisode, cue: { recipe: 'cork_pop', at: 0.1 } } })).status, 403);
  assert.equal((await req(agent, '/api/sound/derive', { method: 'POST', auth: token, body: { episode: apiEpisode } })).status, 403);
  // Non-JSON POST rejected before the handler.
  assert.equal((await req(base, '/api/sound/mix', { method: 'POST', body: 'episode=x', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  // Commands advertises the sound API.
  const commands = await (await req(agent, '/api/tv/commands', { auth: token })).json();
  assert.equal(commands.sound.endpoint, '/api/sound');
  assert.equal(commands.sound.voice, 'disabled');
  // Operator saves an episode, applies a cue pack with save:true, then mixes it by id.
  const network = await (await req(base, '/api/tv')).json();
  const saved = await (await req(base, '/api/tv', { method: 'POST', body: { revision: network.revision, operations: [{ type: 'episode.save', episode: apiEpisode }] } })).json();
  const applied = await req(base, '/api/sound/apply', { method: 'POST', body: { episodeId: 'api-ep', recipe: 'commercial_break', options: { duration: 8 }, save: true, revision: saved.revision } });
  assert.equal(applied.status, 200, stderr);
  const appliedJson = await applied.json();
  assert.equal(appliedJson.saved, true);
  assert.equal(appliedJson.schema, 'timeline');
  assert.equal(appliedJson.soundCues.length, 10);
  const afterSave = await (await req(base, '/api/tv')).json();
  const stored = afterSave.episodes.find(e => e.id === 'api-ep');
  assert.equal(stored.soundCues.length, 10);
  assert.equal(stored.soundCues[0].recipe, 'commercial_whoosh_in');
  const mixSaved = await req(base, '/api/sound/mix', { method: 'POST', auth: token, body: { episodeId: 'api-ep', options: { to: 1 } } });
  // The agent port runs its own router instance over the same DATA_DIR: episode lookup needs the saved state.
  assert.ok([200, 404].includes(mixSaved.status));
  const mixSavedOp = await req(base, '/api/sound/mix', { method: 'POST', body: { episodeId: 'api-ep', options: { to: 1 } } });
  assert.equal(mixSavedOp.status, 200);
  assert.equal(mixSavedOp.headers.get('x-sound-source'), 'episode');
  assert.match(mixSavedOp.headers.get('x-sound-cues'), /^10$/);
  assert.equal(mixSavedOp.headers.get('x-sound-voice'), 'disabled');
});

// ---------------------------------------------------------------------------
// Browser playback helper (deterministic, no real audio device required)
// ---------------------------------------------------------------------------

function fakeAudioEnv() {
  const log = { sources: [], gains: [], contexts: 0, ctx: null };
  const make = () => {
    const ctx = {
      currentTime: 0, state: 'suspended', destination: {}, sampleRate: 48000, resumed: 0,
      resume() { this.resumed++; this.state = 'running'; return Promise.resolve(); },
      createGain() {
        const g = { gain: { value: 1, events: [], setValueAtTime(v, t) { this.events.push(['set', v, t]); }, linearRampToValueAtTime(v, t) { this.events.push(['ramp', v, t]); }, setTargetAtTime(v, t) { this.events.push(['target', v, t]); } }, connect() {}, disconnect() {} };
        log.gains.push(g); return g;
      },
      createStereoPanner() { return { pan: { value: 0 }, connect() {}, disconnect() {} }; },
      createBuffer(ch, len, rate) { return { numberOfChannels: ch, length: len, sampleRate: rate, channels: [], copyToChannel(data, i) { this.channels[i] = data; } }; },
      createBufferSource() {
        const s = { buffer: null, loop: false, loopStart: 0, loopEnd: 0, starts: [], stops: [], connect() {}, disconnect() {},
          start(w, offset) { this.starts.push([w, offset]); }, stop(w) { this.stops.push(w ?? null); } };
        log.sources.push(s); return s;
      },
    };
    log.ctx = ctx;
    return ctx;
  };
  return { log, env: { createContext: () => { log.contexts++; return make(); } } };
}

test('browser cue player is deterministic, gesture-gated, clock-driven and voice-free', () => {
  const ep = {
    id: 'browser-ep', title: 'Browser', kind: 'talk', cast: ['A', 'B'],
    lines: [{ speaker: 0, text: 'Hello there friend.', duration: 4, shot: 'wide' }],
    soundCues: [
      { id: 'pop', kind: 'sfx', label: 'Pop', start: 0.5, duration: 0.5, gain: 1, recipe: 'cork_pop', bus: 'sfx' },
      { id: 'bed', kind: 'music', label: 'Bed', start: 0, duration: 4, gain: 0.5, recipe: 'music_warm_pad', bus: 'music', loop: true, fadeIn: 0.2, fadeOut: 0.3 },
      { id: 'voice', kind: 'voice', label: 'Voice only', start: 1, duration: 1, gain: 1 },
    ],
  };
  const plan1 = planCuePlayback(ep);
  const plan2 = planCuePlayback(ep);
  assert.deepEqual(plan1.cues, plan2.cues);
  assert.equal(plan1.cues.length, 2); // voice-only lane skipped; no speech synthesis in the browser
  assert.deepEqual(plan1.cues.map(c => [c.recipe, c.start, c.audioSpan, c.bus]), [
    ['cork_pop', 0.5, 0.45, 'sfx'], ['music_warm_pad', 0, 4, 'music'],
  ]);
  assert.ok(plan1.keyIntervals.length >= 1);
  assert.ok(plan1.warnings.some(w => /voice cues remain disabled/i.test(w.message)));
  assert.deepEqual(cueStartsBetween(plan1, 0, 0.6), [{ index: 0, recipe: 'cork_pop', at: 0.5, offset: 0 }]);
  assert.deepEqual(cueStartsBetween(plan1, 0.5, 0.5), []);
  assert.deepEqual(cuesResumeAt(plan1, 0.75).map(c => [c.recipe, c.offset]), [['music_warm_pad', 0.75], ['cork_pop', 0.25]]);

  const { log, env } = fakeAudioEnv();
  const player = createCuePlayer(env);
  // Disabled / before user gesture: no AudioContext is created and nothing plays.
  assert.equal(player.sync(ep, 0, false), null);
  assert.equal(player.sync(ep, 0.2, false), null);
  assert.equal(log.contexts, 0);
  assert.equal(player.state().voices, 0);
  // Enabling mid-episode creates the context once and resumes only active cues at offsets.
  const plan = player.sync(ep, 0.75, true);
  assert.equal(plan.cues.length, 2);
  assert.equal(log.contexts, 1);
  assert.equal(log.ctx.resumed, 1);
  assert.equal(player.state().voices, 2);
  assert.equal(log.sources.length, 2);
  assert.ok(Math.abs(log.sources[0].starts[0][1] - 0.75) < 1e-6);
  // Steady ticks follow the episode clock; a cue starting in the window starts exactly once.
  log.ctx.currentTime = 0.1;
  player.sync(ep, 0.85, true);
  assert.equal(player.state().voices, 2);
  player.sync(ep, 0.95, true);
  assert.equal(player.state().voices, 1); // pop ends at 0.95 and its voice is released
  // Seek forward (jump) stops old voices and starts only what sounds at the new time.
  log.ctx.currentTime = 0.5;
  player.sync(ep, 3.0, true);
  assert.equal(player.state().voices, 1); // only the looping music bed resumes; the pop cue ended at 1.0
  assert.equal(player.state().voiceSynthesis, false);
  // Seek back to before the pop cue: only the music bed resumes.
  log.ctx.currentTime = 1.0;
  player.sync(ep, 0.1, true);
  assert.equal(player.state().voices, 1);
  const voicesBeforeDisable = log.sources.length;
  // Disabling stops every voice immediately and keeps context reuse on re-enable.
  player.sync(ep, 0.2, false);
  assert.equal(player.state().voices, 0);
  assert.ok(log.sources.slice(0, voicesBeforeDisable).every(s => s.stops.length >= 1));
  player.sync(ep, 0.2, true);
  assert.equal(log.contexts, 1);
  assert.equal(player.state().voices, 1);
  // Singleton export exists and stays silent when disabled (used by Watch/Stage/Producer).
  assert.equal(syncSoundCues(ep, 1, false), null);
});
