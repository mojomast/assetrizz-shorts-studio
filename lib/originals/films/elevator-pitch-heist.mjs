import { defineFilm, mix } from '../cine.mjs';
import { asset, place } from '../../assets/index.mjs';

const GOLD = '#ffd376';
const INK = '#111d24';
const CREAM = '#fff0d2';
const MONO = 'DejaVu Sans Mono';
const DISPLAY = 'Anton';

const floorChanges = [[7, 'G'], [29, '1'], [56, '1½'], [69, '2'], [96, '41'], [100, '42'], [126, '↓']];
const floorAt = t => floorChanges.reduce((floor, [at, label]) => t >= at ? label : floor, 'G');

function disclosure(k) {
  k.rr(992, 19, 260, 34, 17, '#101a23', { stroke: '#f8d694', width: 1 });
  k.text('FICTION · SYNTHETIC', 1122, 42, { font: MONO, size: 19, fill: CREAM });
}

function indicator(k, x, y, scale = 1, label = floorAt(k.t)) {
  [...label].forEach((text, i) => {
    place(k, 'prop.split-flap-digit', x + (i - (label.length - 1) / 2) * 177 * scale, y + 106 * scale, { scale, text });
  });
}

function lift(k) {
  place(k, 'set.lift-interior');
  k.rect(0, 0, 1280, 720, '#233c522c');
  indicator(k, 640, 109, .34);
}

function relic(k, x, y, scale = 1, rot = 0) {
  k.layer({ x, y, scale, rot }, () => {
    k.poly([[-77, 0], [33, -58], [77, -36], [77, 0]], '#bd752a', { stroke: '#442c18', width: 4 });
    k.poly([[-77, 0], [-31, -2], [77, -36], [33, -58]], '#ffd57a');
    k.poly([[-31, -2], [77, -36], [77, 0]], '#8a5021');
    k.line([[-53, -6], [34, -50], [61, -37]], '#fff3bc', 4);
  });
}

function display(k, imagined) {
  place(k, imagined ? 'set.laser-vault' : 'set.marble-column-hall', 640, 720, { plinth: false });
  place(k, 'prop.white-plinth', 640, 584, { scale: 1.28 });
  place(k, 'prop.velvet-display-cushion', 640, 407, { scale: .42 });
  relic(k, 640, 352, 1.28);
  asset('shot.lint-motes').run(k, { count: 18, color: GOLD });
  k.spot([[640, 335, 375]], { dark: imagined ? .73 : .43 });
  k.rr(411, 465, 458, 76, 6, INK, { stroke: GOLD, width: 2 });
  k.text('THE GILT WEDGE', 640, 495, { font: DISPLAY, size: 28, fill: GOLD });
  k.text(imagined ? 'ONE OF A KIND' : 'FIRST DOORSTOP IN THE COLLECTION', 640, 525, { font: MONO, size: 19, fill: CREAM });
}

function lobby(k) {
  const close = 1 - k.p(5.65, 6.65, 'inOut');
  place(k, 'set.marble-column-hall');
  k.rect(0, 0, 1280, 720, '#19323942');
  k.rr(426, 120, 428, 440, 8, '#342623', { stroke: GOLD, width: 7 });
  const c = k.ctx;
  c.save();
  c.beginPath();
  c.rect(430, 124, 420, 432);
  c.clip();
  k.actor('g', 640, 585, 1.03, { motion: 'warm', from: 3.2 });
  for (const side of [-1, 1]) {
    place(k, 'prop.lift-door', 640 + side * (102 + close * 218), 558, { scale: 1.02 });
  }
  c.restore();
  const stumble = k.p(5.45, 6.1, 'out') - k.p(6.12, 6.72, 'inOut');
  k.actor('m', 328 + 56 * stumble, 675, 1.03, { motion: 'concerned', from: 3.2, gaze: 'right', rot: 12 * stumble });
  k.actor('k', 982, 681, 1.06, { motion: 'shy', from: 3.2, gaze: 'left' });
  k.actor('a', 133, 657, .88, { motion: 'shy', from: 3.2, gaze: 'right' });
  place(k, 'prop.tool-bag', 1089, 655, { scale: .9 });
  indicator(k, 640, 72, .35, 'G');
}

