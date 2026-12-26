import {defineFilm, mix, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import {disclosure} from '../../editorial.mjs';

const seconds = 136;
const editorial = {mode: 'fiction'};
const INK = '#090e1d';
const BONE = '#fff3dc';
const PINK = '#ff8ab9';
const CYAN = '#9ee9e9';
const MONO = 'DejaVu Sans Mono';
const cashmere = {body: ['#b58f73', '#ffe9cd', '#d3a88b'], patch: '#9c7266', stripe: '#ad315f', trim: '#fff3dc'};

const cast = {
  m: {...asset('character.matthew-detective'), name: 'Matthew Spool'},
  k: {...asset('character.kyle-detective'), name: 'Kyle Selvage'},
};

function detective(k, id, x, y, scale, opts = {}) {
  k.actor(id, x, y, scale, opts);
  place(k, 'creature.fedora', x + (id === 'm' ? 9 * scale : 0), y, {scale, tilt: id === 'm' ? -8 : 9});
}

function type(k, text, x, y, opts = {}) {
  k.text(text, x, y, {font: MONO, size: 24, fill: BONE, ...opts});
}

function interior(k) {
  place(k, 'set.laundromat');
  k.rect(0, 0, 1280, 720, '#07142e', {alpha: .48});
  k.rect(0, 522, 1280, 198, k.lin(0, 522, 0, 720, '#041e3540', '#061023e8'));
}

function stock(k, warmth = 0) {
  k.grade('noir', .52 - warmth * .35);
  k.vignette(.5);
}

function dryer(k, n, x, y, scale, {open = 0, spin = 0} = {}) {
  place(k, 'prop.laundry-dryer', x, y, {scale, label: `DRYER ${n}`, open, spin});
}

function sock(k, x, y, scale, rot = 0) {
  place(k, 'prop.hero-sock', x, y, {scale, rot, colors: cashmere});
}

function sheet(k, x, y, scale, turn = 0, depth = 1) {
  k.layer({x, y, scale, rot: turn, sy: scale * depth}, () => {
    k.poly([[-290, -80], [-190, -148], [-6, -113], [174, -137], [296, -29],
      [222, 85], [54, 69], [-144, 135], [-280, 55]],
    k.lin(-230, -80, 180, 120, '#aab8c8', '#ddeaf0', '#678399'), {stroke: INK, width: 6});
    k.line([[-276, -63], [-186, -130], [-8, -97], [174, -121], [279, -25], [213, 68],
      [53, 53], [-143, 117], [-261, 49], [-276, -63]], '#f2f8fc', 4);
    k.poly([[-184, -127], [-114, -13], [53, 53], [167, 14], [278, -25],
      [213, 68], [53, 53], [-45, 83], [-181, 21]], '#284462', {alpha: .42});
    k.rr(204, 48, 59, 28, 4, BONE, {stroke: INK, width: 3});
  });
}

function street(k) {
  const push = k.tween(5, 10, 1.02, 1.13, 'inOut');
  k.cam({x: 650, y: 380, zoom: push}, () => {
    place(k, 'set.night-high-street');
    k.rect(0, 0, 1280, 720, '#050013', {alpha: .32});
    k.rect(373, 257, 574, 57, INK);
    place(k, 'prop.neon-sign', 609, 302, {text: 'SPIN CYCLE', h: 39, color: PINK});
    for (let i = 0; i < 10; i++) {
      k.ellipse(540 + i * 24, 606 + i * 9, 20 + i * 6, 2, PINK, {alpha: .22 - i * .016});
    }
    const x = k.tween(5, 10, 320, 801, 'inOut');
    k.plate(() => detective(k, 'm', x, 626, .36, {motion: 'walk', from: 5, shadow: false}),
      {silhouette: '#050711'});
  });
  asset('shot.rain').run(k, {count: 75, alpha: .43, floor: 620});
  k.vignette(.58);
}

function coldOpen(k) {
  k.bg(INK);
  k.cam({zoom: k.tween(0, 5, 1.03, 1.18, 'linear'), rot: -5}, () => {
    dryer(k, '04', 640, 667, 1.66, {spin: k.t < 2.5 ? 4.9 : 0});
    const u = k.p(2.5, 4.3, 'in');
    if (u < 1) sock(k, 640 + Math.sin(k.t * 4) * 52 * (1 - u), 366 - 75 * u, .45 * (1 - u), k.t * 100);
  });
  stock(k);
  type(k, '02:00 AM', 209, 153, {size: 42, fill: CYAN});
}

function title(k) {
  place(k, 'set.noir-window-light', 640, 720, {open: k.p(10, 13)});
  k.plate(() => dryer(k, '04', 640, 704, 1.46), {silhouette: '#100a1a', alpha: .66});
  asset('shot.prestige-title').run(k, {
    start: 10, end: 16, top: 'SPIN CYCLE', word: 'NOIR', sub: 'The Cashmere Twelve', gold: PINK,
  });
}

function room(k, from, to, motionM = 'think', motionK = 'present') {
  k.cam({zoom: k.tween(from, to, 1, 1.07, 'inOut'), y: 365}, () => {
    interior(k);
    dryer(k, '04', 647, 560, .86);
    detective(k, 'm', 336, 603, .99, {emotion: 'suspicious', motion: motionM, from});
    detective(k, 'k', 964, 604, .98, {motion: motionK, from});
    place(k, 'prop.laundry-basket', 822, 608, {scale: 1.28});
  });
  stock(k);
}

function portrait(k, id, from, to, emotion, motion) {
  const x = id === 'm' ? 498 : 804;
  k.cam({zoom: k.tween(from, to, 1, 1.12, 'inOut'), x: 640, y: 303, rot: id === 'm' ? -5 : 5}, () => {
    interior(k);
    detective(k, id, x, 952, 1.9, {emotion, motion, from});
  });
  stock(k);
  k.blinds({angle: -22, gap: 96, alpha: .17});
}

function evidence(k, from, to, clue) {
  k.bg(k.lin(0, 0, 1280, 720, '#263653', '#130e22'));
  k.cam({zoom: k.tween(from, to, 1, 1.12, 'inOut'), x: 640, y: 330, rot: -6}, () => {
    k.rr(330, 116, 620, 437, 13, '#141e34', {stroke: '#638a9d', width: 4});
    for (let x = 357; x < 940; x += 30) k.line([[x, 195], [x, 524]], '#46627750', 1);
    for (let y = 202; y < 535; y += 30) k.line([[347, y], [931, y]], '#46627750', 1);
    type(k, clue, 640, 175, {fill: CYAN, size: 32});
    if (clue === 'EXHIBIT A  /  CUFF SAMPLE') {
      sock(k, 647, 450, .8, 19);
      k.line([[646, 363], [498, 306], [412, 306]], PINK, 3);
      type(k, 'DOUBLE STRIPE', 383, 282, {align: 'left'});
      place(k, 'prop.tape-recorder', 831, 507, {scale: 1.28, rot: 10});
    } else {
      place(k, 'prop.quarter', 640, 349, {scale: .99, token: true, spin: (1 - k.p(from, from + 1.25)) * 4});
      type(k, 'EJECTED FROM 04', 640, 500);
    }
  });
  k.vignette(.47);
}

const suspects = [
  {n: '01', x: 216, tilt: -5, color: CYAN, alibi: 'NO POWER'},
  {n: '02', x: 640, tilt: 0, color: PINK, alibi: 'ONE TOWEL'},
  {n: '03', x: 1064, tilt: 5, color: '#ffd692', alibi: 'DOOR SEALED'},
];

function lineup(k, picked) {
  k.bg(INK);
  k.split(suspects.map(({n, x, tilt, color, alibi}, i) => {
    const left = i * 1280 / 3;
    const right = (i + 1) * 1280 / 3;
    return {
      pts: [[left, 68], [right, 68], [right, 569], [left, 569]],
      draw() {
        k.rect(left, 68, right - left, 510, '#1c243a');
        k.circle(x, 304, 250, k.rad(x, 304, 250, color + '66', color + '00'));
        k.layer({x, y: 300, rot: tilt}, () => dryer(k, n, 0, 186, .85, {spin: i === 1 ? 2.8 : 0}));
        k.rect(left, 68, right - left, 501, INK, {alpha: picked != null && picked !== i ? .66 : 0});
        type(k, alibi, x, 545, {size: 27, fill: color});
      },
    };
  }), {color: INK, gap: 10});
  stock(k);
}

function security(k, playback) {
  k.bg(INK);
  k.cam({zoom: 1.17, x: 640, y: 332, rot: 5}, () => {
    interior(k);
    k.atTime(playback, () => dryer(k, '04', 640, 563, 1, {spin: playback < .75 ? -5 : 0}));
    const u = Math.min(1, playback / .78);
    sheet(k, 640, 390 - u * 43, mix(.25, .05, u), u * 280, .55);
    if (playback < .6) {
      for (let i = 0; i < 3; i++) sock(k, 557 + 45 * i + u * (75 - i * 45), 387 - 47 * u, .09, u * 90);
    }
  });
  asset('shot.cctv-overlay').run(k, {name: 'CAM 04   /   REPLAY'});
}

function map(k) {
  asset('shot.blueprint-plan').run(k, {
    start: 66, title: 'THE VANISHING POINT',
    walls: [[[220, 255], [396, 255], [396, 487], [220, 487], [220, 255]],
      [[829, 290], [1014, 244], [1095, 461], [893, 511], [829, 290]]],
    rooms: [['DRUM', 309, 402], ['FITTED CORNER', 977, 427]],
    routes: [[[[309, 359], [549, 359], [693, 317], [958, 345]], '04', PINK, .65, 2.6]],
  });
}

function hatch(k, from, to, open = 0) {
  k.bg('#12192d');
  k.cam({x: 640, y: 342, zoom: k.tween(from, to, 1, 1.16), rot: -4}, () => {
    dryer(k, '04', 640, 627, 1.32, {open, spin: open ? 0 : .9});
  });
  stock(k, open);
}

function drum(k) {
  k.bg(k.rad(640, 330, 745, '#44627b', '#182039', INK));
  const radius = 277;
  for (const offset of [0, 35, 70]) k.circle(640, 336, radius + offset, null, {stroke: '#7798a5', width: 3, alpha: .5});
  for (let i = 0; i < 30; i++) {
    const a = i * TAU / 30 - k.t * .19;
    k.circle(640 + Math.cos(a) * 324, 336 + Math.sin(a) * 324, 6, '#091322');
  }
  const unroll = k.p(85, 89.2, 'inOut');
  const slow = k.p(85, 89.2, 'linear');
  const angle = 2 * Math.min(k.t, 85) + (89.2 - 85) * slow * (2 - slow);
  sheet(k, 640, 333, mix(.54, .61, unroll), angle, mix(.36, 1, unroll));
  for (let i = 0; i < 12; i++) {
    const u = k.p(87 + i * .18, 89 + i * .18, 'out');
    if (u <= 0) continue;
    const a = i * TAU / 12;
    sock(k, 640 + Math.cos(a) * 225 * u, 334 + Math.sin(a) * 192 * u, .29 * u, i * 30 + 22);
  }
  asset('shot.lint-motes').run(k, {start: 83, count: 22, color: '#ffecce'});
  k.vignette(.38);
}

function rescue(k, from, to) {
  k.bg(k.lin(0, 0, 1280, 720, '#24304d', '#2a1731'));
  k.cam({x: 640, y: 325, zoom: k.tween(from, to, 1, 1.09)}, () => {
    sheet(k, 639, 345, 1.37, -7);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        const i = row * 6 + col;
        sock(k, 335 + col * 113, 282 + row * 126, .34, (i % 2 ? 19 : -18));
      }
    }
  });
  stock(k, .75);
}

