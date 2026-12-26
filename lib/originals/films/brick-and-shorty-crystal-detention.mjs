import {defineFilm} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import * as B from './brick-and-shorty-art.mjs';

const lines = [
  [.2, 2.8, 'shorty', 'My volcano ate the grading rubric.'],
  [3, 5.8, 'brick', 'Good. Now it can eat the evidence.'],
  [6, 8.6, 'dana', 'Build a project that stays put.'],
  [14.2, 16.5, 'gil', 'Is that the car alarm?'],
  [16.7, 19.3, 'mags', 'That is his science teacher voice.'],
  [24.1, 27, 'brick', 'Crystal World. We borrow one rock.'],
  [27.3, 29.4, 'shorty', 'What if it has a dad?'],
  [34.6, 37, 'shorty', 'Is that one ripe yet?'],
  [37.3, 39.6, 'brick', 'Only one way to teach geology.'],
  [40.9, 44.1, 'crystal', 'That is our school bell. Put it back.'],
  [44.5, 47.4, 'shorty', 'Does that make this a field trip?'],
  [50.8, 53.4, 'brick', 'Emergency exit: the Moon.'],
  [61.2, 64.3, 'mantis', 'Lunar Hall Patrol. No running.'],
  [64.6, 67.1, 'shorty', 'Does bouncing count?'],
  [72.3, 75.4, 'mantis', 'Your grandpa is doing it in cursive.'],
  [78.4, 81.8, 'crystal', 'No bell, no recess. An entire planet is waiting.'],
  [82.1, 84.6, 'shorty', 'Even the kids with no legs?'],
  [84.8, 87, 'crystal', 'Especially them.'],
  [89.4, 92.3, 'brick', 'Shorty, every crystal has a pitch.'],
  [92.5, 95.4, 'shorty', 'So do you. Yours sounds like a duck.'],
  [95.7, 97.7, 'brick', 'That is our power source.'],
  [98, 100.5, 'shorty', 'You want me to aim you?'],
  [109.2, 112.6, 'crystal', 'Recess restored. You still owe us detention.'],
  [112.9, 115.3, 'brick', 'Can I put that on my résumé?'],
  [119.6, 122.9, 'shorty', 'For the science fair: Sound You Can See.'],
  [125, 128, 'dana', 'You finally built something that stays put.'],
  [130.3, 133.7, 'gil', 'Did you give him a ribbon for the smell?'],
  [134, 136.3, 'mags', 'No. The smell is an exhibit.'],
  [138.2, 141.3, 'brick', 'Next week: an introduction to ventilation.'],
  [146.3, 148.8, 'mantis', 'Bouncing counts, by the way.'],
].map(([from, to, who, text]) => ({from, to, who, text}));

const cast = {
  brick: {name: 'BRICK'},
  shorty: {name: 'SHORTY'},
  ...B.familyCast,
  ...B.alienCast('crystal', 'mantis'),
};
const ink = '#171629';
const ice = '#aaf7ff';
const violet = '#d49aff';
const gold = '#ffdf85';
const type = {font: 'sans-serif', weight: 800, stroke: ink, width: 7};
const portalTimes = [31.5, 56, 106.5, 118.5];

function brick(k, x, y, scale, o = {}) {
  B.gas(k, lines, x + (o.flip ? 58 : -58) * scale, y - 107 * scale, {scale: scale * .7, dir: o.flip ? 1 : -1});
  B.brick(k, x, y, {...o, scale, talk: B.talking(k, lines, 'brick')});
}

function shorty(k, x, y, scale, o = {}) {
  B.shorty(k, x, y, {...o, scale, talk: B.talking(k, lines, 'shorty')});
}

function sign(k, text, x, y, w, {color = ice, size = 29} = {}) {
  k.rr(x - w / 2, y - 36, w, 49, 8, ink, {stroke: color, width: 2});
  k.text(text, x, y, {...type, width: 0, size, fill: color, max: w - 20});
}

