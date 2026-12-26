import {asset} from '../../assets/index.mjs';
import {defineFilm} from '../cine.mjs';

const OPEN = .55;
const LIGHT = 2.5;
const BUTTON = 6;
const curtain = asset('shot.velvet-curtain');
const velvet = ['#640f34', '#ac2356', '#240617'];
const gold = '#e8b76b';

function marquee(k) {
  k.poly([[-351, -12], [-306, -116], [306, -116], [351, -12],
    [306, 92], [-306, 92]], '#683620', {stroke: '#180e1d', width: 10});
  k.poly([[-351, -28], [-306, -132], [306, -132], [351, -28],
    [306, 76], [-306, 76]], k.lin(0, -132, 0, 76, '#31162e', '#130e26'),
  {stroke: gold, width: 4});
  k.line([[-326, -28], [-292, -113], [292, -113], [326, -28], [292, 57],
    [-292, 57], [-326, -28]], '#91553b', 2);
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 28;
    for (const y of [-122, 66]) {
      const glow = k.p(LIGHT + Math.abs(i - 10) * .037, LIGHT + .24 + Math.abs(i - 10) * .037);
      k.circle(x, y, 12, k.rad(x, y, 12, '#ffdb7c88', '#ffdb7c00'), {alpha: glow});
      k.circle(x, y, 3.4, glow > .5 ? '#ffecae' : '#955334');
    }
  }
  k.text('RizzTV', 0, 24, {font: 'Georgia', size: 133, weight: 800,
    fill: k.lin(0, -88, 0, 24, '#fff7d2', '#ffe1a1', '#dc9650'),
    stroke: '#2a111d', width: 6});
  for (const x of [-265, 265]) k.star(x, -24, 16, gold, {points: 4});
}

function stage(k) {
  const light = k.p(LIGHT, LIGHT + .38);
  k.bg(k.rad(640, 340, 650, '#2a1734', '#090917'));
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 640 + d * (380 + i * 48);
      k.line([[x, 108], [x - d * 46, 231], [x - d * 46, 500]], '#6e4562', 2, {alpha: .46});
    }
  }
  k.rect(0, 507, 1280, 213, k.lin(0, 507, 0, 720, '#382135', '#110b1a'));
  for (let i = -7; i <= 7; i++) {
    k.line([[640 + i * 63, 508], [640 + i * 150, 720]], '#080713', 2, {alpha: .6});
  }
  k.ellipse(640, 559, 414, 80, '#ffce7a', {alpha: light * .18});
  k.layer({x: 640, y: 551, sy: .20, alpha: light}, () => {
    k.circle(0, 0, 398, k.rad(0, 0, 398, '#ffd9918c', '#ffcd6d00'));
  });
  for (const d of [-1, 1]) {
    const x = 640 + d * 415;
    const drift = d * k.tween(LIGHT, LIGHT + 1.2, 140, 0, 'out');
    k.poly([[x - 10, 50], [x + 10, 50], [350 + drift, 553], [930 + drift, 553]],
      k.lin(0, 70, 0, 553, '#ffedbc8c', '#ffd29526', '#ffe4ab03'),
      {alpha: light * .66});
  }
  k.cam({zoom: k.tween(LIGHT, BUTTON, 1, 1.09, 'inOut')}, () => {
    const y = k.tween(1.6, LIGHT + .5, 432, 365, 'out');
    k.layer({x: 640, y, alpha: .20 + .80 * light}, () => marquee(k));
    const sweep = k.p(BUTTON, BUTTON + .67, 'inOut');
    if (sweep > 0 && sweep < 1) {
      const x = k.mix(-251, 251, sweep);
      k.star(640 + x, y - 103, 21 * Math.sin(sweep * Math.PI), '#fff3cb', {points: 4});
    }
  });
}

export default defineFilm({
  id: 'bumper-big-reveal',
  title: 'RizzTV: The Big Reveal',
  tagline: 'The curtain goes up on RizzTV.',
  format: 'bumper',
  seconds: 8,
  editorial: {mode: 'fiction'},
  draw(k) {
    curtain.run(k, {start: OPEN, dur: 1.8, color: velvet, scene: stage});
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s) {
    s.music({bpm: 120, chords: 'Dm Bb Gm A D', beatsPerChord: 2, drumTo: 6.25,
      drums: {snare: '....-...-..-..xx', tom: 'x.......', crash: '....................x...........................x...............'},
      parts: [{voice: 'strings', mode: 'arp', octave: 3, pattern: 'x.x.x.x.', length: 2, to: 6, gain: .46}],
      melody: [
        {voice: 'marimba', notes: 'D4:3 A4:1 F4:4 C5:2 Bb4:2 F4:4 A4:2 C#5:2', gain: .54},
        {voice: 'brass', at: LIGHT, notes: 'D4+F#4+A4+D5:5 A4:2 B4:1 D5:4 F#5:4 E5:3 C#5:1 A4:4 -:4 D4+A4+D5+F#5:15', gain: .57},
        {voice: 'bell', at: BUTTON, notes: 'F#5:1 A5:1 D6:12', gain: .37}
      ]}, {gain: .58, fadeOut: .28});
    s.q('fabric_rustle', OPEN, {gain: .33, pan: -.47, rate: .72});
    s.q('fabric_rustle', OPEN + .38, {gain: .29, pan: .48, rate: .82});
    s.q('light_switch', LIGHT, {gain: .30, rate: .78});
    s.q('commercial_sparkle', BUTTON, {gain: .16, rate: .90});
  }
});