function credit(k) {
  k.bg(INK);
  k.circle(640, 311, 211, null, {stroke: CYAN, width: 3});
  k.arc(640, 311, 205, -117 + k.t * 7, -47 + k.t * 7, {stroke: PINK, width: 6});
  type(k, 'CASE CLOSED', 640, 301, {size: 55});
  type(k, 'THE CASHMERE TWELVE', 640, 365, {fill: CYAN});
  type(k, 'A RIZZTV ORIGINAL', 640, 571, {fill: PINK});
}

function tag(k) {
  const pull = k.p(127, 129.2, 'in');
  k.cam({x: 640, y: 373, zoom: k.tween(124, 136, 1, 1.09)}, () => {
    interior(k);
    dryer(k, '04', 650, 596, 1.18, {open: k.t < 129.2 || k.t >= 130 ? 1 : 0});
    const hatX = mix(986, 646, pull);
    const hatY = mix(517, 393, pull) - 106 * Math.sin(pull * Math.PI);
    if (k.t < 129.2) place(k, 'creature.fedora', hatX, hatY, {loose: true, scale: 1 - .65 * pull, rot: -250 * pull});
    if (k.t >= 130) {
      place(k, 'prop.quarter', 650, 423, {scale: .68, token: true});
      place(k, 'creature.fedora', 650, 387, {loose: true, scale: .39});
      k.rr(360, 107, 560, 66, 6, INK, {stroke: PINK, width: 3});
      type(k, 'SINGLE HAT FOUND', 640, 152, {size: 38, fill: PINK});
    }
  });
  stock(k);
}