function gem(k, x, y, scale = 1, power = 0) {
  k.layer({x, y, scale}, () => {
    const r = 121 + power * 39;
    k.circle(0, -52, r, k.rad(0, -52, r, '#8bfffab0', '#8bfffa00'));
    k.poly([[-40, -33], [-28, -90], [7, -127], [39, -76], [32, -24], [0, 0]], '#67c6e7', {stroke: ink, width: 5});
    k.poly([[-28, -90], [7, -127], [9, -55], [-40, -33]], '#ebffff');
    k.poly([[7, -127], [39, -76], [9, -55]], ice);
    k.poly([[9, -55], [39, -76], [32, -24], [0, 0]], '#476bca');
    k.line([[-40, -33], [9, -55], [0, 0]], '#d7ffff', 2);
    k.star(-23, -80, 12 + power * 10, '#fff', {points: 4, inner: .2});
  });
}

function plinth(k, x, y, {scale = 1, occupied = true, power = 0} = {}) {
  k.layer({x, y, scale}, () => {
    k.ellipse(0, 5, 94, 18, '#13112770');
    k.poly([[-71, 0], [-50, -66], [50, -66], [71, 0]], '#35355e', {stroke: ink, width: 5});
    k.rr(-59, -78, 118, 22, 6, '#716ec0', {stroke: ink, width: 4});
    k.ellipse(0, -72, 34, 7, occupied ? ice : '#202440');
    for (const dx of [-24, 0, 24]) k.circle(dx, -27, 4, occupied ? ice : '#ff946e');
    if (occupied) gem(k, 0, -79 - 3 * Math.sin(k.t * 3), 1, power);
  });
}

function volcano(k, x, y, scale = 1) {
  k.layer({x, y, scale}, () => {
    k.rr(-84, -12, 168, 20, 5, '#c5a66e', {stroke: ink, width: 4});
    k.poly([[-71, -13], [-24, -84], [22, -84], [65, -13]], '#6f493d', {stroke: ink, width: 4});
    k.poly([[-24, -84], [22, -84], [36, -59], [12, -66], [-2, -40], [-10, -66], [-31, -57]], '#f97e37');
    k.ellipse(-1, -84, 23, 7, ink);
    k.layer({x: 12, y: -74, rot: 31}, () => {
      k.rect(-12, -49, 24, 48, '#fff0c3', {stroke: ink, width: 3});
      for (let i = 0; i < 4; i++) k.line([[-7, -41 + 7 * i], [7, -41 + 7 * i]], '#837862', 2);
    });
  });
}

function coldOpen(k) {
  if (k.t < 3) {
    k.cam({x: 590, y: 407, zoom: 1.32}, () => {
      B.garage(k);
      shorty(k, 385, 639, 1.15, {pose: 'point'});
      volcano(k, 573, 409, 1.18);
    });
    return;
  }
  B.garage(k);
  shorty(k, 335, 635, .96, {face: 'dazed'});
  volcano(k, 504, 408);
  brick(k, 654, 635, 1.08, {pose: k.on(8.6) ? 'drink' : 'shrug', hold: 'flask'});
  B.family(k, 'dana', 1040, 630, 1.02, {motion: 'arms-folded', emotion: 'impatient'});
}

function house(k) {
  B.house(k);
  const lift = k.p(18.35, 19.9, 'out'), u = k.p(19.6, 22, 'in');
  B.saucer(k, 536 + 990 * u, 582 - 214 * lift - 334 * u, {scale: .55, rot: -19 * u, smoke: .65 * lift});
  B.family(k, 'gil', 792, 644, .91, {motion: 'surprised', emotion: 'nervous'});
  B.family(k, 'mags', 1048, 634, .97, {motion: 'arms-folded', emotion: 'deadpan'});
}

function flight(k) {
  B.world(k, 'space');
  const u = k.p(22, 24, 'linear');
  B.ufo(k, 1090 - 180 * u, 170, {scale: .48});
  B.saucer(k, 220 + 590 * u, 390 - 38 * u, {scale: .75 + .4 * u, rot: -10, smoke: .7});
}

