import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cueCatalog, cueIcons, cueTypes, cueTextLimits, defaultCue, normalizeCues, sampleCue } from '../lib/graphics.mjs';
import { ART_DIRECTIONS, CUE_LANES, GRAPHIC_LANES, SAFE_AREAS, auditGraphics, contrastRatio } from '../public/core/tv-art.mjs';
import { activeCues, drawCues } from '../public/core/tv-cues.mjs';
import { drawFrame } from '../public/core/tv-frame.mjs';
import { drawIcon, iconIds, overlayPalette, overlayVariants, setTextProbe } from '../public/core/overlays/index.mjs';

const canvas = await import('@napi-rs/canvas').catch(() => null);
const station = { name: 'Harbour One', logo: 'H1', number: 7, accent: '#56efdb' };
const looks = [null, ...ART_DIRECTIONS];
const newTypes = ['title-card', 'chapter', 'breaking', 'alert', 'quote', 'fact', 'stat', 'list', 'poll', 'leaderboard', 'versus', 'message', 'call-in', 'now-playing', 'rating', 'stinger'];
const each = callback => { for (const type of cueTypes) for (const variant of cueCatalog[type].variants) callback(type, variant); };
const episode = (look, cues) => ({ artDirection: look?.id, cues });
const surface = scale => { const ctx = canvas.createCanvas(1280 * scale, 720 * scale).getContext('2d'); ctx.scale(scale, scale); return ctx; };

test('the catalogue covers every type and agrees with the renderer', () => {
  assert.equal(cueTypes.length, 29);
  for (const type of newTypes) assert.ok(cueTypes.includes(type), type);
  assert.deepEqual([...cueIcons].sort(), [...iconIds].sort());
  assert.ok(cueIcons.length >= 30);
  for (const type of cueTypes) {
    const entry = cueCatalog[type];
    assert.deepEqual(entry.variants, overlayVariants[type], type);
    assert.equal(entry.lane, CUE_LANES[type].layer, type);
    assert.ok(entry.label && entry.purpose && entry.minDuration > 0 && entry.fields.includes('title'), type);
    assert.deepEqual(normalizeCues([entry.sample]), [entry.sample], `${type} sample is a valid cue`);
    for (const variant of entry.variants) assert.equal(sampleCue(type, variant, 3).start, 3);
    assert.equal(defaultCue(type, 2).type, type);
  }
  for (const type of ['lower-third', 'title-card', 'bumper', 'chapter', 'breaking', 'quote', 'stat', 'credits']) assert.ok(cueCatalog[type].variants.length >= 3, type);
});

test('new fields are optional, bounded and strict', () => {
  const base = { type: 'list', start: 0, duration: 4, title: 'Jobs', detail: '' };
  assert.deepEqual(normalizeCues([base]), [base]);
  const full = { ...base, variant: 'checks', kicker: 'Tonight', icon: 'star', items: [{ label: 'One', value: 1.5, detail: 'Note' }, { label: 'Two' }] };
  assert.deepEqual(normalizeCues([full]), [full]);
  assert.deepEqual(normalizeCues([{ ...base, kicker: ' ', items: [] }]), [base]);
  for (const [change, message] of [
    [{ variant: 'big' }, /variant must be one of numbered, checks/], [{ kicker: 'k'.repeat(25) }, /kicker/], [{ icon: 'unicorn' }, /unknown icon/],
    [{ items: 'One' }, /items/], [{ items: Array(7).fill({ label: 'x' }) }, /up to 6/], [{ items: [{ label: 'l'.repeat(33) }] }, /item 1 label/],
    [{ items: [{ label: 'x', detail: 'd'.repeat(41) }] }, /item 1 detail/], [{ items: [{ label: 'x', value: '3' }] }, /value/], [{ items: [{ label: 'x', value: Infinity }] }, /value/],
    [{ items: [{ label: 'x', colour: 'red' }] }, /unknown field/], [{ items: [null] }, /item 1/], [{ sparkle: true }, /unknown field/],
  ]) assert.throws(() => normalizeCues([{ ...base, ...change }]), message);
});

