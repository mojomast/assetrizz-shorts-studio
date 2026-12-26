import {defineFilm, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import {disclosure} from '../../editorial.mjs';

const INK = '#1a161b', PAPER = '#fff0cf', GOLD = '#efba73', MINT = '#9ee4ce';
const MONO = 'DejaVu Sans Mono';
const editorial = {mode: 'fiction'};
const visitors = [
  {id: 'fen', x: 195, year: '0612', title: 'Sir Fen', realm: 'THE PEAT MARCHES', set: 'storybook-castle', color: '#d0aa7f', costume: 'red-cape'},
  {id: 'quill', x: 455, year: '1420', title: 'Duchess Quill', set: 'marble-column-hall', color: '#d1a5e6', costume: 'flower-crown'},
  {id: 'plumb', x: 715, year: '1886', title: 'Surveyor Plumb', set: 'law-library-shelves', color: '#9ee4ce', costume: 'top-hat'},
];

const shot = (k, id, opts) => asset('shot.' + id).run(k, opts);
const prop = (k, id, x, y, opts) => place(k, 'prop.' + id, x, y, opts);
const set = (k, id) => place(k, 'set.' + id);
const type = (k, text, x, y, opts) => k.text(text, x, y, {font: MONO, size: 26, fill: PAPER, ...opts});

function customer(k, guest, x, y, scale, opts) {
  if (guest.id === 'fen') place(k, 'creature.' + guest.costume, x, y, {scale});
  k.actor(guest.id, x, y, scale, opts);
  if (guest.id !== 'fen') place(k, 'creature.' + guest.costume, x, y, {scale, dy: guest.id === 'quill' ? -28 : 7});
}

function cafe(k) {
  set(k, 'coffee-shop');
  k.rect(0, 0, 1280, 720, '#472433', {alpha: .2});
}

function counter(k) {
  k.rect(0, 507, 1280, 213, k.lin(0, 507, 0, 720, '#513136', '#211b26'));
  k.rect(0, 497, 1280, 20, '#2f242a');
  k.rect(0, 497, 1280, 4, GOLD);
}

function display(k, label, value, x = 640, y = 335, scale = 1) {
  k.layer({x, y, scale}, () => {
    k.rr(-226, -110, 452, 220, 22, '#3f3442', {stroke: INK, width: 8});
    k.rr(-204, -91, 408, 178, 10, '#181a25', {stroke: '#817386', width: 3});
    type(k, label, 0, -40, {size: 24, fill: GOLD});
    type(k, value, 0, 55, {size: 76, fill: MINT, max: 370});
  });
}

function room(k, {count = 0, time = '07:59', milk = false} = {}) {
  cafe(k);
  visitors.slice(0, count).forEach(guest => {
    customer(k, guest, guest.x, 665, 1.06, {emotion: 'deadpan', motion: 'arms-folded', gaze: 'right'});
  });
  k.actor('m', 1000, 655, 1.18, {motion: count === 3 ? 'think' : 'idle', emotion: 'exhausted', gaze: 'left'});
  counter(k);
  prop(k, 'takeaway-cups', 1120, 493, {scale: .72});
  if (milk) prop(k, 'juice-carton', 820, 445, {scale: .43, rows: ['OAT', 'MILK']});
  display(k, 'RUSH ENDS AT 08:00', time, 1080, 117, .52);
}

function closeCafe(k, id, {x = 625, emotion = 'deadpan', motion = 'idle', scale = 1.85, gaze = 'left'} = {}) {
  cafe(k);
  k.actor(id, x, 288 + scale * 348, scale, {motion, emotion, gaze, shadow: false});
  counter(k);
  k.vignette(.28);
}

function brew(k) {
  cafe(k);
  counter(k);
  prop(k, 'latte-cup', 620, 470, {scale: 1.35});
  shot(k, 'smoke-plume', {start: 4, x: 618, y: 436, rise: 290, spread: 200, alpha: .9, color: MINT});
  if (k.t >= 5) {
    for (let i = 0; i < 5; i++) {
      const u = ((k.t - 5) * .9 + i / 5) % 1;
      k.ellipse(620 + Math.sin(u * 4 + i) * 16, 336 - u * 118, 5, 8, MINT, {alpha: Math.sin(u * Math.PI)});
    }
  }
  k.ring(620, 366, 6, {r: 180, color: MINT, dur: 1.4});
}

function title(k) {
  k.bg(INK);
  for (let i = 0; i < 9; i++) {
    const u = (k.t * .14 + i / 9) % 1;
    k.ellipse(640, 355, 100 + 620 * u, 37 + 240 * u, null, {stroke: GOLD, width: 2, alpha: .46 * (1 - u)});
  }
  shot(k, 'prestige-title', {start: 8, end: 14, top: 'DECAF', word: 'PARADOX', sub: 'A short with a long shot', gold: GOLD});
}

function portrait(k, guest, {home = false, label = true, motion = 'arms-folded'} = {}) {
  set(k, home ? guest.set : 'coffee-shop');
  k.rect(0, 0, 1280, 720, guest.color, {alpha: .22});
  customer(k, guest, 640, 963, 1.9, {motion, emotion: 'deadpan', gaze: 'camera', shadow: false});
  if (!home) counter(k);
  if (label) {
    k.rr(267, 522, 746, 64, 9, INK);
    type(k, guest.title.toUpperCase() + '  /  ' + guest.year, 640, 563, {size: 29, fill: guest.color});
  }
}

function arrive(k) {
  shot(k, 'portal-reveal', {
    start: 13, dur: 2.8, x: 620, y: 366, r: 94, from: brew,
    to: k => portrait(k, visitors[0], {home: true, label: false}), rim: GOLD,
  });
  if (k.on(15.8, 18)) type(k, visitors[0].realm, 640, 125, {size: 34});
}

function standoff(k) {
  shot(k, 'triple-standoff', {
    start: 42, hits: [0, .6, 1.2], push: .06, color: GOLD,
    panels: visitors.map(guest => k => portrait(k, guest, {home: true, label: false})),
  });
  if (k.on(44, 47)) {
    visitors.forEach(({year, color}, i) => type(k, year, [215, 630, 1040][i], 547, {size: 42, fill: color, stroke: INK, width: 7}));
  }
}

function carton(k) {
  const tip = k.p(47.3, 48.1, 'inOut');
  k.bg(k.rad(640, 318, 740, '#645058', INK));
  k.ellipse(640, 470, 290, 48, '#261e29');
  prop(k, 'juice-carton', 546, 356, {scale: .82, rot: 14 + 61 * tip, rows: ['OAT', 'MILK']});
  const drop = k.p(48.1, 48.7, 'in');
  k.ellipse(665, 333 + drop * 125, 5, 7 + 5 * drop, PAPER, {alpha: drop < 1 ? 1 : 0});
  k.ellipse(665, 458, drop * 30 + 1, 4, PAPER, {alpha: drop});
}

function receipt(k) {
  k.bg(k.rad(650, 365, 750, '#5e4149', INK));
  const y = k.tween(60, 60.65, -485, 0, 'out');
  k.layer({x: 640, y: 64 + y, rot: -5}, () => {
    k.rect(-292, 0, 584, 456, PAPER);
    for (let i = 0; i < 16; i++) {
      const x = -292 + i * 36.5;
      k.poly([[x, 456], [x + 18.25, 477], [x + 36.5, 456]], PAPER);
    }
    type(k, 'SECOND HAND COFFEE', 0, 72, {size: 35, fill: INK});
    k.line([[-247, 105], [247, 105]], '#ab8979', 3, {dash: [5, 8]});
    type(k, 'OAT MILK   × 1 CARTON', 0, 169, {fill: INK});
    type(k, 'DELIVERY:', 0, 249, {fill: INK});
    type(k, 'TOMORROW · 08:00', 0, 312, {size: 43, fill: '#773b42'});
    type(k, 'NO EARLY PICKUP', 0, 398, {size: 24, fill: INK});
  });
}

function dial(k) {
  k.bg(k.rad(640, 360, 700, '#53424c', INK));
  const label = k.t < 71 ? 'TODAY' : 'TOMORROW';
  display(k, label, k.t < 71 ? '07:59' : '08:00', 640, 298, 1.21);
  prop(k, 'big-red-button', 640, 550, {scale: 1.35});
  k.ring(640, 507, 73, {r: 180, dur: 1, color: MINT});
}

function timeFreeze(k) {
  shot(k, 'bullet-time', {
    start: 74, freeze: 74, moves: [[0, [640, 360, 0, 0]], [2.1, [716, 334, 145, -7]], [4.9, [625, 372, 75, 1]]],
    planes: [
      {z: 1450, draw: k => k.layer({x: 640, y: 360, scale: 1.9}, () => k.layer({x: -640, y: -360}, () => cafe(k)))},
      {z: 1080, draw: k => {
        visitors.forEach(guest => customer(k, guest, guest.x, 646, 1.06, {motion: 'surprised', from: 73.5, gaze: 'right'}));
        k.actor('m', 1000, 655, 1.22, {motion: 'surprised', from: 73.5, gaze: 'left'});
      }},
      {z: 940, draw: counter},
      {z: 760, draw: k => {
        k.ellipse(650, 411, 165, 48, null, {stroke: MINT, width: 6, alpha: .6});
        prop(k, 'juice-carton', 649, 385, {rot: -19, scale: .6, rows: ['OAT', 'MILK']});
        for (let i = 0; i < 14; i++) {
          const a = i * TAU / 14;
          k.ellipse(650 + Math.cos(a) * 165, 412 + Math.sin(a) * 50, 4, 7, PAPER, {rot: i * 37});
        }
      }},
    ],
    aperture: 12, bars: false, notes: [],
  });
}

function delivery(k) {
  room(k, {count: 3, milk: true});
  k.ring(820, 406, 79.1, {color: GOLD, r: 110, dur: .8});
}

function pour(k) {
  k.bg(k.rad(640, 360, 850, '#73545b', INK));
  visitors.forEach(({year, color}, i) => {
    const x = 306 + 334 * i, u = k.p(84.2 + i * 1.2, 85.2 + i * 1.2, 'inOut');
    k.circle(x, 340, 118, '#f1ddd3', {stroke: '#261e29', width: 8});
    k.circle(x, 340, 96, '#69382e', {stroke: '#d17d52', width: 4});
    for (let s = 1; s <= 28 * u; s++) {
      const a = s * .41, r = s * 2.7;
      k.ellipse(x + Math.cos(a) * r, 340 + Math.sin(a) * r, 9, 6, PAPER, {rot: a * 180 / Math.PI});
    }
    type(k, year, x, 527, {size: 36, fill: color});
  });
}

function serve(k, guest, at) {
  const u = k.p(at + 1.3, at + 3.3, 'inOut');
  portrait(k, guest, {label: false, motion: 'hold-low'});
  prop(k, 'steaming-mug', 640, 496, {scale: .9, alpha: 1 - u});
  if (u < 1) k.ellipse(640, 440, 92 + u * 130, 80 + u * 80, null, {stroke: guest.color, width: 4, alpha: u * (1 - u) * 2});
  k.rect(0, 0, 1280, 720, guest.color, {alpha: u * (1 - u) * .46});
  if (u > .5) {
    k.bg(INK);
    set(k, guest.set);
    customer(k, guest, 640, 687, .96, {motion: 'idle', emotion: 'warm', gaze: 'camera'});
    k.rr(711, 559, 200, 170, 10, INK);
    k.ellipse(811, 558, 105, 19, GOLD, {stroke: INK, width: 4});
    prop(k, 'steaming-mug', 811, 558, {scale: .84});
    k.rr(316, 92, 648, 68, 9, INK);
    type(k, 'RETURNED TO ' + guest.year, 640, 137, {size: 29, fill: guest.color});
  }
}

function credits(k) {
  k.bg(INK);
  prop(k, 'takeaway-cups', 640, 525, {scale: 2});
  shot(k, 'card-credits', {start: 110, hold: 2.5, y: 226, rows: ['DECAF PARADOX', 'Matthew & Kyle · Second Hand Coffee']});
}

const shots = [
  [0, k => closeCafe(k, 'm', {scale: 2.5, emotion: 'exhausted', motion: 'deadpan'})],
  [4, brew], [8, title], [13, arrive], [18, k => portrait(k, visitors[0])],
  [23, k => closeCafe(k, 'k', {emotion: 'excited', motion: 'present', gaze: 'right'})],
  [27, k => portrait(k, visitors[1])], [32, k => room(k, {count: 2})],
  [37, k => portrait(k, visitors[2])], [42, standoff], [47, carton],
  [51, k => closeCafe(k, 'm', {emotion: 'nervous', motion: 'think'})],
  [56, k => { cafe(k); display(k, 'RUSH ENDS AT 08:00', '07:59'); }],
  [60, receipt], [65, k => closeCafe(k, 'k', {emotion: 'confident', motion: 'point', gaze: 'right'})],
  [70, dial], [74, timeFreeze], [79, delivery], [84, pour],
  [89, k => serve(k, visitors[0], 89)], [94, k => serve(k, visitors[1], 94)],
  [99, k => serve(k, visitors[2], 99)], [104, k => room(k, {time: '08:00'})],
  [110, credits],
  [115, k => {
    closeCafe(k, 'k', {emotion: 'exhausted', motion: 'arms-folded', gaze: 'camera', x: 515});
    display(k, 'TOMORROW’S SHIFT', '08:00', 960, 295, .8);
    type(k, 'ONE CARTON SHORT', 960, 467, {size: 29, fill: GOLD, stroke: INK, width: 6});
  }],
];

export default defineFilm({
  id: 'time-travel-barista',
  title: 'Decaf Paradox',
  tagline: 'Three centuries. One splash of oat milk.',
  seconds: 120,
  editorial,
  cast: {
    m: asset('character.matthew-carry-on'),
    k: asset('character.kyle-carry-on'),
    fen: {name: 'Sir Fen', rig: asset('character.mr-boone').rig},
    quill: {name: 'Duchess Quill', rig: asset('character.philippa').rig},
    plumb: {name: 'Surveyor Plumb', rig: asset('character.big-dougie').rig},
  },
  lines: [
    {from: .3, to: 3.9, who: 'm', text: 'One shot, then I can open my other eye.'},
    {from: 5.1, to: 7.8, who: 'm', text: 'Since when does it pour upward?'},
    {from: 18.4, to: 22.8, who: 'fen', text: 'Oat milk. My horse and I made a pact.'},
    {from: 23.2, to: 26.9, who: 'k', text: 'Did you open a tab or a century?'},
    {from: 27.4, to: 31.8, who: 'quill', text: 'Oat milk for me. I just outlawed cows.'},
    {from: 32.8, to: 36.7, who: 'm', text: 'How many people are in your party?'},
    {from: 37.3, to: 41.8, who: 'plumb', text: 'Oat milk. Leave precisely an inch of room.'},
    {from: 51.3, to: 55.7, who: 'm', text: 'One drop left. Who wants theirs homeopathic?'},
    {from: 56.4, to: 59.8, who: null, text: 'The last minute of the morning rush.'},
    {from: 61.1, to: 64.8, who: 'k', text: 'New carton comes tomorrow at eight.'},
    {from: 65.3, to: 69.9, who: 'k', text: 'We pulled in customers. Pull in the delivery.'},
    {from: 70.5, to: 73.8, who: 'm', text: 'Tomorrow at eight. Pulling one shot.'},
    {from: 79.4, to: 83.8, who: 'm', text: 'I can borrow tomorrow’s milk. It’s not my shift.'},
    {from: 89.1, to: 91.8, who: 'fen', text: 'The horse sends his regards.'},
    {from: 94.1, to: 96.8, who: 'quill', text: 'At last, a decree I can drink.'},
    {from: 99.1, to: 101.8, who: 'plumb', text: 'Exactly an inch. You may keep the land.'},
    {from: 104.7, to: 109.4, who: 'm', text: 'Rush over. Tomorrow sounds like a Kyle problem.'},
    {from: 115.7, to: 119.8, who: 'k', text: 'Yesterday’s Matthew is getting a note.'},
  ],
  draw(k) {
    let draw = shots[0][1];
    for (const [at, next] of shots) if (k.t >= at) draw = next;
    draw(k);
    k.captionStyle = {y: 673, size: 32, accent: GOLD, fill: PAPER, bg: '#17131be8'};
    k.rr(954, 14, 303, 40, 8, INK);
    type(k, disclosure({editorial}), 1105, 42, {size: 20});
  },
  sound(s) {
    s.bed('amb_kitchen_room', 0, 120, .25);
    const music = (id, from, to, gain) => s.music(asset('music.' + id).tune, {from, to, gain, fadeIn: .22});
    music('soul-slow', 0, 13, .31);
    music('noir-sneak', 13, 42, .28);
    music('western-standoff', 42, 47, .3);
    music('noir-stakeout', 51, 73, .28);
    music('dreamy-float', 74, 84, .32);
    music('soul-slow', 84, 109.8, .32);
    music('noir-epilogue', 110, 115, .28);
    music('noir-last-word', 117.6, 120, .28);
    const cue = (id, at, opts) => asset('sound.' + id).cue(s, at, opts);
    s.q('dishwasher_steam', 4.8, {gain: .32});
    for (const at of [12.9, 72.5, 91.1, 96.1, 101.1]) cue('time-warp', at, {gain: .47});
    for (const at of [17.1, 26.1, 36.1, 78.2]) cue('magic-poof', at, {gain: .45});
    cue('standoff-hits', 42, {gain: .44});
    s.q('water_splash', 48.7, {gain: .12, rate: 2});
    cue('office-fax-incident', 59.7, {gain: .35});
    s.q('clipboard_clack', 73, {gain: .46});
    for (const at of [84.2, 85.4, 86.6]) s.q('commercial_pop', at, {gain: .18, rate: .8 + (at - 84.2) * .14});
    s.q('microwave_ding', 104, {gain: .32});
    s.q('paper_rustle', 119.5, {gain: .24});
  },
});
