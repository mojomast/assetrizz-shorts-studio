import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { schedule } from '../lib/schedule.mjs';

const url = new URL(process.argv[2] || 'http://127.0.0.1:17896/');
const seconds = Number(process.argv[3] ?? 120);
assert(Number.isSafeInteger(seconds) && (seconds === 0 || seconds >= 12));

function walkWeek(network, station) {
  const at = schedule(network, station);
  const playlist = station.playlist.map(id => {
    const episode = network.episodes.find(item => item.id === id);
    assert(episode, `Unknown episode ${id}`);
    const duration = Math.round(1000 * episode.lines.reduce((sum, line) => sum + line.duration, 0));
    assert(Number.isSafeInteger(duration) && duration > 0, `Invalid duration for ${id}`);
    return { id, duration };
  });
  assert(playlist.length && Number.isSafeInteger(station.start), `Invalid station ${station.id}`);
  assert.equal(at(station.start - 1), null);
  // Independent sequential clock: never use the scheduler's end to derive the next start.
  let start = station.start, slots = 0;
  const until = start + 7 * 86400000;
  while (start < until) {
    const { id, duration } = playlist[slots % playlist.length];
    const end = start + duration;
    for (const time of [start, start + Math.floor(duration / 2), end - 1]) {
      const slot = at(time);
      assert.equal(slot?.episode.id, id, `${station.id} at ${time}`);
      assert.equal(slot.start, start);
      assert.equal(slot.end, end);
    }
    slots++;
    start = end;
  }
  return slots;
}

async function accelerated() {
  const response = await fetch(new URL('/api/tv', url), { signal: AbortSignal.timeout(10000) });
  assert(response.ok, `Cannot read schedule: HTTP ${response.status}`);
  const network = await response.json();
  const stations = network.stations.filter(station => station.enabled);
  assert(stations.length, 'No enabled stations');
  const slots = stations.reduce((sum, station) => sum + walkWeek(network, station), 0);
  const mixedSlots = walkWeek(network, { ...stations[0], id: 'in-memory', playlist: network.episodes.map(ep => ep.id) });
  console.log(JSON.stringify({ acceleratedDays: 7, revision: network.revision, stations: stations.length,
    slots, mixedEpisodes: network.episodes.length, mixedSlots }));
}

async function playout() {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    });
    await page.goto(url.href);
    await page.waitForSelector('#info:not([hidden]) #live:not([hidden])');
    await page.waitForFunction(() => document.querySelector('#dialogue.sr')?.textContent);
    // Reuse the readback buffer. Repeatedly allocating rendering contexts
    // can exhaust shared memory and make the sampler itself stall.
    await page.evaluate(()=>{
      const tile=document.createElement('canvas');tile.width=160;tile.height=58;
      window.sampleContext=tile.getContext('2d',{willReadFrequently:true});
    });
    const started = performance.now();
    const segments = [];
    let last, maxGapMs = 0;
    for (let i = 0; ; i++) {
      await sleep(Math.max(0, started + i * 500 - performance.now()));
      const switching = i === Math.floor(seconds * 2 / 3) || i === Math.floor(seconds * 4 / 3);
      if (switching) await page.click('#next');
      const sample = await page.evaluate(() => {
        const $ = id => document.getElementById(id);
        const canvas = document.querySelector('#screen canvas');
        const ctx = window.sampleContext;
        // Sample the scene above the subtitle strip, independently of DOM updates.
        ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height * .65, 0, 0, 160, 58);
        let hash = 2166136261;
        for (const byte of ctx.getImageData(0, 0, 160, 58).data) hash = Math.imul(hash ^ byte, 16777619);
        return {
          hash, station: $('station').textContent, title: $('title').textContent,
          dialogue: $('dialogue').textContent, progress: $('progress').value,
          live: $('standby').hidden && !$('live').hidden && $('dialogue').classList.contains('sr') &&
            !$('connection').textContent && canvas.checkVisibility()
        };
      });
      const ms = Math.round(performance.now() - started);
      assert(sample.live && sample.dialogue, `No live animation at ${ms} ms`);
      if (last) {
        maxGapMs = Math.max(maxGapMs, ms - last.ms);
        assert.equal(sample.station !== last.station, switching, `Unexpected tuning result at ${ms} ms`);
      }
      if (!last || switching) {
        segments.push({ startMs: ms, station: sample.station, initialTitle: sample.title, samples: 0,
          pixelChanges: 0, dialogueChanges: 0, progressWraps: 0, maxStaticMs: 0 });
      }
      const segment = segments.at(-1);
      if (segment.samples++) {
        if (last.hash !== sample.hash) segment.pixelChanges++;
        if (last.dialogue !== sample.dialogue) segment.dialogueChanges++;
        if (last.progress > sample.progress) segment.progressWraps++;
        segment.maxStaticMs = Math.max(segment.maxStaticMs, ms - last.changedAt);
      }
      const changedAt = switching || sample.hash !== last?.hash ? ms : last.changedAt;
      last = { ...sample, ms, changedAt };
      if (ms - segments[0].startMs >= seconds * 1000) break;
    }
    console.log(JSON.stringify({ chromium: browser.version(), elapsedMs: last.ms - segments[0].startMs,
      maxGapMs, segments, errors }, null, 2));
    assert.deepEqual(errors, []);
    assert(maxGapMs <= 2000 && segments.length === 3);
    for (const segment of segments) {
      assert(segment.pixelChanges > 0 && segment.maxStaticMs <= 5000, `Frozen scene on ${segment.station}`);
    }
    assert(segments.some(segment => segment.dialogueChanges), 'No dialogue changes');
  } finally {
    await browser.close();
  }
}

await accelerated();
if (seconds) await playout();