test('one cue shows per lane, and different lanes are on air together', () => {
  const at = (type, start, duration = 4) => ({ type, start, duration, title: type });
  const cues = [at('title-card', 0), at('ticker', 0), at('quote', 0), at('rating', 0), at('scoreboard', 0), at('stat', 1, 1), at('lower-third', 1, 1)];
  assert.deepEqual(activeCues(cues, .5).map(c => c.type), ['scoreboard', 'quote', 'rating', 'ticker', 'title-card']);
  assert.deepEqual(activeCues(cues, 1.5).map(c => c.type), ['scoreboard', 'stat', 'rating', 'lower-third', 'title-card']);
  assert.deepEqual(activeCues(cues, 2.5).map(c => c.type), ['scoreboard', 'quote', 'rating', 'ticker', 'title-card']);
  const meets = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const lanes = Object.values(GRAPHIC_LANES);
  for (const a of lanes) {
    assert.ok(!meets(a, SAFE_AREAS.caption), a.layer);
    for (const b of lanes) if (a !== b && !a.bleed && !b.bleed) assert.ok(!meets(a, b), `${a.layer} and ${b.layer}`);
  }
  assert.ok(auditGraphics({ cues: cues.slice(0, 5) }, station).ok);
});

test('every package keeps its inks legible on its own surfaces', () => {
  for (const look of looks) for (const accent of ['#56efdb', '#7a1020', '#808080', '#ffffff', '#000000']) for (const [tone, c] of Object.entries(overlayPalette(look, { accent }))) {
    for (const ink of ['ink', 'sub', 'hi']) assert.ok(contrastRatio(c[ink], c.bg) >= 4.5, `${look?.id ?? 'house'} ${accent} ${tone}.${ink}`);
  }
});

test('every type, variant and look draws at every phase, inside its lane, and differs from the others', { skip: !canvas }, () => {
  const ctx = surface(.25), pixels = () => ctx.getImageData(0, 0, 320, 180).data;
  each((type, variant) => {
    const cue = { ...sampleCue(type, variant), duration: 4 }, lane = CUE_LANES[type], seen = new Set();
    for (const look of looks) {
      const context = `${type}/${variant} ${look?.id ?? 'house'}`;
      for (const t of [0, .07, .4, 2, 3.8, 3.999]) { ctx.clearRect(0, 0, 1280, 720); drawCues(ctx, episode(look, [cue]), station, t); }
      ctx.clearRect(0, 0, 1280, 720); drawCues(ctx, episode(look, [cue]), station, 2);
      const image = pixels(); let inside = 0, outside = 0;
      for (let i = 3; i < image.length; i += 4) if (image[i]) {
        const n = (i - 3) / 4, x = n % 320 * 4, y = Math.floor(n / 320) * 4;
        if (lane.bleed || (x > lane.x - 4 && x < lane.x + lane.width && y > lane.y - 4 && y < lane.y + lane.height)) inside++; else outside++;
      }
      assert.ok(inside > 60, `${context} draws something`); assert.equal(outside, 0, `${context} left its lane`);
      seen.add(createHash('sha1').update(image).digest('hex'));
    }
    assert.equal(seen.size, looks.length, `${type}/${variant} has a design per look`);
  });
});

test('copy always fits: maximum length, unbroken words and full item lists', { skip: !canvas }, () => {
  const ctx = surface(.25), words = n => 'Extraordinary harbour committee announces wonderful midnight chowder festival postponement because fog rolled across every lighthouse window before anybody noticed that the bell had stopped ringing entirely and the ferry crew went home for supper'.slice(0, n).trimEnd();
  const problems = []; let context, lane;
  setTextProbe((c, line) => {
    const m = c.getTransform(), k = 4, x = (m.a * line.x + m.c * line.y + m.e) * k, y = (m.b * line.x + m.d * line.y + m.f) * k;
    if (line.width > line.box + 1) problems.push(`${context}: "${line.text}" is wider than its box`);
    if (x < lane.x - 1 || x + line.width > lane.x + lane.width + 8 || y > lane.y + lane.height + 1 || y - line.size * .72 < lane.y - 2) problems.push(`${context}: "${line.text}" leaves the lane`);
  });
  try {
    each((type, variant) => {
      // A message thread scrolls earlier bubbles up behind its header.
      if (type === 'message' && variant === 'bubbles') return;
      const limits = cueTextLimits(type); lane = CUE_LANES[type];
      for (const fill of [words, n => 'W'.repeat(n)]) for (const look of looks) {
        context = `${type}/${variant} ${look?.id ?? 'house'}`;
        const cue = { ...sampleCue(type, variant), duration: 4, title: fill(limits.title), detail: fill(limits.detail), kicker: fill(24), icon: 'star', items: Array.from({ length: 6 }, (_, i) => ({ label: fill(32), value: 999999999 - i, detail: fill(40) })) };
        normalizeCues([cue]); drawCues(ctx, episode(look, [cue]), station, 2);
      }
    });
  } finally { setTextProbe(null); }
  assert.deepEqual(problems.slice(0, 8), []);
});

