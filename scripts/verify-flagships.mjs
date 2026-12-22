// Verify every rendered flagship MP4 against its manifest, episode, SRT and
// storyboard: sha256/size, ffprobe streams/duration/frame count, decoded
// non-blank frames at three timestamps, caption cue count and contact sheet.
// Usage: node scripts/verify-flagships.mjs [mediaDir] [report.json]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {dirname, join, resolve} from 'node:path';
const dir = resolve(process.argv[2] || 'data/flagships');
const reportPath = resolve(process.argv[3] || 'cache/flagship-media-verify.json');
const operations = JSON.parse(readFileSync(join(dir, 'operations.json'), 'utf8'));
const episodes = operations.filter(op => op.type === 'episode.save').map(op => op.episode);
async function sha256(file) { const hash = createHash('sha256'); for await (const chunk of createReadStream(file)) hash.update(chunk); return hash.digest('hex'); }
function decodedLuma(mp4, at) {
  const frame = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(at), '-i', mp4, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], {encoding: 'buffer', maxBuffer: 16 * 1024 * 1024});
  assert.equal(frame.status, 0, String(frame.stderr));
  assert.equal(frame.stdout.length, 1280 * 720 * 3, `decoded frame bytes at ${at}s`);
  let sum = 0, sum2 = 0, n = 0;
  for (let i = 0; i < frame.stdout.length; i += 97 * 3) {
    const v = 0.299 * frame.stdout[i] + 0.587 * frame.stdout[i + 1] + 0.114 * frame.stdout[i + 2];
    sum += v; sum2 += v * v; n++;
  }
  const mean = sum / n;
  return {mean, std: Math.sqrt(Math.max(0, sum2 / n - mean * mean))};
}
const report = {verifiedAt: new Date().toISOString(), dir, files: []};
for (const ep of episodes) {
  const mp4 = join(dir, `${ep.id}.mp4`), manifestFile = join(dir, `${ep.id}.manifest.json`);
  const srt = join(dir, `${ep.id}.srt`), board = join(dir, `${ep.id}.png`);
  assert.ok(existsSync(mp4), `missing ${mp4}`);
  assert.ok(existsSync(manifestFile), `missing ${manifestFile}`);
  assert.ok(existsSync(srt), `missing ${srt}`);
  assert.ok(existsSync(board), `missing storyboard ${board}`);
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  const stats = statSync(mp4);
  assert.equal(stats.size, manifest.size, ep.id + ' size');
  assert.equal(await sha256(mp4), manifest.sha256, ep.id + ' sha256');
  assert.equal(manifest.episodeId, ep.id);
  assert.equal(manifest.width, 1280);
  assert.equal(manifest.height, 720);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries',
    'stream=index,codec_type,codec_name,width,height,nb_frames,avg_frame_rate:format=duration', '-of', 'json', mp4], {encoding: 'utf8'});
  assert.equal(probe.status, 0, probe.stderr);
  const info = JSON.parse(probe.stdout);
  const videos = info.streams.filter(s => s.codec_type === 'video');
  const audio = info.streams.filter(s => s.codec_type === 'audio');
  assert.equal(videos.length, 1, ep.id + ' single video stream');
  const video = videos[0];
  assert.equal(video.codec_name, 'h264', ep.id + ' h264');
  assert.equal(video.width, 1280);
  assert.equal(video.height, 720);
  assert.equal(Number(video.nb_frames), manifest.frames, ep.id + ' frame count');
  assert.equal(video.avg_frame_rate, `${manifest.fps}/1`);
  assert.equal(audio.length, 0, ep.id + ' silent export has no audio stream');
  const duration = ep.lines.reduce((sum, l) => sum + l.duration, 0);
  const plannedFrames = Math.ceil(duration * manifest.fps - 1e-9);
  assert.equal(manifest.frames, plannedFrames, ep.id + ' planned frame count');
  assert.equal(Number(video.nb_frames), plannedFrames, ep.id + ' decoded frame count');
  assert.ok(Math.abs(plannedFrames / manifest.fps - manifest.duration) < 1e-9, ep.id + ' planned duration');
  const probedDuration = Number(info.format.duration);
  assert.ok(Math.abs(probedDuration - manifest.duration) < 0.01, `${ep.id} container duration ${probedDuration} vs ${manifest.duration}`);
  // Decode three representative frames (15%, 42%, 80%) and require non-blank picture.
  const at = Math.max(0, Math.min(duration - 0.1, duration * 0.42));
  const samples = [0.15, 0.42, 0.8].map(frac => {
    const t = Math.max(0, Math.min(duration - 0.1, duration * frac));
    return {at: t, ...decodedLuma(mp4, t)};
  });
  for (const sample of samples) assert.ok(sample.std > 8, `${ep.id} decoded frame at ${sample.at.toFixed(2)}s is not blank (std ${sample.std.toFixed(2)})`);
  const mid = samples[1];
  const srtText = readFileSync(srt, 'utf8');
  const spoken = ep.lines.filter(l => !l.silent).length;
  const srtCues = (srtText.match(/-->/g) ?? []).length;
  if (spoken > 0) {
    assert.ok(srtText.trim().length > 0, ep.id + ' subtitles');
    assert.equal(srtCues, spoken, ep.id + ' SRT cue per spoken line');
  }
  const boardBytes = statSync(board).size;
  assert.ok(boardBytes > 10000, `${ep.id} storyboard too small (${boardBytes} bytes)`);
  assert.equal(readFileSync(board).subarray(1, 4).toString('latin1'), 'PNG', ep.id + ' storyboard PNG signature');
  const entry = {
    episodeId: ep.id, title: ep.title, kind: ep.kind, artDirection: ep.artDirection ?? null,
    durationSeconds: Number(duration.toFixed(3)), containerDurationSeconds: Number(probedDuration.toFixed(3)),
    plannedFrames: manifest.frames, fps: manifest.fps, width: manifest.width, height: manifest.height,
    streams: info.streams.map(s => `${s.codec_type}:${s.codec_name}${s.width ? ` ${s.width}x${s.height}` : ''}`),
    sizeBytes: manifest.size, sha256: manifest.sha256,
    decodedFrameAtSeconds: Number(at.toFixed(3)), decodedLumaMean: Number(mid.mean.toFixed(1)),
    decodedLumaStd: Number(mid.std.toFixed(1)),
    decodedLumaStdMin: Number(Math.min(...samples.map(s => s.std)).toFixed(1)),
    subtitleBytes: Buffer.byteLength(srtText), srtCues, storyboardBytes: boardBytes, spokenLines: spoken, totalLines: ep.lines.length
  };
  report.files.push(entry);
  console.log(`verified ${ep.id} ${manifest.frames} frames ${manifest.width}x${manifest.height}@${manifest.fps} fps ${(manifest.size / 1048576).toFixed(1)}MB ${probedDuration.toFixed(2)}s srt=${srtCues} lumaStd=${mid.std.toFixed(1)} (min ${entry.decodedLumaStdMin})`);
}
mkdirSync(dirname(reportPath), {recursive: true});
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(`All ${report.files.length} flagship MP4s verified. Report: ${reportPath}`);
