// Broadcast icon set, drawn as canvas paths on a 24 x 24 grid. A shape is a
// compact path string: M L C Q Z as in SVG (absolute, space separated), plus
// O cx cy r (circle), R x y w h r (rounded rectangle) and A cx cy r from to
// (arc in degrees). A leading '#' fills the shape instead of stroking it.
const SHAPES = {
  news: ['R 3 4 15 16 2', 'M 18 9 L 21 9 L 21 18 Q 21 20 19 20 L 16 20', 'M 6.5 8 L 14.5 8', 'M 6.5 12 L 9.5 12 L 9.5 16 L 6.5 16 Z', 'M 12.5 12 L 14.5 12', 'M 12.5 16 L 14.5 16'],
  bolt: ['#M 13.5 2 L 4.5 13.5 L 11 13.5 L 9.5 22 L 19.5 9.5 L 13 9.5 Z'],
  alert: ['M 12 3.5 L 22 20.5 L 2 20.5 Z', 'M 12 9.5 L 12 14.5', '#O 12 17.4 1.2'],
  info: ['O 12 12 9.5', 'M 12 11 L 12 17', '#O 12 7.4 1.3'],
  question: ['O 12 12 9.5', 'M 9 9.3 C 9 5.8 15 5.9 15 9.3 C 15 11.6 12 11.6 12 14', '#O 12 17.2 1.2'],
  check: ['M 4 13 L 9.5 18.5 L 20 6'],
  cross: ['M 5.5 5.5 L 18.5 18.5', 'M 18.5 5.5 L 5.5 18.5'],
  star: ['#M 12 2 L 15 8.7 L 22.2 9.5 L 16.8 14.4 L 18.3 21.6 L 12 17.9 L 5.7 21.6 L 7.2 14.4 L 1.8 9.5 L 9 8.7 Z'],
  heart: ['#M 12 21 C 2 14 1 9.5 3 6.3 C 5.5 2.6 10.4 3.4 12 7 C 13.6 3.4 18.5 2.6 21 6.3 C 23 9.5 22 14 12 21 Z'],
  trophy: ['M 7 3 L 17 3 L 17 9 C 17 15.5 7 15.5 7 9 Z', 'M 7 5 L 3 5 C 3 9 4.5 10.8 7.4 11', 'M 17 5 L 21 5 C 21 9 19.5 10.8 16.6 11', 'M 12 14 L 12 18', 'M 7.5 21 L 16.5 21', 'M 9.5 18 L 14.5 18 L 15.5 21 M 9.5 18 L 8.5 21'],
  medal: ['M 8 2.5 L 11 9 M 16 2.5 L 13 9', 'O 12 15 6.3', '#M 12 11.4 L 13.1 13.8 L 15.6 14.1 L 13.7 15.8 L 14.2 18.4 L 12 17.1 L 9.8 18.4 L 10.3 15.8 L 8.4 14.1 L 10.9 13.8 Z'],
  flag: ['M 5 22 L 5 3', 'M 5 4 C 9 1.5 13 6.5 19.5 4 L 19.5 13.5 C 13 16 9 11 5 13.5'],
  pin: ['M 12 22 C 5.5 14.5 4.5 12 4.5 9.4 C 4.5 -0.3 19.5 -0.3 19.5 9.4 C 19.5 12 18.5 14.5 12 22 Z', 'O 12 9.4 2.8'],
  map: ['M 2.5 6 L 9 3 L 15 6 L 21.5 3 L 21.5 18 L 15 21 L 9 18 L 2.5 21 Z', 'M 9 3 L 9 18', 'M 15 6 L 15 21'],
  globe: ['O 12 12 9.5', 'M 2.5 12 L 21.5 12', 'M 12 2.5 C 5.5 8 5.5 16 12 21.5', 'M 12 2.5 C 18.5 8 18.5 16 12 21.5'],
  clock: ['O 12 12 9.5', 'M 12 6.5 L 12 12 L 16 14.5'],
  timer: ['O 12 13.5 8', 'M 12 9 L 12 13.5', 'M 9 2.5 L 15 2.5', 'M 18.5 5 L 20.5 7'],
  calendar: ['R 3 5 18 16 2', 'M 3 10 L 21 10', 'M 8 2.5 L 8 7', 'M 16 2.5 L 16 7', '#R 7 13 3.5 3.5 .5'],
  sun: ['O 12 12 4.6', 'M 12 1.8 L 12 4.2 M 12 19.8 L 12 22.2 M 1.8 12 L 4.2 12 M 19.8 12 L 22.2 12 M 4.8 4.8 L 6.5 6.5 M 17.5 17.5 L 19.2 19.2 M 4.8 19.2 L 6.5 17.5 M 17.5 6.5 L 19.2 4.8'],
  moon: ['M 20.5 14.5 C 13 18 5.5 10.8 9.5 3.4 C -1 6.5 1 21.5 11.8 21.5 C 16 21.5 19 18.8 20.5 14.5 Z'],
  cloud: ['M 6.8 19 C 0.8 19 0.8 11 6.6 10.8 C 7.6 4.4 16.2 4.4 17.4 10.4 C 23.4 10.4 23.6 19 17.6 19 Z'],
  'partly-cloudy': ['A 9 8 3.6 150 330', 'M 9 1.6 L 9 2.6 M 2.6 8 L 3.6 8 M 4.4 3.4 L 5.2 4.2 M 13.6 3.4 L 12.8 4.2', 'M 8.6 20.5 C 3.6 20.5 3.6 14 8.4 13.8 C 9.2 8.6 16.4 8.6 17.4 13.6 C 22.4 13.6 22.6 20.5 17.6 20.5 Z'],
  rain: ['M 6.8 14.5 C 0.8 14.5 0.8 7.4 6.6 7.2 C 7.6 1.4 16.2 1.4 17.4 6.8 C 23.4 6.8 23.6 14.5 17.6 14.5 Z', 'M 7.6 17.4 L 6.2 21.4 M 12.4 17.4 L 11 21.4 M 17.2 17.4 L 15.8 21.4'],
  snow: ['M 6.8 14 C 0.8 14 0.8 7 6.6 6.8 C 7.6 1 16.2 1 17.4 6.4 C 23.4 6.4 23.6 14 17.6 14 Z', '#O 7 18 1.3', '#O 12 20.6 1.3', '#O 17 18 1.3'],
  storm: ['M 6.8 14 C 0.8 14 0.8 7 6.6 6.8 C 7.6 1 16.2 1 17.4 6.4 C 23.4 6.4 23.6 14 17.6 14', '#M 13.2 11.4 L 8.6 17.4 L 11.8 17.4 L 10.6 22.4 L 15.6 15.8 L 12.4 15.8 Z'],
  wind: ['M 2.5 9 L 14 9 C 18.6 9 18 3.4 14.4 3.8 C 12.8 4 12.2 5.2 12.4 6.2', 'M 2.5 13 L 18.6 13 C 23 13 22.4 18.2 19 17.8 C 17.8 17.6 17.2 16.8 17.2 15.8', 'M 2.5 17 L 11 17 C 14.4 17 14 21.4 11 21 C 9.8 20.8 9.4 20 9.4 19.2'],
  fog: ['M 4 7 L 20 7 M 2.5 11.5 L 17 11.5 M 20 11.5 L 21.5 11.5 M 4 16 L 7 16 M 10 16 L 21 16 M 6 20.5 L 17 20.5'],
  thermometer: ['M 9 13.5 L 9 5 C 9 1.2 15 1.2 15 5 L 15 13.5 C 19.4 16.6 17 22 12 22 C 7 22 4.6 16.6 9 13.5 Z', '#O 12 17.6 2.4', 'M 12 17 L 12 8'],
  phone: ['M 6.4 2.8 L 9.6 8.2 L 7.4 10.4 C 8.6 13.4 10.6 15.4 13.6 16.6 L 15.8 14.4 L 21.2 17.6 C 21.2 21 18.6 21.8 16.6 21.4 C 9 20 4 15 2.6 7.4 C 2.2 5.4 3 2.8 6.4 2.8 Z'],
  chat: ['M 5 3.5 L 19 3.5 Q 21.5 3.5 21.5 6 L 21.5 14 Q 21.5 16.5 19 16.5 L 11.5 16.5 L 6.5 21 L 6.5 16.5 L 5 16.5 Q 2.5 16.5 2.5 14 L 2.5 6 Q 2.5 3.5 5 3.5 Z', '#O 8 10 1.2', '#O 12 10 1.2', '#O 16 10 1.2'],
  mail: ['R 2.5 5 19 14 2', 'M 3 6.5 L 12 13.5 L 21 6.5'],
  mic: ['R 8.5 2 7 12 3.5', 'M 5 11 C 5 19.5 19 19.5 19 11', 'M 12 17.5 L 12 22 M 8 22 L 16 22'],
  camera: ['R 2 6.5 13.5 11 2', 'M 15.5 11 L 22 7.5 L 22 16.5 L 15.5 13 Z', '#O 6 10 1.3'],
  play: ['#M 6.5 3.5 L 20.5 12 L 6.5 20.5 Z'],
  music: ['M 9 18 L 9 5 L 20 2.8 L 20 15.6', 'M 9 9 L 20 6.8', '#O 6.4 18 2.9', '#O 17.4 15.8 2.9'],
  disc: ['O 12 12 9.7', 'O 12 12 3.2', '#O 12 12 .9', 'A 12 12 6.4 200 260', 'A 12 12 6.4 20 80'],
  speaker: ['M 3 9 L 7 9 L 12.5 4.5 L 12.5 19.5 L 7 15 L 3 15 Z', 'A 13 12 4 -45 45', 'A 13 12 7.8 -45 45'],
  chart: ['M 3 3 L 3 21 L 21.5 21', '#R 6.5 12 3 6.5 .4', '#R 11.5 8 3 10.5 .4', '#R 16.5 4.5 3 14 .4'],
  'trend-up': ['M 2.5 17.5 L 9 11 L 13 15 L 21.5 6.5', 'M 15 6 L 21.8 6 L 21.8 12.8'],
  'trend-down': ['M 2.5 6.5 L 9 13 L 13 9 L 21.5 17.5', 'M 15 18 L 21.8 18 L 21.8 11.2'],
  poll: ['R 3 3 18 18 2', 'M 7.5 16.5 L 7.5 12 M 12 16.5 L 12 7.5 M 16.5 16.5 L 16.5 10'],
  list: ['M 9 6 L 21 6 M 9 12 L 21 12 M 9 18 L 21 18', '#O 4.4 6 1.5', '#O 4.4 12 1.5', '#O 4.4 18 1.5'],
  book: ['M 12 6 C 9 3.6 5.4 3.6 2.5 4.6 L 2.5 18.8 C 5.4 17.8 9 17.8 12 20.2 C 15 17.8 18.6 17.8 21.5 18.8 L 21.5 4.6 C 18.6 3.6 15 3.6 12 6 Z', 'M 12 6 L 12 20'],
  bulb: ['M 8.6 17 C 8.6 14.4 5 13 5 8.8 C 5 -0.4 19 -0.4 19 8.8 C 19 13 15.4 14.4 15.4 17 Z', 'M 9 20 L 15 20 M 10.4 22.6 L 13.6 22.6'],
  food: ['M 6 2.5 L 6 21.5 M 3 2.5 L 3 7.5 C 3 11 9 11 9 7.5 L 9 2.5', 'M 18 21.5 L 18 2.5 C 13.6 4.6 13.4 11 14.6 14 L 18 14'],
  boat: ['M 2.5 16 L 21.5 16 L 18.6 21 L 5.4 21 Z', 'M 11.5 13.5 L 11.5 2.5 L 4.5 13.5 Z', 'M 14.5 13.5 L 14.5 6 L 19.5 13.5 Z'],
  car: ['M 3 17.5 L 3 12.5 L 5.4 6.5 L 18.6 6.5 L 21 12.5 L 21 17.5 Z', 'M 3 12.5 L 21 12.5', '#O 7 17.6 2.2', '#O 17 17.6 2.2'],
  home: ['M 2.5 11.5 L 12 3 L 21.5 11.5', 'M 5 9.5 L 5 21 L 19 21 L 19 9.5', 'M 10 21 L 10 14.5 L 14 14.5 L 14 21'],
  search: ['O 10.4 10.4 7.4', 'M 15.8 15.8 L 21.8 21.8'],
  gift: ['R 3 8 18 4.6 1', 'M 4.8 12.6 L 4.8 21 L 19.2 21 L 19.2 12.6', 'M 12 8 L 12 21', 'M 12 8 C 6 8 5.6 2.6 8.6 2.6 C 11 2.6 12 6 12 8 C 12 6 13 2.6 15.4 2.6 C 18.4 2.6 18 8 12 8'],
  ticket: ['M 2.5 6 L 21.5 6 L 21.5 9.6 C 18.4 9.6 18.4 14.4 21.5 14.4 L 21.5 18 L 2.5 18 L 2.5 14.4 C 5.6 14.4 5.6 9.6 2.5 9.6 Z', 'M 14.5 8.6 L 14.5 10 M 14.5 12 L 14.5 13 M 14.5 14.8 L 14.5 16'],
  person: ['O 12 7.4 4.4', 'M 3.6 21.5 C 3.6 11.8 20.4 11.8 20.4 21.5'],
  people: ['O 8.6 8 3.8', 'M 2 20.5 C 2 12.4 15.2 12.4 15.2 20.5', 'A 16 8 3.6 -110 110', 'M 17.6 14 C 20.6 14.4 22.2 16.8 22.2 20.5'],
  fire: ['M 12 22 C 4 22 3 14.6 7 10 C 7.4 12 8.6 12.8 9.6 12.6 C 8.6 8 10.4 3.6 14 2 C 13.6 5.4 15.2 7 17 9.4 C 20.8 14.4 19.4 22 12 22 Z', 'M 12 21.4 C 8.8 20.4 9 17.4 11.8 15 C 14.8 17.2 15 20.6 12 21.4 Z'],
  arrow: ['M 3 12 L 20.5 12', 'M 13.5 5 L 20.8 12 L 13.5 19'],
  quote: ['#M 3 18 C 3 11 4.6 7.4 9.6 5 L 10.6 7 C 8.2 8.6 7.4 10 7.4 11.6 L 10.6 11.6 L 10.6 18 Z', '#M 13.4 18 C 13.4 11 15 7.4 20 5 L 21 7 C 18.6 8.6 17.8 10 17.8 11.6 L 21 11.6 L 21 18 Z'],
};