function cockpit(k) {
  B.world(k, 'bridge');
  shorty(k, 394, 707, 1.52, {face: 'scared'});
  brick(k, 727, 707, 1.48, {pose: k.on(29.5) ? 'shoot' : 'stand', face: 'smug'});
  k.poly([[72, 533], [1208, 533], [1280, 720], [0, 720]], '#222040', {stroke: ink, width: 5});
  k.line([[76, 540], [1204, 540]], violet, 4);
  sign(k, 'PORTAL DRIVE', 641, 583, 235, {color: violet, size: 24});
  B.portalShot(k, 29.8, 31.8, {x: 1034, y: 342, tx: 1152, ty: 219, r: 97});
}

function arrival(k) {
  B.world(k, 'crystal');
  const u = k.p(31.5, 34.5, 'inOut');
  B.portal(k, 246, 419, {r: 111, open: 1 - k.p(33.4, 34.5)});
  B.saucer(k, 244 + 382 * u, 421 + 47 * u, {scale: .22 + .59 * u, beam: .38 * u, smoke: .35});
  sign(k, 'CRYSTAL WORLD', 922, 118, 300);
}

function takeGem(k) {
  B.world(k, 'crystal');
  const u = k.p(39.6, 40.5, 'inOut');
  const sx = 802 - 65 * u, close = k.on(39.6);
  if (close) {
    k.cam({x: 613, y: 454, zoom: 1.52}, () => {
      plinth(k, 548, 602, {occupied: false});
      shorty(k, sx, 636, 1.1, {flip: true, pose: 'point'});
      gem(k, k.mix(548, sx - 128, u), k.mix(523, 475, u), .94 - .44 * u, u);
    });
  } else {
    plinth(k, 548, 602);
    brick(k, 245, 639, 1.03, {pose: 'point'});
    shorty(k, sx, 636, 1.1, {flip: true, pose: 'point', face: 'neutral'});
  }
}

function caught(k) {
  B.world(k, 'crystal');
  const close = k.on(44.3) ? 1 : 1.1;
  k.cam({x: 645, y: 367, zoom: close}, () => {
    plinth(k, 619, 608, {occupied: false});
    B.alien(k, 'crystal', 925, 642, 1.1, {motion: 'point-left', from: 40.6, emotion: 'impatient', gaze: 'left'});
    brick(k, 261, 649, 1, {pose: 'panic'});
    shorty(k, 468, 638, 1.03, {pose: 'point', face: 'scared'});
    gem(k, 567, 488, .46);
    sign(k, 'SCHOOL BELL', 625, 153, 250);
  });
}

function crystalRun(k) {
  const u = k.p(47.5, 50.5, 'linear');
  B.world(k, 'crystal', {scroll: 330 * u});
  B.alien(k, 'crystal', 202 + 95 * u, 636, .91, {motion: 'walk', from: 47.5, emotion: 'angry'});
  brick(k, 535 + 165 * u, 630, .95, {pose: 'run', face: 'scared'});
  shorty(k, 762 + 240 * u, 634, .96, {pose: 'run'});
  gem(k, 841 + 240 * u, 516 - Math.abs(Math.cos(k.t * 16.3)) * 34, .47);
}

function escape(k) {
  B.world(k, 'crystal');
  const u = k.p(54.2, 56, 'in');
  const px = 280 + 735 * u, sx = 510 + 512 * u, y = 633 - 174 * u;
  B.portalShot(k, 53, 56.25, {x: 486, y: 391, tx: 1038, ty: 407, r: 155});
  brick(k, px, y, 1.02 - .35 * u, {pose: k.on(54.2) ? 'run' : 'shoot', face: 'scared'});
  shorty(k, sx, y, 1.02 - .35 * u, {pose: 'run'});
  gem(k, sx + 60 * (1 - u), y - 126 * (1 - u * .35), .42);
}

