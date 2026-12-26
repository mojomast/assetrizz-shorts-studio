import {defineFilm, mix, TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import * as B from './brick-and-shorty-art.mjs';

const title = 'The Sock Singularity';
const lines = [
  [0.4, 4.8, 'brick', 'Pay attention, Shorty. This is how a science teacher folds laundry.'],
  [5.4, 9.6, 'shorty', 'Grandpa, it folded the socks out of our universe.'],
  [15.2, 19.7, 'dana', 'Dad, you live in my garage. That is not a research grant.'],
  [20.2, 24.7, 'gil', 'Those are my dress socks! I need them for my interview.'],
  [25.1, 28.4, 'mags', 'My brother used to do this with the toaster.'],
  [30.1, 33.8, 'brick', 'Come on, kid. Bring your outside nose.'],
  [36, 39.7, 'shorty', 'Is that where all the missing socks go?'],
  [40.2, 44.6, 'grey', 'Welcome to the Sock Galaxy. Please declare your feet.'],
  [45.1, 49.7, 'brick', 'Two each. Unless he lost one since breakfast.'],
  [50.2, 54.8, 'grey', 'Matching pair. Suspicious. I impounded them on Neptune.'],
  [55.2, 59.6, 'shorty', 'Could you arrest my math homework too?'],
  [60.2, 64.6, 'grey', 'Purple gate to the dock. Keep your receipt.'],
  [66, 69.8, 'shorty', 'You left your saucer in the sock universe?'],
  [75.2, 79.6, 'shorty', 'Zone Four. Does Neptune have four zones?'],
  [80.3, 84.7, 'mothman', 'One zone. Three signs sold separately.'],
  [85.1, 89.7, 'brick', 'Here for two socks. Navy blue. Tiny golden ducks.'],
  [90.2, 94.6, 'mothman', 'Describe the odor for proof of ownership.'],
  [95.1, 99.6, 'shorty', 'Grandpa, read the whole form out loud.'],
  [100.1, 104.6, 'brick', 'I certify that these socks have not been washed.'],
  [105.2, 109.6, 'mothman', 'Odor match. Impressive. Unpleasant, but impressive.'],
  [110.1, 114.7, 'mothman', 'The whole bin matches. Take it. Please take it.'],
  [115.2, 119.7, 'shorty', 'Quick! Make a portal the size of a hamper!'],
  [120.2, 123.8, 'brick', 'Stand back. I am setting it to family load.'],
  [126, 129.8, 'dana', 'Dad. Why is it snowing socks?'],
  [130.2, 134.7, 'gil', 'My ducks! I told the interviewer they were lucky.'],
  [135.2, 139.7, 'mags', 'Your interview was yesterday. You got the job.'],
  [140.2, 144.7, 'gil', 'Yes. At a laundromat. I start with the lost and found.'],
].map(([from, to, who, text]) => ({from, to, who, text}));

const ink = '#160e28';
const mint = '#bdffbf';
const peach = '#ffd073';
const dressColors = {body: ['#5673ad', '#344a81', '#202d59'], patch: '#23204a', stripe: '#ddb34e', trim: '#eacb7a', tag: ''};
const gates = [30.4, 35, 62, 65, 120.5, 124.5];
const transfers = [35, 65, 124.5];
const gulps = [29, 98.1];

function panel(k, text, x, y, w, color = mint) {
  k.rr(x - w / 2, y - 34, w, 48, 8, '#16132bf5', {stroke: color, width: 2});
  k.circle(x - w / 2 + 16, y - 10, 4, color);
  k.text(text, x + 6, y, {size: 25, weight: 800, fill: color});
}

function sock(k, x, y, scale, rot, flip = false) {
  place(k, 'prop.hero-sock', x, y, {scale, rot, flip, colors: dressColors});
  k.layer({x, y, scale, rot, sx: flip ? -1 : 1}, () => {
    k.ellipse(-1, 20, 17, 10, '#ffd073');
    k.circle(-12, 11, 7, '#ffd073');
    k.poly([[-18, 10], [-26, 13], [-18, 15]], '#ff945b');
    k.circle(-13, 10, 1.5, ink);
  });
}

function brick(k, x, y, {scale = 1, flip = false, ...pose} = {}) {
  B.gas(k, lines, x + (flip ? 68 : -68) * scale, y - 138 * scale, {scale: .78 * scale, dir: flip ? 1 : -1});
  B.brick(k, x, y, {scale, flip, talk: B.talking(k, lines, 'brick'), ...pose});
}

function shorty(k, x, y, pose = {}) {
  B.shorty(k, x, y, {talk: B.talking(k, lines, 'shorty'), ...pose});
}

function coldOpen(k) {
  const pull = k.p(4.65, 7.8, 'in');
  k.cam({x: 640, y: 355, zoom: 1 + .07 * k.p(0, 4) + .04 * pull, shake: k.on(5, 7.8) ? 4 : 0}, () => {
    B.garage(k);
    k.rr(582, 290, 186, 249, 28, '#655c80', {stroke: ink, width: 7});
    k.rr(596, 304, 158, 42, 10, '#282037');
    k.text('FOLD-O-TRON', 676, 333, {size: 20, weight: 900, fill: peach});
    k.circle(675, 427, 69, '#aaa0c1', {stroke: ink, width: 5});
    k.circle(675, 427, 53, '#211637');
    B.portal(k, 675, 427, {r: 60, open: .1 + .9 * k.p(4.5, 5.2)});
    place(k, 'prop.laundry-basket', 863, 555, {scale: 1.1});
    if (k.t < 7.8) for (const i of [0, 1]) {
      sock(k, mix(841 + i * 50, 675, pull), mix(460 + i * 33, 427, pull) - 180 * Math.sin(pull * Math.PI), .27 * (1 - pull), -30 + i * 54 + pull * 430, !!i);
    }
    brick(k, 354, 570, {scale: 1.07, pose: k.t < 4.65 ? 'point' : 'panic'});
    shorty(k, 1060, 559, {scale: 1.07, flip: true, pose: k.t < 5 ? 'stand' : 'panic'});
    k.burst(675, 427, 7.8, {color: '#e9acff', r1: 175});
  });
  if (k.t >= 7.8) panel(k, 'FOLDED OUT OF EXISTENCE', 675, 256, 395, peach);
}

function familyVisit(k) {
  B.garage(k);
  const gil = k.on(20, 25);
  B.family(k, 'dana', gil ? 830 : 705, 584, .97, {gaze: 'left', motion: 'arms-folded', emotion: 'impatient'});
  B.family(k, 'gil', gil ? 581 : 886, 583, gil ? 1.12 : .9, {gaze: 'left', motion: gil ? 'flail' : 'concerned', from: 20.2, emotion: 'nervous'});
  B.family(k, 'mags', 1092, 573, .94, {gaze: 'left', motion: k.on(25, 28.5) ? 'shrug' : 'idle', from: 25.1, emotion: 'deadpan'});
  brick(k, 295, 580, {scale: 1.04, face: 'dazed', pose: k.on(gulps[0], 30) ? 'drink' : 'slump', hold: 'flask'});
  shorty(k, 460, 569, {scale: .78, pose: 'shrug'});
}

function garageGate(k) {
  B.garage(k);
  const walk = k.p(33.8, 35, 'in');
  const shot = {x: 645, y: 319, tx: 918, ty: 352, r: 148, inside: q => B.world(q, 'socks')};
  B.portalShot(k, gates[0], 35.4, shot);
  brick(k, mix(435, 905, walk), mix(563, 453, walk), {scale: 1 - .38 * walk, pose: k.t < 33.8 ? 'shoot' : 'run', alpha: 1 - walk});
  shorty(k, mix(230, 866, walk), mix(563, 453, walk), {scale: .91 - .36 * walk, pose: k.t < 33.8 ? 'panic' : 'run', alpha: 1 - walk});
}

function dockFloor(k, from, color) {
  k.poly([[330, from], [950, from], [1280, 710], [0, 710]], color, {stroke: '#16172e', width: 5});
  for (const x of [160, 490, 790, 1120]) k.line([[mix(330, 950, x / 1280), from], [x, 710]], '#786ea251', 3);
  k.line([[125, 600], [1155, 600]], '#c1b1f560', 3);
}

function counter(k, x, width, label, color = mint) {
  k.rr(x - width / 2, 444, width, 140, 12, '#27243b', {stroke: '#0e0b20', width: 6});
  k.rr(x - width / 2 - 12, 433, width + 24, 22, 8, '#716c90', {stroke: ink, width: 4});
  panel(k, label, x, 513, width - 32, color);
}

function sockCustoms(k) {
  B.world(k, 'socks');
  dockFloor(k, 475, '#332968');
  if (k.t < 40) {
    const u = k.p(35, 35.8);
    B.portal(k, 170, 332, {r: 118, open: 1 - k.p(35.7, 37.4), inside: B.garage});
    brick(k, mix(175, 515, u), 566, {scale: .95, pose: k.t < 35.8 ? 'run' : 'stand'});
    shorty(k, mix(175, 720, u), 565, {scale: 1, pose: k.t < 35.8 ? 'run' : 'point'});
    panel(k, 'SOCK GALAXY', 640, 126, 280);
    return;
  }
  if (k.on(55, 60)) {
    k.rect(0, 0, 1280, 720, '#1c102c80');
    shorty(k, 302, 654, {scale: 1.68, pose: 'point'});
    k.layer({x: 805, y: 326, rot: -7}, () => {
      k.rr(-225, -148, 450, 290, 6, '#efe1c1', {stroke: ink, width: 6});
      k.text('SOCK IMPOUND RECEIPT', 0, -76, {size: 29, fill: ink, weight: 900});
      for (const y of [-42, -7, 28, 63]) k.line([[-176, y], [176, y]], '#a59ab3', 3);
      k.layer({rot: -9, y: 30, scale: 1 + .23 * Math.sin(Math.PI * k.p(55.7, 56.05)), alpha: k.p(55.7, 55.85)}, () => {
        k.rr(-168, -33, 336, 63, 5, '#efe1c1', {stroke: '#9d3153', width: 6});
        k.text('NEPTUNE · ZONE 4', 0, 13, {size: 30, weight: 900, fill: '#9d3153'});
      });
      k.burst(172, 40, 55.7, {color: peach, r1: 125});
    });
    return;
  }
  B.alien(k, 'grey', 880, 535, 1.01, {gaze: 'left', motion: 'present', emotion: 'deadpan'});
  brick(k, 334, 575, {scale: .95, pose: k.on(45, 50) ? 'shrug' : 'stand'});
  shorty(k, 510, 565, {scale: .85});
  counter(k, 865, 364, 'ODD SOCKS OFFICE');
  place(k, 'prop.clipboard', 922, 427, {scale: .8, rot: 22});
  if (k.t < 55) {
    const u = k.p(51.7, 53.8, 'in');
    sock(k, mix(1100, 1190, u), mix(321, 225, u), .32 * (1 - u), 16 + 270 * u);
    sock(k, mix(1136, 1190, u), mix(372, 225, u), .27 * (1 - u), -15 + 220 * u, true);
    B.portal(k, 1190, 225, {r: 61, open: k.inOut(51.35, 54.8, .3, .38)});
  }
  if (k.t >= 62) B.portal(k, 173, 313, {r: 112, open: k.p(62, 62.6, 'back'), inside: q => {
    B.world(q, 'ramp');
    B.saucer(q, 173, 335, {scale: .36, crew: false});
  }});
}

function flight(k) {
  if (k.t < 70) {
    B.world(k, 'ramp');
    const u = k.p(65, 70, 'in');
    B.saucer(k, mix(390, 1080, u), mix(445, 250, u), {scale: mix(1.35, .48, u), rot: -6 - u * 5, talk: 'shorty', smoke: .8});
    return;
  }
  if (k.t < 75) {
    B.world(k, 'space');
    const u = k.p(70, 75, 'linear');
    for (let i = 0; i < 34; i++) {
      const x = 1380 - ((k.rnd(i, 7) * 1580 + u * (600 + 300 * k.rnd(i, 8))) % 1580);
      const y = 38 + k.rnd(i, 9) * 570;
      k.line([[x, y], [x + 74, y + 18]], '#bad5ff66', 2 + k.rnd(i, 10) * 3);
    }
    B.ufo(k, mix(1500, -170, u), 159, {scale: .58});
    B.saucer(k, mix(290, 1000, u), 330 + 75 * Math.sin(u * TAU), {scale: 1.34 - .45 * u, rot: 12 * Math.sin(u * TAU), smoke: .9});
    return;
  }
  B.world(k, 'neptune');
  const u = k.p(75, 80, 'out');
  B.saucer(k, mix(1250, 447, u), mix(325, 542, u), {scale: .89, flip: true, talk: 'shorty', smoke: .2, hover: 1 - u});
  k.ring(450, 548, 79.1, {color: '#bde7fc', r: 101, dur: .8});
}

function odorMeter(k, x, y, scale, read, passed) {
  k.layer({x, y, scale}, () => {
    k.line([[133, 97], [133, 45], [100, 45]], '#11162c', 14);
    k.rr(0, 0, 144, 64, 12, '#1b2139', {stroke: '#809bb7', width: 4});
    k.text('ODOR', 71, 26, {size: 21, fill: '#e2eafb'});
    for (let i = 0; i < 7; i++) k.rr(16 + 16 * i, 35, 11, 17, 3, passed ? mint : i < read * 7 ? peach : '#505568');
  });
}

function sniffInstructions(k) {
  const passed = k.t >= 105;
  B.world(k, 'neptune');
  k.rect(0, 0, 1280, 720, '#170f2f88');
  k.circle(883, 325, 295, k.rad(883, 325, 295, '#6dbde970', '#6dbde900'));
  B.alien(k, 'mothman', 910, 837, 1.82, {gaze: 'left', motion: passed ? 'concerned' : 'present', from: passed ? 105 : 90, emotion: passed ? 'nervous' : 'deadpan'});
  k.rr(225, 342, 480, 243, 21, '#24233c', {stroke: ink, width: 8});
  odorMeter(k, 266, 205, 2.65, 0, passed);
  panel(k, passed ? 'ODOR MATCH' : 'SNIFF TO CLAIM', 461, 482, 326, passed ? mint : peach);
  if (passed) k.burst(646, 334, 105, {color: mint, r1: 135, dur: .9});
}

function ownershipForm(k) {
  B.world(k, 'neptune');
  k.rect(0, 0, 1280, 720, '#170f2fb8');
  brick(k, 292, 692, {scale: 1.35, flip: true, pose: k.on(gulps[1], 99.4) ? 'drink' : 'stand', hold: 'flask'});
  shorty(k, 501, 651, {scale: 1.18, pose: 'point'});
  k.layer({x: 895, y: 326, rot: 6}, () => {
    k.rr(-235, -169, 470, 338, 11, '#f4ebd5', {stroke: ink, width: 8});
    k.rect(-213, -146, 426, 58, '#3a3163');
    k.text('PROOF OF OWNERSHIP', 0, -109, {size: 27, weight: 900});
    for (const y of [-43, 6, 55]) {
      k.rr(-187, y - 6, 26, 26, 4, null, {stroke: '#72668c', width: 3});
      k.line([[-144, y + 14], [178, y + 14]], '#a49ab6', 3);
    }
    k.text('READ ALOUD', 16, 132, {size: 28, weight: 800, fill: '#9d3153'});
  });
}

function neptuneCounter(k) {
  if (k.on(90, 95) || k.on(105, 110)) return sniffInstructions(k);
  if (k.on(95, 100)) return ownershipForm(k);
  B.world(k, 'neptune');
  dockFloor(k, 469, '#263a6c');
  place(k, 'prop.traffic-cone', 138, 562, {scale: .9});
  place(k, 'prop.traffic-cone', 1162, 549, {scale: .82});
  B.alien(k, 'mothman', 953, 546, 1.03, {gaze: 'left', motion: k.on(110, 115) ? 'present' : 'arms-folded', from: 110, emotion: 'deadpan'});
  brick(k, 313, 570, {scale: .94, pose: k.on(85, 90) ? 'point' : 'stand'});
  shorty(k, 485, 568, {scale: .97});
  counter(k, 946, 382, 'NEPTUNE IMPOUND', '#9edfff');
  place(k, 'prop.stamped-form', 908, 419, {scale: .92, rot: 12});
  const passed = k.t >= 104;
  const read = k.p(100.35, 103.85);
  odorMeter(k, 569, 340, 1, read, passed);
  if (k.on(100.15, 104.05)) {
    for (let i = 0; i < 8; i++) {
      const u = (k.t * .85 + i / 8) % 1;
      k.circle(mix(252, 575, u), mix(440, 390, u) - Math.sin(u * Math.PI) * (38 + i * 4), 5 + 9 * Math.sin(u * Math.PI), '#b6e05a', {alpha: .55 * Math.sin(u * Math.PI)});
    }
  }
  if (passed) panel(k, 'ODOR MATCH', 899, 114, 268);
  if (k.t >= 110) {
    const u = k.p(110, 111.2, 'back');
    place(k, 'prop.laundry-basket', mix(1160, 1055, u), mix(461, 431, u), {scale: .65 + .2 * u});
    sock(k, mix(1150, 1049, u), mix(414, 369, u), .23, -16);
    sock(k, mix(1175, 1080, u), mix(414, 375, u), .20, 18, true);
  }
}

function plume(k, from, tx, ty, home = false) {
  const age = k.t - from;
  for (let i = 0; i < 22; i++) {
    const start = home ? i * .12 : i * .18;
    const u = age - start;
    if (u < 0 || u > 3.4) continue;
    const spread = k.rnd(i, 13) - .5;
    const x = tx + spread * u * (home ? 440 : 310);
    const y = home ? ty - (155 + k.rnd(i, 14) * 125) * u + 104 * u * u : ty + u * 62 - Math.sin(u * 1.2 + i) * (55 + 41 * u);
    if (y > 600) continue;
    if (i < 2) sock(k, x, y, .2 + .06 * u, i * 45 + u * 188, !!i);
    else place(k, 'prop.striped-sock', x, y, {scale: .35 + .24 * u, rot: i * 45 + u * 188, flip: i % 2 === 0});
  }
}

function escape(k) {
  B.world(k, 'neptune');
  dockFloor(k, 469, '#263a6c');
  B.alien(k, 'mothman', 1050, 566, .97, {gaze: 'left', motion: 'concerned', emotion: 'nervous'});
  const u = k.p(123.15, 124.5, 'in');
  B.portalShot(k, gates[4], 124.9, {x: 555, y: 326, tx: 823, ty: 335, r: 155, inside: B.house});
  plume(k, 115, 690, 287);
  for (let i = 0; i < 11; i++) {
    const v = k.p(121.0 + i * .14, 122.6 + i * .16, 'in');
    if (v <= 0 || v >= 1) continue;
    const x = mix(590 + (k.rnd(i, 3) - .5) * 360, 823, v);
    const y = mix(90 + k.rnd(i, 4) * 370, 335, v);
    place(k, 'prop.striped-sock', x, y, {scale: .7 * (1 - v), rot: i * 82 + v * 360});
  }
  brick(k, mix(343, 818, u), mix(570, 404, u), {pose: k.t < 120 ? 'panic' : k.t < 123.15 ? 'shoot' : 'run', alpha: 1 - u});
  shorty(k, mix(184, 791, u), mix(570, 407, u), {pose: 'panic', scale: .94 - .38 * u, alpha: 1 - u});
  place(k, 'prop.laundry-basket', 677, 552, {scale: 1.22, rot: -13});
}

function home(k) {
  B.house(k);
  const gil = k.t >= 130 && !k.on(135, 140);
  B.portal(k, 296, 348, {r: 147, open: 1 - k.p(125.5, 128.2)});
  plume(k, 124.5, 304, 311, true);
  const u = k.p(124.5, 125.35, 'out');
  brick(k, mix(303, 166, u), mix(418, 582, u), {scale: .84, pose: k.t < 125.35 ? 'run' : 'slump'});
  shorty(k, mix(307, 353, u), mix(418, 587, u), {scale: .91, pose: k.t < 130 ? 'panic' : 'cheer'});
  B.family(k, 'dana', 591, 579, .95, {gaze: 'left', motion: 'arms-folded', emotion: 'impatient'});
  B.family(k, 'gil', gil ? 800 : 805, 590, gil ? 1.1 : .91, {motion: gil ? 'celebrate' : 'idle', from: 130.2, emotion: 'warm'});
  B.family(k, 'mags', 1060, 580, .97, {gaze: 'left', motion: k.on(135, 140) ? 'point-left' : 'arms-folded', from: 135.2, emotion: 'deadpan'});
  const catchUp = k.p(129.1, 130.55, 'in');
  const x = mix(468, 923, catchUp), y = mix(103, 545, catchUp);
  if (k.t >= 129.1) {
    sock(k, x, y, .25, mix(-65, 16, catchUp));
    sock(k, x + 36, y + 18, .25, mix(44, -23, catchUp), true);
  }
  k.burst(946, 551, 130.55, {color: peach, r1: 76});
  place(k, 'prop.laundry-basket', 956, 608, {scale: 1.05});
}

export default defineFilm({
  id: 'brick-and-shorty-sock-dimension',
  title,
  tagline: 'Two dress socks. Two worlds. One very unfortunate sniff test.',
  seconds: 150,
  editorial: {mode: 'fiction'},
  cast: {brick: {name: 'BRICK'}, shorty: {name: 'SHORTY'}, ...B.familyCast, ...B.alienCast('grey', 'mothman')},
  lines,
  draw(k) {
    if (k.t < 10) coldOpen(k);
    else if (k.t < 15) B.titleCard(k, 10, 15, {number: 1, title});
    else if (k.t < 30) familyVisit(k);
    else if (k.t < 35) garageGate(k);
    else if (k.t < 65) sockCustoms(k);
    else if (k.t < 80) flight(k);
    else if (k.t < 115) neptuneCounter(k);
    else if (k.t < 124.5) escape(k);
    else if (k.t < 145) home(k);
    else B.endCard(k, 145, {next: 'Next wash: separate your dimensions.'});
    for (const at of transfers) B.portalWipe(k, at, {dur: 1.1});
    if (!k.on(10, 15) && k.t < 145) B.disclaimer(k);
    k.captionStyle = {accent: peach, bg: '#101023f2'};
  },
  sound(s) {
    B.music(s, 'garage', 0, 10, {gain: .41});
    B.theme(s, 10, 15, {gain: .52});
    B.music(s, 'garage', 15, 35, {gain: .39});
    B.music(s, 'wonder', 35, 43, {gain: .48});
    B.music(s, 'sneak', 43, 65, {gain: .46});
    B.music(s, 'space', 65, 80, {gain: .46});
    B.music(s, 'sneak', 80, 100, {gain: .36});
    B.music(s, 'danger', 100, 115, {gain: .29});
    B.music(s, 'chase', 115, 124.5, {gain: .48});
    B.music(s, 'garage', 124.5, 145, {gain: .37});
    B.theme(s, 145, 148.4, {gain: .49});
    s.music({bpm: 120, chords: 'Em', melody: [{voice: 'whistle', notes: 'B5:2 G5:2 E5:8'}], parts: [{voice: 'strings', pattern: 'x.......', gain: .35}]}, {from: 148.4, to: 150, gain: .55, fadeOut: .2});
    s.bed('sub_hull_hum', 0, 150, .036, {fadeIn: 0, fadeOut: .13});
    B.saucerSound(s, 65.1, 79.5, {gain: .22});
    B.gasSounds(s, lines, {gain: .38});
    for (const at of gulps) B.gulp(s, at, {gain: .31});
    for (const at of [4.65, 51.7, ...gates]) B.portalSound(s, at, {gain: .43});
    for (const [recipe, at, gain, rate = 1] of [
      ['oven_timer_beep', 1.4, .18, .8], ['whoosh_fast', 6.9, .47, .65], ['impact_thud', 7.8, .23, 1.8],
      ['commercial_sparkle', 10, .4], ['paper_rustle', 55, .31], ['impact_thud', 55.7, .39, 1.7],
      ['whoosh_fast', 70.8, .38, .6], ['impact_metal_clang', 79.1, .22, 1.46], ['paper_rustle', 95.1, .23],
      ['oven_timer_beep', 101.1, .23, .65], ['commercial_sparkle', 104, .43], ['drawer_metal', 110.25, .36],
      ['whoosh_fast', 115, .55, .55], ['whoosh_fast', 122, .42, .84], ['paper_rustle', 124.8, .35, .8],
      ['commercial_sparkle', 130.55, .34], ['commercial_sparkle', 145, .37],
    ]) s.q(recipe, at, {gain, rate});
  },
});
