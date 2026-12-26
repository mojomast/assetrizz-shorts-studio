import { defineFilm } from '../cine.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
import {
  paper, paperBackdrop, jaggedRect, cutPaperBar, bassArm, bassKyle, bassMatthew,
  bassMember, bassPhone, bassBubble, bassTypingDots, bassClock, bassThumbAboveSend, bassThumbsUp
} from './group-chat-art.mjs';

const { orange, ink, cream, dark, deep } = paper;
const title = 'ANATOMY OF A GROUP CHAT';
const tagline = 'Seen by 4. Replied by 0.';
const invitation = 'Dinner Friday?';
const display = { font: 'DejaVu Sans', weight: 800 };
const index = { font: 'DejaVu Sans Mono', weight: 700, tracking: 2 };
const dots = [{ start: 36.35, exit: 42.8, beat: .84 }, { start: 44.45, exit: 50.75, beat: .57 },
  { start: 52.35, exit: 60.65, beat: .48 }, { start: 92, exit: 94.6, beat: 1.24 }];
const sendAt = 21.4;
const tapAt = 76.35;
const replyAt = 77.28;

function label(k, word, x, y, { size = 35, fill = cream, color = ink, width = 276, rot = 0 } = {}) {
  k.layer({ x, y, rot }, () => {
    jaggedRect(k, -width / 2 + 8, -size * .86 + 7, width, size * 1.32, fill === ink ? deep : dark);
    jaggedRect(k, -width / 2, -size * .86, width, size * 1.32, fill);
    k.text(word, 0, 0, { ...index, size, fill: color, max: width - 28 });
  });
}

function portraits(k, x, y, { scale = .58, inkColor = ink, cut = orange, gap = 162, stagger = 0 } = {}) {
  const pose = [
    [bassKyle, false], [bassMatthew, true],
    [(k, x, y, o) => bassMember(k, x, y, 0, o), false],
    [(k, x, y, o) => bassMember(k, x, y, 1, o), true]
  ];
  pose.forEach(([draw, flip], i) => {
    const u = stagger ? k.p(stagger + i * .14, stagger + i * .14 + .28, 'expoOut') : 1;
    if (u > 0) draw(k, x + (i - 1.5) * gap, y + (1 - u) * 62,
      { scale: scale * u, fill: inkColor, accent: cut, hands: false, flip });
  });
}

function coldOpen(k) {
  const entry = k.p(0, .64, 'expoOut');
  paperBackdrop(k, cream, orange);
  k.poly([[0, 594], [461, 533], [622, 576], [1280, 546], [1280, 720], [0, 720]], ink);
  if (k.t < 4.4) {
    cutPaperBar(k, 1000, 266, 541, 313, ink, -17);
    bassPhone(k, 885 + (1 - entry) * 260, 342, { scale: 1.13, rot: 8 - entry * 13, time: '2:00 PM' });
    label(k, 'THE FOUR', 343, 282, { size: 58, width: 461, rot: -6, fill: ink, color: cream });
    portraits(k, 349, 487, { scale: .4, gap: 104, stagger: .72 });
  } else {
    const reach = k.p(4.4, 8.9, 'inOut'), twitch = Math.sin(Math.floor(k.t * 8) * .8);
    cutPaperBar(k, 345, 339, 475, 304, orange, -13);
    bassKyle(k, 325, 526, { scale: 1.24, hands: false });
    bassPhone(k, 934, 348, { scale: .96, rot: -8, time: '2:00 PM' });
    bassArm(k, [425, 393], [590, 484 - reach * 23], [723 + reach * 79, 465 + twitch * 4],
      { reach, flip: true });
    cutPaperBar(k, 560, 205, 247, 11, ink, -15);
  }
}

