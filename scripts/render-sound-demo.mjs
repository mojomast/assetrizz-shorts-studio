// Render a representative episode with procedural sound cues to WAV + MP4 and
// verify audio stream, duration, loudness/peak and waveform levels.
// Usage: node scripts/render-sound-demo.mjs [--fps 24] [--preset 720p] [--duration 12]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { episode as validateEpisode } from '../lib/network.mjs';
import {
  applyCueRecipe, libraryCuesToTimeline, mixEpisodeSoundtrack, cueRecipeList,
} from '../lib/sound-mix.mjs';
import { renderMp4 } from '../server/render.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({ options: {
  duration: { type: 'string', default: '12' }, fps: { type: 'string', default: '24' },
  preset: { type: 'string', default: '720p' }, out: { type: 'string', default: 'cache/sound-demo' },
} });
const duration = Number(values.duration), fps = Number(values.fps);
if (!Number.isFinite(duration) || duration < 8 || duration > 30) throw new Error('duration must be 8–30 seconds');
const outDir = resolve(root, values.out);
mkdirSync(outDir, { recursive: true });

const station = {
  id: 'sound-demo', name: 'Sound Demo', number: '99', logo: 'SD', accent: '#56efdb', enabled: true,
  start: Date.now(), playlist: ['sound-demo-kitchen'],
  sound: { enabled: true, targetLufs: -16, ceilingDb: -1 },
};

// 12 s kitchen comedy scene: three lines, kitchen pack converted to the
// network/timeline soundCues schema so validation and rendering match production.
const perLine = duration / 3;
const base = {
  id: 'sound-demo-kitchen', title: 'Behind the Kitchen Door — Sound Demo', kind: 'comedy',
  cast: ['Marguerite', 'Theo', 'Nana'],
  lines: [
    { speaker: 0, text: 'The dishwasher is humming again, Theo.', duration: perLine, shot: 'wide' },
    { speaker: 1, text: 'Let it hum — dinner is almost ready!', duration: perLine, shot: 'auto' },
    { speaker: 2, text: 'Plates down, everyone. Soup is served.', duration: perLine, shot: 'wide' },
  ],
};
const scored = applyCueRecipe('sitcom_kitchen_scene', base, { duration });
const timelineCues = libraryCuesToTimeline(scored.soundCues, base, { prefix: 'demo' });
const episode = validateEpisode({ ...base, soundCues: timelineCues });
console.log(`Episode "${episode.title}" · ${episode.lines.length} lines · ${duration}s · ${episode.soundCues.length} timeline cues `
  + `from pack "sitcom_kitchen_scene" (${cueRecipeList().find(r => r.id === 'sitcom_kitchen_scene').title})`);

// 1. Soundtrack WAV (full-length stereo 48 kHz, loudness-normalized, ceiling-limited).
const mix = mixEpisodeSoundtrack(episode, { station, from: 0, to: duration });
if (!mix) throw new Error('Demo episode resolved to silence');
const wavPath = join(outDir, 'soundtrack.wav');
writeFileSync(wavPath, mix.wav);
console.log(`WAV  ${wavPath} · ${mix.wav.length} bytes · ${mix.duration}s · mixer LUFS(approx) ${mix.lufs} · peak ${mix.peakDb} dBFS · cues ${mix.cues} · voice ${mix.voice}`);

// 2. MP4 with the soundtrack muxed to AAC through the production renderer.
const mp4Path = join(outDir, 'episode.mp4');
let manifest;
let lastPercent = -1;
await renderMp4(episode, station, mp4Path, undefined, { fps, preset: values.preset }, progress => {
  const percent = Math.floor(progress * 100);
  if (percent !== lastPercent && percent % 20 === 0) { console.log(`render ${percent}%`); lastPercent = percent; }
}, result => { manifest = result; });
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`MP4  ${mp4Path} · ${manifest.size} bytes · video ${manifest.video} ${manifest.width}x${manifest.height}@${manifest.fps} · audio ${manifest.audio} · sha256 ${manifest.sha256}`);