const shots = [
  [0, coldOpen],
  [5, street],
  [10, title],
  [16, k => room(k, 16, 21)],
  [21, k => portrait(k, 'k', 21, 26, 'concerned', 'present')],
  [26, k => evidence(k, 26, 31, 'EXHIBIT A  /  CUFF SAMPLE')],
  [31, k => portrait(k, 'm', 31, 36, 'deadpan', 'arms-folded')],
  [36, k => lineup(k)],
  [41, k => lineup(k, 0)],
  [44, k => lineup(k, 1)],
  [47, k => lineup(k, 2)],
  [50, k => evidence(k, 50, 55, 'EXHIBIT B  /  REFUND')],
  [55, k => security(k, k.p(55, 60, 'linear'))],
  [60, k => security(k, mix(.24, .65, k.p(60, 66, 'linear')))],
  [66, map],
  [71, k => portrait(k, 'k', 71, 76, 'nervous', 'shrug')],
  [76, k => hatch(k, 76, 81, k.t >= 79.5 ? 1 : 0)],
  [81, k => asset('shot.portal-reveal').run(k, {
    start: 81, dur: 2.8, x: 640, y: 402, r: 100, rim: '#7798a5',
    from: frame => hatch(frame, 81, 84, 1), to: drum,
  })],
  [84, drum],
  [90, k => rescue(k, 90, 96)],
  [96, k => portrait(k, 'm', 96, 101, 'confident', 'arms-folded')],
  [101, k => room(k, 101, 106, 'idle', 'shrug')],
  [106, k => portrait(k, 'k', 106, 111, 'excited', 'present')],
  [111, k => room(k, 111, 117, 'deadpan', 'think')],
  [117, credit],
  [124, tag],
];