function title(k) {
  place(k, 'set.heist-sunburst', 640, 720, { colors: ['#145255', '#247777'] });
  const shut = k.p(7, 7.85, 'inOut');
  for (const side of [-1, 1]) {
    const x = 640 + side * mix(990, 260, shut);
    place(k, 'prop.lift-door', x, 560, { scale: 2.57 });
  }
  k.rr(313, 166, 654, 356, 34, INK, { stroke: GOLD, width: 5 });
  k.text('A NIGHT AT THE KETTLEWICK MUSEUM', 640, 220, { font: MONO, size: 22, fill: GOLD });
  k.text('FLOOR', 481, 370, { font: DISPLAY, size: 94, fill: CREAM, max: 285 });
  indicator(k, 813, 331, .88, k.t < 8.4 ? '00' : '42');
  k.text('Going up was the easy part.', 640, 476, { size: 28, fill: CREAM });
  k.letterbox(2.18, INK);
}

function plan(k) {
  place(k, 'set.blueprint-floor-plan');
  k.text('MATTHEW’S ONE-PAGE PLAN', 640, 78, { font: MONO, size: 27, fill: CREAM });
  const u = k.p(12, 14.2, 'inOut');
  k.line([[283, 350], [mix(283, 968, u), 350]], GOLD, 7, { dash: [14, 10] });
  for (const [x, label] of [[322, 'LIFT'], [650, 'UP'], [954, 'WEDGE']]) {
    k.circle(x, 350, 44, INK, { stroke: GOLD, width: 3 });
    k.text(label, x, 357, { font: MONO, size: 20, fill: GOLD });
  }
  k.rr(442, 454, 416, 55, 8, '#132641');
  k.text('ESTIMATED TIME: ONE MINUTE', 650, 490, { font: MONO, size: 21, fill: CREAM });
}

function crew(k, cam = {}, start = 19, mode = 'idle') {
  k.bg('#23313a');
  k.stage3d(cam, [
    { z: 1260, draw: () => k.layer({ x: 640, y: 360, scale: 1.56 }, () => k.layer({ x: -640, y: -360 }, () => lift(k))) },
    { z: 1000, draw: () => {
      for (const [id, x, size, gaze] of [['m', 254, .99, 'right'], ['k', 481, 1.01, 'right'], ['a', 728, .94, 'right'], ['g', 1000, 1, 'left']]) {
        k.actor(id, x, 646, size, { from: start, motion: id === 'g' ? 'present' : mode, gaze });
      }
      place(k, 'prop.tool-bag', 132, 627, { scale: .72 });
      k.rr(1103, 359, 48, 77, 7, '#344953', { stroke: '#91a0a0', width: 2 });
      place(k, 'prop.walkie-talkie', 1127, 425, { scale: .61 });
    } },
  ]);
  k.grade(k.t < 100 ? 'cold' : 'golden', .38);
}

function face(k, id, x, start, motion, { scale = 1.8, color = '#244557', y = 958 } = {}) {
  k.bg(k.lin(0, 0, 0, 720, color, INK));
  k.actor(id, x, y, scale, { from: start, motion, shadow: false });
  k.vignette(.3);
}

function controls(k, label = 'PLEASE WAIT', start = 29) {
  k.bg(k.lin(0, 0, 1280, 720, '#203240', '#65777b', '#273742'));
  k.rr(343, 96, 594, 454, 24, INK, { stroke: '#89a6a6', width: 9 });
  indicator(k, 640, 229, .95);
  place(k, 'prop.big-red-button', 640, 395 + 10 * Math.sin(Math.PI * k.p(start, start + .35, 'linear')), { scale: .97 });
  k.text(label, 640, 501, { font: MONO, size: 28, fill: GOLD });
  k.ring(640, 384, start, { color: GOLD, r: 100, dur: .7 });
}

function booth(k) {
  place(k, 'set.monitoring-booth');
  k.grade('nightVision', .46);
  k.actor('g', 737, 665, 1.2, { motion: 'present', from: 34 });
  place(k, 'prop.steaming-mug', 472, 491, { scale: 1.2 });
  place(k, 'prop.star-badge', 849, 495, { scale: .85, rot: -12 });
  k.nameCard('REN', 'SECURITY / LIFT ENTHUSIAST', 34, 40, { x: 155, y: 520, color: GOLD });
}

