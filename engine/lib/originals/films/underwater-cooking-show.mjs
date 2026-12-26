import {defineFilm, mix, rnd, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';

const ink = '#071b23';
const mint = '#a8f9df';
const coral = '#ff9677';
const butter = '#ffe0a1';
const mono = 'DejaVu Sans Mono';
const set = (k, id, scale = 1, opts = {}) => place(k, 'set.' + id, 640, 360 + 360 * scale, {scale, ...opts});
const shot = (k, id, opts) => asset('shot.' + id).run(k, opts);

function label(k, text, x, y, {color = mint, size = 24} = {}) {
  const w = k.measure(text, {font: mono, size}) + 36;
  k.rr(x - w / 2, y - size - 5, w, size + 18, 8, ink, {stroke: color, width: 2});
  k.text(text, x, y, {font: mono, size, fill: color});
}

function drift(k, count = 20) {
  for (let i = 0; i < count; i++) {
    const x = rnd(i, 9) * 1280 + Math.sin(k.t * 1.5 + i) * 15;
    const y = 720 - (rnd(i, 7) * 720 + k.t * (22 + rnd(i, 2) * 70)) % 720;
    k.circle(x, y, 2 + rnd(i, 3) * 7, null, {stroke: mint, width: 1.5, alpha: .34});
  }
}

function exterior(k) {
  set(k, 'underwater-ocean', 1, {deep: true});
  const travel = k.p(0, 14, 'linear');
  place(k, 'prop.brass-submarine', mix(330, 915, travel), mix(240, 490, travel),
    {scale: mix(.8, 1.35, travel), rot: 10});
  drift(k, 28);
  k.vignette(.64);
}

function galley(k, scale = 1) {
  set(k, 'station-galley', scale);
  k.rect(-180, -110, 1640, 930, '#073a46', {alpha: .38});
}

function counter(k, y = 532) {
  k.rect(-120, y, 1520, 290, k.lin(0, y, 0, y + 125, '#467581', '#101d26'));
  k.rect(-120, y + 8, 1520, 7, mint, {alpha: .45});
  k.rect(-120, y + 22, 1520, 8, ink);
  for (let x = 36; x < 1280; x += 80) k.circle(x, y + 48, 4, '#8eb9b8');
}

function toque(k, x, y) {
  for (const [dx, dy, r] of [[-26, -8, 22], [0, -21, 28], [26, -8, 22]]) {
    k.circle(x + dx, y + dy, r, '#f1f9de', {stroke: ink, width: 4});
  }
  k.rr(x - 39, y - 1, 78, 21, 6, '#d3e6d2', {stroke: ink, width: 4});
}

function eyes(k, y, look) {
  for (const x of [-38, 38]) {
    k.ellipse(x, y, 22, 29, '#fff8d6', {stroke: ink, width: 5});
    k.circle(x + look, y + 1, 10, ink);
    k.circle(x + look - 3, y - 3, 3, '#fff');
  }
}

function chef(k, id, x, y, scale, {work = 0, look = 0, worry = false} = {}) {
  const crab = id === 'crab';
  const body = crab ? '#f6724f' : '#91a9fc';
  const dark = crab ? '#a83e49' : '#575bad';
  k.layer({x, y: y + Math.sin(k.t * 3 + (crab ? 1 : 0)) * 3, scale}, () => {
    for (let i = 0; i < (crab ? 6 : 8); i++) {
      const d = i % 2 ? -1 : 1;
      const swing = Math.sin(k.t * 11 + i) * work;
      const end = (86 + Math.floor(i / 2) * 19) * d;
      const path = [[d * 47, -53], [end * .8, -28 + 12 * swing], [end, -3 + swing * 21]];
      k.line(path, ink, 23, {cap: 'round'});
      k.line(path, dark, 15, {cap: 'round'});
      if (!crab) k.circle(end, -3 + swing * 21, 7, '#e3b9ed');
    }
    if (crab) {
      for (const d of [-1, 1]) {
        k.layer({x: 119 * d, y: -100 + d * Math.sin(k.t * 13) * 34 * work, sx: d,
          rot: d * (12 + Math.cos(k.t * 11) * 20 * work)}, () => {
          k.line([[-45, 52], [0, 18]], ink, 30, {cap: 'round'});
          k.line([[-45, 52], [0, 18]], dark, 22, {cap: 'round'});
          k.ellipse(0, 0, 34, 39, body, {stroke: ink, width: 5});
          k.poly([[-8, -28], [34, -46], [23, 0]], ink);
        });
        k.line([[d * 38, -80], [d * 38, -154]], dark, 22);
      }
    }
    k.ellipse(0, crab ? -76 : -95, crab ? 84 : 78, crab ? 49 : 76,
      k.lin(0, -170, 0, -24, body, dark), {stroke: ink, width: 6});
    eyes(k, crab ? -150 : -124, look);
    k.arc(0, crab ? -91 : -77, 17, worry ? 292 : 118, worry ? 428 : 242, {stroke: ink, width: 5});
    k.poly([[-55, -55], [55, -55], [43, -22], [-43, -22]], '#d9efe3', {stroke: ink, width: 4});
    k.line([[-38, -43], [38, -43]], crab ? coral : '#8a87d9', 4);
    toque(k, 0, crab ? -199 : -171);
  });
}

function souffle(k, x, y, {scale = 1, rise = 1, color = '#f2a348', rot = 0, dish = true} = {}) {
  k.layer({x, y, scale, rot}, () => {
    if (dish) place(k, 'prop.dinner-plate', 0, 9, {scale: .57});
    const top = -42 - rise * 88;
    k.rr(-65, top, 130, -top - 12, 22, k.lin(0, top, 0, -18, butter, color),
      {stroke: '#693a2a', width: 5});
    for (let i = 0; i < 14; i++) {
      k.circle(rnd(i, 4) * 110 - 55, top + 10 + rnd(i, 8) * Math.max(8, -top - 52),
        2 + rnd(i, 13) * 5, '#9b492c', {alpha: .52});
    }
    k.poly([[-77, -35], [77, -35], [63, 7], [-63, 7]], '#c5e5df', {stroke: ink, width: 5});
    for (let i = -5; i <= 5; i++) k.line([[i * 12, -28], [i * 10, -1]], '#70a9ab', 3);
    k.ellipse(0, -35, 77, 8, null, {stroke: '#f9ffed', width: 5});
  });
}

function pressure(k, level, title) {
  set(k, 'sonar-room', 1.22);
  k.rect(0, 0, 1280, 720, '#062830', {alpha: .64});
  const color = level > .82 ? coral : mint;
  k.rr(370, 109, 540, 424, 35, '#081921', {stroke: '#6a9095', width: 8});
  k.arc(640, 363, 156, 246, 474, {stroke: '#36565d', width: 16});
  k.arc(640, 363, 156, 246, 246 + 228 * level, {stroke: color, width: 15});
  for (let i = 0; i <= 16; i++) {
    const a = (156 + i * 14.25) * Math.PI / 180;
    k.line([[640 + Math.cos(a) * 119, 363 + Math.sin(a) * 119],
      [640 + Math.cos(a) * 136, 363 + Math.sin(a) * 136]], butter, 3);
  }
  place(k, 'prop.valve-wheel', 640, 396, {scale: .76, spin: level * TAU});
  label(k, title, 640, 165, {color});
  label(k, '10,000 FT BELOW', 640, 480, {color: butter, size: 30});
}

function pair(k, {work = 0, worry = false, tray = false, alarm = false} = {}) {
  galley(k);
  chef(k, 'crab', 370, 534, 1.45, {work, look: 6, worry});
  chef(k, 'octopus', 910, 534, 1.45, {work, look: -6, worry});
  counter(k);
  place(k, 'prop.rotisserie-oven', 640, 551, {scale: .71});
  if (tray) souffle(k, 640, 498, {scale: .58, rise: .12, dish: false});
  if (alarm) k.bg(k.rad(640, 350, 740, '#ff251600', '#ff251666'));
}

function interview(k, id, work = 0) {
  set(k, 'submarine-observation-window');
  k.rect(0, 0, 1280, 720, id === 'crab' ? '#833d20' : '#494588', {alpha: .24});
  chef(k, id, 640, 560, 2.05, {work, worry: work > .7});
  counter(k, 560);
}

function ovenCam(k, {rise, heat = 0, badge, color, upsideDown = false}) {
  k.bg('#111d26');
  k.rr(164, 87, 952, 524, 62, '#43656f', {stroke: '#8bb3b4', width: 14});
  k.layer({clip: [184, 106, 912, 484, 50]}, () => {
    k.rect(184, 106, 912, 484, k.rad(640, 466, 515, heat ? '#843c25' : '#263e48', '#090d13'));
    k.layer({y: upsideDown ? 685 : 0, sy: upsideDown ? -1 : 1}, () => {
      for (let i = 0; i < 10; i++) k.line([[200, 478 + i * 12], [1090, 478 + i * 12]], '#8c695a', 2);
      souffle(k, 640, 479, {scale: 2.02, rise, color});
    });
    if (heat) shot(k, 'smoke-plume', {start: 0, x: 651, y: 326, color: '#ffe1ae', count: 12, alpha: heat * .19});
    k.scanlines(.15);
  });
  label(k, badge, 640, 153, {color: heat > .7 ? coral : mint});
}

function faceOff(k, at, work, badge) {
  shot(k, 'versus-split', {start: at, left: () => interview(k, 'crab', work),
    right: () => interview(k, 'octopus', work), names: ['PINCER', 'INKWELL'], badge, color: mint});
}

function hosts(k, solo = false) {
  set(k, 'submarine-observation-window', solo ? 1.31 : 1);
  k.actor('m', solo ? 666 : 390, solo ? 882 : 743, solo ? 1.72 : 1.24, {motion: 'present', gaze: .2});
  if (!solo) k.actor('k', 889, 743, 1.24, {motion: 'lean-mic', gaze: -.2});
  counter(k, 548);
  place(k, 'prop.valve-wheel', 640, 542, {scale: .56, spin: k.t * .32});
}

function intake(k) {
  exterior(k);
  label(k, 'TRENCH TWELVE  /  LIVE', 640, 536, {size: 30});
}

function titles(k) {
  exterior(k);
  shot(k, 'prestige-title', {start: 8, end: 14, top: 'ABYSSAL', word: 'BAKE-OFF', sub: 'THE TRENCH TWELVE FINAL', gold: butter, dim: .73});
}

function overhead(k) {
  k.bg(k.lin(0, 0, 1280, 720, '#386778', '#102933'));
  for (let x = 75; x < 1280; x += 90) k.line([[x, 0], [x - 60, 720]], '#fff1', 2);
  for (const [x, phase, color] of [[365, 0, butter], [915, 2, '#c6c3ff']]) {
    k.ellipse(x, 364, 155, 127, mint, {stroke: ink, width: 11});
    k.ellipse(x, 364, 129, 103, color, {stroke: '#846450', width: 8});
    for (let i = 0; i < 5; i++) {
      const a = k.t * (phase ? 8 : 11) + i * .62 + phase;
      k.ellipse(x + 70 * Math.cos(a), 364 + 62 * Math.sin(a), 27, 10, '#fff7d5', {alpha: .7});
    }
    k.layer({x, y: 364, rot: Math.sin(k.t * 10 + phase) * 44}, () => {
      k.line([[0, -12], [phase ? 161 : -161, 172]], ink, 24, {cap: 'round'});
      k.ellipse(0, 0, 18, 39, '#bfdad9', {stroke: ink, width: 5});
    });
  }
  label(k, 'PREP CAM  /  NO WHISK LIMIT', 640, 145, {color: butter});
}

function judge(k, title, verdict = false) {
  set(k, 'submarine-observation-window');
  place(k, 'creature.giant-eye', 640 + Math.sin(k.t * 1.9) * 36, verdict ? 539 : 511,
    {scale: verdict ? 1.2 : .94});
  counter(k, 541);
  label(k, title, 640, 112, {color: butter, size: 25});
}

function implosion(k, at, retry) {
  const collapse = k.p(at, at + .35, 'expoOut');
  k.cam({zoom: 1.04, shake: 13 * (1 - k.p(at, at + .75))}, () => {
    ovenCam(k, {rise: mix(1.05, retry ? 0 : .06, collapse), heat: 1, upsideDown: retry,
      color: retry ? '#9e88ba' : '#bd6a38', badge: retry ? 'OVEN B  /  INVERTED' : 'OVEN A  /  IMPLODED'});
  });
  k.ring(640, 366, at, {color: coral, r: 370, dur: .72, width: 13});
  const u = k.p(at, at + 1.2, 'linear');
  if (u < 1) for (let i = 0; i < 26; i++) {
    const a = i * TAU / 26, r = mix(145 + 170 * rnd(i), 25, u);
    k.circle(640 + Math.cos(a) * r, 390 + Math.sin(a) * r, 3 + 8 * rnd(i, 6), butter, {alpha: 1 - u});
  }
}

function score(k, final = false) {
  exterior(k);
  k.rr(265, 111, 750, 468, 34, '#081b23f5', {stroke: butter, width: 5});
  label(k, final ? 'FINAL MEASUREMENT' : 'HEIGHT ABOVE DISH', 640, 186, {color: butter});
  const rows = final ? [['PINCER + INKWELL', '+1 cm', mint], ['OFFICIAL RESULT', 'A RISE', butter]]
    : [['PINCER', '0 cm', coral], ['INKWELL', 'PENDING', '#cbd0ff']];
  rows.forEach(([name, result, color], i) => {
    const y = 310 + i * 123;
    k.line([[320, y + 24], [960, y + 24]], '#41717a', 3);
    k.text(name, 332, y, {align: 'left', size: 32, font: mono, fill: mint});
    k.text(result, 948, y, {align: 'right', size: 45, font: 'Anton', weight: 400, fill: color});
  });
}

function plan(k) {
  pair(k, {tray: true});
  k.rr(416, 103, 448, 110, 16, ink, {stroke: butter, width: 3});
  k.text('THE EIGHT-ARM HANDOFF', 640, 147, {font: 'Anton', weight: 400, size: 34, fill: butter});
  k.text('PINCER HOLDS  /  INK CATCHES', 640, 183, {font: mono, size: 20, fill: mint});
}

const airborne = {x: 670, y: 295, scale: 1.06, rise: .6, rot: 22, dish: false};

function launch(k) {
  const u = k.p(77, 79, 'in');
  const settle = 1 - k.p(78.65, 79, 'inOut');
  k.cam({rot: -u * 6 * settle, zoom: 1 + .07 * settle, shake: u * 8 * settle}, () => {
    pair(k, {work: 1, worry: true, alarm: true});
    souffle(k, mix(640, airborne.x, u), mix(498, airborne.y, u),
      {...airborne, scale: mix(.57, airborne.scale, u), rot: airborne.rot * u});
  });
  shot(k, 'speed-lines', {start: 77, end: 79, x: 655, y: 355, count: 24, color: '#fff5'});
}

function frozenHandoff(k) {
  k.bg(ink);
  shot(k, 'bullet-time', {start: 79, freeze: 79, bars: false, aperture: 14,
    planes: [
      {z: 1720, draw: () => galley(k, 2.8)},
      {z: 1240, draw: () => chef(k, 'crab', 356, 588, 1.62, {work: .7, look: 10, worry: true})},
      {z: 1000, draw: () => souffle(k, airborne.x, airborne.y, airborne)},
      {z: 875, draw: () => chef(k, 'octopus', 952, 580, 1.42, {work: 1, look: -10, worry: true})},
      {z: 680, draw: () => drift(k, 34)}
    ],
    moves: [[0, [640, 360, 0, 0]], [1.7, [548, 340, 137, -8]], [4, [762, 386, 171, 9]], [6, [640, 360, 0, 0]]],
    notes: [
      {text: 'ONE SERVING', x: airborne.x - 19, y: airborne.y - 82, z: 1000, from: .5, to: 2.5, side: 1},
      {text: 'EIGHT SAFETY NETS', x: 880, y: 477, z: 875, from: 3, to: 5.6, side: -1}
    ]
  });
}

function catchSouffle(k) {
  const u = k.p(85, 86.15, 'out');
  k.cam({zoom: mix(1, 1.08, u), shake: 6 * (1 - k.p(86.15, 86.6)) * u}, () => {
    pair(k, {work: 1 - u, worry: u < 1});
    souffle(k, mix(airborne.x, 840, u), mix(airborne.y, 478, u), {
      scale: mix(airborne.scale, 1.03, u), rise: mix(airborne.rise, .13, u),
      rot: mix(airborne.rot, 0, u), dish: u === 1
    });
    k.ring(840, 465, 86.15, {color: mint, r: 131, dur: .7});
  });
}

function plating(k) {
  const u = k.p(90, 95, 'linear');
  k.bg(k.rad(640, 315, 670, '#517b73', ink));
  k.cam({zoom: mix(1, 1.17, u)}, () => {
    k.ellipse(640, 477, 406, 75, '#071a26');
    souffle(k, 640, 453, {scale: 2.45, rise: .13});
    k.line([[850, 373], [850, 483]], butter, 5);
    for (let i = 0; i < 7; i++) k.line([[850, 378 + i * 16], [875 - i % 2 * 11, 378 + i * 16]], butter, 3);
  });
  label(k, 'OFFICIAL RULER', 640, 165, {color: butter});
}

function awards(k) {
  pair(k);
  k.rr(576, 503, 128, 32, 6, '#87551e', {stroke: ink, width: 5});
  k.poly([[557, 448], [723, 448], [696, 510], [584, 510]],
    k.lin(557, 448, 723, 448, '#a56d21', '#ffe8a0', '#b67f26'), {stroke: ink, width: 5});
  k.ellipse(640, 448, 83, 15, '#ffe8a0', {stroke: '#a56d21', width: 5});
  k.star(640, 483, 19, '#9b641f', {points: 5});
  label(k, 'THE GOLDEN RAMEKIN', 640, 137, {color: butter});
  shot(k, 'confetti-rain', {start: 106, count: 54, colors: [mint, butter, coral, '#c6c3ff']});
}

function returnToSea(k) {
  set(k, 'underwater-ocean', 1, {deep: true});
  place(k, 'prop.brass-submarine', 235, 377, {scale: .82});
  const u = k.p(112, 118, 'inOut');
  souffle(k, mix(668, 951, u), mix(502, 185, u), {scale: mix(.88, .55, u), rise: .13, rot: u * 32});
  drift(k);
  label(k, 'LEFTOVERS CAM', 640, 142, {color: butter});
}

const cuts = [
  [4, k => pressure(k, .78 + .19 * k.p(0, 2), 'DO NOT OPEN OVEN')],
  [8, intake],
  [14, titles],
  [19, k => hosts(k)],
  [24, k => faceOff(k, 19, .3, 'VS')],
  [29, overhead],
  [34, k => ovenCam(k, {rise: k.p(29, 34, 'out'), heat: .45, badge: 'OVEN A  /  RISING'})],
  [39, k => judge(k, 'JUDGE  /  THE TRENCH')],
  [44, k => implosion(k, 39, false)],
  [49, k => score(k)],
  [54, k => implosion(k, 49, true)],
  [59, plan],
  [64, k => ovenCam(k, {rise: mix(.05, .54, k.p(59, 64)), heat: .46, badge: 'OVEN C  /  JOINT ENTRY'})],
  [69, k => pressure(k, mix(.66, .99, k.p(64, 68)), 'EJECT TO EQUALIZE')],
  [74, k => hosts(k, true)],
  [79, launch],
  [85, frozenHandoff],
  [90, catchSouffle],
  [95, plating],
  [100, k => judge(k, 'TRENCH VERDICT', true)],
  [106, k => score(k, true)],
  [112, awards],
  [118, returnToSea],
  [124, k => {
    exterior(k);
    shot(k, 'card-credits', {start: 118, hold: 3, y: 315, rows: ['ABYSSAL BAKE-OFF', 'HOSTS  /  MATTHEW AND KYLE']});
  }],
  [132, k => shot(k, 'end-iris', {start: 124, scene: returnToSea, x: 950, y: 185,
    title: 'NEXT WEEK', sub: 'Can a meringue survive low tide?'})]
];

const motif = {
  bpm: 120, chords: 'Dm Bb Gm A7',
  drums: {kick: 'x...x...', wood: '..x...x.', hat: 'x.x.x.x.'},
  parts: [{voice: 'bass', mode: 'root', octave: 2, pattern: 'x..x..x.', gain: .5}],
  melody: [{voice: 'marimba', notes: 'D5:3 A4:1 F5:4 E5:2 D5:4 -:2', loop: true, gain: .52}]
};

export default defineFilm({
  id: 'underwater-cooking-show',
  title: 'Abyssal Bake-Off',
  tagline: 'At 10,000 feet, a whole centimeter is a triumph.',
  seconds: 132,
  editorial: {mode: 'fiction'},
  cast: {m: asset('character.matthew-postal'), k: asset('character.kyle-postal')},
  lines: [
    {from: .5, to: 3.7, who: 'k', text: 'That warning is for BOTH our ovens.'},
    {from: 4.4, to: 7.6, who: 'm', text: 'Ten thousand feet down. Welcome to the final.'},
    {from: 14.1, to: 16.3, who: 'm', text: 'The tallest soufflé wins.'},
    {from: 16.4, to: 18.9, who: 'k', text: 'We will accept any number above zero.'},
    {from: 24.1, to: 28.8, who: 'PINCER', text: 'I have two claws. One folds, one threatens the batter.'},
    {from: 29.3, to: 33.6, who: 'INKWELL', text: 'I brought eight whisks. One for each speed.'},
    {from: 34.5, to: 38.4, who: 'm', text: 'Our judge is the trench. No one could find a second judge.'},
    {from: 40.2, to: 43.7, who: 'PINCER', text: 'Has anyone ever won on thickness alone?'},
    {from: 44.2, to: 48.6, who: 'INKWELL', text: 'Mine cannot fall. I turned the oven upside down.'},
    {from: 50.3, to: 53.6, who: 'k', text: 'It fell up. That still counts as falling.'},
    {from: 54.1, to: 56.2, who: 'PINCER', text: 'I can hold the hatch open.'},
    {from: 56.4, to: 58.9, who: 'INKWELL', text: 'And I can catch it before it knows.'},
    {from: 59.4, to: 63.4, who: 'm', text: 'A joint entry! This is unprecedented at any depth.'},
    {from: 64.5, to: 68.5, who: 'k', text: 'That lever used to say toast. Now it says eject.'},
    {from: 69.6, to: 73.6, who: 'm', text: 'Since when do we have a lever that says eject?'},
    {from: 74.4, to: 77.2, who: 'PINCER', text: 'Since I ran out of oven mitts.'},
    {from: 86.7, to: 89.6, who: 'INKWELL', text: 'I caught it! Somebody take my ninth arm.'},
    {from: 90.6, to: 94.1, who: 'm', text: 'One centimeter. Keep the ruler absolutely still.'},
    {from: 96.2, to: 99.1, who: 'TRENCH', text: 'I have seen mountains with less lift.'},
    {from: 100.5, to: 104.6, who: 'k', text: 'The Golden Ramekin goes to both teams.'},
    {from: 107, to: 111.4, who: 'PINCER', text: 'You keep the trophy. I want custody of the leftovers.'},
    {from: 113, to: 117.3, who: 'INKWELL', text: 'The leftovers have chosen to surface.'}
  ],
  draw(k) {
    k.captionStyle = {y: 683, size: 28, accent: butter, bg: '#071b23f4'};
    const cut = cuts.find(([end]) => k.t < end) ?? cuts.at(-1);
    cut[1](k);
    label(k, 'FICTION · SYNTHETIC', 1100, 41, {size: 20});
  },
  sound(s) {
    s.bed('sub_hull_hum', 0, 132, .34);
    const music = (id, from, to, gain) => s.music(asset('music.' + id).tune, {from, to, gain});
    music('noir-held-breath', 0, 8, .31);
    music('gameshow-bonus', 8, 14, .49);
    s.music(motif, {from: 14, to: 39, gain: .4});
    music('caper-goes-wrong', 39, 54, .32);
    s.music({...motif, bpm: 150, chords: 'Gm Eb D7 Gm'}, {from: 54, to: 79, gain: .43});
    music('noir-held-breath', 79, 85, .27);
    music('warm-resolution', 87, 105, .39);
    music('gameshow-winner', 106, 112, .47);
    s.music(motif, {from: 112, to: 127, gain: .36});
    music('curtain-button', 128, 132, .43);
    const cue = (id, at, opts) => asset('sound.' + id).cue(s, at, opts);
    cue('underwater-bed', 0, {length: 14, gain: .65});
    cue('alarm-red-alert', 1.55, {length: 1.5, gain: .51});
    cue('standoff-hits', 19.1, {gain: .48});
    cue('wash-cycle', 24.2, {length: 3.8, gain: .72});
    cue('kitchen-disaster', 39, {gain: .91, pan: -.44});
    cue('kitchen-disaster', 49, {gain: .77, pan: .45});
    cue('alarm-red-alert', 67, {length: 2, gain: .69});
    cue('suspense-build', 75.5, {gain: .71});
    cue('time-warp', 79, {gain: .64});
    s.q('plate_clink', 86.15, {gain: .65, pan: .37});
    cue('drum-roll-reveal', 98.6, {gain: .61});
    cue('crowd-ovation', 106, {gain: .63});
    cue('underwater-bed', 112, {length: 6, gain: .61});
    cue('rimshot-button', 126.5, {gain: .54});
  }
});