test('frames depend only on t, very short cues are safe and canvas state is restored', { skip: !canvas }, () => {
  const ctx = surface(.25), other = surface(.25), shot = (c, cue, t) => { c.clearRect(0, 0, 1280, 720); drawCues(c, { cues: [cue] }, station, t); return Buffer.from(c.getImageData(0, 0, 320, 180).data); };
  each((type, variant) => {
    const cue = { ...sampleCue(type, variant, 1), duration: 4 };
    const a = shot(ctx, cue, 2.13); shot(ctx, cue, 4.6); shot(ctx, cue, 1.2);
    assert.ok(a.equals(shot(ctx, cue, 2.13)) && a.equals(shot(other, cue, 2.13)), `${type}/${variant}`);
    for (const t of [1, 1.03, 1.0999]) shot(ctx, { ...cue, duration: .1 }, t);
    assert.equal(ctx.globalAlpha, 1); assert.equal(ctx.getTransform().a, .25);
    if ('letterSpacing' in ctx) assert.equal(parseFloat(ctx.letterSpacing), 0);
  });
});

test('data graphics build up, and stored cues without the new fields still draw', { skip: !canvas }, () => {
  const ctx = surface(.5), ink = (cue, t) => { ctx.clearRect(0, 0, 1280, 720); drawCues(ctx, { cues: [cue] }, {}, t); return createHash('sha1').update(ctx.getImageData(0, 0, 640, 360).data).digest('hex'); };
  for (const type of ['poll', 'stat', 'list', 'leaderboard', 'chart']) { const cue = { ...sampleCue(type), duration: 6 }; assert.notEqual(ink(cue, .7), ink(cue, 1), `${type} is still building`); }
  for (const cue of normalizeCues([{ type: 'lower-third', start: 0, duration: 4, title: 'Sam Vale', detail: 'Team captain' }, { type: 'credits', start: 0, duration: 4, title: 'Produced by' }])) assert.notEqual(ink(cue, 2), ink({ ...cue, start: 9 }, 2));
  drawCues(ctx, { cues: [{ type: 'retired', start: 0, duration: 4, title: 'x' }, { type: 'poll', variant: 'gone', start: 0, duration: 4, title: 'x' }] }, undefined, 1);
  for (const id of iconIds) drawIcon(ctx, id, 100, 100, 48, '#ffffff');
});

test('a caption stays readable over every full screen graphic', { skip: !canvas }, () => {
  globalThis.Path2D ??= canvas.Path2D;
  const ctx = canvas.createCanvas(1280, 720).getContext('2d');
  const program = (look, cues) => ({ id: 'x', kind: 'talk', title: 'Test', cast: ['A', 'B'], artDirection: look, lines: [{ speaker: 0, text: 'WWWWWWWW', duration: 8, shot: 'wide' }], cues });
  for (const look of [undefined, 'cartoon', 'noir']) {
    const at = cues => { drawFrame(ctx, program(look, cues), station, 2); return ctx.getImageData(88, 618, 260, 34).data; };
    const clean = at([]);
    for (const type of ['title-card', 'chapter', 'versus', 'stinger']) {
      const covered = at([{ ...sampleCue(type), duration: 4 }]); let worst = 0;
      for (let i = 0; i < clean.length; i++) worst = Math.max(worst, Math.abs(clean[i] - covered[i]));
      assert.ok(worst < 26, `${look ?? 'house'} ${type} disturbs the caption by ${worst}`);
    }
  }
});
