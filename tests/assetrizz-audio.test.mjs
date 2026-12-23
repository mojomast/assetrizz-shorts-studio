import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  detectAudioCapabilities, planEpisodeAudio, renderEpisodeAudioTrack, resolveAudioControls,
  extractSfxCues, resolveGenre, buildScoreSong,
} from '../lib/assetrizz-audio.mjs';
import { renderMp4 } from '../server/render.mjs';

const station = { id: 'local', name: 'Local', number: 8, logo: 'L', accent: '#44aaff' };

function dinerEpisode() {
  return {
    id: 'diner-audio',
    title: 'Last Call at the Gilded Spoon',
    kind: 'comedy',
    cast: ['Mae', 'Gus'],
    studio: { version: 1, genreTag: 'SITCOM', brief: 'A diner comedy with a dropped plate and a late critic.' },
    stage: {
      version: 1,
      actors: [{ id: 'mae', name: 'Mae' }, { id: 'gus', name: 'Gus' }],
      scenes: [{ id: 'diner', name: 'Dining room', location: 'restaurant', placements: [], props: [{ id: 'mug', kind: 'mug' }] }],
    },
    lines: [
      { speaker: 0, actorId: 'mae', sceneId: 'diner', text: 'The critic just walked in.', action: 'Mae walks in through the door.', duration: 1.2 },
      { speaker: 1, actorId: 'gus', sceneId: 'diner', text: 'I dropped a plate.', action: 'Gus drops a plate; a mug clinks.', duration: 1.2 },
    ],
    audioControls: { sfxEnabled: true, musicEnabled: true, voiceEnabled: false, genre: 'sitcom' },
  };
}

function genreEpisode(kind, title, genre) {
  return {
    id: `ep-${genre}`,
    title,
    kind,
    cast: ['Ari', 'Sam'],
    studio: { version: 1, genreTag: genre, brief: title },
    lines: [{ speaker: 0, text: 'Hold the open.', duration: 2, action: 'A door opens.' }],
    audioControls: { genre, voiceEnabled: false },
  };
}

test('capability detection reports tools without enabling voice', () => {
  const caps = detectAudioCapabilities();
  assert.equal(typeof caps.sfxAvailable, 'boolean');
  assert.equal(typeof caps.musicAvailable, 'boolean');
  assert.equal(typeof caps.fluidsynthAvailable, 'boolean');
  assert.equal(typeof caps.ffmpegAvailable, 'boolean');
  assert.equal(caps.voiceEnabled, false);
  if (caps.fluidsynthAvailable) assert.ok(caps.soundfontPath === null || typeof caps.soundfontPath === 'string');
});

test('audio controls keep voiceEnabled false and default volumes', () => {
  const caps = detectAudioCapabilities();
  const off = resolveAudioControls({}, {}, caps);
  assert.equal(off.voiceEnabled, false);
  assert.equal(off.musicVolume, 0.35);
  assert.equal(off.sfxVolume, 0.75);
  const forced = resolveAudioControls({ sfxEnabled: true, musicEnabled: true, voiceEnabled: false }, {}, caps);
  assert.equal(forced.sfxEnabled, true);
  assert.equal(forced.musicEnabled, true);
  assert.equal(forced.voiceEnabled, false);
});

test('creative controls keep SFX and music flags with voice off', async () => {
  const { normalizeCreativeControls } = await import('../lib/creative-controls.mjs');
  const defaults = normalizeCreativeControls({});
  assert.equal(defaults.voiceEnabled, false);
  assert.equal(defaults.sfxEnabled, true);
  assert.equal(defaults.musicEnabled, true);
  const muted = normalizeCreativeControls({ sfxEnabled: false, musicEnabled: false, voiceEnabled: true });
  assert.equal(muted.sfxEnabled, false);
  assert.equal(muted.musicEnabled, false);
  assert.equal(muted.voiceEnabled, false);
});

