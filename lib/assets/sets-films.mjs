// Backdrops from the RizzTV Originals: their art modules re-used directly, plus composites of them.
import { paint } from './sets-kit.mjs';
import * as BH from '../originals/films/big-honk-art.mjs';
import * as HN from '../originals/films/high-noon-rinse-art.mjs';
import * as IA from '../originals/films/i-agree-art.mjs';
import * as HJ from '../originals/films/the-ham-job-art.mjs';
import * as LS from '../originals/films/the-left-sock-art.mjs';
import * as WB from '../originals/films/wild-baggage-art.mjs';
import * as CO from '../shows/carry-on/world.mjs';

const film = (id) => `lib/originals/films/${id}.mjs`;
const TAU = Math.PI * 2;

function toyCity(k, { night = false, signs = true, lights = true } = {}) {
  BH.sky(k, night ? { top: '#0a0c30', mid: '#2a2a6a', low: '#5a4a8a', stars: 90 } : {});
  if (lights) BH.searchlights(k, { y: 620 });
  BH.row(k, { y: 560, min: 60, max: 160, seed: 9, lit: night ? 0.7 : 0.3, dim: 0.45 });
  BH.row(k, { y: 640, signs, lit: night ? 0.65 : 0.45 });
}
function westernStreet(k, { dusk = false, weed = true } = {}) {
  HN.sky(k, { sunX: 640, sunY: 170, dusk: dusk ? 1 : 0 });
  HN.mesas(k, { y: 470, color: dusk ? '#5a2338' : '#b8704a' });
  HN.ground(k, dusk ? { y: 500, color: ['#6a2a2a', '#2a0f1c'] } : { y: 500 });
  HN.front(k, -60, 510, 200, 170, 'FEED & FOLD');
  HN.front(k, 160, 505, 180, 140, 'BANK OF LINT', { wall: '#6b7a6a' });
  HN.front(k, 490, 505, 300, 200, 'SPIN CYCLE', { wall: '#6b4a4a', size: 36 });
  HN.front(k, 940, 505, 190, 150, 'UNDERTAKER', { wall: '#55505e' });
  HN.front(k, 1150, 510, 210, 180, 'SOCK SALOON', { wall: '#9a6a3a' });
  if (weed) HN.lint(k, -200 + ((k.t * 0.11) % 1) * 1700, 620 - Math.abs(Math.sin(k.t * 5)) * 26, 30, k.t * 240);
}
function mesaDesert(k, { dusk = false } = {}) {
  HN.sky(k, { sunX: 640, sunY: dusk ? 380 : 150, dusk: dusk ? 1 : 0 });
  HN.mesas(k, { color: dusk ? '#5a2338' : '#b8704a', y: 516, seed: 3 });
  HN.ground(k, dusk ? { y: 512, color: ['#6a2a2a', '#2a0f1c'] } : { y: 512 });
}
function soundstage(k, { lights = true, beams = false, sky } = {}) {
  IA.backdrop(k, sky ? { sky } : {});
  IA.floor(k);
  if (beams) for (const [x, tx] of [[220, 500], [1060, 780]]) IA.beam(k, x, tx + Math.sin(k.t) * 80, 620);
  if (lights) IA.footlights(k);
}
function redCurtain(k, { open = 0, blue = false } = {}) {
  k.bg('#0d0508');
  IA.curtain(k, open, blue ? { color: ['#0a2a50', '#2a6f9e', '#06182e'] } : {});
  IA.valance(k);
}
function airportSavanna(k, { tod = 0, plants = true, pan = 0, hz = 330 } = {}) {
  WB.sky(k, { tod, hz, pan, sun: [960, hz - 110, 88] });
  WB.ground(k, { tod, hz, pan });
  if (plants) for (const [x, s] of [[140, 0.55], [520, 0.34], [1010, 0.46], [1500, 0.6]]) WB.plant(k, ((((x - pan * 0.7) % 1800) + 1800) % 1800) - 220, hz + 34 * s + 6, s);
}
function deepSpace(k, { tint = '#101c46', clouds = true } = {}) {
  LS.space(k, { tint });
  if (clouds) {
    LS.nebula(k, 100, 500, 800, '#aa2a7a33');
    LS.nebula(k, 1400, 200, 700, '#2a8a9a33');
  }
  LS.stars(k, { n: 420, x0: -100, y0: -100, w: 1480, h: 920 });
}
function planetRise(k, { cx = 900, cy = 1000, r = 700 } = {}) {
  deepSpace(k, { clouds: false });
  LS.world(k, cx, cy, r, { spin: k.t * 1.4 });
}
function alienRamp(k) {
  k.bg(k.lin(0, 0, 0, 720, '#171030', '#3a2a5c', '#110c20'));
  k.rr(390, 30, 500, 550, [250, 250, 10, 10], k.rad(640, 330, 420, '#ffffff', '#b8fff0', '#3f8f9a'), { stroke: '#8b81b8', width: 14 });
  k.godrays(640, 200, { color: '#c8fff4', alpha: 0.28, count: 11, spread: 2.2 });
  k.poly([[390, 580], [890, 580], [1150, 720], [130, 720]], k.lin(0, 580, 0, 720, '#b8fff0', '#453a6e'));
}
function knitTunnel(k) {
  k.bg('#120a22');
  const cols = ['#fff3da', '#c8303a', '#fff3da', '#e8b23f', '#efe2c6', '#24406e', '#efe2c6', '#c8303a'];
  const u = k.t, flow = u * 2.4;
  for (let i = 0; i <= 22; i++) {
    const z = i - (flow % 1), n = i + Math.floor(flow), R = 1500 / (1 + z * 0.55);
    const cx = 640 + Math.sin(n * 0.35 + u) * z * 9, cy = 360 + Math.cos(n * 0.3 + u * 0.7) * z * 6, c = k.ctx;
    k.circle(cx, cy, R, cols[n % 8]);
    c.strokeStyle = '#3a1a3a66';
    c.lineWidth = Math.max(1, R * 0.012);
    c.beginPath();
    for (let j = 0; j < 34; j++) {
      const a = (j / 34) * TAU + n * 0.09 + u * 0.15;
      const p = (q, da) => [cx + Math.cos(a + da) * R * q, cy + Math.sin(a + da) * R * q];
      c.moveTo(...p(0.985, -0.05));
      c.lineTo(...p(0.9, 0));
      c.lineTo(...p(0.985, 0.05));
    }
    c.stroke();
    k.circle(cx, cy, R * 0.8, '#0a041422');
  }
  k.circle(640, 360, 190, k.rad(640, 360, 190, '#ffffff', '#ffd9a0aa', '#ffd9a000'));
}
function sockGalaxy(k) {
  k.bg(k.rad(640, 360, 800, '#4a1a6a', '#10204a', '#03040c'));
  LS.stars(k, { n: 200, size: 2.4 });
  for (let i = 0; i < 10; i++) {
    const q = (i / 10 + k.t * 0.14) % 1, a = i * 2.4 + k.t * 0.5, R = 40 + q * 640;
    LS.sock(k, 640 + Math.cos(a) * R, 360 + Math.sin(a) * R * 0.8, 0.14 + q * 0.8, { rot: a * 57 + k.t * 40 * (i % 2 ? 1 : -1), colors: i % 3 === 2 ? LS.THEIRS : LS.KYLE, flip: i % 2 === 0, tag: false });
  }
}
function heistSunburst(k, { colors = [HJ.P70.teal, '#3b9186'], band = true } = {}) {
  HJ.sunburst(k, 640, 360, colors, k.t * 0.05);
  if (band) HJ.stripes(k, -40, 590, 1360, 1);
}
function blueprintPlan(k, { rooms = true } = {}) {
  const line = '#dceaff';
  k.bg('#174173');
  k.grid({ gap: 40, color: '#ffffff14' });
  k.grid({ gap: 200, color: '#ffffff2a', width: 2 });
  if (!rooms) return;
  for (const pts of [[[180, 110], [1100, 110], [1100, 540], [760, 540]], [[640, 540], [180, 540], [180, 110]], [[480, 110], [480, 300]], [[480, 400], [480, 540]], [[820, 110], [820, 260]], [[820, 370], [820, 540]]]) k.line(pts, line, 6);
  k.arc(480, 400, 100, 0, 90, { stroke: line + '99', width: 3 });
  k.arc(760, 540, 120, 270, 360, { stroke: line + '99', width: 3 });
}
function laserVault(k, { lasers = true, plinth = true } = {}) {
  k.art(CO.warehouse(), 640, 720);
  k.rect(-80, -80, 1440, 880, '#2a1020', { alpha: 0.25 });
  if (plinth) HJ.plinth(k, 640, 620);
  if (lasers) HJ.lasers(k, 250, 1030, [330, 420, 510]);
}
function cloudySky(k, { colors = ['#0a1730', '#3f78b8', '#9fd4ea', '#f7d9a8'] } = {}) {
  k.bg(k.lin(0, 0, 0, 720, ...colors));
  for (let i = 0; i < 14; i++) {
    const cx = k.rnd(i, 1) * 1400 - 60, cy = 220 + k.rnd(i, 2) * 440, r = 40 + k.rnd(i, 3) * 70, dx = Math.sin(k.t * 0.4 + i) * 30;
    for (let j = 0; j < 4; j++) k.ellipse(cx + dx + j * r * 0.8 - r, cy + (j % 2) * -24, r, r * 0.55, '#ffffff', { alpha: 0.75 });
  }
}
function noirWindowWall(k, { open = 1 } = {}) {
  k.bg('#101216');
  k.layer({ x: 640, y: 330, rot: -14 }, () => {
    for (let i = -4; i <= 4; i++) k.rect(-720, i * 78 - 25 * open, 1440, 50 * open, '#c9c4b4');
  });
  k.vignette(0.85);
}