function moon(k) {
  B.world(k, 'moon');
  k.rect(0, 520, 1280, 200, k.lin(0, 520, 0, 720, '#22234100', '#222341a6'));
}

function hop(k, from, duration, height) {
  return Math.abs(Math.sin(Math.PI * Math.max(0, k.t - from) / duration)) * height;
}

function moonArrival(k) {
  moon(k);
  const u = k.p(56, 60.9, 'linear');
  B.portal(k, 220, 389, {r: 136, open: 1 - k.p(58.6, 60.5)});
  brick(k, 238 + 409 * u, 628 - hop(k, 56, 2.35, 155), .91, {pose: 'panic', rot: 24 * Math.sin(u * Math.PI)});
  shorty(k, 382 + 537 * u, 634 - hop(k, 56, 1.93, 191), .96, {pose: 'cheer', rot: -19 * Math.sin(u * Math.PI)});
  gem(k, 443 + 537 * u, 488 - hop(k, 56, 1.93, 191), .43);
  sign(k, 'THE MOON', 998, 112, 244);
}

function patrol(k) {
  moon(k);
  B.alien(k, 'mantis', 947, 635, 1.12, {motion: 'salute', from: 61.2, emotion: 'deadpan', gaze: 'left'});
  place(k, 'prop.clipboard', 973, 465, {scale: .87, rot: 14});
  shorty(k, 536, 636 - hop(k, 63.8, 2.3, 83), 1.16, {pose: 'shrug', face: 'dazed'});
  gem(k, 629, 490 - hop(k, 63.8, 2.3, 83), .48);
  brick(k, 279, 638, 1.06, {pose: k.on(64.5) ? 'drink' : 'stand', hold: 'flask'});
}

function cursive(k) {
  moon(k);
  const u = k.p(67.4, 72.1, 'linear');
  const path = v => [155 + 843 * v + 72 * Math.sin(v * 6 * Math.PI), 523 - 168 * Math.abs(Math.sin(v * 2 * Math.PI))];
  const [x, y] = path(u);
  const trail = Array.from({length: 48}, (_, i) => {
    const [tx, ty] = path(u * i / 47);
    return [tx, ty + 61];
  });
  k.line(trail, '#7eece877', 11);
  k.line(trail, '#e7fff4', 3);
  brick(k, x, y + 61, .76, {pose: 'panic', rot: 21 * Math.cos(u * 6 * Math.PI)});
  shorty(k, 1071, 634, .88, {face: 'scared'});
  gem(k, 1125, 525, .41);
}

function moonPanel(k, x, y, color, key, label) {
  k.rr(x - 175, y - 306, 350, 405, 24, '#18182d', {stroke: color, width: 5});
  k.layer({clip: [x - 174, y - 304, 348, 400, 22]}, () => {
    B.alien(k, key, x, y + 193 - hop(k, 148.85, 1.12, 55), 1.16, {motion: 'arms-folded', emotion: 'deadpan', gaze: 'camera'});
  });
  sign(k, label, x, y + 71, 256, {color, size: 24});
}

function lineup(k) {
  moon(k);
  B.portal(k, 320, 342, {r: 127, open: 1 - k.p(78.4, 79.1)});
  if (k.t < 78.2) {
    moonPanel(k, 944, 445, violet, 'mantis', 'LUNAR HALL PATROL');
    brick(k, 332, 648, .99, {pose: 'slump'});
    shorty(k, 567, 638, .9, {face: 'dazed'});
    gem(k, 635, 526, .43);
  } else {
    B.alien(k, 'crystal', 260, 634, 1.18, {motion: 'present', from: 78.4, emotion: 'impatient'});
    shorty(k, 691, 632, 1.03, {flip: true, pose: 'point', face: 'scared'});
    gem(k, 574, 485, .47);
    B.alien(k, 'mantis', 1012, 632, .92, {motion: 'arms-folded', emotion: 'deadpan'});
  }
}