function titleSequence(k) {
  paperBackdrop(k, cream, ink);
  const exit = k.p(19.55, 20, 'in');
  const cards = [
    { word: 'ANATOMY', x: 650, y: 230, size: 115, width: 925, edge: orange, color: ink, at: 10.14, rot: -6 },
    { word: 'OF A', x: 348, y: 350, size: 74, width: 302, edge: ink, color: cream, at: 10.83, rot: 4 },
    { word: 'GROUP CHAT', x: 690, y: 466, size: 108, width: 995, edge: ink, color: cream, at: 11.49, rot: -3 }
  ];
  for (const [i, card] of cards.entries()) {
    const t = k.p(card.at, card.at + .5, 'expoOut');
    const sign = i % 2 ? 1 : -1;
    if (t === 0) continue;
    k.layer({ x: card.x + sign * ((1 - t) * 1570 + exit * 1500), y: card.y, rot: card.rot }, () => {
      cutPaperBar(k, 0, -card.size * .36, card.width, card.size * 1.27, card.edge);
      k.kinetic(card.word, 0, 0, { ...display, start: card.at + .12, stagger: .075, dur: .35,
        style: 'rise', by: 'char', size: card.size, fill: card.color, end: 19.8 });
    });
  }
  const hands = k.p(12.1, 13, 'expoOut') * (1 - exit);
  bassArm(k, [1302, 102], [1133, 120], [1177 - hands * 145, 226], { reach: hands });
  bassArm(k, [-57, 474], [119, 502], [94 + hands * 117, 543], { reach: hands, flip: true });
  k.kinetic(tagline, 711, 565, { ...index, start: 13.18, stagger: .17, dur: .31, style: 'rise',
    size: 29, fill: ink, end: 19.8 });
}

function messageSent(k) {
  if (k.t < 24.8) {
    paperBackdrop(k, ink, orange);
    const flight = k.p(sendAt, sendAt + .65, 'expoOut');
    const typed = Math.min(invitation.length, Math.floor((k.t - 20) * 16));
    cutPaperBar(k, 324, 370, 452, 414, deep, 9);
    bassPhone(k, 338, 349, { scale: 1.06, rot: 8, time: '2:00 PM',
      draft: k.t < sendAt ? invitation.slice(0, typed) : '' });
    bassArm(k, [-65, 559], [117, 556], [230, 480 - 22 * k.p(20.85, sendAt, 'in')],
      { fill: cream, reach: flight });
    if (flight) bassBubble(k, invitation, 380 + flight * 496, 462 - flight * 119,
      { scale: .36 + flight * .7, rot: -6 + (1 - flight) * 22 });
    label(k, '2:00 PM', 879, 172, { width: 242, rot: -4 });
  } else if (k.t < 30) {
    paperBackdrop(k, cream, ink);
    cutPaperBar(k, 701, 423, 957, 184, orange, -4);
    const stamp = k.p(24.8, 25.23, 'expoOut');
    label(k, 'SEEN BY 4', 665, 248 - (1 - stamp) * 102,
      { size: 83, width: 681, rot: -6 + 8 * (1 - stamp), fill: ink, color: cream });
    portraits(k, 690, 505, { stagger: 25.15 });
  } else {
    paperBackdrop(k, ink, deep);
    const spin = k.p(30.55, 33.8, 'inOut');
    cutPaperBar(k, 790, 365, 535, 390, deep, 9);
    bassClock(k, 805, 344, { scale: 1.78, hour: 60 + spin * 60, minute: spin * 720 });
    label(k, spin < .5 ? '2:00 PM' : '4:00 PM', 328, 387, { size: 57, width: 385, rot: -7 });
  }
}

function firstTyping(k) {
  const dot = dots[0];
  paperBackdrop(k, cream, deep);
  cutPaperBar(k, 666, 362, 1030, 215, ink, -7);
  label(k, '4:15 PM', 351, 189, { rot: -6, fill: ink, color: cream });
  bassTypingDots(k, 686, 366, { ...dot, scale: 1.28 });
  if (k.t >= dot.exit) label(k, 'REPLIED BY 0.', 705, 382,
    { size: 50, width: 560, rot: -7, fill: ink, color: cream });
}

