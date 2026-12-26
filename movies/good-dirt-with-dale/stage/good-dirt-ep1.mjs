// Good Dirt with Dale — episode stage built on the PR #42 film kit (makeCine via films-entry, stage3d multiplane depth, golden grade, godrays)
// and the PR #43 RizzTV asset library (prop.storybook-tree, prop.mailbox, shot.lint-motes).
import {rig} from '../../../engine/lib/originals/cine.mjs';
import {asset} from '../../../engine/lib/assets/index.mjs';
import * as F from './farm-art.mjs';
import * as G from './graphics.mjs';
import TL from './ep1-timeline.mjs';
const EP = 'ep1';
const LAYOUTS = {
  ep1: {crop:'corn', items:[['tree',110,470,0.9],['shed',330,520,0.75],['hayBale',425,548,0.62],['tractor',575,560,0.72],['barn',810,525,0.82],['silo',1015,505,0.82],['greenhouse',1235,525,0.72],['fence',1070,600,0.62,5],['trough',690,578,0.62],['scarecrow',150,610,0.62],['mailbox',40,600,0.6]]},
  ep2: {crop:'wheat', items:[['tree',1180,470,0.9],['silo',250,505,0.82],['barn',450,525,0.82],['nurseTank',700,560,0.7],['tractor',880,562,0.72],['auger',1010,540,0.7],['shed',1130,525,0.72],['hayBale',160,560,0.6],['fence',60,610,0.6,4],['trough',790,585,0.6],['mailbox',1250,600,0.6]]},
  ep3: {crop:'soy', items:[['tree',80,470,0.95],['greenhouse',260,525,0.72],['barn',560,525,0.82],['silo',760,505,0.82],['hayBale',880,550,0.64],['hayBale',950,556,0.6],['tractor',1080,562,0.72],['shed',1250,525,0.7],['fence',380,600,0.6,4],['scarecrow',1200,610,0.6],['mailbox',40,610,0.6]]},
  ep4: {crop:'rye', items:[['tree',1230,470,0.9],['shed',180,525,0.72],['tractor',360,562,0.72],['barn',640,525,0.82],['silo',845,505,0.82],['greenhouse',1050,525,0.72],['trough',520,582,0.62],['fence',900,605,0.6,5],['hayBale',1130,556,0.6],['scarecrow',60,610,0.6],['mailbox',1260,610,0.6]]},
};
const L = LAYOUTS[EP];

function farmPlane(k) {
  k.layer({scale:1.3},()=>F.fields(k,{crop:L.crop}));
  k.ellipse(700,545,760,60,'#cdb98a',{alpha:.55});
  for (const it of L.items) { const [name, ...a] = it; F[name](k, ...a); }
  const g = F.guyAt(TL.beats, k.t);
  if (g) F.bgGuy(k, g.x, g.y, g.s ?? 1.5, {mode:g.mode, flip:g.flip, phase:g.phase ?? 0});
}

const speaking = (t) => TL.lines.find(l => l.who==='dale' && t >= l.from - 0.05 && t < l.to + 0.05);
function dale(k, x, y, s, o={}) {
  const sp = speaking(k.t);
  const cyc = Math.floor(k.t/9) % 3;
  const motion = cyc === 1 ? 'idle' : 'present';
  k.actor('dale', x, y, s, {motion, emotion:'warm', gaze:'camera', ...(sp ? {say:[sp.from, sp.to, sp.text]} : {}), ...o});
}

function shotAt(t) { let s = TL.shots[0]; for (const sh of TL.shots) { if (t >= sh.t) s = sh; else break; } return s; }