const lines = [
  [0.5, 2.8, null, 'The drum stopped. The sock didn’t.'],
  [5.4, 9.2, null, 'Two in the morning. Even the rain looked guilty.'],
  [16.4, 20.3, 'm', 'Selvage. You said there was a ring.'],
  [21.3, 25.4, 'k', 'Twelve cashmere socks. We bought them as a syndicate.'],
  [26.3, 30.4, null, 'Double rose stripe. All twelve wore the same colors.'],
  [31.4, 35.5, 'm', 'Nobody leaves. That includes the appliances.'],
  [36.3, 40.3, null, 'Three dryers. Three stories. Not a clean one.'],
  [41.2, 43.8, null, 'One played dead. Convincingly.'],
  [44.1, 46.8, null, 'Two had a towel to vouch for it.'],
  [47.1, 49.8, null, 'Three hadn’t opened in years.'],
  [50.8, 54.5, null, 'Four spat back the quarter. It had worked for free.'],
  [55.4, 59.3, null, 'The security tape ran forward. The drum ran backward.'],
  [60.6, 65.4, null, 'There. The sheet took a breath. The socks flew upstairs.'],
  [66.5, 70.6, null, 'Not upstairs. Into a corner with no way out.'],
  [71.4, 75.5, 'k', 'I might have thrown a fitted sheet in with them.'],
  [76.5, 79.2, null, 'I’d seen pockets. This was a mouth.'],
  [90.6, 95.4, null, 'Twelve socks in one corner. All warm. None talking.'],
  [96.4, 100.4, 'm', 'How did you fit a whole sheet into one dryer?'],
  [101.5, 105.3, 'k', 'I folded it. I can show you.'],
  [106.4, 110.4, 'k', 'First, you tuck one corner into the other.'],
  [111.5, 116, 'm', 'Save it for your lawyer. Get my hat off the counter.'],
  [131, 135.2, null, 'I left with my hat. It had shrunk to a fedora for a quarter.'],
].map(([from, to, who, text]) => ({from, to, who, text}));

