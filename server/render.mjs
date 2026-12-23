import { createHash, randomUUID } from 'node:crypto';
import { episodeHash, renderSnapshotMatches } from '../lib/render-source.mjs';
import { genreTagFor } from '../lib/conversation-contract.mjs';
import { closeSync, openSync, readSync } from 'node:fs';
import { createReadStream } from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const presets = { '720p': [1280, 720], '1080p': [1920, 1080], vertical: [1080, 1920], square: [1080, 1080] };

export function sanitizeStationForFrame(station = {}) {
  const clean = value => {
    if (value == null) return '';
    const text = String(value).trim();
    return !text || text === 'undefined' || text === 'null' ? '' : text;
  };
  return {
    ...station,
    name: clean(station.name),
    logo: clean(station.logo),
    number: clean(station.number),
    accent: /^#[\da-f]{6}$/i.test(station.accent) ? station.accent : '#56efdb',
  };
}

function stripDebugPropLabels(props) {
  if (!Array.isArray(props)) return props;
  return props.map(prop => {
    if (!prop || typeof prop !== 'object') return prop;
    const next = { ...prop };
    delete next.label;
    delete next.debugLabel;
    delete next.nameLabel;
    return next;
  });
}

function raiseTabletopPropLayers(props) {
  if (!Array.isArray(props)) return props;
  const furnitureZ = Math.max(0, ...props
    .filter(prop => /\b(counter|table|desk|bench|chair)\b/i.test(`${prop?.kind || ''} ${prop?.label || ''} ${prop?.id || ''}`))
    .map(prop => Number(prop?.z ?? prop?.y) || 0));
  return props.map(prop => {
    if (!prop || typeof prop !== 'object') return prop;
    const tabletop = /\b(cup|mug|glass|plate|pie|bowl|phone|mic|lantern|tray)\b/i.test(`${prop.kind || ''} ${prop.label || ''} ${prop.id || ''}`) || prop.held || prop.ownerId;
    if (!tabletop) return prop;
    if (!furnitureZ) return prop;
    return { ...prop, z: Math.max(Number(prop.z) || 0, furnitureZ + 12) };
  });
}

export function sanitizeEpisodeForFrame(episode = {}) {
  const title = typeof episode.title === 'string' && episode.title.trim() && episode.title !== 'undefined' ? episode.title : 'Untitled episode';
  const scenes = Array.isArray(episode.stage?.scenes)
    ? episode.stage.scenes.map(scene => ({ ...scene, props: raiseTabletopPropLayers(stripDebugPropLabels(scene.props)) }))
    : null;
  const cues = Array.isArray(episode.cues)
    ? episode.cues.map(cue => cue?.type === 'lower-third'
      ? { ...cue, compact: true, y: 508, height: 36 }
      : cue)
    : episode.cues;
  return {
    ...episode,
    title,
    hidePropLabels: true,
    ...(scenes ? { stage: { ...episode.stage, scenes } } : {}),
    ...(Array.isArray(episode.cues) ? { cues } : {}),
  };
}
const maxAttempts = 3;

export function plan(episode, station, options = {}) {
  const lines = episode?.lines;
  if (!station || !Array.isArray(episode?.cast) || !Array.isArray(lines) || !lines.length ||
      !lines.every(l => Number.isFinite(l?.duration) && l.duration > 0)) {
    throw new Error('Expected station and episode with cast and positive line durations');
  }
  const seconds = lines.reduce((sum, line) => sum + line.duration, 0);
  if (seconds > 3600) throw new Error('Episode exceeds one hour');
  const { preset = '720p', fps = 24, start = 0, end = seconds } = options;
  if (typeof preset !== 'string' || !Object.hasOwn(presets, preset)) throw new Error('Unknown export preset');
  if (![12, 24, 25, 30].includes(fps)) throw new Error('Expected fps of 12, 24, 25 or 30');
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > seconds + 1e-9 || end - start < 1 / 48000) {
    throw new Error('Invalid export range: expected 0 <= start < end <= episode duration');
  }
  if (options.soundMix !== undefined) normalizeSoundMix(options.soundMix);
  if (options.sfxEnabled !== undefined && typeof options.sfxEnabled !== 'boolean') throw new Error('sfxEnabled must be true or false');
  if (options.musicEnabled !== undefined && typeof options.musicEnabled !== 'boolean') throw new Error('musicEnabled must be true or false');
  if (options.voiceEnabled === true) throw new Error('voiceEnabled stays false; speech synthesis is optional and disabled');
  const [width, height] = presets[preset];
  const frames = Math.ceil((end - start) * fps - 1e-9);
  return { preset, fps, start, end, width, height, frames, duration: frames / fps };
}