function lesson(k) {
  moon(k);
  const ready = k.on(97.6);
  brick(k, 350, 671, 1.26, {flip: ready, pose: ready ? 'shrug' : 'point', face: 'smug'});
  shorty(k, 848, 662, 1.26, {pose: 'point', face: ready ? 'scared' : 'happy'});
  gem(k, 981, 476, .6);
  if (k.on(92.5, 95.7)) {
    k.ellipse(641, 367, 87, 55, '#171629db', {stroke: ice, width: 3});
    k.line(Array.from({length: 49}, (_, i) => [
      573 + i * 2.85, 367 + Math.sin(i * .76 - k.t * 10) * Math.sin(i / 48 * Math.PI) * 29,
    ]), ice, 4);
  }
  if (ready) B.portal(k, 1085, 343, {r: 129, open: k.p(97.6, 98.4)});
}

function pulse(k) {
  const moonSide = k.t < 104;
  if (moonSide) moon(k);
  else B.world(k, 'crystal');
  const u = k.p(100.6, 106.5, 'linear');
  const cx = moonSide ? 1000 : 217;
  B.portal(k, cx, 350, {r: moonSide ? 164 : 139});
  if (moonSide) {
    brick(k, 380, 621, 1.14, {flip: true, pose: 'slump', face: 'dazed'});
    shorty(k, 184, 612, 1.06, {pose: 'point', face: 'scared'});
    B.fart(k, 100.8, 448, 493, {scale: 1.26, dir: 1, dur: 2.4});
  } else {
    plinth(k, 826, 611, {occupied: k.on(105.65), power: 1});
    B.alien(k, 'crystal', 1090, 624, .92, {motion: 'surprised', emotion: 'excited'});
  }
  const start = moonSide ? 101.3 : 104;
  const v = k.p(start, moonSide ? 104 : 105.65, 'linear');
  const lead = moonSide ? k.mix(518, cx, v) : k.mix(cx, 826, v);
  const gy = moonSide ? k.mix(485, 350, k.p(102.6, 104, 'in')) : k.mix(350, 532, v);
  if (k.t >= start) {
    for (let i = 0; i < 9; i++) {
      const x = lead - 31 * i;
      const y = k.mix(430, 350, v) + Math.sin(i * .85 - k.t * 11) * (27 + 22 * u);
      k.ellipse(x, y, 22 - i * 1.3, 9 - i * .6, i % 2 ? ice : '#c5f671', {alpha: 1 - i / 11});
    }
    k.star(lead, k.mix(430, 350, v), 26, '#ecffcb', {points: 4, inner: .23});
  }
  if (moonSide) gem(k, k.mix(767, cx, k.p(102.6, 104, 'in')), gy, .8 - .41 * k.p(102.6, 104), k.p(101.2, 103));
  else if (k.t < 105.65) gem(k, lead, gy, .39 + .61 * v, 1);
  if (k.on(105.65)) {
    const ping = k.p(105.65, 107.9, 'linear');
    k.ellipse(826, 422, 20 + 540 * ping, 16 + 230 * ping, null, {stroke: ice, width: 8, alpha: 1 - ping});
  }
}

function recess(k) {
  B.world(k, 'crystal');
  const early = k.t < 109;
  const u = k.p(106.5, 109, 'linear');
  plinth(k, 614, 617, {power: early ? 1 - u : 0});
  if (early) {
    B.portal(k, 247, 420, {r: 124, open: 1 - u});
    for (let i = 0; i < 26; i++) {
      const a = k.rnd(i, 10) * Math.PI * 2, r = 30 + u * (95 + 270 * k.rnd(i, 11));
      k.star(614 + Math.cos(a) * r, 419 + Math.sin(a) * r * .6, 5 + k.rnd(i, 12) * 12, i % 2 ? ice : gold, {points: 4, inner: .25, alpha: 1 - u});
    }
    sign(k, 'RECESS!', 637, 129, 268, {color: gold, size: 35});
  }
  brick(k, 358, 641, 1.02, {pose: early ? 'cheer' : 'shrug'});
  shorty(k, 180, 632, .84, {pose: early ? 'cheer' : 'slump'});
  B.alien(k, 'crystal', 914, 636, 1.11, {motion: 'arms-folded', emotion: 'deadpan'});
}