function interview(k) {
  k.split([
    { pts: [[0, 0], [650, 0], [590, 720], [0, 720]], draw: () => face(k, 'g', 305, 40, 'warm', { color: '#476659' }) },
    { pts: [[650, 0], [1280, 0], [1280, 720], [590, 720]], draw: () => face(k, 'a', 942, 40, 'deadpan', { color: '#405777' }) },
  ], { gap: 8, color: GOLD });
  k.letterbox(2.16, INK);
}

function inventory(k) {
  k.bg(k.lin(0, 0, 0, 720, '#2a424d', '#102731'));
  k.rr(126, 148, 1028, 403, 22, '#314f59', { stroke: GOLD, width: 3 });
  place(k, 'prop.tool-bag', 368, 425, { scale: 2.2 });
  place(k, 'prop.triangle-sandwich', 643, 329, { scale: 2.7, rot: -8 });
  place(k, 'prop.pass-lanyard', 904, 369, { scale: 1.28, rot: 12 });
  k.text('THE BAG', 372, 480, { font: MONO, size: 22, fill: CREAM });
  k.text('THE ALIBI', 643, 480, { font: MONO, size: 22, fill: CREAM });
  k.text('THE VISITOR PASS', 922, 480, { font: MONO, size: 22, fill: CREAM });
}

function stranded(k) {
  crew(k, k.vertigo(k.p(50, 55, 'inOut'), { to: 610 }), 50, 'concerned');
  k.blinds({ alpha: .14 });
  k.letterbox(2.3, INK);
}

function eternity(k) {
  controls(k, k.t < 61 ? 'BETWEEN FLOORS' : 'STILL BETWEEN FLOORS', 56);
  place(k, 'prop.out-of-order-sign', 927, 439, { scale: .73, rot: -13, top: 'OUT OF', bottom: 'HURRY' });
}

function standoff(k) {
  asset('shot.triple-standoff').run(k, {
    start: 69, hits: [0, .6, 1.2], color: GOLD,
    panels: [
      () => face(k, 'm', 640, 69, 'surprised', { scale: 1.57, y: 886 }),
      () => face(k, 'k', 640, 69, 'surprised', { scale: 1.57, y: 886, color: '#71503c' }),
      () => face(k, 'a', 640, 69, 'deadpan', { scale: 1.57, y: 886, color: '#465777' }),
    ],
  });
}

function cabaret(k) {
  const verse = k.t < 78 ? 0 : k.t < 83 ? 1 : k.t < 88 ? 2 : 3;
  place(k, 'set.heist-sunburst', 640, 720, { colors: ['#49244a', '#843863'] });
  const aim = [640, 382, 895, 640][verse];
  const beat = (k.t - 73) * Math.PI * 4;
  k.ellipse(aim, 573, 228, 30, '#fdd7a65e');
  if (verse === 1) {
    k.actor('m', 382, 565, .98, { motion: 'bow', from: 78 });
    k.actor('g', 629, 561, .83, { motion: 'present', from: 78 });
    k.actor('a', 895, 565, .92, { motion: 'skeptical', from: 78 });
  } else if (verse === 2) {
    k.actor('k', 411, 565, 1.03, { motion: 'present', from: 83 });
    k.actor('g', 644, 561, .83, { motion: 'present', from: 83 });
    place(k, 'prop.triangle-sandwich', 895, 320 + 16 * Math.cos(beat / 2), { scale: 4.6, rot: 16 * Math.sin(beat / 4) });
    asset('shot.speed-lines').run(k, { start: 83, end: 88, x: 895, y: 320, count: 16, color: '#ffdb8977' });
  } else {
    k.actor('g', 640, 599, 1.06, { motion: verse ? 'bow' : 'present', from: verse ? 88 : 73 });
  }
  k.spot([[aim, 319, 470]], { dark: .6 });
  const heading = ['REN’S LIFT ORIENTATION', 'ONE STEP TO THE LEFT', 'TWO TRIANGLES TO THE RIGHT', 'PLEASE EXIT IN SINGLE FILE'][verse];
  k.rr(255, 92, 770, 71, 10, INK, { stroke: GOLD, width: 3 });
  k.text(heading, 640, 138, { font: DISPLAY, size: 36, fill: GOLD });
  k.letterbox(2.16, INK);
}