function timeline(episode) {
  let end = 0;
  return episode.lines.map(line => {
    const start = end;
    end += line.duration;
    return { line, start, end };
  });
}

function selected(episode, start, end) {
  return timeline(episode).filter(cue => cue.start < end && cue.end > start).map(cue => ({
    line: cue.line, start: Math.max(start, cue.start), end: Math.min(end, cue.end),
  }));
}

export function subtitles(episode, { start = 0, end = Infinity } = {}) {
  const timestamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
  return selected(episode, start, end).filter(cue=>!cue.line.silent).map((cue, i) => {
    const { line } = cue;
    const name = episode.cast?.[line.speaker];
    const text = `${name ? name + ': ' : ''}${line.text}`.replace(/\s+/g, ' ').trim();
    return `${i + 1}\n${timestamp(cue.start - start)} --> ${timestamp(cue.end - start)}\n${text}\n`;
  }).join('\n');
}

import { prepareRenderCast } from './rig-assets.mjs';
import {
  mixEpisodeSoundtrack, resolveEpisodeSound, normalizeSoundMix,
} from '../lib/sound-mix.mjs';
import { maybeRenderEpisodeAudio, resolveAudioControls } from '../lib/assetrizz-audio.mjs';
async function drawing(episode) {
  const { createCanvas, Path2D } = await import('@napi-rs/canvas');
  globalThis.Path2D ??= Path2D;
  await prepareRenderCast(episode);
  const { preloadEpisodeAssetsHeadless } = await import('../lib/assetrizz/preload.mjs');
  await preloadEpisodeAssetsHeadless(episode);
  const { drawFrame } = await import('../public/core/tv-frame.mjs');
  return { createCanvas, drawFrame };
}

async function surface(episode, station, { width, height, start, end }) {
  episode = sanitizeEpisodeForFrame(episode);
  station = sanitizeStationForFrame(station);
  const { createCanvas, drawFrame } = await drawing(episode);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (width > height) return { canvas, draw: t => drawFrame(ctx, episode, station, t) };

  // Keep the whole 16:9 composition, including disclosures and lower thirds.
  const stage = createCanvas(1280, 720);
  const scene = stage.getContext('2d');
  const h = Math.round(width * 9 / 16), y = (height - h) / 2;
  const accent = /^#[\da-f]{6}$/i.test(station.accent) ? station.accent : '#56efdb';
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, '#080f20');
  wash.addColorStop(0.5, accent);
  wash.addColorStop(1, '#080f20');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#080f20cb';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px sans-serif';
  const genreTag = (typeof episode.studio?.genreTag === 'string' && episode.studio.genreTag.trim())
    ? episode.studio.genreTag.trim().toUpperCase()
    : genreTagFor(episode.kind, `${episode.title || ''} ${episode.studio?.brief || ''}`);
  ctx.fillText(`${station.name}  /  ${genreTag}`, width / 2, y - 135, width - 120);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(episode.title, width / 2, y - 55, width - 120);
  ctx.fillStyle = accent;
  ctx.fillRect(0, y - 6, width, 6);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(episode.cast.join('   /   '), width / 2, y + h + 105, width - 120);
  return { canvas, draw(t) {
    drawFrame(scene, episode, station, t);
    ctx.drawImage(stage, 0, y, width, h);
    ctx.fillStyle = '#39425a';
    ctx.fillRect(0, y + h, width, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(0, y + h, width * (t - start) / (end - start), 8);
  } };
}