function pass(k) {
  const u = k.p(115.4, 116.3, 'back');
  B.world(k, 'ramp');
  k.layer({x: 640, y: 350, scale: .76 + .24 * u, rot: -6}, () => {
    k.rr(-285, -144, 570, 276, 23, '#ffedc5', {stroke: ink, width: 7});
    k.rr(-250, -108, 500, 202, 16, null, {stroke: '#5d4980', width: 3});
    k.text('DETENTION SLIP', 0, -41, {...type, fill: '#1b1532', width: 0, size: 64});
    k.text('One afternoon · Two planets', 0, 48, {size: 31, weight: 800, fill: '#39304c'});
  });
}

function display(k, x, y, scale = 1) {
  k.layer({x, y, scale}, () => {
    k.rr(-192, -189, 384, 200, 12, '#fff1c3', {stroke: ink, width: 6});
    k.rr(-172, -118, 344, 103, 8, '#253248', {stroke: '#536869', width: 3});
    k.text('SOUND YOU CAN SEE', 0, -142, {...type, size: 31, fill: '#332b48', width: 0});
    const power = k.on(140.1) ? Math.max(0, 1 - k.p(140.1, 142)) : .35;
    k.line(Array.from({length: 76}, (_, i) => {
      const u = i / 75;
      return [-149 + 298 * u, -67 + Math.sin(i * .71 - k.t * 10) * Math.sin(u * Math.PI) * (11 + 35 * power)];
    }), '#bff788', 4);
    k.rr(-212, 4, 424, 22, 5, '#755042', {stroke: ink, width: 4});
  });
}

function scienceFair(k) {
  B.garage(k);
  display(k, 647, 508, .93);
  shorty(k, 326, 636, 1.15, {pose: 'point'});
  B.family(k, 'dana', 991, 625, 1.09, {motion: 'warm', emotion: 'warm', gaze: 'left'});
  if (k.t < 124.2) B.portal(k, 170, 411, {r: 123, open: 1 - k.p(119, 120.3)});
  if (k.on(125)) prize(k, 818, 480);
}

function prize(k, x, y) {
  k.layer({x, y, scale: .81, rot: 8}, () => {
    k.poly([[-19, 7], [-22, 69], [1, 54], [24, 69], [20, 4]], '#674ab9', {stroke: ink, width: 3});
    k.star(0, 0, 34, gold, {points: 12, inner: .8, stroke: ink, width: 3});
    k.text('1', 0, 11, {...type, size: 29, fill: ink, width: 0});
  });
}

function ribbon(k) {
  B.garage(k);
  display(k, 632, 537, .79);
  prize(k, 779, 507);
  B.family(k, 'gil', 315, 646, 1.04, {motion: 'concerned', emotion: 'nervous'});
  B.family(k, 'mags', 967, 639, 1.06, {motion: 'point-left', from: 134, emotion: 'deadpan'});
}

function ventilation(k) {
  B.garage(k);
  display(k, 792, 527);
  brick(k, 365, 671, 1.23, {pose: k.on(141.5) ? 'drink' : 'point'});
  shorty(k, 1080, 638, 1.04, {face: 'scared'});
}

function tag(k) {
  if (k.t < 146) {
    B.endCard(k, 142.3, {next: 'THE END · RECESS IS BACK ON'});
    return;
  }
  moon(k);
  moonPanel(k, 640, 443, violet, 'mantis', 'LUNAR HALL PATROL');
}