function secondTyping(k) {
  const dot = dots[1];
  const tension = k.t < dot.exit ? k.p(44.55, 49.85, 'inOut') : 0;
  k.bg(ink);
  k.split([
    { pts: [[-12, -12], [565, -12], [454, 209], [499, 245], [309, 732], [-12, 732]], draw() {
      k.bg(orange);
      bassKyle(k, 191, 517, { scale: .97, tension, accent: cream, hands: false });
      bassArm(k, [236, 403], [275, 436 - tension * 63], [348, 352 - tension * 78], { reach: tension });
    } },
    { pts: [[565, -12], [980, -12], [839, 252], [878, 296], [704, 732], [309, 732],
      [499, 245], [454, 209]], draw() {
      k.bg(cream);
      cutPaperBar(k, 642, 327, 335, 273, ink, -23);
      bassTypingDots(k, 645, 332, { ...dot, scale: .68 });
      label(k, '6:00 PM', 579, 536, { size: 29, width: 211, rot: -8, fill: ink, color: cream });
    } },
    { pts: [[980, -12], [1292, -12], [1292, 732], [704, 732], [878, 296], [839, 252]], draw() {
      k.bg(deep);
      bassMatthew(k, 1093, 490, { scale: 1.01, flip: true, tension, fill: cream, accent: ink, hands: false });
      bassArm(k, [1025, 396], [986, 440 - tension * 69], [922, 362 - tension * 56],
        { fill: cream, reach: tension, flip: true });
    } }
  ], { gap: 13, color: ink });
}

function lastTyping(k) {
  const dot = dots[2], u = k.p(52, dot.exit, 'in');
  k.bg(ink);
  k.stage3d({ x: 640 + 30 * Math.sin(u * 5), y: 350, z: u * 415, roll: -8 + u * 17 }, [
    { z: 1650, draw() {
      bassClock(k, 640, 343, { scale: 2.52, hour: 232.5 + u * 367.5, minute: 270 + u * 1170 });
    } },
    ...[1340, 1110, 900, 700].map((z, i) => ({ z, draw() {
      const tilt = (i % 2 ? 1 : -1) * 7;
      k.layer({ x: 640, y: 340, rot: tilt }, () => {
        cutPaperBar(k, -505, 0, 520, 21, i % 2 ? deep : orange, -76);
        cutPaperBar(k, 530, 0, 519, 28, i % 2 ? orange : deep, -78);
        cutPaperBar(k, 13, -253, 1090, 15, deep, 2);
        cutPaperBar(k, 0, 263, 1100, 13, orange, -2);
      });
      const scale = .43 + i * .08;
      bassTypingDots(k, 640, i % 2 ? 173 - i * 16 : 469 + i * 9, { ...dot, scale });
    } }))
  ]);
  label(k, k.t < 59.3 ? '7:45 PM' : 'ALMOST 8:00 PM', 294, 538,
    { size: 30, width: 370, rot: -6, fill: cream });
}

function bulletTime(k) {
  const u = k.p(62, 76, 'inOut');
  const orbit = -.8 + u * 1.65;
  const squeeze = k.p(62, 63.8, 'inOut');
  const x = 625 + 168 * Math.sin(orbit), y = 324 + 20 * Math.cos(orbit * 1.9);
  const z = -175 + 200 * Math.sin(u * Math.PI) + u * 49;
  k.bg(cream);
  k.atTime(66.0, () => {
    k.stage3d({ x, y, z, roll: -11 + u * 22 }, [
      { z: 1600, draw() {
        cutPaperBar(k, 729, 390, 1290, 385, orange, -13);
        cutPaperBar(k, 848, 444, 1440, 42, deep, -13);
        bassMatthew(k, 1065, 475, { scale: 1.54, flip: true, tension: .82, hands: false });
      } },
      { z: 1050, draw() { bassThumbAboveSend(k, 651, 332, { part: 'key' }); } },
      { z: 1000, draw() { bassThumbAboveSend(k, 651, 332, { part: 'thumb' }); } },
      { z: 835, draw() {
        const frozen = k.p(65.65, 66.45, 'out');
        for (const [sx, sy, r] of [[420, 175, -26], [504, 141, -13], [765, 205, 40], [818, 268, 57]]) {
          k.layer({ x: sx, y: sy - frozen * 41, rot: r }, () =>
            k.poly([[0, -16], [11, 7], [3, 16], [-8, 8]], sx < 700 ? ink : deep));
        }
      } }
    ]);
  });
  k.letterbox(1280 / 720 + (2.39 - 1280 / 720) * squeeze, ink);
}