test('genre score planning covers major genres with tail_seconds >= 4', () => {
  const genres = [
    ['comedy', 'Diner shift', 'sitcom'],
    ['talk', 'Family table', 'character_drama'],
    ['talk', 'The missing ledger', 'mystery'],
    ['talk', 'Moon freight', 'science_fiction'],
    ['news', 'Signal News at Seven', 'news_report'],
    ['documentary', 'Harbor notes', 'historical_documentary'],
    ['comedy', 'The silent pie chase', 'silent_visual_comedy'],
  ];
  for (const [kind, title, genre] of genres) {
    const episode = genreEpisode(kind, title, genre);
    const plan = planEpisodeAudio(episode, { genre, sfxEnabled: true, musicEnabled: true, voiceEnabled: false });
    assert.equal(plan.voiceEnabled, false);
    assert.equal(plan.genre, genre);
    assert.ok(plan.music.song.clock.tail_seconds >= 4, `${genre} tail`);
    assert.ok(plan.music.song.tracks.length >= 2, `${genre} tracks`);
    assert.equal(plan.music.song.mix.target_lufs, -18);
    const programs = plan.music.song.tracks.filter(t => !t.drums).map(t => t.program);
    assert.ok(programs.every(p => Number.isInteger(p) && p >= 0 && p <= 127));
    assert.ok(!programs.includes(80) && !programs.includes(81), 'no square/saw lead defaults');
    const song = buildScoreSong(episode, { genre, duration: 6 });
    assert.ok(song.clock.tail_seconds >= 4);
  }
  assert.equal(resolveGenre(dinerEpisode()), 'sitcom');
});

test('timed SFX cues extract from actions, props and entrances', () => {
  const cues = extractSfxCues(dinerEpisode());
  assert.ok(cues.length >= 2, cues.map(c => c.tag).join(','));
  assert.ok(cues.every(c => Number.isFinite(c.start) && c.start >= 0));
  assert.ok(cues.some(c => /door|footstep|whoosh/.test(c.tag)));
  assert.ok(cues.some(c => /clink|impact|steam/.test(c.tag)));
  const plan = planEpisodeAudio(dinerEpisode(), { sfxEnabled: true, musicEnabled: true });
  assert.equal(plan.sfx.cues.length, cues.length);
  assert.equal(plan.controls.voiceEnabled, false);
});

