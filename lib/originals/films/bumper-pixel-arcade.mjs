import {defineFilm} from '../cine.mjs';

const letters = [
  ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  ['10001', '10001', '10001', '10001', '01010', '01010', '00100']
];
const bots = [
  ['..111..', '.11111.', '1121211', '1111111', '.11111.', '.1...1.'],
  ['.1...1.', '.11111.', '1121211', '1111111', '.11111.', '11...11']
];
const colors = ['#80f8ce', '#7ed9ff', '#a2afff', '#edacff', '#ffec83', '#ffab83'];
const LOCK = 5;
const build = letters.map((letter, i) => ({
  letter, i, color: colors[i], x: 290 + i * 120, hit: 1.5 + i * .625,
  above: i % 2 === 0
}));

function bitmap(k, rows, x, y, size, color) {
  rows.forEach((row, j) => [...row].forEach((px, i) => {
    if (px === '1' || px === '2') k.rect(x + i * size, y + j * size, size, size,
      px === '2' ? '#11152d' : color);
  }));
}

function display(k) {
  k.bg('#101222');
  k.rr(55, 62, 1170, 612, 48, '#10182c', {stroke: '#363951', width: 9});
  k.rr(75, 82, 1130, 572, 28, k.lin(0, 82, 0, 654, '#191d42', '#101529'),
    {stroke: '#6574a8', width: 3});
  k.layer({clip: [80, 86, 1120, 564, 23]}, () => {
    for (let y = 100; y < 650; y += 20) k.rect(80, y, 1120, 1, '#59628f', {alpha: .24});
    for (let x = 80; x < 1200; x += 20) k.rect(x, 86, 1, 564, '#59628f', {alpha: .24});
    for (let i = 0; i < 32; i++) {
      const x = 84 + (k.rnd(i, 5) * 1120 + 7 * Math.floor(k.t * 8)) % 1120;
      const y = 110 + Math.floor(k.rnd(i, 8) * 520 / 6) * 6;
      k.rect(Math.floor(x / 4) * 4, y, i % 3 ? 4 : 8, 4, '#8fa5e3', {alpha: .35});
    }
  });
  const led = k.t < LOCK ? '#717ca7' : '#80f8ce';
  k.line([[257, 239], [257, 219], [290, 219]], led, 4, {cap: 'butt'});
  k.line([[1023, 239], [1023, 219], [990, 219]], led, 4, {cap: 'butt'});
  k.line([[257, 442], [257, 462], [290, 462]], led, 4, {cap: 'butt'});
  k.line([[1023, 442], [1023, 462], [990, 462]], led, 4, {cap: 'butt'});
  k.rect(119, 534, 214, 18, '#14172f', {stroke: '#68739e', width: 2});
  build.forEach(({hit, color, i}) => k.rect(124 + i * 35, 539, 29, 8, k.t >= hit ? color : '#303953'));
  k.text(k.t < LOCK ? 'SIGNAL BUILD' : 'SIGNAL LOCKED', 119, 592, {
    font: 'monospace', size: 24, tracking: 2, fill: led, align: 'left'
  });
}

function deliver(k, {letter, i, color, x, hit, above}) {
  const top = 270;
  const launch = hit - 1.05;
  bitmap(k, letter, x, top, 20, '#282e50');
  if (k.t < launch) return;
  if (k.t < hit) {
    const shift = k.p(launch, hit, 'inOut');
    const y = 4 * Math.round(k.mix(above ? 138 : 468, top, shift) / 4);
    const botY = y + (above ? -42 : 146);
    const aim = 4 * Math.round(k.mix(above ? -100 : 100, 0, shift) / 4);
    bitmap(k, letter, x + aim, y, 20, color);
    bitmap(k, bots[Math.floor(k.t * 8) % 2], x + aim + 29, botY, 6, color);
    for (let j = 0; j < 2; j++) {
      k.rect(x + aim + 40 + j * 13, botY + (above ? 36 : -6), 6, 6, color);
    }
  } else {
    const ripple = k.p(LOCK + i * .07, LOCK + .15 + i * .07, 'inOut');
    const hop = Math.round(12 * Math.sin(Math.PI * ripple) / 4) * 4;
    bitmap(k, letter, x + 6, top + 8 - hop, 20, '#353a72');
    bitmap(k, letter, x, top - hop, 20, color);
    const u = k.p(hit, hit + .45, 'out');
    if (u < 1) {
      for (const d of [-1, 1]) {
        k.rect(x + 46 + d * 4 * Math.round(12 * u), top - 4 * Math.round(9 * u), 8, 8, color, {alpha: 1 - u});
        k.rect(x + 46 + d * 4 * Math.round(14 * u), top + 132 + 4 * Math.round(10 * u), 8, 8, color, {alpha: 1 - u});
      }
    }
  }
}

function victory(k) {
  const time = k.t - LOCK;
  if (time < 0) return;
  for (const d of [-1, 1]) {
    const phase = Math.floor(time * 8);
    const x = 640 + d * (438 + Math.round(k.wave(.75) * 3) * 4);
    const y = 330 - Math.round(Math.abs(k.wave(1.25, d / 8)) * 6) * 4;
    bitmap(k, bots[phase % 2], x - 28, y, 8, d < 0 ? colors[0] : colors[5]);
    for (let i = 0; i < 3; i++) {
      const rise = (time * 1.8 + i / 3) % 1;
      k.rect(x - 22 + i * 20, 222 - Math.round(rise * 12) * 4, 8, 8,
        colors[i + (d > 0 ? 3 : 0)], {alpha: 1 - rise});
    }
  }
}

export default defineFilm({
  id: 'bumper-pixel-arcade',
  title: 'RizzTV: Pixel Arcade',
  tagline: 'Six little builders. One big signal.',
  format: 'bumper',
  seconds: 8,
  editorial: {mode: 'fiction'},
  draw(k) {
    display(k);
    build.forEach(slot => deliver(k, slot));
    victory(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s) {
    s.music({bpm: 120, chords: 'C F Am G C', beatsPerChord: 2, drumTo: 7,
      drums: {kick: 'x.....x.', snap: '....x...', hat: '..-.'}, drumGain: .32,
      parts: [{voice: 'bass', octave: 2, mode: 'fifth', pattern: 'x..x..x.', to: 7, gain: .55}],
      melody: [
        {voice: 'chip', notes: 'C5:1 E5:1 G5:2 D5:1 C5:1 -:2 F5:1 A5:1 G5:2 -:2 E5:1 G5:1 A5:2 -:2 C6:2 A5:1 G5:1 E5:2 -:2 G5:1 A5:1 G5:2 D5:4 B4:2 G5:2 -:2', gain: .49},
        {voice: 'chip', at: LOCK, notes: 'E5:1 G5:1 C6:3 G5:1 E6:2 C6+E6:14', gain: .46},
        {voice: 'bell', at: 6, notes: 'C5+G5+C6:14', gain: .22}
      ]}, {gain: .56, fadeOut: .25});
    s.q('light_switch', .1, {gain: .21, rate: 1.5});
    build.forEach(({i, hit}) => s.q('commercial_pop', hit, {gain: .22,
      pan: (i - 2.5) * .23, rate: .94 + i * .14}));
    s.q('commercial_sparkle', LOCK, {gain: .19, rate: 1.35});
  }
});
