import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { createRenderer, subtitles } from '../server/render.mjs';
import { mockWav } from '../lib/audio.mjs';

const station = { id: 'local', name: 'Local', number: 8, logo: 'L', accent: '#44aaff' };
const episode = { id: 'a', title: 'Test', kind: 'talk', cast: ['Ari', 'Sam'],
  lines: [{ speaker: 0, text: 'Hello!', duration: 0.25, shot: 'wide' }] };

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'render-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('SRT cues share rounded boundaries, identify speakers and preserve Unicode', () => {
  const lines = [{ speaker: 0, duration: 59.9999, text: 'Hello!' }, { speaker: 1, duration: 0.125, text: '¡Hola!\n\nAri' }];
  assert.equal(subtitles({ ...episode, lines }), '1\n00:00:00,000 --> 00:01:00,000\nAri: Hello!\n\n2\n00:01:00,000 --> 00:01:00,125\nSam: ¡Hola! Ari\n');
});

test('range selection clips and rebases cues; invalid export options never enter queue', async t => {
  const queue = createRenderer(temp(t));
  const lines = [episode.lines[0], { ...episode.lines[0], speaker: 1 }];
  assert.equal(subtitles({ ...episode, lines }, { start: 0.2, end: 0.4 }),
    '1\n00:00:00,000 --> 00:00:00,050\nAri: Hello!\n\n2\n00:00:00,050 --> 00:00:00,200\nSam: Hello!\n');
  for (const options of [{ preset: '4k' }, { fps: 60 }, { start: -1 }, { end: 0.3 }, { start: 0.2, end: 0.1 }]) {
    assert.throws(() => queue.submit(episode, station, options));
  }
  await assert.rejects(queue.frame(episode, station, 0.25), /range/);
  assert.deepEqual(queue.list(), []);
});

test('invalid and oversized WAVs never enter the queue', t => {
  const queue = createRenderer(temp(t));
  for (const audio of ['file.wav', 'data:audio/wav;base64,YQ==', 'data:audio/wav;base64,' + 'A'.repeat(1400000)]) {
    assert.throws(() => queue.submit({ ...episode, lines: [{ ...episode.lines[0], audio }] }, station), /WAV/);
  }
  assert.deepEqual(queue.list(), []);
});

test('queued cancellation survives restart; unknown ids never resolve', t => {
  const dir = temp(t);
  const queue = createRenderer(dir);
  const { id } = queue.submit(episode, station);
  assert.equal(queue.file(id), null);
  assert.equal(queue.cancel(id), true);
  assert.equal(createRenderer(dir).list()[0].status, 'cancelled');
  assert.equal(queue.cancel(id), false);
  assert.equal(queue.file('../anything'), null);
  assert.throws(() => queue.submit({ ...episode, lines: [] }, station));
});

test('failure retries twice and leaves no published output', async t => {
  const queue = createRenderer(temp(t));
  const path = process.env.PATH;
  process.env.PATH = '';
  t.after(() => { process.env.PATH = path; });
  const { id } = queue.submit(episode, station);
  for (let i = 0; i < 200 && queue.list()[0].status !== 'failed'; i++) await sleep(50);
  const [job] = queue.list();
  assert.equal(job.status, 'failed');
  assert.equal(job.attempts, 3);
  assert.ok(job.error);
  try { await import('@napi-rs/canvas'); } catch { return; }
  assert.match(job.error, /ffmpeg|EPIPE|stream/i);
  assert.equal(queue.file(id), null);
});

test('CLI and queue encode playable video, restart preserves verified output', async t => {
  try { await import('@napi-rs/canvas'); } catch { return t.skip('optional canvas unavailable'); }
  if (!spawnSync('ffmpeg', ['-encoders'], { encoding: 'utf8' }).stdout?.includes('libx264') ||
      spawnSync('ffprobe', ['-version']).status !== 0) return t.skip('requires ffmpeg with libx264 and ffprobe');
  const dir = temp(t);
  const input = join(dir, 'input.json');
  const output = join(dir, 'out.mp4');
  writeFileSync(input, JSON.stringify({ episode, station }));
  const cli = spawnSync(process.execPath, ['scripts/render.mjs', input, output, output + '.png', output + '.srt',
    '--start', '0.1', '--end', '0.18', '--frame', '0.12', '--preset', 'vertical', '--fps', '25',
    '--manifest', output + '.json', '--no-audio', '1'], { encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stderr, /100%/);
  const manifest = JSON.parse(readFileSync(output + '.json', 'utf8'));
  assert.equal(manifest.sha256, createHash('sha256').update(readFileSync(output)).digest('hex'));
  assert.deepEqual([manifest.width, manifest.height, manifest.fps, manifest.frames], [1080, 1920, 25, 2]);
  assert.equal(readFileSync(output + '.srt', 'utf8'), subtitles(episode, { start: 0.1, end: 0.18 }));
  const png = readFileSync(output + '.png');
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1920]);
  assert.equal(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_streams', output]).stdout.length, 0);
  const decode = spawnSync('ffmpeg', ['-v', 'error', '-xerror', '-i', output, '-f', 'null', '-']);
  assert.equal(decode.status, 0, String(decode.stderr));
  const queue = createRenderer(dir);
  for (const [preset, width, height] of [['720p', 1280, 720], ['1080p', 1920, 1080], ['square', 1080, 1080]]) {
    const still = await queue.frame(episode, station, 0, { preset });
    assert.ok(Buffer.isBuffer(still));
    assert.deepEqual([still.readUInt32BE(16), still.readUInt32BE(20)], [width, height]);
  }
  const line = { ...episode.lines[0], duration: 0.125 };
  const clip = length => 'data:audio/wav;base64,' + Buffer.from(mockWav({ ...line, duration: length })).toString('base64');
  const lines = [line, { ...line, audio: clip(0.25) }, line, { ...line, duration: 0.25, audio: clip(0.1) }];
  const board = await queue.storyboard({ ...episode, lines }, station);
  assert.ok(Buffer.isBuffer(board));
  assert.equal(board.readUInt32BE(16), 640);
  assert.equal(board.readUInt32BE(20), 360);
  const { id, progress } = queue.submit({ ...episode, lines }, station, { start: 0.125, end: 0.5, fps: 30 });
  assert.equal(progress, 0);
  assert.equal(queue.manifest(id), null);
  for (let i = 0; i < 200 && !queue.file(id); i++) await sleep(50);
  const file = queue.file(id);
  assert.ok(file && isAbsolute(file), JSON.stringify(queue.list()));
  const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:a', '-f', 's16le', '-ar', '8000', '-ac', '1', '-']);
  assert.equal(pcm.status, 0, String(pcm.stderr));
  assert.ok(pcm.stdout.length >= 6000 && pcm.stdout.length < 6500);
  const audible = offset => {
    let peak = 0;
    for (let i = offset + 200; i < offset + 600; i++) peak = Math.max(peak, Math.abs(pcm.stdout.readInt16LE(i * 2)));
    return peak > 500;
  };
  assert.deepEqual([0, 1000, 2000].map(audible), [true, false, true]);
  assert.equal(queue.list()[0].progress, 1);
  assert.equal(queue.manifest(id).frames, 12);
  assert.equal(queue.manifest(id).audio, 'aac');
  const restored = createRenderer(dir);
  assert.equal(restored.file(id), file);
  assert.deepEqual(restored.manifest(id), queue.manifest(id));
  truncateSync(file, 20);
  assert.equal(restored.file(id), null);
});