test('graceful fallback when skills and FluidSynth are forced unavailable', async () => {
  const episode = dinerEpisode();
  const caps = {
    sfxAvailable: false,
    musicAvailable: false,
    fluidsynthAvailable: false,
    soundfontPath: null,
    ffmpegAvailable: detectAudioCapabilities().ffmpegAvailable,
    voiceEnabled: false,
  };
  const plan = planEpisodeAudio(episode, { capabilities: caps, sfxEnabled: true, musicEnabled: true, voiceEnabled: false });
  assert.equal(plan.voiceEnabled, false);
  const dir = mkdtempSync(join(tmpdir(), 'audio-fallback-'));
  const previousCache = process.env.RIZZTV_AUDIO_CACHE;
  process.env.RIZZTV_AUDIO_CACHE = join(dir, 'isolated-cache');
  try {
    const rendered = await renderEpisodeAudioTrack(episode, plan, dir, { duration: plan.durationSec });
    assert.equal(plan.controls.voiceEnabled, false);
    if (!caps.ffmpegAvailable) {
      assert.equal(rendered.wav, null);
    } else {
      // SFX can still fall back to the procedural library; music stays off without FluidSynth.
      assert.equal(rendered.provenance.musicUsed, false);
      if (rendered.wav) {
        assert.ok(rendered.wav.length > 44);
        assert.equal(rendered.provenance.voiceEnabled, false);
      }
    }
  } finally {
    if (previousCache === undefined) delete process.env.RIZZTV_AUDIO_CACHE;
    else process.env.RIZZTV_AUDIO_CACHE = previousCache;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('renderEpisodeAudioTrack writes a non-silent stereo mix when tools exist', async () => {
  const caps = detectAudioCapabilities();
  const episode = dinerEpisode();
  const plan = planEpisodeAudio(episode, { sfxEnabled: true, musicEnabled: true, voiceEnabled: false, capabilities: caps });
  const dir = mkdtempSync(join(tmpdir(), 'audio-mix-'));
  try {
    const rendered = await renderEpisodeAudioTrack(episode, plan, dir, { duration: plan.durationSec });
    assert.equal(plan.voiceEnabled, false);
    if (caps.ffmpegAvailable && (caps.sfxAvailable || caps.fluidsynthAvailable)) {
      assert.ok(rendered.wav, rendered.provenance?.error || 'expected mix wav');
      assert.equal(rendered.mixPath.endsWith('episode-mix.wav'), true);
      const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels', '-of', 'json', rendered.mixPath], { encoding: 'utf8' });
      const stream = JSON.parse(probe.stdout).streams[0];
      assert.equal(Number(stream.sample_rate), 48000);
      assert.equal(Number(stream.channels), 2);
      const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', rendered.mixPath, '-f', 's16le', '-ac', '2', '-ar', '48000', '-']);
      assert.equal(pcm.status, 0, String(pcm.stderr));
      let peak = 0;
      for (let i = 0; i + 1 < pcm.stdout.length; i += 2) peak = Math.max(peak, Math.abs(pcm.stdout.readInt16LE(i)) / 32768);
      assert.ok(peak > 0.01, `mix too quiet: ${peak}`);
      if (caps.musicAvailable && caps.fluidsynthAvailable && caps.soundfontPath) {
        assert.equal(rendered.provenance.musicUsed, true);
        assert.ok(rendered.provenance.soundfont);
      }
    } else {
      assert.equal(rendered.provenance.voiceEnabled, false);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('MP4 render muxes AssetRizz audio and keeps voice disabled', async () => {
  let canvas = true;
  try { await import('@napi-rs/canvas'); } catch { canvas = false; }
  const ffmpeg = spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8' }).stdout?.includes('libx264');
  const caps = detectAudioCapabilities();
  const dir = mkdtempSync(join(tmpdir(), 'audio-mp4-'));
  try {
    if (!canvas || !ffmpeg) {
      const plan = planEpisodeAudio(dinerEpisode(), { sfxEnabled: true, musicEnabled: false });
      assert.equal(plan.voiceEnabled, false);
      return;
    }
    const output = join(dir, 'episode.mp4');
    let manifest;
    await renderMp4(dinerEpisode(), station, output, undefined, {
      fps: 12, sfxEnabled: true, musicEnabled: caps.fluidsynthAvailable && Boolean(caps.soundfontPath), voiceEnabled: false,
    }, undefined, m => { manifest = m; });
    assert.equal(manifest.audio, 'aac');
    assert.equal(manifest.audioStream.sampleRate, 48000);
    assert.equal(manifest.audioStream.channels, 2);
    assert.equal(manifest.sound.voice, 'disabled');
    assert.ok(manifest.audioProvenance);
    assert.equal(manifest.audioProvenance.voiceEnabled, false);
    const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', output, '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', '48000', '-']);
    assert.equal(pcm.status, 0, String(pcm.stderr));
    let peak = 0;
    for (let i = 0; i + 1 < pcm.stdout.length; i += 2) peak = Math.max(peak, Math.abs(pcm.stdout.readInt16LE(i)) / 32768);
    assert.ok(peak > 0.01, `MP4 audio too quiet: ${peak}`);
    const silent = join(dir, 'silent.mp4');
    let silentManifest;
    await renderMp4(dinerEpisode(), station, silent, undefined, {
      fps: 12, sfxEnabled: false, musicEnabled: false, voiceEnabled: false,
    }, undefined, m => { silentManifest = m; });
    assert.equal(silentManifest.audio, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