export async function frame(episode, station, t, options) {
  const spec = plan(episode, station, options);
  if (!Number.isFinite(t) || t < spec.start || t >= spec.end) throw new Error('Frame time outside export range');
  const view = await surface(episode, station, spec);
  view.draw(t);
  return view.canvas.encode('png');
}

export async function storyboard(episode, station, options) {
  const { start, end } = plan(episode, station, options);
  episode = sanitizeEpisodeForFrame(episode);
  station = sanitizeStationForFrame(station);
  const { createCanvas, drawFrame } = await drawing(episode);
  const shots = selected(episode, start, end);
  const columns = Math.ceil(Math.sqrt(shots.length));
  const sheet = createCanvas(columns * 320, Math.ceil(shots.length / columns) * 180);
  const ctx = sheet.getContext('2d');
  const tile = createCanvas(320, 180);
  const frame = tile.getContext('2d');
  for (const [i, { start, end }] of shots.entries()) {
    drawFrame(frame, episode, station, (start + end) / 2);
    ctx.drawImage(tile, i % columns * 320, Math.floor(i / columns) * 180);
    if (i % 8 === 7) await yieldTurn();
  }
  return sheet.encode('png');
}

function wav(audio) {
  const prefix = 'data:audio/wav;base64,';
  const limit = 1024 * 1024;
  if (typeof audio !== 'string' || !audio.startsWith(prefix) || audio.length > prefix.length + Math.ceil(limit / 3) * 4) {
    throw new Error('Expected WAV data URI up to 1 MiB');
  }
  const encoded = audio.slice(prefix.length);
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length > limit || bytes.toString('base64') !== encoded || bytes.toString('latin1', 0, 4) !== 'RIFF' ||
      bytes.toString('latin1', 8, 12) !== 'WAVE') throw new Error('Invalid WAV data');
  return bytes;
}