function drawShot(k, sh) {
  const t = k.t, u = Math.max(0, t - sh.t);
  const push = Math.min(1, u / 14);
  switch (sh.kind) {
    case 'wide': {
      k.stage3d({x:640 + 20*push, y:380, z:-60 + 70*push, focus:1000, aperture:10},[
        {z:4200, draw:()=>k.layer({scale:3},()=>F.sky(k))},
        {z:3200, draw:()=>k.layer({scale:2.4},()=>F.hills(k))},
        {z:1700, draw:()=>farmPlane(k)},
        {z:1000, draw:()=>dale(k, sh.daleX ?? 380, 1010, 1.72)},
        {z:620, draw:()=>{ k.rect(-400,660,2100,400,'#4c7729'); for (let i=0;i<80;i++){const x=-300+i*26; k.line([[x,760],[x+6,680-(i%3)*10]],'#5d8c31',4);} }},
      ]);
      break; }
    case 'medium': {
      const right = sh.side === 'right';
      k.stage3d({x:640 - 15*push, y:370, z:-20 + 50*push, focus:1000, aperture:26},[
        {z:4200, draw:()=>k.layer({scale:3},()=>F.sky(k))},
        {z:3200, draw:()=>k.layer({scale:2.4},()=>F.hills(k))},
        {z:1700, draw:()=>farmPlane(k), blur: 1.2},
        {z:1000, draw:()=>dale(k, right ? 880 : 400, 1180, 2.15)},
      ]);
      break; }
    case 'close': {
      k.stage3d({x:640, y:360, z: 30*push, focus:1000, aperture:40},[
        {z:4200, draw:()=>k.layer({scale:3},()=>F.sky(k))},
        {z:3200, draw:()=>k.layer({scale:2.4},()=>F.hills(k))},
        {z:1700, draw:()=>farmPlane(k), blur: 5},
        {z:1000, draw:()=>dale(k, sh.side === 'right' ? 800 : 480, 1430, 2.55)},
      ]);
      break; }
    case 'establish': {
      k.stage3d({x:640 + 60*push - 30, y:360, z:-120 + 60*push, focus:1000, aperture:0},[
        {z:4200, draw:()=>k.layer({scale:3},()=>F.sky(k))},
        {z:3200, draw:()=>k.layer({scale:2.4},()=>F.hills(k))},
        {z:1700, draw:()=>farmPlane(k)},
      ]);
      break; }
  }
}

export function drawFrame(k) {
  const t = k.t;
  const sh = shotAt(t);
  drawShot(k, sh);
  k.grade('golden', 0.55);
  asset('shot.lint-motes').run(k, {start:0, count:26, color:'#fff3c4', drift:1});
  k.godrays(1180, 100, {alpha:.10, count:7});
  G.bug(k);
  for (const c of TL.cards) {
    if (t >= c.from && t < c.to) {
      const u = Math.min(1, (t - c.from)/0.45), out = Math.min(1, (c.to - t)/0.35);
      G.card(k, c, u, Math.min(u, out));
    }
  }
  for (const lt of TL.lowerThirds) {
    if (t >= lt.from && t < lt.to) {
      const u = Math.min(1, (t - lt.from)/0.5), out = Math.min(1, (lt.to - t)/0.4);
      G.lowerThird(k, lt.name, lt.role, u, Math.min(u, out));
    }
  }
  if (TL.title) G.titleCard(k, TL.epNum, TL.title.text, TL.title.sub, TL.title.from, TL.title.to);
  if (TL.end) G.endCard(k, TL.end.from, TL.seconds, TL.end.next);
  k.fade(0, 0.8);
  k.fade(TL.seconds - 1.0, TL.seconds, {out:true});
}


export default {
  id: 'good-dirt-with-dale-ep1', title: 'Good Dirt with Dale', tagline: 'Practical Soil Chemistry', seconds: TL.seconds,
  cast: {dale: {name: 'Dale', rig: rig('122_athletic_western', null, {accessories: {head_top: 'straw_sun_hat_head_top'}})}},
  ads: [],
  lines: TL.lines.map(l => ({from: l.from, to: l.to, who: l.who === 'dale' ? 'dale' : null, text: l.text})),
  draw(k) { k.captionStyle = {y: 690, size: 30, fill: '#ffffff', bg: '#000000a0', accent: '#f1d99a'}; drawFrame(k); },
};