const arity = { M: 2, L: 2, C: 6, Q: 4, Z: 0, O: 3, R: 5, A: 5 };
const parse = source => {
  const fill = source[0] === '#';
  const words = (fill ? source.slice(1) : source).trim().split(/\s+/), steps = [];
  for (let i = 0; i < words.length;) {
    const op = words[i++], n = arity[op];
    steps.push([op, ...words.slice(i, i + n).map(Number)]);
    i += n;
  }
  return { fill, steps };
};
const ICONS = new Map(Object.entries(SHAPES).map(([id, shapes]) => [id, shapes.map(parse)]));
export const iconIds = Object.freeze([...ICONS.keys()]);

function trace(ctx, steps) {
  ctx.beginPath();
  for (const [op, a, b, c, d, e, f] of steps) {
    if (op === 'M') ctx.moveTo(a, b);
    else if (op === 'L') ctx.lineTo(a, b);
    else if (op === 'C') ctx.bezierCurveTo(a, b, c, d, e, f);
    else if (op === 'Q') ctx.quadraticCurveTo(a, b, c, d);
    else if (op === 'Z') ctx.closePath();
    else if (op === 'O') { ctx.moveTo(a + c, b); ctx.arc(a, b, c, 0, Math.PI * 2); }
    else if (op === 'A') ctx.arc(a, b, c, d * Math.PI / 180, e * Math.PI / 180);
    else if (op === 'R') {
      ctx.moveTo(a + e, b); ctx.arcTo(a + c, b, a + c, b + d, e); ctx.arcTo(a + c, b + d, a, b + d, e);
      ctx.arcTo(a, b + d, a, b, e); ctx.arcTo(a, b, a + c, b, e); ctx.closePath();
    }
  }
}

export function drawIcon(ctx, id, cx, cy, size, color, { weight = 2, square = false } = {}) {
  const shapes = ICONS.get(id) ?? ICONS.get('info');
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = weight;
  ctx.lineCap = square ? 'butt' : 'round';
  ctx.lineJoin = square ? 'miter' : 'round';
  ctx.strokeStyle = ctx.fillStyle = color;
  for (const { fill, steps } of shapes) {
    trace(ctx, steps);
    if (fill) ctx.fill(); else ctx.stroke();
  }
  ctx.restore();
}

// Condition words in free text pick a picture when the cue names no icon.
const CONDITIONS = [
  [/thunder|storm|lightning/i, 'storm'], [/snow|sleet|blizzard|flurr|ice/i, 'snow'],
  [/rain|drizzle|shower|wet/i, 'rain'], [/fog|mist|haze/i, 'fog'], [/wind|gale|breez|gust/i, 'wind'],
  [/part|sunny spells|broken|mostly/i, 'partly-cloudy'], [/cloud|overcast|grey|gray/i, 'cloud'],
  [/night|moon/i, 'moon'],
];
export function weatherIcon(text) {
  return CONDITIONS.find(([pattern]) => pattern.test(text ?? ''))?.[1] ?? 'sun';
}