// Dialogue slots never overlap. Concatenate exact sample counts, including silent gaps.
// Optional procedural soundtrack WAV (already trimmed to the export range) and
// line audio are combined with amix so existing line-only renders stay identical.
function audioArgs(episode, dir, { start, end, duration }, soundtrack) {
  const slots = timeline(episode);
  const clips = slots.filter(({ line }) => line.audio);
  if (!clips.length && !soundtrack) return { args: ['-an'], info: { mode: 'none', lineClips: 0, cues: 0 } };
  const sample = seconds => Math.round(seconds * 48000);
  const args = [], filters = [];
  const expected = Math.round(duration * 48000);
  for (const [i, { line, start: clipStart, end: clipEnd }] of clips.entries()) {
    const path = join(dir, `${i}.wav`);
    writeFileSync(path, wav(line.audio));
    args.push('-f', 'wav', '-i', path);
    const length = sample(clipEnd) - sample(clipStart);
    const slot = sample(clips[i + 1]?.start ?? slots.at(-1).end) - sample(clipStart);
    filters.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=mono,atrim=end_sample=${length},asetpts=PTS-STARTPTS,apad=whole_len=${slot}[a${i}]`);
  }
  let dialogue = null;
  if (clips.length) {
    const inputs = clips.map((_, i) => `[a${i}]`).join('');
    dialogue = soundtrack ? 'dlg' : 'mix';
    filters.push(`${inputs}concat=n=${clips.length}:v=0:a=1,adelay=${sample(clips[0].start)}S,atrim=start_sample=${sample(start)}:end_sample=${sample(end)},asetpts=PTS-STARTPTS[${dialogue}]`);
  }
  let sndInput = null;
  if (soundtrack) {
    const path = join(dir, 'soundtrack.wav');
    writeFileSync(path, soundtrack.wav);
    args.push('-f', 'wav', '-i', path);
    sndInput = clips.length + 1;
    filters.push(`[${sndInput}:a]atrim=end_sample=${expected},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo[${dialogue ? 'snd' : 'mix'}]`);
  }
  if (soundtrack && dialogue) {
    filters.push(`[${dialogue}]aformat=sample_rates=48000:channel_layouts=stereo[dialogue]`);
    filters.push(`[snd][dialogue]amix=inputs=2:duration=first:normalize=0,atrim=end_sample=${expected},asetpts=PTS-STARTPTS[mix]`);
  }
  let info;
  if (soundtrack) {
    info = {
      mode: dialogue ? 'mixed' : 'soundtrack', lineClips: clips.length, cues: soundtrack.cues,
      source: soundtrack.source, voice: 'disabled', sampleRate: soundtrack.sampleRate, channels: soundtrack.channels,
      duration: soundtrack.duration, range: soundtrack.range, lufs: soundtrack.lufs, peakDb: soundtrack.peakDb,
      targetLufs: soundtrack.targetLufs, ceilingDb: soundtrack.ceilingDb, masterGain: soundtrack.masterGain,
      buses: soundtrack.buses, warnings: soundtrack.warnings,
      audioProvenance: soundtrack.audioProvenance ?? null,
    };
  } else info = { mode: 'line', lineClips: clips.length, cues: 0, voice: 'disabled' };
  return {
    args: [...args, '-filter_complex_threads', '1', '-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[mix]',
      '-c:a', 'aac', ...(soundtrack ? ['-b:a', '192k'] : [])],
    info,
  };
}

async function measureLoudness(file, signal) {
  try {
    const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn',
      '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], { signal, timeout: 60000, maxBuffer: 4 * 1024 * 1024 });
    const num = text => (text === undefined ? null : /^-inf$/i.test(text) ? -Infinity : Number(text));
    const integrated = stderr.match(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+|-inf)\s*LUFS/i);
    const peak = stderr.match(/True peak:\s*\n\s*Peak:\s*(-?[\d.]+|-inf)\s*dBFS/i);
    if (!integrated || !peak) return null;
    const i = num(integrated[1]), p = num(peak[1]);
    if (!Number.isFinite(i) && i !== -Infinity) return null;
    return { integratedLufs: Number.isFinite(i) ? i : null, truePeakDb: Number.isFinite(p) ? p : null, method: 'ffmpeg-ebur128' };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}

function soundtrackFromAssetRizz(rendered, spec) {
  const wav = rendered.wav;
  return {
    wav,
    sampleRate: 48000,
    channels: 2,
    duration: spec.duration,
    range: { start: spec.start, end: spec.start + spec.duration },
    cues: rendered.provenance?.sfxCount ?? 0,
    source: 'assetrizz-audio',
    voice: 'disabled',
    lufs: null,
    peakDb: null,
    targetLufs: -16,
    ceilingDb: -1.5,
    masterGain: 1,
    buses: { music: rendered.provenance?.musicUsed ? 1 : 0, sfx: rendered.provenance?.sfxCount ?? 0 },
    warnings: rendered.provenance?.fallback ? [{ message: 'AssetRizz audio used a fallback renderer.' }] : [],
    audioProvenance: rendered.provenance,
  };
}

export async function renderMp4(episode, station, output, signal, options, onProgress, onManifest) {
  const spec = plan(episode, station, options);
  const hasLines = episode.lines.some(l => l.audio);
  // Silent default: no soundtrack WAV unless cues/settings resolve to audible cues.
  let soundtrack = resolveEpisodeSound(episode, { station, soundMix: options?.soundMix }).enabled
    ? mixEpisodeSoundtrack(episode, { station, soundMix: options?.soundMix, from: spec.start, to: spec.start + spec.duration })
    : null;
  const controls = resolveAudioControls(options, episode);
  const voiceOnly = hasLines && options?.soundMix === false && !controls.sfxEnabled && !controls.musicEnabled;
  if (!voiceOnly && (controls.sfxEnabled || controls.musicEnabled)) {
    try {
      const rendered = await maybeRenderEpisodeAudio(episode, station, { ...options, ...controls, voiceEnabled: false }, spec);
      if (rendered?.wav) {
        const assetrizz = soundtrackFromAssetRizz(rendered, spec);
        soundtrack = soundtrack
          ? { ...soundtrack, wav: rendered.wav, source: 'assetrizz-audio+procedural', audioProvenance: rendered.provenance, cues: (soundtrack.cues || 0) + (rendered.provenance?.sfxCount || 0) }
          : assetrizz;
        if (soundtrack !== assetrizz) soundtrack.audioProvenance = rendered.provenance;
      }
    } catch {
      // Missing skills or FluidSynth must never crash an otherwise valid render.
    }
  }
  const dir = hasLines || soundtrack ? mkdtempSync(join(tmpdir(), 'tv-wav-')) : null;
  try {
    const result = await encode(episode, station, output, signal, spec, audioArgs(episode, dir, spec, soundtrack), onProgress);
    if (soundtrack?.audioProvenance) result.manifest.audioProvenance = soundtrack.audioProvenance;
    onManifest?.(result.manifest);
    onProgress?.(1);
    return result.target;
  } finally {
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
}

// The canvas owns its pixel buffer. Finish writing each frame before drawing the next.
async function encode(episode, station, output, signal, spec, audio, onProgress) {
  const { width, height, frames: count, fps, start } = spec;
  const { canvas, draw } = await surface(episode, station, spec);
  signal?.throwIfAborted();
  const target = resolve(output);
  mkdirSync(dirname(target), { recursive: true });
  const temp = `${target}.${randomUUID()}.part.mp4`;
  const child = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', `${width}x${height}`, '-framerate', String(fps), '-i', 'pipe:0', ...audio.args, '-c:v', 'libx264',
    '-threads', '2', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', temp],
    { signal, stdio: ['pipe', 'ignore', 'pipe'] });
  const deadline = setTimeout(() => child.kill('SIGKILL'), 7200000).unref();
  child.once('close', () => clearTimeout(deadline));
  let diagnostics = '', failure;
  child.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-1024); });
  child.on('error', err => { failure = err; });
  child.stdin.on('error', err => { failure ??= err; });
  const closed = new Promise(resolve => child.once('close', resolve));
  try {
    for (let i = 0; i < count; i++) {
      signal?.throwIfAborted();
      if (failure) throw failure;
      draw(start + i / fps);
      await new Promise((ok, fail) => child.stdin.write(canvas.data(), err => err ? fail(err) : ok()));
      onProgress?.((i + 1) / (count + 1));
    }
    child.stdin.end();
    if (await closed !== 0 || failure) throw failure || new Error('ffmpeg failed');
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries',
      'stream=codec_name,codec_type,width,height,nb_frames,avg_frame_rate,sample_rate,channels,channel_layout,duration,bit_rate:format=duration', '-of', 'json', temp], { signal, timeout: 30000 });
    const streams = JSON.parse(stdout).streams;
    const video = streams.find(s => s.codec_type === 'video');
    const sound = streams.find(s => s.codec_type === 'audio');
    const expectsAudio = audio.info.mode !== 'none';
    if (expectsAudio && sound?.codec_name !== 'aac') throw new Error('Missing AAC audio');
    if (!expectsAudio && sound) throw new Error('Unexpected audio stream');
    if (video?.codec_name !== 'h264' || video.width !== width || video.height !== height ||
        video.avg_frame_rate !== `${fps}/1` || Number(video.nb_frames) !== count) {
      throw new Error('Incomplete MP4');
    }
    const measured = sound ? await measureLoudness(temp, signal) : null;
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(temp, { signal })) hash.update(chunk);
    const audioStream = sound ? {
      codec: sound.codec_name, sampleRate: Number(sound.sample_rate), channels: Number(sound.channels),
      channelLayout: sound.channel_layout ?? null, duration: Number(sound.duration), bitRate: Number(sound.bit_rate),
    } : null;
    const mixer = audio.info.lufs !== undefined ? {
      estimatedLufs: audio.info.lufs, peakDb: audio.info.peakDb, targetLufs: audio.info.targetLufs,
      ceilingDb: audio.info.ceilingDb, method: 'mixer-rms-approx',
    } : null;
    const manifest = { episodeId: episode.id, stationId: station.id, ...spec, video: video.codec_name,
      audio: sound?.codec_name ?? null, audioStream, sound: audio.info,
      audioProvenance: audio.info?.audioProvenance ?? null,
      loudness: sound ? { mixer, measured } : null,
      size: lstatSync(temp).size, sha256: hash.digest('hex') };
    signal?.throwIfAborted();
    renameSync(temp, target);
    return { target, manifest };
  } catch (error) {
    child.kill('SIGKILL');
    await closed;
    rmSync(temp, { force: true });
    throw diagnostics ? new Error(diagnostics.trim()) : failure || error;
  }
}

export function createRenderer(dataDir) {
  const dir = resolve(dataDir, 'renders');
  mkdirSync(dir, { recursive: true });
  const jobs = new Map();
  const output = id => join(dir, `${id}.mp4`);
  // All file consumers are synchronous. Verify in bounded chunks on first use
  // and after replacement or mutation, not once per HLS segment or inventory poll.
  const checks = new Map();
  function stamp(path) {
    const stat = lstatSync(path, { bigint:true, throwIfNoEntry:false });
    return stat?.isFile() ? [stat.dev,stat.ino,stat.size,stat.mtimeNs,stat.ctimeNs].join(':') : null;
  }
  function verifiedFile(id) {
    const job = jobs.get(id);
    if (job?.status !== 'done' || !/^[a-f0-9]{64}$/.test(job.sha256) ||
        job.manifest?.sha256 !== job.sha256 || job.manifest.size !== job.size) return null;
    const path = output(id);
    try {
      const key = stamp(path);
      if (!key) return null;
      const cached = checks.get(id);
      if (cached?.key === key) return cached.valid ? path : null;
      const stat = lstatSync(path);
      if (stat.size !== job.size || stat.mtimeMs !== job.mtimeMs) return null;
      const hash = createHash('sha256');
      const buffer = Buffer.allocUnsafe(256 * 1024);
      const fd = openSync(path, 'r');
      try {
        for (let n; (n = readSync(fd, buffer)) > 0;) hash.update(buffer.subarray(0,n));
      } finally { closeSync(fd); }
      if (stamp(path) !== key) return null;
      const valid = hash.digest('hex') === job.sha256;
      checks.set(id,{key,valid});
      return valid ? path : null;
    } catch { return null; }
  }
  const summary = ({ episode, station, ...job }) => structuredClone(job);
  let active, timer;

  function save(job, patch) {
    const next = { ...job, ...patch, updatedAt: Date.now() };
    const path = join(dir, `${job.id}.json`);
    writeFileSync(`${path}.tmp`, JSON.stringify(next), { flush: true });
    renameSync(`${path}.tmp`, path);
    Object.assign(job, next);
    jobs.set(job.id, job);
  }

  for (const name of readdirSync(dir)) {
    if (/^[a-f0-9-]{36}\.mp4\.[a-f0-9-]{36}\.part\.mp4$/.test(name)) rmSync(join(dir, name));
    if (!/^[a-f0-9-]{36}\.json$/.test(name)) continue;
    const job = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    if (`${job.id}.json` !== name) continue;
    if (job.episode) {
      const hash = episodeHash(job.episode);
      if ((job.episodeHash && job.episodeHash !== hash) ||
          (job.manifest?.episodeHash && job.manifest.episodeHash !== hash)) {
        jobs.set(job.id, {...job, status:'failed', error:'Render source snapshot changed'});
        continue;
      }
      job.episodeHash = hash;
      job.cutId ??= null;
    }
    if (job.status === 'running') save(job, { status: job.attempts >= maxAttempts ? 'failed' : 'queued', error: 'Interrupted' });
    else jobs.set(job.id, job);
  }

  function schedule() {
    clearTimeout(timer);
    if (active) return;
    const next = [...jobs.values()].filter(j => j.status === 'queued').sort((a, b) => a.readyAt - b.readyAt)[0];
    if (next) timer = setTimeout(() => work(next).catch(err => console.error('Render queue:', err)), Math.max(0, next.readyAt - Date.now()));
  }

  async function work(job) {
    save(job, { status: 'running', attempts: job.attempts + 1, error: null, progress: 0 });
    active = new AbortController();
    try {
      let manifest;
      const path = await renderMp4(job.episode, job.station, output(job.id), active.signal, job.options,
        progress => { job.progress = progress; }, result => { manifest = result; });
      const { size, mtimeMs } = lstatSync(path);
      manifest = {...manifest, episodeHash: job.episodeHash, cutId: job.cutId};
      save(job, { status: 'done', size, mtimeMs, manifest, sha256: manifest.sha256, progress: 1 });
    } catch (err) {
      if (job.status !== 'cancelled') save(job, {
        status: job.attempts >= maxAttempts ? 'failed' : 'queued', error: err.message,
        readyAt: Date.now() + 1000 * 2 ** (job.attempts - 1),
      });
    } finally {
      active = null;
      schedule();
    }
  }

  schedule();
  return {
    frame,
    storyboard,
    subtitles,
    manifest(id) {
      return structuredClone(jobs.get(id)?.manifest ?? null);
    },
    submit(episode, station, options, cutId = null) {
      const { preset, fps, start, end, width, height, frames } = plan(episode, station, options);
      for (const line of episode.lines) if (line.audio) wav(line.audio);
      const soundMix = options?.soundMix === undefined ? undefined : normalizeSoundMix(options.soundMix);
      resolveEpisodeSound(episode, { station, soundMix });
      const audioKeys = ['sfxEnabled', 'musicEnabled', 'musicVolume', 'sfxVolume', 'musicMood', 'genre', 'audioDefaults', 'audioControls', 'voiceEnabled'];
      const audioOptions = {};
      for (const key of audioKeys) if (options?.[key] !== undefined) audioOptions[key] = options[key];
      const job = { id: randomUUID(), episodeId: episode.id, stationId: station.id, title: episode.title,
        episodeHash: episodeHash(episode), cutId,
        options: { preset, fps, start, end, ...(soundMix !== undefined ? { soundMix } : {}), ...audioOptions }, preset, fps, start, end, width, height, frames, progress: 0,
        status: 'queued', createdAt: Date.now(), readyAt: Date.now(), attempts: 0,
        episode: structuredClone(episode), station: structuredClone(station) };
      save(job);
      schedule();
      return summary(job);
    },
    list: () => [...jobs.values()].map(summary).sort((a, b) => b.createdAt - a.createdAt),
    cancel(id) {
      const job = jobs.get(id);
      if (!['queued', 'running'].includes(job?.status)) return false;
      const running = job.status === 'running';
      save(job, { status: 'cancelled' });
      if (running) active.abort();
      schedule();
      return true;
    },
    file: verifiedFile,
    matches(id, station, episode) {
      return renderSnapshotMatches(jobs.get(id), station, episode);
    },
  };
}
