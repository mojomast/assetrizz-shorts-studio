// GUESS THE WET: a high-budget, overly dramatic network game show.
// Blindfolded contestants are lowered on a steel wire until a bare foot touches a mystery puddle.
// Built on the PR #42 film kit and the PR #43 RizzTV asset library.
import {rig,clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';

const LINES = [{"who": "host", "text": "Ladies and gentlemen, welcome to the most expensive thirty seconds in television.", "from": 1.0, "to": 5.22}, {"who": "host", "text": "This is Guess the Wet!", "from": 5.54, "to": 7.15}, {"who": "host", "text": "Tonight, three brave contestants. One mysterious puddle. And one prize that will change a life.", "from": 11.87, "to": 17.8}, {"who": "host", "text": "That's right. A brand-new Hyundai Elantra!", "from": 18.12, "to": 20.79}, {"who": "host", "text": "Please welcome contestant number one, Marisol, from a town she describes only as damp!", "from": 21.71, "to": 26.68}, {"who": "c1", "text": "Hi, Lance! I've trained for this. I licked a lot of stamps as a child.", "from": 27.0, "to": 31.38}, {"who": "host", "text": "Disturbing. Magnificent. Hoist her up!", "from": 31.7, "to": 34.55}, {"who": "c1", "text": "Is the blindfold strictly necessary? I can feel the puddle judging me.", "from": 34.87, "to": 39.08}, {"who": "host", "text": "The rules are simple. You are lowered, slowly, on a steel wire, until your bare foot touches the mystery puddle.", "from": 39.4, "to": 45.47}, {"who": "host", "text": "Then you have thirty seconds to guess what it is. Soup? Rainwater? Mystery grease? Melted ice cream?", "from": 45.79, "to": 52.03}, {"who": "host", "text": "Guess right, and the Hyundai is yours. Guess wrong...", "from": 52.35, "to": 55.58}, {"who": "host", "text": "Well. You'll meet our liquid verifier.", "from": 55.9, "to": 58.29}, {"who": "c1", "text": "Okay. Okay. I'm descending. I'm a very calm pendulum.", "from": 59.41, "to": 64.55}, {"who": "c1", "text": "Contact! Oh, that's... that's a texture.", "from": 64.87, "to": 68.13}, {"who": "host", "text": "Thirty seconds, Marisol. The clock is running!", "from": 69.05, "to": 71.8}, {"who": "c1", "text": "It's warm. Why is it warm? Puddles aren't warm unless something happened.", "from": 72.12, "to": 77.0}, {"who": "c1", "text": "Soup? Is it soup? Please be soup.", "from": 77.32, "to": 80.27}, {"who": "host", "text": "Soup! She says soup! Is it soup?", "from": 80.59, "to": 83.7}, {"who": "c1", "text": "No, wait. Rainwater. Final answer, rainwater!", "from": 84.02, "to": 87.69}, {"who": "host", "text": "Time! Lock it in! Doctor, if you please.", "from": 88.01, "to": 90.75}, {"who": "lab", "text": "I'm so sorry... that was warm clam juice.", "from": 92.87, "to": 96.16}, {"who": "c1", "text": "I had a feeling. I hate that I had a feeling.", "from": 97.68, "to": 100.6}, {"who": "host", "text": "Marisol leaves us with a damp foot and our deepest sympathies. Contestant number two!", "from": 100.92, "to": 105.8}, {"who": "host", "text": "Doug, a regional manager, who says he has never been wrong about a liquid.", "from": 106.12, "to": 110.22}, {"who": "c2", "text": "That's correct, Lance. Gravy, motor oil, a puddle in a parking garage. I know my wets.", "from": 110.54, "to": 117.09}, {"who": "host", "text": "Then the wire is yours, Doug. Lower away!", "from": 117.41, "to": 120.05}, {"who": "c2", "text": "I'm not nervous. Managers don't get nervous. We get quarterly.", "from": 120.37, "to": 123.83}, {"who": "c2", "text": "Toe down. Hmm. Viscous. Slightly judgmental.", "from": 124.15, "to": 128.52}, {"who": "host", "text": "Thirty seconds on the clock! What is the wet, Doug?", "from": 129.34, "to": 132.12}, {"who": "c2", "text": "Mystery grease. No. Melted ice cream. No, that's colder. This is room temperature tragedy.", "from": 132.44, "to": 141.29}, {"who": "c2", "text": "Could it be... soup again? Statistically, soup comes back.", "from": 141.61, "to": 146.4}, {"who": "host", "text": "Ten seconds! The Hyundai is sweating!", "from": 146.72, "to": 149.13}, {"who": "c2", "text": "Melted ice cream! Final answer! It's melted ice cream!", "from": 149.45, "to": 153.53}, {"who": "host", "text": "And... time. Doctor?", "from": 153.85, "to": 156.34}, {"who": "lab", "text": "I'm so sorry... that was warm clam juice.", "from": 158.46, "to": 161.75}, {"who": "c2", "text": "I want a recount. You can't recount a puddle, but I want one.", "from": 163.27, "to": 167.81}, {"who": "host", "text": "Two contestants. Two puddles. Two heartbreaks. One Hyundai, still gleaming, still unclaimed.", "from": 168.13, "to": 175.38}, {"who": "host", "text": "Our final contestant, Priya, a librarian who brought her own towel.", "from": 175.7, "to": 179.95}, {"who": "c3", "text": "I read the rules, Lance. Nobody reads the rules. That's how the clam juice wins.", "from": 180.27, "to": 185.8}, {"who": "host", "text": "Bold words. Lower her!", "from": 186.12, "to": 188.22}, {"who": "c3", "text": "If this is warm, and it smells like low tide, I'm not guessing soup.", "from": 188.54, "to": 193.25}, {"who": "c3", "text": "Oh. Oh, that's warm. And that's definitely low tide.", "from": 193.57, "to": 198.18}, {"who": "host", "text": "Thirty seconds, Priya. The whole studio is holding its breath, and possibly its nose.", "from": 199.0, "to": 203.88}, {"who": "c3", "text": "It's not rainwater. Rain doesn't hold a grudge.", "from": 204.2, "to": 207.99}, {"who": "c3", "text": "It's not melted ice cream. Ice cream doesn't judge your shoes.", "from": 208.31, "to": 212.22}, {"who": "host", "text": "Fifteen seconds!", "from": 212.54, "to": 213.84}, {"who": "c3", "text": "Warm. Salty. Slightly tragic. I know this wet.", "from": 214.16, "to": 218.58}, {"who": "c3", "text": "Warm clam juice.", "from": 218.9, "to": 220.4}, {"who": "host", "text": "She said it! Did she say it? Doctor, the envelope of truth!", "from": 221.72, "to": 225.81}, {"who": "lab", "text": "...That is correct. It was warm clam juice.", "from": 226.13, "to": 229.0}, {"who": "host", "text": "Priya wins a brand-new Hyundai Elantra!", "from": 230.12, "to": 232.73}, {"who": "c3", "text": "Can I get it in a color that isn't clam?", "from": 234.05, "to": 236.52}, {"who": "host", "text": "Absolutely not. It's Clam Pearl. It's the only color we have.", "from": 236.84, "to": 240.83}, {"who": "lab", "text": "I'm still sorry. It was warm clam juice either way.", "from": 241.15, "to": 244.78}, {"who": "host", "text": "Join us next time, when the puddle is colder, and the stakes are somehow higher.", "from": 245.1, "to": 249.25}, {"who": "host", "text": "I'm Lance Glitter. Keep your feet dry, and never trust a warm puddle.", "from": 249.57, "to": 253.85}, {"who": "c1", "text": "It was warm clam juice. I stepped in destiny.", "from": 254.97, "to": 257.71}];

const GOLD='#ffd35a', INK='#12081f', PINK='#ff3f8e', CREAM='#fff6df';
const HOST='Lance Glitter';

// Shot boundaries are tied to line numbers so retiming the voices moves the picture with them.
const L = (i) => LINES[Math.max(0, Math.min(LINES.length - 1, i))];
const at = (i, off = 0) => L(i).from + off;

// ---- cached backdrops -------------------------------------------------------
const plates = new Map();
function plateOf(k, key, paint) { paint(k); }
function stageBack(k) {
  plateOf(k, 'stage', (k) => {
    place(k, 'set.velvet-stage-curtain', 640, 720);
    // glossy game-show floor
    k.rect(0, 560, 1280, 160, k.lin(0, 560, 0, 720, '#3a1450', '#12061f'));
    for (let i = 0; i < 14; i++) k.line([[640 + (i - 7) * 60, 560], [640 + (i - 7) * 190, 720]], '#ffd35a22', 2);
    k.rect(0, 556, 1280, 6, '#ffd35a', {alpha: .7});
    // marquee bulbs along the curtain edges
    for (let y = 30; y < 540; y += 44) { k.circle(46, y, 7, '#ffe9a0'); k.circle(1234, y, 7, '#ffe9a0'); }
    place(k, 'prop.marquee-frame', 640, 150, {scale: 1.15});
  });
}
function audience(k, {dark = 0} = {}) {
  plateOf(k, 'aud', (k) => {
    place(k, 'set.dark-auditorium-house', 640, 720);
  });
  if (dark) k.rect(0, 0, 1280, 720, '#000', {alpha: dark});
}

// ---- props drawn by hand ----------------------------------------------------
function pedestal(k, x, y, s = 1, {glow = 1, puddle = '#b9c48a', ripple = 0} = {}) {
  k.layer({x, y, scale: s}, () => {
    // plinth
    k.poly([[-78, 0], [78, 0], [62, -26], [-62, -26]], '#d9c27a', {stroke: '#5a4310', width: 4});
    k.poly([[-62, -26], [62, -26], [54, -150], [-54, -150]], k.lin(0, -150, 0, -26, '#f4e3a4', '#b8953f'), {stroke: '#5a4310', width: 4});
    k.poly([[-70, -150], [70, -150], [62, -172], [-62, -172]], '#fff1bf', {stroke: '#5a4310', width: 4});
    k.text('?', 0, -70, {size: 54, font: 'Anton', weight: 400, fill: '#7a5a12', quiet: true, alpha: .55});
    // glow
    if (glow > 0) k.circle(0, -176, 120, k.rad(0, -176, 120, '#fff3b0', '#fff3b000'), {alpha: .55 * glow});
    // puddle
    k.ellipse(0, -176, 50, 13, puddle, {stroke: '#5d6236', width: 3});
    k.ellipse(-12, -179, 16, 4, '#ffffff', {alpha: .45});
    if (ripple > 0) { const u = ripple % 1; k.ellipse(0, -176, 20 + u * 36, 5 + u * 9, null, {stroke: '#ffffff', width: 2, alpha: (1 - u) * .8}); }
  });
}

function wireRig(k, x, topY, harnessY) {
  // steel cable from the fly rail down to the harness ring
  k.line([[x, topY], [x, harnessY]], '#c9d3df', 4);
  k.line([[x + 2, topY], [x + 2, harnessY]], '#ffffff', 1.5, {alpha: .6});
  k.circle(x, harnessY, 9, null, {stroke: '#dfe6ee', width: 4});
}

function bareFeet(k, x, y, s) {
  // skin-tone feet over the shoes, so the contestant is barefoot as the rules require
  for (const dx of [-16, 16]) {
    k.ellipse(x + dx * s, y - 8 * s, 15 * s, 8 * s, '#e8b48e', {stroke: '#8a5a3c', width: 2});
    k.circle(x + dx * s + (dx < 0 ? -9 : 9) * s, y - 10 * s, 4 * s, '#f0c4a2');
  }
}

function blindfold(k, x, headY, s) {
  k.layer({x, y: headY}, () => {
    k.rr(-46 * s, -13 * s, 92 * s, 26 * s, 10 * s, '#1b1230', {stroke: '#000', width: 2});
    k.line([[-46 * s, 0], [-70 * s, 8 * s]], '#1b1230', 6 * s);
    k.line([[46 * s, 0], [70 * s, 8 * s]], '#1b1230', 6 * s);
    k.rr(-30 * s, -8 * s, 22 * s, 5 * s, 3, '#ffffff', {alpha: .12});
  });
}

// A contestant on the wire. drop: 0 = high in the flies, 1 = bare foot touching the puddle.
function hanging(k, id, x, drop, {s = 1, sway = 1, emotion = 'nervous', motion = 'idle', feetTouch = false} = {}) {
  const footY = mix(250, 548, clamp(drop));
  const sw = Math.sin(k.t * 1.7 + x) * 2.2 * sway * (1 - clamp(drop) * .6);
  const headY = footY - 318 * s;
  wireRig(k, x + sw * 2, -10, footY - 250 * s);
  k.layer({x, y: footY, rot: sw}, () => {
    // harness straps
    k.line([[-34 * s, -236 * s], [0, -250 * s]], '#3b3f4a', 7 * s);
    k.line([[34 * s, -236 * s], [0, -250 * s]], '#3b3f4a', 7 * s);
    k.actor(id, 0, 0, s, {emotion, motion, shadow: false, feet: false, gaze: 'camera'});
    bareFeet(k, 0, 0, s);
  });
  blindfold(k, x + sw * 1.2, footY - 346 * s, s);
  return footY;
}

function sparkleSuit(k, x, y, s) {
  // glitter on the tuxedo
  for (let i = 0; i < 16; i++) {
    const px = x + (rnd(i, 3) - .5) * 90 * s, py = y - (120 + rnd(i, 4) * 150) * s;
    const tw = .4 + .6 * Math.abs(Math.sin(k.t * 5 + i * 1.7));
    k.circle(px, py, 2.2 * s * tw, '#fffbe0', {alpha: tw});
  }
}

// ---- broadcast graphics -----------------------------------------------------
function lowerThird(k, title, sub, from, to, {color = PINK, x = 60, y = 118} = {}) {
  const u = k.inOut(from, to, .4, .3, 'expoOut');
  if (u <= 0) return;
  k.layer({x: x - (1 - u) * 700, y, alpha: u}, () => {
    const w = Math.max(k.measure(title, {size: 40, font: 'Anton'}), k.measure(sub, {size: 22})) + 60;
    k.poly([[0, -50], [w, -50], [w - 18, 40], [0, 40]], '#0c0620ee');
    k.poly([[0, -50], [14, -50], [14, 40], [0, 40]], color);
    k.rect(14, 36, w - 26, 4, GOLD);
    k.text(title, 32, -8, {size: 40, font: 'Anton', weight: 400, fill: GOLD, align: 'left', quiet: true});
    k.text(sub, 32, 24, {size: 22, weight: 700, fill: '#fff', align: 'left', quiet: true});
  });
}

function countdown(k, start, end = start + 30, {x = 1130, y = 130} = {}) {
  if (k.t < start - .3) return;
  const span = Math.max(1, end - start);
  const left = Math.max(0, 30 * (1 - (k.t - start) / span));
  if (k.t > end + 1.6) return;
  const n = Math.ceil(left);
  const u = k.p(start - .3, start + .1, 'back');
  const urgent = left <= 10;
  const pulse = urgent ? 1 + .06 * Math.abs(Math.sin(k.t * 6)) : 1;
  k.layer({x, y, scale: u * pulse}, () => {
    k.circle(0, 0, 74, '#0c0620ee', {stroke: GOLD, width: 6});
    const frac = left / 30;
    k.arc(0, 0, 62, -90, -90 + 360 * frac, {stroke: urgent ? '#ff3b3b' : '#3fe0ff', width: 8});
    k.text(String(n), 0, 20, {size: 78, font: 'Anton', weight: 400, fill: urgent ? '#ff5a5a' : '#fff', quiet: true});
    k.text('SECONDS', 0, 104, {size: 22, font: 'Anton', weight: 400, fill: GOLD, quiet: true});
  });
}

function logoBug(k) {
  k.layer({x: 1120, y: 44}, () => {
    k.rr(-120, -24, 240, 48, 8, '#0c0620cc', {stroke: GOLD, width: 3});
    k.text('GUESS THE WET', 0, 9, {size: 28, font: 'Anton', weight: 400, fill: GOLD, quiet: true});
  });
}

function prizeCard(k, from, to) {
  const u = k.inOut(from, to, .45, .35, 'back');
  if (u <= 0) return;
  k.layer({x: 640, y: 150, scale: u}, () => {
    k.rr(-330, -62, 660, 124, 16, '#0c0620ee', {stroke: GOLD, width: 6});
    k.text('TONIGHT\'S PRIZE', 0, -22, {size: 24, weight: 800, fill: '#fff', quiet: true});
    k.text('BRAND-NEW HYUNDAI ELANTRA!', 0, 34, {size: 46, font: 'Anton', weight: 400, fill: GOLD, quiet: true});
  });
}

function verdictStamp(k, text, from, color) {
  const u = k.p(from, from + .25, 'in');
  if (u <= 0) return;
  k.layer({x: 640, y: 330, rot: -8, scale: mix(2.4, 1, u), alpha: u}, () => {
    k.rr(-250, -60, 500, 120, 12, null, {stroke: color, width: 10});
    k.text(text, 0, 22, {size: 84, font: 'Anton', weight: 400, fill: color, stroke: '#000', width: 6});
  });
}

function silenceCard(k, from) {
  const u = k.p(from, from + .3);
  if (u <= 0) return;
  k.text('THE CROWD GOES COMPLETELY SILENT', 640, 90, {size: 34, font: 'Anton', weight: 400, fill: '#ffffff', alpha: u * .9, quiet: true});
}

function showLook(k, vig = .45) {
  k.grade('technicolor', .35);
  k.vignette(vig, '20,0,30');
  k.bloom(.18, 14);
}

// ---- stage layouts ------------------------------------------------------------
const PED = {x: 760, y: 640};
function stageFloor(k) {
  stageBack(k);
  k.godrays(300, -40, {alpha: .16, color: '#ffe6a0'});
  k.godrays(980, -40, {alpha: .16, color: '#ffb0e0'});
}

function hostAt(k, x, y, s, o = {}) {
  k.actor('host', x, y, s, {motion: 'present', emotion: 'confident', ...o});
  sparkleSuit(k, x, y, s);
}

// drop curve for a contestant: hoisted, then lowered slowly until contact
function dropAt(t, hoist, contact) {
  if (t < hoist) return 0;
  return clamp((t - hoist) / Math.max(.1, contact - hoist));
}

const film = {
  id: 'guess-the-wet',
  title: 'GUESS THE WET',
  tagline: 'One bare foot. One mystery puddle. One brand-new Hyundai.',
  seconds: 260.2,
  cast: {
    host: {name: 'Lance Glitter', rig: rig('149_tall_formal')},
    c1: {name: 'Marisol', rig: rig('0404_stocky_loungewear')},
    c2: {name: 'Doug', rig: rig('0646_average_vintage80s')},
    c3: {name: 'Priya', rig: rig('0263_slim_academic')},
    lab: {name: 'Dr. Brine', rig: rig('0691_athletic_lab')},
  },
  ads: [],
  lines: LINES,
  draw(k) {
    k.captionStyle = {size: 32, fill: '#fff', accent: GOLD, bg: '#0c0620e0', y: 668};
    const t = k.t;
    const T = {
      title: at(1, -0.2),
      intro: at(2, -0.3),
      prize: at(3, -0.2),
      c1in: at(4, -0.3),
      rules: at(8, -0.3),
      c1drop: at(12, -0.3),
      c1touch: L(13).from,
      c1clock: L(14).from,
      c1time: L(19).from,
      c1verd: L(20).from - 0.6,
      c2in: at(22, -0.2),
      c2drop: at(25, -0.2),
      c2touch: L(27).from,
      c2clock: L(28).from,
      c2time: L(33).from,
      c2verd: L(34).from - 0.6,
      c3in: at(36, -0.2),
      c3drop: at(39, -0.2),
      c3touch: L(41).from,
      c3clock: L(42).from,
      c3guess: L(47).from,
      c3verd: L(49).from - 0.4,
      win: L(50).from - 0.2,
      outro: L(54).from - 0.3,
      tag: L(56).from - 0.3,
    };

    if (t < T.title) coldOpen(k);
    else if (t < T.intro) titleCard(k, T.title);
    else if (t < T.c1in) hostStage(k, {prize: t >= T.prize});
    else if (t < T.rules) contestantIntro(k, 'c1', 'MARISOL', 'Contestant #1 · trained on stamps', T.c1in);
    else if (t < T.c1drop) rules(k, T.rules);
    else if (t < T.c1verd) round(k, 'c1', T.c1drop, T.c1touch, T.c1clock, T.c1time, 'MARISOL');
    else if (t < T.c2in) verdict(k, 'c1', T.c1verd, false);
    else if (t < T.c2drop) contestantIntro(k, 'c2', 'DOUG', 'Contestant #2 · regional manager', T.c2in, 'host');
    else if (t < T.c2verd) round(k, 'c2', T.c2drop, T.c2touch, T.c2clock, T.c2time, 'DOUG');
    else if (t < T.c3in) verdict(k, 'c2', T.c2verd, false);
    else if (t < T.c3drop) contestantIntro(k, 'c3', 'PRIYA', 'Contestant #3 · brought her own towel', T.c3in, 'host');
    else if (t < T.c3verd) round(k, 'c3', T.c3drop, T.c3touch, T.c3clock, T.c3guess + 1.2, 'PRIYA');
    else if (t < T.outro) verdict(k, 'c3', T.c3verd, true, T.win);
    else if (t < T.tag) outro(k, T.outro);
    else tag(k, T.tag);

    logoBug(k);
    k.fade(0, .6);
    k.fade(film.seconds - 1.2, film.seconds, {out: true});
  },
  sound(s) {
    // SFX and beds. Music is the FluidSynth brass/timpani score mixed in separately.
    s.bed('amb_arena_crowd', 0, film.seconds, .16);
    s.q('station_game_show_stinger', .2, {gain: .55});
    s.q('crowd_applause_large', 1.2, {gain: .45});
    s.q('gameshow_reveal', at(1), {gain: .5});
    s.q('crowd_cheer', at(1, .3), {gain: .4});
    s.q('commercial_sparkle', at(3), {gain: .55});
    s.q('gameshow_jackpot', at(3, .2), {gain: .35});
    s.q('crowd_applause_large', at(4), {gain: .4});
    s.q('crowd_laugh', at(6), {gain: .3});
    s.q('gameshow_round_intro', at(8), {gain: .45});
    const rounds = [
      {drop: at(12, -.3), touch: L(13).from, clock: L(14).from, time: L(19).from, verd: L(20).from, win: false},
      {drop: at(25, -.2), touch: L(27).from, clock: L(28).from, time: L(33).from, verd: L(34).from, win: false},
      {drop: at(39, -.2), touch: L(41).from, clock: L(42).from, time: L(47).from + 1.2, verd: L(49).from, win: true},
    ];
    for (const r of rounds) {
      s.q('drawer_metal', r.drop, {gain: .35, rate: .6});
      s.q('hull_groan', r.drop + .4, {gain: .22, rate: 1.4});
      s.q('impact_metal_clang', r.drop + .1, {gain: .25, rate: 1.6});
      s.q('water_slosh', r.touch, {gain: .6, rate: .8});
      s.q('water_splash', r.touch + .05, {gain: .35, rate: 1.3});
      s.q('gameshow_timer', r.clock, {gain: .3, to: r.time});
      s.q('gameshow_time_up', r.time, {gain: .45});
      if (!r.win) {
        s.q('gameshow_wrong', r.time + .1, {gain: .5});
        s.q('crowd_gasp', r.time + .3, {gain: .45});
        s.q('sub_drop', r.verd, {gain: .35});
        s.q('crowd_groan', r.verd + 3.2, {gain: .3});
      } else {
        s.q('gameshow_correct', L(49).from, {gain: .55});
        s.q('gameshow_jackpot', L(50).from, {gain: .5});
        s.q('crowd_cheer', L(50).from + .1, {gain: .55});
        s.q('firework_burst', L(50).from + .4, {gain: .4});
        asset('sound.crowd-ovation').cue(s, L(50).from + .2, {});
        asset('sound.celebration-fireworks').cue(s, L(50).from + 1, {});
      }
    }
    s.q('crowd_applause_large', at(54), {gain: .4});
    s.q('station_signoff', L(56).to, {gain: .4});
  }
};

// ---- shots ----------------------------------------------------------------
function coldOpen(k) {
  const z = mix(1.25, 1.02, k.p(0, 4, 'inOut'));
  k.cam({zoom: z, y: 380}, () => {
    stageFloor(k);
    pedestal(k, PED.x, PED.y, 1.15, {glow: .6 + .4 * Math.sin(k.t * 3), ripple: k.t * .6});
    hostAt(k, 330, 700, 1.25, {motion: 'present', from: .4});
    hanging(k, 'c1', 760, .05 + .05 * Math.sin(k.t), {s: .95});
  });
  k.spot([[330, 380, 420], [760, 330, 380]], {dark: .55, color: '#0a0414'});
  showLook(k);
}

function titleCard(k, start) {
  k.bg('#07030f');
  k.rays(640, 360, '#2a0d3a', {count: 22, speed: .05});
  const u = k.p(start + .2, start + 1.1, 'back');
  k.text('A RIZZTV GAME SHOW', 640, 190, {size: 30, weight: 800, fill: GOLD, alpha: k.p(start, start + .6), quiet: true});
  k.layer({x: 640, y: 360, scale: mix(.6, 1, u), alpha: u}, () => {
    k.text('GUESS THE WET', 0, 30, {size: 150, font: 'Anton', weight: 400, fill: GOLD, stroke: '#5a2a00', width: 8});
  });
  k.text('One bare foot. One mystery puddle. One brand-new Hyundai.', 640, 500, {size: 34, font: 'Lora', italic: true, weight: 400, fill: CREAM, alpha: k.p(start + 1.2, start + 1.8)});
  k.rect(340, 225, 600, 4, GOLD, {alpha: k.p(start + .6, start + 1.2)});
  for (let i = 0; i < 40; i++) { const tw = Math.abs(Math.sin(k.t * 4 + i)); k.circle(rnd(i, 5) * 1280, rnd(i, 6) * 720, 2 + 3 * tw, '#fff6c8', {alpha: .7 * tw}); }
  k.fade(start + 4.0, start + 4.6, {out: true});
}
function hostStage(k, {prize = false} = {}) {
  const z = mix(1.0, 1.08, k.p(at(2), at(4), 'linear'));
  k.cam({zoom: z, x: 600, y: 380}, () => {
    stageFloor(k);
    pedestal(k, 900, PED.y, 1.05, {glow: .8, ripple: k.t * .5});
    place(k, 'prop.night-coupe', 1080, 640, {scale: .55, alpha: prize ? 1 : .0});
    hostAt(k, 380, 710, 1.35, {motion: 'present', from: at(2)});
  });
  if (prize) {
    prizeCard(k, at(3, -.1), at(4, -.3));
    asset('shot.confetti-rain').run(k, {start: at(3), count: 60});
    lowerThird(k, 'BRAND-NEW HYUNDAI ELANTRA!', 'Guess the wet. Drive home dry.', at(3, .2), at(4, -.2));
  } else {
    lowerThird(k, 'LANCE GLITTER', 'Your host · glittering tuxedo', at(2, .3), at(3, -.2), {color: GOLD});
  }
  showLook(k);
}

function contestantIntro(k, id, name, sub, start, hostSide = 'host') {
  stageFloor(k);
  pedestal(k, 980, PED.y, .95, {glow: .7});
  hostAt(k, 250, 710, 1.2, {motion: 'present', from: start});
  const u = k.p(start, start + .8, 'expoOut');
  k.actor(id, mix(1500, 640, u), 720, 1.3, {motion: 'wave', from: start + .6, emotion: 'excited'});
  asset('shot.character-card').run(k, {start: start + .5, name, role: sub, color: PINK, side: 'right', y: 180});
  lowerThird(k, name, sub, start + .4, start + 5.5);
  showLook(k);
}

function rules(k, start) {
  const t = k.t;
  stageFloor(k);
  hostAt(k, 300, 710, 1.25, {motion: 'present', from: start});
  // diagram: contestant descending toward puddle
  const d = clamp((t - start - 1) / 6);
  pedestal(k, 860, 650, 1.1, {glow: .9, ripple: t * .7});
  hanging(k, 'c1', 860, d * .95, {s: .9});
  const cards = [
    [at(8, .4), '1', 'LOWERED ON A STEEL WIRE'],
    [at(9, .2), '2', '30 SECONDS TO GUESS'],
    [at(10, .2), '3', 'RIGHT: A BRAND-NEW HYUNDAI'],
  ];
  cards.forEach(([f, n, txt], i) => {
    const u = k.p(f, f + .35, 'back');
    if (u <= 0) return;
    k.layer({x: 1180, y: 200 + i * 110, scale: u}, () => {
      k.rr(-90, -42, 0, 0, 0, null);
      k.rr(-250, -40, 330, 80, 10, '#0c0620ee', {stroke: GOLD, width: 4});
      k.circle(-215, 0, 26, PINK);
      k.text(n, -215, 11, {size: 32, font: 'Anton', weight: 400, fill: '#fff', quiet: true});
      k.text(txt, -175, 10, {size: 24, font: 'Anton', weight: 400, fill: GOLD, align: 'left', quiet: true, max: 240});
    });
  });
  if (t >= at(11, -.1)) lowerThird(k, 'THE LIQUID VERIFIER', 'He is never wrong. He is always sorry.', at(11, -.1), at(12, -.3), {color: '#7fd0ff'});
  showLook(k);
}

function round(k, id, dropStart, touch, clock, timeUp, name) {
  const t = k.t;
  const contact = touch + .3;
  const drop = dropAt(t, dropStart + .6, contact);
  // wide shot while descending, push in once the foot touches
  const touched = t >= contact;
  const z = touched ? mix(1.05, 1.22, k.p(contact, contact + 3, 'inOut')) : mix(1, 1.06, k.p(dropStart, contact, 'linear'));
  k.cam({zoom: z, x: touched ? 720 : 660, y: touched ? 400 : 370}, () => {
    stageFloor(k);
    pedestal(k, PED.x, PED.y, 1.15, {glow: 1, ripple: touched ? (t - contact) * .8 : 0});
    hanging(k, id, PED.x, drop, {s: 1, emotion: touched ? 'surprised' : 'nervous', motion: touched ? 'nervous' : 'idle'});
    hostAt(k, 250, 720, 1.15, {motion: t > clock && t < clock + 4 ? 'point' : 'idle', emotion: 'confident', gaze: 'right'});
  });
  k.spot([[PED.x, 360, 520], [250, 420, 300]], {dark: .42, color: '#0a0414'});
  if (touched && t < contact + .5) k.cam({shake: 5}, () => {});
  countdown(k, clock, timeUp);
  lowerThird(k, name, touched ? 'BARE FOOT: IN CONTACT' : 'DESCENDING ON THE STEEL WIRE', dropStart + .3, dropStart + 4.2, {color: '#3fe0ff'});
  if (t > timeUp) verdictStamp(k, 'TIME!', timeUp, '#ff3b3b');
  showLook(k, .5);
  if (t > timeUp + .3) k.rect(0, 0, 1280, 720, '#000', {alpha: .25 * k.p(timeUp + .3, timeUp + 1)});
}

function verdict(k, id, start, win, winAt = 0) {
  const t = k.t;
  if (!win) {
    // dead silent crowd, lab coat steps to the mic and whispers
    audience(k, {dark: .35});
    const u = k.p(start, start + 1.4, 'inOut');
    k.cam({zoom: mix(1, 1.35, k.p(start + 1, L(id === 'c1' ? 20 : 34).to + .5, 'inOut')), x: 640, y: 400}, () => {
      k.rect(0, 470, 1280, 250, '#1a1024');
      place(k, 'prop.studio-mic', 640, 560, {scale: 1.3});
      k.actor('lab', mix(1300, 760, u), 740, 1.45, {motion: 'walk', from: start, emotion: 'neutral', gaze: 'camera'});
    });
    k.spot([[700, 380, 460]], {dark: .7, color: '#02030a'});
    silenceCard(k, start + .2);
    lowerThird(k, 'DR. BRINE', 'Official Liquid Verifier', start + 1.2, start + 6, {color: '#7fd0ff'});
    k.grade('cold', .35);
    k.vignette(.6, '0,0,10');
    k.letterbox(2.2);
    // cut back to the contestant reacting after the whisper
    const react = id === 'c1' ? L(21).from - .2 : L(35).from - .2;
    if (t >= react) {
      stageFloor(k);
      pedestal(k, PED.x, PED.y, 1.1, {glow: .5});
      hanging(k, id, PED.x, 1, {s: 1.05, emotion: 'sad', sway: .4});
      k.cam({zoom: 1.3, x: 760, y: 380}, () => {});
      showLook(k);
    }
  } else {
    stageFloor(k);
    const won = t >= winAt;
    pedestal(k, 560, PED.y, 1.0, {glow: 1});
    hanging(k, 'c3', 560, 1, {s: .95, emotion: won ? 'happy' : 'nervous', sway: .3});
    const u = k.p(start, start + 1.2, 'inOut');
    k.actor('lab', mix(1350, 900, u), 720, 1.25, {motion: 'walk', from: start, emotion: 'neutral'});
    hostAt(k, 190, 720, 1.15, {motion: won ? 'celebrate' : 'present', from: winAt});
    if (won) {
      place(k, 'prop.night-coupe', 1080, 690, {scale: mix(.2, .62, k.p(winAt, winAt + 1.2, 'back'))});
      asset('shot.confetti-rain').run(k, {start: winAt, count: 120});
      prizeCard(k, winAt + .2, winAt + 6);
      verdictStamp(k, 'CORRECT!', winAt, '#5dff8a');
    }
    lowerThird(k, 'DR. BRINE', won ? 'Official Liquid Verifier · confirms the win' : 'Official Liquid Verifier', start + .8, start + 5, {color: '#7fd0ff'});
    showLook(k, .4);
  }
}

function outro(k, start) {
  const z = mix(1.1, 1, k.p(start, start + 4, 'inOut'));
  k.cam({zoom: z, y: 380}, () => {
    stageFloor(k);
    hostAt(k, 420, 720, 1.3, {motion: 'present', from: start});
    place(k, 'prop.night-coupe', 930, 680, {scale: .6});
    k.actor('c3', 1120, 730, 1.15, {motion: 'celebrate', from: start, emotion: 'happy'});
  });
  asset('shot.confetti-rain').run(k, {start, count: 70});
  lowerThird(k, 'GUESS THE WET', 'Next time: a colder puddle.', start + .5, start + 6);
  showLook(k);
}

function tag(k, start) {
  stageFloor(k);
  pedestal(k, PED.x, PED.y, 1.1, {glow: .6});
  hanging(k, 'c1', PED.x, 1, {s: 1, emotion: 'sad', sway: .5});
  k.actor('lab', 1080, 720, 1.15, {motion: 'deadpan', emotion: 'neutral'});
  k.spot([[PED.x, 380, 480]], {dark: .6, color: '#05020c'});
  showLook(k, .6);
}

export default film;