function arrival(k) {
  place(k, 'set.marble-column-hall');
  k.rr(341, 123, 598, 466, 16, INK, { stroke: GOLD, width: 8 });
  const c = k.ctx;
  c.save();
  c.beginPath();
  c.rect(348, 128, 584, 458);
  c.clip();
  k.rect(348, 128, 584, 458, k.lin(0, 130, 0, 585, '#edba71', '#694936'));
  k.actor('g', 638, 608, 1.08, { motion: 'present', from: 100 });
  const opening = k.p(100.15, 102.6, 'inOut');
  for (const side of [-1, 1]) {
    place(k, 'prop.lift-door', 640 + side * (145 + 307 * opening), 589, { scale: 1.47 });
  }
  c.restore();
  indicator(k, 640, 73, .38, '42');
  k.grade('golden', .45);
}

function payoff(k) {
  place(k, 'set.marble-column-hall');
  const wedge = k.p(116.35, 117.15, 'inOut');
  k.rr(456, 134, 368, 448, 8, INK, { stroke: GOLD, width: 7 });
  place(k, 'prop.lift-door', 538, 580, { scale: .86 });
  place(k, 'prop.lift-door', 742, 580, { scale: .86 });
  k.actor('m', 347, 645, 1.05, { motion: 'surprised', from: 115 });
  k.actor('g', 928, 650, 1.06, { motion: 'bow', from: 116.15 });
  relic(k, mix(854, 655, wedge), mix(435, 590, wedge), .72, -9 * (1 - wedge));
  k.ring(655, 566, 117.15, { color: GOLD, r: 98 });
}

function credits(k) {
  k.bg(INK);
  k.rect(300, 90, 5, 510, GOLD);
  k.rect(975, 90, 5, 510, GOLD);
  k.rr(433, 82, 414, 74, 12, '#213a42', { stroke: GOLD, width: 2 });
  k.text('FLOOR 42', 640, 130, { font: DISPLAY, size: 40, fill: GOLD });
  const c = k.ctx;
  c.save();
  c.beginPath();
  c.rect(310, 172, 660, 426);
  c.clip();
  k.credits(['Matthew · The Plan', 'Kyle · The Bag', 'Maude · The Objection', 'Ren · The Long Way Up'], 119.35, 125.5, { size: 31 });
  c.restore();
}

const shots = [
  [0, k => display(k, true)], [3.2, lobby], [7, title], [12, plan],
  [16, k => face(k, 'a', 640, 16, 'deadpan')],
  [19, k => crew(k, { z: 55 * k.p(19, 24) }, 19, 'shy')],
  [24, k => face(k, 'g', 640, 24, 'warm', { color: '#466d68' })],
  [29, k => controls(k)], [34, booth], [40, interview], [45, inventory],
  [50, stranded], [56, eternity],
  [64, k => face(k, 'k', 640, 64, 'concerned', { color: '#694d49' })],
  [69, standoff], [72.79, k => k.whip(73, standoff, cabaret, { dur: .42 })],
  [73.21, cabaret], [93, k => crew(k, { z: 25 }, 93, 'surprised')],
  [96, k => controls(k, 'NEXT STOP: FLOOR 42', 96)], [100, arrival],
  [105, k => display(k, false)], [111, k => face(k, 'g', 640, 111, 'present', { color: '#6d5d46' })],
  [115, payoff], [119.35, credits], [125.5, k => controls(k, 'RETURN TRIP', 126)],
  [128, k => face(k, 'g', 640, 128, 'warm', { color: '#466d68' })],
];