// 3. Verify streams/duration with ffprobe.
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} failed (${r.status}): ${r.stderr || ''}`);
  return r;
}
const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries',
  'stream=index,codec_type,codec_name,width,height,avg_frame_rate,nb_frames,duration,sample_rate,channels,channel_layout,bit_rate:format=duration,size,bit_rate',
  '-of', 'json', mp4Path]).stdout);
const video = probe.streams.find(s => s.codec_type === 'video');
const audio = probe.streams.find(s => s.codec_type === 'audio');
const wavProbe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,sample_rate,channels,duration:format=duration,size', '-of', 'json', wavPath]).stdout);
const wavStream = wavProbe.streams[0];
if (!video || video.codec_name !== 'h264') throw new Error('Missing H.264 video stream');
if (!audio || audio.codec_name !== 'aac' || Number(audio.sample_rate) !== 48000 || Number(audio.channels) !== 2) throw new Error('Missing 48 kHz stereo AAC audio stream');
const videoDuration = Number(video.duration ?? probe.format.duration);
const audioDuration = Number(audio.duration);
if (Math.abs(videoDuration - duration) > 0.06) throw new Error(`Video duration ${videoDuration} differs from ${duration}`);
if (Math.abs(audioDuration - videoDuration) > 0.06) throw new Error(`Audio duration ${audioDuration} differs from video ${videoDuration}`);
if (Number(wavStream.sample_rate) !== 48000 || Number(wavStream.channels) !== 2 || wavStream.codec_name !== 'pcm_s16le') throw new Error('Unexpected WAV format');

// 4. Measure loudness and true peak on the final MP4 audio (EBU R128 + volumedetect).
const ebur = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4Path, '-vn', '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
if (ebur.status !== 0) throw new Error(`ebur128 measurement failed: ${ebur.stderr.slice(-400)}`);
const eburSummary = ebur.stderr.slice(ebur.stderr.lastIndexOf('Summary:'));
const grab = (re) => { const m = eburSummary.match(re); return m ? m[1] : null; };
const loudness = {
  integratedLufs: Number(grab(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+|-inf)\s*LUFS/i)),
  lra: Number(grab(/Loudness range:\s*\n\s*LRA:\s*(-?[\d.]+)\s*LU/i)),
  truePeakDb: Number(grab(/True peak:\s*\n\s*Peak:\s*(-?[\d.]+|-inf)\s*dBFS/i)),
  thresholdLufs: Number(grab(/Integrated loudness:\s*\n\s*I:[^\n]*\n\s*Threshold:\s*(-?[\d.]+)\s*LUFS/i)),
  method: 'ffmpeg-ebur128',
};
const vol = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', mp4Path, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
const vgrab = re => { const m = vol.stderr.match(re); return m ? Number(m[1]) : null; };
const volumeDetect = { meanVolumeDb: vgrab(/mean_volume:\s*(-?[\d.]+) dB/), maxVolumeDb: vgrab(/max_volume:\s*(-?[\d.]+) dB/) };
const eburWav = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wavPath, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
const wavSummary = eburWav.stderr.slice(eburWav.stderr.lastIndexOf('Summary:'));
const wgrab = re => { const m = wavSummary.match(re); return m ? Number(m[1]) : null; };
const wavLoudness = {
  integratedLufs: wgrab(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+|-inf)\s*LUFS/i),
  truePeakDb: wgrab(/True peak:\s*\n\s*Peak:\s*(-?[\d.]+|-inf)\s*dBFS/i),
};

// 5. Decode the final MP4 audio and inspect levels/waveform.
const pcmRun = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4Path, '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 256 * 1024 * 1024 });
if (pcmRun.status !== 0) throw new Error('PCM decode failed: ' + String(pcmRun.stderr));
const pcm = pcmRun.stdout;
const channels = 2, rate = 48000, frames = Math.floor(pcm.length / (2 * channels));
const perSecond = [];
for (let sec = 0; sec < Math.ceil(frames / rate); sec++) {
  const start = sec * rate, end = Math.min(frames, (sec + 1) * rate);
  let peak = 0, sum = 0, count = 0;
  for (let i = start; i < end; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const v = pcm.readInt16LE((i * channels + ch) * 2) / 32768;
      const a = Math.abs(v); if (a > peak) peak = a;
      sum += v * v; count++;
    }
  }
  const rms = count ? Math.sqrt(sum / count) : 0;
  perSecond.push({ second: sec, peakDb: Number((20 * Math.log10(Math.max(peak, 1e-9))).toFixed(2)), rmsDb: Number((20 * Math.log10(Math.max(rms, 1e-9))).toFixed(2)) });
}
const overall = perSecond.reduce((acc, s) => { acc.peakDb = Math.max(acc.peakDb, s.peakDb); acc.sum += s.rmsDb; acc.n++; return acc; }, { peakDb: -Infinity, sum: 0, n: 0 });
const levels = {
  decodedSeconds: Number((frames / rate).toFixed(3)), sampleRate: rate, channels,
  peakDb: overall.peakDb, averageSecondRmsDb: Number((overall.sum / Math.max(1, overall.n)).toFixed(2)), perSecond,
  silentSeconds: perSecond.filter(s => s.peakDb < -60).length,
};

// 6. Waveform image (optional @napi-rs/canvas; skipped if unavailable).
let waveformPath = null;
try {
  const { createCanvas } = await import('@napi-rs/canvas');
  const width = 1200, height = 260;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0e1117'; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#2c3442'; ctx.beginPath(); ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2); ctx.stroke();
  const columns = width * 2;
  ctx.fillStyle = '#56efdb';
  for (let x = 0; x < columns; x++) {
    const start = Math.floor(x * frames / columns), end = Math.max(start + 1, Math.floor((x + 1) * frames / columns));
    let min = 0, max = 0;
    for (let i = start; i < end && i < frames; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const v = pcm.readInt16LE((i * channels + ch) * 2) / 32768;
        if (v < min) min = v; if (v > max) max = v;
      }
    }
    ctx.fillRect(x / 2, (1 - max) * height / 2, 0.6, Math.max(1, (max - min) * height / 2));
  }
  ctx.fillStyle = '#ffca54'; ctx.font = '12px monospace';
  for (let s = 0; s <= Math.ceil(duration); s++) {
    const x = s / duration * width;
    ctx.fillRect(x, height - 16, 1, 16);
    ctx.fillText(`${s}s`, Math.min(width - 24, x + 3), height - 4);
  }
  waveformPath = join(outDir, 'waveform.png');
  writeFileSync(waveformPath, await canvas.encode('png'));
} catch (err) { console.log('waveform image skipped:', err.message); }

const verify = {
  episodeId: episode.id, duration, wav: { path: wavPath, bytes: statSync(wavPath).size, duration: Number(wavStream.duration ?? wavProbe.format.duration), loudness: wavLoudness,
    mixer: { lufs: mix.lufs, peakDb: mix.peakDb, targetLufs: mix.targetLufs, ceilingDb: mix.ceilingDb, cues: mix.cues, buses: mix.buses, voice: mix.voice } },
  mp4: { path: mp4Path, bytes: statSync(mp4Path).size, sha256: createHash('sha256').update(readFileSync(mp4Path)).digest('hex'), formatDuration: Number(probe.format.duration),
    video: { codec: video.codec_name, width: video.width, height: video.height, fps: video.avg_frame_rate, frames: Number(video.nb_frames), duration: videoDuration },
    audio: { codec: audio.codec_name, sampleRate: Number(audio.sample_rate), channels: Number(audio.channels), channelLayout: audio.channel_layout, duration: audioDuration, bitRate: Number(audio.bit_rate) } },
  loudness, volumeDetect, levels, waveform: waveformPath, manifest,
  checks: {
    mp4AudioAac: audio.codec_name === 'aac', mp4Audio48kStereo: Number(audio.sample_rate) === 48000 && Number(audio.channels) === 2,
    durationsMatch: Math.abs(videoDuration - duration) <= 0.06 && Math.abs(audioDuration - videoDuration) <= 0.06,
    mixerCeilingRespected: mix.peakDb <= mix.ceilingDb + 0.01, audible: levels.peakDb > -30 && levels.averageSecondRmsDb > -45,
    voiceDisabled: mix.voice === 'disabled' && manifest.sound?.voice === 'disabled',
  },
};
writeFileSync(join(outDir, 'report.json'), JSON.stringify(verify, null, 2) + '\n');

console.log(`ffprobe mp4: video ${video.codec_name} ${video.width}x${video.height} ${video.avg_frame_rate} ${video.nb_frames} frames ${videoDuration}s · audio ${audio.codec_name} ${audio.sample_rate} Hz ${audio.channels}ch ${audioDuration}s ${audio.bit_rate} bps`);
console.log(`ffprobe wav: ${wavStream.codec_name} ${wavStream.sample_rate} Hz ${wavStream.channels}ch ${wavStream.duration}s (${statSync(wavPath).size} bytes)`);
console.log(`EBU R128 (MP4 AAC audio): integrated ${loudness.integratedLufs} LUFS · LRA ${loudness.lra} LU · true peak ${loudness.truePeakDb} dBFS · threshold ${loudness.thresholdLufs} LUFS`);
console.log(`EBU R128 (source WAV): integrated ${wavLoudness.integratedLufs} LUFS · true peak ${wavLoudness.truePeakDb} dBFS`);
console.log(`volumedetect (MP4): mean ${volumeDetect.meanVolumeDb} dB · max ${volumeDetect.maxVolumeDb} dB`);
console.log(`decoded MP4 audio: ${levels.decodedSeconds}s · peak ${levels.peakDb} dBFS · avg per-second RMS ${levels.averageSecondRmsDb} dB · silent seconds ${levels.silentSeconds}`);
console.log('per-second (peak/rms dBFS): ' + perSecond.map(s => `${s.second}:${s.peakDb}/${s.rmsDb}`).join('  '));
console.log('checks: ' + Object.entries(verify.checks).map(([k, v]) => `${k}=${v}`).join(' '));
const failed = Object.entries(verify.checks).filter(([, ok]) => !ok).map(([k]) => k);
if (failed.length) { console.error('FAILED checks: ' + failed.join(', ')); process.exitCode = 1; }
else console.log(`report: ${join(outDir, 'report.json')}${waveformPath ? ` · waveform: ${waveformPath}` : ''}`);