const shots = [
  [0, coldOpen], [9.4, k => B.titleCard(k, 9.4, 14, {number: 2, title: 'Crystal Detention'})],
  [14, house], [22, flight], [24, cockpit], [31.5, arrival], [34.5, takeGem], [40.6, caught],
  [47.5, crystalRun], [50.5, escape], [56, moonArrival], [60.9, patrol], [67.4, cursive],
  [72.1, lineup], [87.3, lesson], [100.6, pulse], [106.5, recess], [115.4, pass],
  [118.5, scienceFair], [130.1, ribbon], [137.7, ventilation], [142.3, tag],
];

export default defineFilm({
  id: 'brick-and-shorty-crystal-detention',
  title: 'Brick and Shorty — Crystal Detention',
  tagline: 'They borrowed one rock. They owe two planets detention.',
  seconds: 150,
  editorial: {mode: 'fiction'},
  cast,
  lines,
  draw(k) {
    k.captionStyle = {size: 30, y: 658, accent: gold, bg: '#19152bed'};
    shots.findLast(([from]) => k.t >= from)[1](k);
    for (const at of portalTimes) B.portalWipe(k, at, {dur: 1.1});
    if (!k.on(9.4, 14) && !k.on(142.3, 146)) B.disclaimer(k);
  },
  sound(s) {
    B.music(s, 'garage', 0, 9.55, {gain: .31});
    B.theme(s, 9.35, 14.2, {gain: .5});
    B.music(s, 'space', 13.95, 31.8, {gain: .3});
    B.music(s, 'wonder', 31.3, 41, {gain: .34});
    B.music(s, 'chase', 40.55, 56.35, {gain: .32});
    B.music(s, 'sneak', 55.85, 78.4, {gain: .32});
    B.music(s, 'sad', 78, 89.3, {gain: .36});
    B.music(s, 'garage', 89, 100.8, {gain: .31});
    s.bed('sub_hull_hum', 99.8, 106.6, .23);
    B.music(s, 'triumph', 104.2, 115.7, {gain: .32});
    B.music(s, 'garage', 115.3, 142.55, {gain: .28});
    B.theme(s, 142.2, 146.1, {gain: .43});
    s.music({bpm: 120, chords: 'Em Em', melody: [{voice: 'marimba', notes: 'B4:4 G4:4 E4:8 | G4:4 F#4:4 E4:8'}]}, {from: 146, to: 150, gain: .52, fadeOut: .3});
    B.gasSounds(s, lines, {gain: .36});
    for (const at of [8.65, 64.6, 141.55]) B.gulp(s, at, {gain: .33});
    B.fartSound(s, 100.8, {gain: .72, n: 2});
    B.saucerSound(s, 18.4, 31.6, {gain: .24});
    for (const at of [29.8, 53, 97.6, ...portalTimes]) B.portalSound(s, at, {gain: .31});
    for (const [id, at, gain, rate = 1] of [
      ['paper_rustle', .3, .36], ['impact_thud', 19.6, .38], ['whoosh_fast', 21, .35],
      ['commercial_sparkle', 32.2, .29], ['sonar_ping', 39.8, .41, 1.6], ['gameshow_wrong', 40.6, .32],
      ['footstep_gravel', 47.75, .31], ['footstep_gravel', 48.25, .28], ['footstep_gravel', 48.75, .31],
      ['footstep_gravel', 49.25, .28], ['footstep_gravel', 49.75, .28],
      ['sonar_ping', 58.35, .25, 1.85], ['sonar_ping', 60.7, .25, 1.85], ['sonar_ping', 65.4, .22, 1.7],
      ['whoosh_fast', 67.7, .28, .64], ['commercial_sparkle', 71.15, .24, 1.45],
      ['riser_short', 102.85, .44, .75], ['sonar_ping', 105.65, .58, .93], ['gameshow_jackpot', 106.53, .37],
      ['paper_rustle', 115.44, .35], ['impact_thud', 116.13, .34], ['commercial_sparkle', 125, .27],
      ['gameshow_correct', 130.2, .25], ['sonar_ping', 140.1, .23, 1.5], ['footstep_gravel', 146.04, .29],
      ['sonar_ping', 148.87, .25, 1.75],
    ]) s.q(id, at, {gain, rate});
  },
});