const lines = [
  [.12, 3.14, 'm', 'Tonight we take the Gilt Wedge. No one sees us.'],
  [3.25, 6.35, 'g', 'Hold the lift! I can see all three of you.'],
  [12.05, 15.65, 'm', 'Floor 42. Grab the wedge. Back before anybody blinks.'],
  [16.06, 18.87, 'a', 'You wrote “grab” over the fire exit.'],
  [19.2, 21.4, 'g', 'Evening. What brings you in?'],
  [21.55, 23.8, 'k', 'Nothing. This is my lunch bag.'],
  [24.05, 26.67, 'g', 'I’m Ren. I do security and lift history.'],
  [26.71, 28.95, 'g', 'Want the short version?'],
  [29.18, 31.4, 'm', 'Very much. Floor 42, please.'],
  [31.5, 33.96, 'g', 'Great. It starts before electricity.'],
  [34.1, 37.25, 'g', 'I asked for a swivel chair. They gave me the lift.'],
  [37.4, 39.9, 'g', 'Either way, I get to sit with people.'],
  [40.06, 42.63, 'g', 'Anybody here to see something special?'],
  [42.7, 44.95, 'a', 'We’re just trying to get out.'],
  [45.11, 47.32, 'k', 'I actually did pack a sandwich.'],
  [47.45, 49.75, 'm', 'That was supposed to be a decoy.'],
  [50.02, 53.05, 'g', 'We’ve stopped. The lift does this when it rests.'],
  [53.13, 55.92, 'm', 'Can we make it feel more ambitious?'],
  [56.1, 58.87, 'g', 'Wait for the number. That’s the signal.'],
  [59.04, 61.85, 'a', 'It went from one to one and a half.'],
  [62, 63.95, 'g', 'I painted that half myself.'],
  [64.04, 66.36, 'k', 'I vote we eat the emergency lunch.'],
  [66.4, 68.97, 'k', 'We can start planning lunch after that.'],
  [69.35, 72.72, 'g', 'Oh! It moves faster when I do the orientation number.'],
  [73.6, 77.45, 'g', 'Welcome, welcome, mind the gap!'],
  [78.35, 81.75, 'g', 'One step left and face the map!'],
  [83.32, 87.55, 'g', 'If your lunch has lost its shape…'],
  [88.35, 92.75, 'g', 'That’s what all the napkins are for!'],
  [93.2, 95.75, 'a', 'That didn’t rhyme with anything.'],
  [96.2, 99.3, 'g', 'No. But you didn’t notice floors three to forty.'],
  [100.4, 103.75, 'm', 'Finally. Everyone act like normal museum people.'],
  [105.2, 107.85, 'k', 'Is the Gilt Wedge just a doorstop?'],
  [108, 110.85, 'a', 'Not just a doorstop. The first doorstop.'],
  [111.15, 114.66, 'g', 'The curator says keep the lift open. Can you pass it?'],
  [115.03, 117, 'm', 'That was our whole heist.'],
  [117.2, 119.25, 'g', 'Thanks for volunteering.'],
  [125.65, 127.94, 'k', 'So. Down should be quicker.'],
  [128.15, 131.9, 'g', 'Usually. Want to hear how I got my swivel chair?'],
].map(([from, to, who, text]) => ({ from, to, who, text }));

export default defineFilm({
  id: 'elevator-pitch-heist',
  title: 'FLOOR 42',
  tagline: 'Going up was the easy part.',
  seconds: 132,
  editorial: { mode: 'fiction' },
  cast: {
    m: asset('character.matthew-hoodie'),
    k: asset('character.kyle-hoodie'),
    a: { ...asset('character.maude'), name: 'Maude' },
    g: { ...asset('character.officer-marchetti'), name: 'Ren' },
  },
  ads: [],
  lines,
  draw(k) {
    let shot = shots[0][1];
    for (const [at, draw] of shots) {
      if (k.t < at) break;
      shot = draw;
    }
    shot(k);
    disclosure(k);
    k.captionStyle = { accent: GOLD, bg: '#101a23ee', size: 30, y: 661 };
  },
  sound(s) {
    for (const [id, from, to, gain] of [
      ['noir-sneak', 0, 29, .4], ['lounge-airline', 29, 50, .34],
      ['noir-held-breath', 50, 73, .38], ['musical-opening-number', 73, 93, .59],
      ['lounge-airline', 93, 105, .28], ['noir-epilogue', 105, 125.5, .44],
      ['lounge-airline', 125.5, s.seconds, .29],
    ]) s.music(asset(`music.${id}`).tune, { from, to, gain });
    s.bed('amb_studio_room', 0, s.seconds, .19);
    for (const [id, at] of [
      ['door-arrival', 3.2], ['standoff-hits', 69], ['record-scratch-stop', 93],
      ['wish-granted', 100], ['stamp-approval', 116.95],
    ]) asset(`sound.${id}`).cue(s, at);
    for (const [at] of floorChanges) {
      s.q('light_switch', at, { gain: .35, pan: .2 });
    }
    s.q('door_close', 6.65, { gain: .36 });
    s.q('light_switch', 8.4, { gain: .54 });
    s.q('microwave_ding', 126, { gain: .3, rate: .78 });
  },
});