function resolution(k) {
  paperBackdrop(k, cream, deep);
  if (k.t < replyAt) {
    const press = k.p(tapAt - .3, tapAt, 'in');
    cutPaperBar(k, 560, 368, 1090, 286, deep, -8);
    bassThumbAboveSend(k, 628, 339, { press });
    label(k, '8:00 PM', 997, 186, { width: 262, rot: 6, fill: ink, color: cream });
  } else {
    const land = k.p(replyAt, replyAt + .33, 'expoOut');
    label(k, '8:00 PM', 865, 131, { width: 253, rot: -5, fill: ink, color: cream });
    bassThumbsUp(k, 854, 350 + 64 * (1 - land), { scale: 1.21 * (.72 + .28 * land), rot: -8 });
    bassKyle(k, 243, 544, { scale: 1.15, look: 1, hands: false });
    cutPaperBar(k, 306, 548, 399, 32, ink, 4);
  }
}

function credits(k) {
  paperBackdrop(k, orange, ink);
  const page = k.t < 88 ? 0 : 1;
  const start = 85 + page * 3;
  const movement = k.p(start, start + .44, 'expoOut');
  cutPaperBar(k, 665, 356, 1117, 318, ink, page ? 5 : -5);
  cutPaperBar(k, 660, 369, 1063, 4, orange, page ? 5 : -5);
  bassArm(k, [1386, 582], [1203, 574], [1110, 545 - movement * 12], { cuff: cream });
  const copy = page ? ['CUT & SCORED IN PAPER', 'A RIZZTV ORIGINAL'] : ['THE SUSPECTS', 'KYLE  /  MATTHEW'];
  k.kinetic(copy[0], 651, 306, { ...index, start: start + .1, stagger: .09, style: 'drop',
    size: 30, fill: cream });
  k.kinetic(copy[1], 642, 438, { ...display, start: start + .26, stagger: .13, style: 'rise',
    size: 63, fill: cream });
}

function stinger(k) {
  k.bg(ink);
  bassTypingDots(k, 640, 370, { ...dots[3], scale: .84 });
}

const lines = [
  { from: 2, to: 4.25, who: null, text: 'Four people. One group chat.' },
  { from: 6.1, to: 9.4, who: 'k', text: 'This should be easy.' },
  { from: 25.7, to: 28.7, who: null, text: 'Everybody saw it.' },
  { from: 32.8, to: 35.8, who: null, text: 'Nobody answered.' },
  { from: 37.5, to: 40.4, who: 'k', text: 'Here we go.' },
  { from: 46.85, to: 49.75, who: 'k', text: 'Here we go again.' },
  { from: 60.7, to: 63.25, who: null, text: 'Three false alarms.' },
  { from: 66.5, to: 70.6, who: 'm', text: 'Keep it casual.' },
  { from: 80.5, to: 84.35, who: null, text: 'Six hours later.' }
];