export default [
  paint('toy city sunset', 'Cardboard miniature skyline under a painted sunset with searchlights (night, signs, lights).', 'city miniature kaiju skyline sunset night exterior', film('big-honk'), toyCity),
  paint('western main street', 'False-front frontier street with mesas and rolling lint tumbleweed (dusk, weed).', 'western town desert street exterior', film('high-noon-rinse'), westernStreet),
  paint('mesa desert', 'Empty cartoon desert with mesas and a fat sun (dusk).', 'desert western mesa exterior sunset', film('high-noon-rinse'), mesaDesert),
  paint('technicolor soundstage', 'Golden-age musical set: sunset cyclorama, deco pillars, black mirror floor (beams, lights, sky).', 'musical stage dance theatre glamour', film('i-agree'), soundstage),
  paint('velvet stage curtain', 'Full theatre curtain with valance; open 0..1, blue for intermission.', 'curtain theatre stage red reveal', film('i-agree'), redCurtain),
  paint('airport savanna', 'Terminal carpet as African savanna with pot-plant acacias (tod 0 dawn..3 night, pan).', 'savanna nature documentary airport sunset night exterior', film('wild-baggage'), airportSavanna),
  paint('nebula space', 'Deep space with nebulae and twinkling stars (tint, clouds).', 'space stars nebula galaxy', film('the-left-sock'), deepSpace),
  paint('planet orbit', 'A large cloudy planet rising below the stars (cx, cy, r).', 'space planet earth orbit', film('the-left-sock'), planetRise),
  paint('alien boarding ramp', 'Glowing mint doorway with god rays and ramp.', 'alien spaceship door ramp scifi', film('the-left-sock'), alienRamp),
  paint('knitted tunnel', 'Endless rushing tunnel of knitted rings.', 'tunnel wormhole psychedelic wool vortex', film('the-left-sock'), knitTunnel),
  paint('sock galaxy', 'Spiral of socks in a violet cosmos.', 'space surreal socks dimension', film('the-left-sock'), sockGalaxy),
  paint('heist sunburst', 'Seventies caper title backdrop: turning sunburst and stripes (colors, band).', 'retro 70s caper title sunburst', film('the-ham-job'), heistSunburst),
  paint('blueprint floor plan', 'Blueprint grid with a three-room heist plan (rooms:false for bare grid).', 'blueprint plan map heist grid', film('the-ham-job'), blueprintPlan),
  paint('laser vault', 'Night loading dock with a velvet plinth and tripwire lasers.', 'vault museum heist lasers night interior', film('the-ham-job'), laserVault),
  paint('cloud filled sky', 'Tall blue-to-peach sky with puffy clouds (colors).', 'sky clouds falling day exterior', film('one-take'), cloudySky),
  paint('noir window light', 'Slanted venetian light thrown on a dark wall (open 0..1).', 'noir shadow blinds wall detective', film('goose-noir'), noirWindowWall),
];