export default defineFilm({
  id: 'midnight-laundromat-detective',
  title: 'Spin Cycle Noir',
  tagline: 'Every dryer has an alibi. Only one gives refunds.',
  seconds,
  editorial,
  cast,
  lines,
  draw(k) {
    const shot = shots.findLast(([from]) => k.t >= from);
    if (!shot || k.t >= seconds) return;
    shot[1](k);
    if (!k.on(55, 71)) k.letterbox(2.14, INK);
    k.rr(987, 14, 269, 29, 5, INK);
    type(k, disclosure({editorial}), 1244, 35, {size: 19, align: 'right', fill: BONE});
    k.captionStyle = {y: 658, size: 31, accent: PINK, fill: BONE, bg: '#090e1df2'};
  },
  sound(s) {
    s.bed('rain_light', 0, 16, .17);
    s.bed('dishwasher_hum', 16, seconds, .34, {fadeIn: .5, fadeOut: 1});
    for (const [id, from, to, gain] of [
      ['theme', 0, 16.4, .53],
      ['held-breath', 16, 36, .43],
      ['stakeout', 36, 55, .48],
      ['sneak', 55, 76, .51],
      ['revelation', 80, 96, .57],
      ['epilogue', 97, 124, .51],
      ['last-word', 131, seconds, .59],
    ]) s.music(asset(`music.noir-${id}`).tune, {from, to, gain, fadeIn: .2, fadeOut: .65});
    for (const [id, at, opts] of [
      ['wash-cycle', 0, {length: 2.5, gain: .75}],
      ['door-arrival', 14.4, {gain: .38, steps: 2}],
      ['stamp-approval', 50.1, {gain: .32}],
      ['tape-fast-forward', 59.7, {gain: .43}],
      ['time-warp', 80.9, {gain: .54}],
      ['wish-granted', 89.2, {gain: .43}],
      ['wash-cycle', 126.4, {length: 2.8, gain: .64}],
    ]) asset(`sound.${id}`).cue(s, at, opts);
    s.q('impact_thud', 41, {gain: .22, pan: -.66, rate: 1.12});
    s.q('impact_thud', 44, {gain: .22});
    s.q('impact_thud', 47, {gain: .22, pan: .66, rate: .88});
    s.q('door_open_creak', 79.5, {gain: .52, rate: .72});
    s.q('fabric_rustle', 85.1, {gain: .66});
    s.q('fabric_rustle', 87.2, {gain: .48, pan: -.44});
    s.q('fabric_rustle', 88.5, {gain: .48, pan: .44});
  },
});