const opening = {
  bpm: 132, swing: .34, chords: 'Dm7 Gm7 Bb7 A7', beatsPerChord: 4, drumGain: .47,
  drums: { hat: 'X..x..x.x..x..x.', snare: '....x..-....X...', snap: '..........-.....' },
  parts: [{ voice: 'bass', mode: 'arp', octave: 2, pattern: 'X...x...x...x..-', gain: .54, length: 2.7 },
    { voice: 'piano', pattern: '...x......x..-..', octave: 4, gain: .38, pan: -.22 }],
  melody: [{ voice: 'brass', notes: 'D4:3 F4:1 Ab4:3 -:5 G4:2 D4:2 -:16', gain: .22, loop: true }]
};
const waiting = {
  bpm: 60, chords: 'Dm7 A7', drumGain: .43, drums: { wood: 'X...' },
  parts: [{ voice: 'bass', mode: 'root', octave: 2, pattern: 'x...-...', gain: .36, length: 3.6 }]
};
const pursuit = {
  bpm: 144, swing: .28, chords: 'Dm7 Eb7 Fm7 A7', beatsPerChord: 2, drumGain: .44,
  drums: { hat: 'x..x..x.x..x..x.', snare: '....X..-....x..-', snap: '..x......-.......', tom: '..............x-' },
  parts: [{ voice: 'bass', mode: 'arp', octave: 2, pattern: 'X...x...x..-x...', gain: .53, length: 2.1 },
    { voice: 'marimba', mode: 'fifth', octave: 5, pattern: '...x..x....x..x.', gain: .31, pan: .31 },
    { voice: 'piano', octave: 4, pattern: 'x......-.....x..', gain: .35, pan: -.24 }]
};
const suspended = {
  bpm: 96, chords: 'Dm7 Ebdim A7', drumGain: .42, drums: { tom: 'X...........x...', snap: '......x.........' },
  parts: [{ voice: 'bass', mode: 'root', octave: 2, pattern: 'X...x...x..-x...', length: 3.5, gain: .48 },
    { voice: 'brass', mode: 'chord', octave: 3, pattern: 'X...............', length: 13, gain: .44 },
    { voice: 'piano', mode: 'arp', octave: 5, pattern: '...x.......x..-.', gain: .24 }]
};
const flourish = {
  bpm: 138, swing: .29, chords: 'Dm7 Gm7 A7 Dm6', beatsPerChord: 2, drumGain: .43,
  drums: { hat: 'x..x..x.x..x..x.', snare: '....x........x..' },
  parts: [{ voice: 'bass', mode: 'arp', octave: 2, pattern: 'X...x...x...x...', length: 3.2, gain: .51 }],
  melody: [{ voice: 'piano', notes: 'D5:2 F5:2 Ab5:2 A5:4 -:2 C5:2 A4:2 D4+F4+A4+B4:16',
    gain: .35, loop: true }, { voice: 'brass', notes: 'D4:2 -:2 F4:2 Ab4:4 -:6 D4:13', gain: .23, loop: true }]
};

export default defineFilm({
  id: 'group-chat', title, tagline, seconds: 96, editorial: { mode: 'fiction' },
  cast: { m: W.cast.m, k: W.cast.k }, ads: [], lines,
  draw(k) {
    k.captionStyle = { bg: '#111111e8', fill: cream, accent: orange };
    if (k.t < 10) coldOpen(k);
    else if (k.t < 20) titleSequence(k);
    else if (k.t < 36) messageSent(k);
    else if (k.t < 44) firstTyping(k);
    else if (k.t < 52) secondTyping(k);
    else if (k.t < 62) lastTyping(k);
    else if (k.t < 76) bulletTime(k);
    else if (k.t < 85) resolution(k);
    else if (k.t < 91) credits(k);
    else stinger(k);
  },
  sound(s) {
    s.music(opening, { from: 0, to: 24.8, gain: .46 });
    s.music(waiting, { from: 24.8, to: 36, gain: .12 });
    s.music(pursuit, { from: 36, to: 62, gain: .50 });
    s.music(suspended, { from: 62, to: 76.48, gain: .56, fadeIn: 2.2, fadeOut: .13 });
    s.music(waiting, { from: 78, to: 85, gain: .10 });
    s.music(flourish, { from: 85, to: 91.4, gain: .51, fadeOut: .12 });
    s.music({ bpm: 120, chords: 'Dm6', melody: [
      { voice: 'marimba', notes: 'D5:2 F5:2 B4:3 -:3 F5:2 E5:2 D5:4 -:2 D4+F4+A4+B4:4', gain: .46 },
      { voice: 'brass', notes: '-:20 D3+A3:4', gain: .26 }
    ] }, { from: 92, to: 95, gain: .38 });
    [10.14, 10.83, 11.49].forEach((at, i) => s.q('paper_tear', at, { gain: .23, pan: i % 2 ? .42 : -.42 }));
    s.q('commercial_whoosh_in', sendAt, { gain: .53, pan: .35 });
    s.q('clipboard_clack', 25.05, { gain: .36 });
    for (const { start, beat, exit } of dots) {
      for (let i = 0; i < 3; i++) s.q('commercial_pop', start + i * beat / 3,
        { gain: .24, pan: (i - 1) * .44, rate: .88 + i * .12 });
      s.q('paper_tear', exit - .1, { gain: .35, rate: 1.37 });
    }
    s.q('whoosh_slow', 62, { gain: .52, pan: -.23 });
    s.q('riser_long', 71.8, { gain: .44 });
    s.q('light_switch', tapAt, { gain: .35 });
    s.q('commercial_sparkle', replyAt, { gain: .51, rate: 1.3 });
  }
});
