// Chooses on-screen graphics from story content, the way a broadcast producer
// would: a card appears only when the script supplies its words, and never over
// the punchline. Pure and deterministic: no I/O, clocks or randomness.
import * as graphics from './graphics.mjs';
import { sanitizeRoleLabel } from './speaker-chyron.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const arr = v => (Array.isArray(v) ? v : []);
const str = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const lower = v => str(v).toLowerCase();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = v => Math.round(v * 1000) / 1000;
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// ---- catalog ------------------------------------------------------------------

// Purposes for the original templates, used until lib/graphics.mjs publishes a
// catalog of its own (and for any type that catalog leaves out).
const FALLBACK = {
  'lower-third': ['strap', 'Names a person the first time they matter', 1.6],
  scoreboard: ['scoreboard', 'Running score between two sides', 3],
  bumper: ['strap', 'Show title at the top of the programme', 1.2],
  explainer: ['strap', 'Short factual note or definition', 2.4],
  ticker: ['strap', 'Scrolling headline for news', 4],
  credits: ['strap', 'Closing credits', 1.2],
  standby: ['strap', 'Off-air holding slate', 2],
  clock: ['strap', 'Elapsed programme time', 2],
  chart: ['strap', 'One percentage that is spoken in the scene', 2.4],
  'coming-up': ['strap', 'Teases what is next', 2],
  location: ['strap', 'Place and time when the story moves', 1.6],
  weather: ['strap', 'Forecast with a temperature in Celsius', 2.4],
  countdown: ['strap', 'Seconds left on a spoken deadline', 2],
};

export function graphicsCatalog(catalog) {
  const source = catalog ?? graphics.cueCatalog ?? null;
  const types = source ? Object.keys(source) : [...graphics.cueTypes];
  return Object.fromEntries(types.map(type => {
    const entry = isObj(source?.[type]) ? source[type] : {};
    const [lane, purpose, minDuration] = FALLBACK[type] ?? ['strap', '', 2];
    const fields = Array.isArray(entry.fields) ? entry.fields : isObj(entry.fields) ? Object.keys(entry.fields) : null;
    return [type, {
      label: str(entry.label) || type, lane: str(entry.lane) || lane, purpose: str(entry.purpose) || purpose,
      variants: arr(entry.variants).map(v => (isObj(v) ? str(v.id ?? v.name) : str(v))).filter(Boolean),
      fields: fields?.map(f => (isObj(f) ? str(f.name ?? f.key ?? f.id) : str(f))) ?? null,
      minDuration: num(entry.minDuration) ?? minDuration, detailMax: num(entry.limits?.detail) ?? (type === 'ticker' ? 240 : 80),
    }];
  }));
}

export const laneOf = (type, catalog) => (catalog?.[type]?.label ? catalog : graphicsCatalog(catalog))[type]?.lane ?? null;

// Placed by the planner itself; a scene never needs to ask for them.
const AUTOMATIC = new Set(['title-card', 'bumper', 'credits', 'lower-third', 'standby', 'stinger', 'clock']);

export function graphicsPromptGuide(catalog) {
  const cat = graphicsCatalog(catalog);
  const list = Object.entries(cat).filter(([type, c]) => !AUTOMATIC.has(type) && c.purpose)
    .map(([type, c]) => `${type} (${c.purpose.replace(/\.$/, '')})`);
  return 'Use graphics like a broadcast producer: most scenes need none, at most two. Add one only when a line in this scene really contains the material (a headline, a number, a quotation, a text message, a score) and take its words from that line. '
    + 'The title, name straps and credits are added for you. Never cover a punchline or an emotional moment. '
    + 'Lists, polls, leaderboards and versus cards carry items (label and optional value); a stat puts its number in one item value. '
    + `Each entry has type, line (the 0-based line it belongs to), title (up to 48 characters) and optional detail (up to 80). Types: ${list.join('; ')}.`;
}

export function graphicsHintSchema(catalog) {
  const types = Object.keys(graphicsCatalog(catalog)).filter(type => !AUTOMATIC.has(type));
  // Wrapped in anyOf so the provider adapter treats it as guidance: a wrong type
  // here is dropped by validateGraphicsHints instead of costing a repair call.
  return { anyOf: [{ type: 'array', maxItems: 2, items: { type: 'object', required: ['type', 'line', 'title'], properties: {
    type: { type: 'string', enum: types }, line: { type: 'integer', minimum: 0 }, title: { type: 'string', maxLength: 48 },
    detail: { type: 'string', maxLength: 80 }, kicker: { type: 'string', maxLength: 24 }, duration: { type: 'number' },
    percent: { type: 'integer' }, celsius: { type: 'integer' }, scoreA: { type: 'integer' }, scoreB: { type: 'integer' },
    items: { type: 'array', maxItems: 6, items: { type: 'object', required: ['label'], properties: { label: { type: 'string', maxLength: 32 }, value: { type: 'number' }, detail: { type: 'string', maxLength: 40 } } } },
  } } }] };
}

// ---- text -----------------------------------------------------------------------

const capFirst = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const stripEnd = s => str(s).replace(/[\s,;:–—-]+$/, '').replace(/([^.])\.$/, '$1').trim();

// Text that fits, or a whole leading clause that fits, or nothing. Copy is never
// cut in the middle of a thought.
export function fitText(value, max) {
  const text = stripEnd(value);
  if (text.length <= max) return text;
  let best = '';
  for (const m of text.matchAll(/[.!?](?=\s)|[;:]|,|\s[–—-]\s/g)) {
    const end = /[.!?]/.test(m[0]) ? m.index + 1 : m.index;
    if (end > max) break;
    best = text.slice(0, end);
  }
  best = stripEnd(best);
  return best.split(' ').length >= 3 ? best : '';
}

function joinWhole(names, sep, max) {
  let out = '';
  for (const name of names) { const next = out ? out + sep + name : name; if (next.length > max) break; out = next; }
  return out;
}

const STOP = new Set('a an and are as at be but by for from has have he her his i in is it its me my of on or our she so that the their them then there they this to was we were what when who will with you your'.split(' '));
const words = v => lower(v).split(/[^\p{L}\p{N}%]+/u).filter(w => w && !STOP.has(w));
const NUMBER_WORDS = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i]));
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w, i) => { NUMBER_WORDS[w] = (i + 2) * 10; });
const NUM = `(?:\\d[\\d,]*(?:\\.\\d+)?|(?:${Object.keys(NUMBER_WORDS).join('|')})(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?)`;

const SCALE = { hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9 };
export function parseNumber(token) {
  const text = lower(token).replace(/[$,]/g, '');
  const scaled = /^(.+?)[\s-]+(hundred|thousand|million|billion)$/.exec(text);
  if (scaled) { const base = parseNumber(scaled[1]); return base === null ? null : base * SCALE[scaled[2]]; }
  if (/^\d/.test(text)) return Number(text);
  const parts = text.split(/[- ]/);
  if (!parts.length || parts.some(p => NUMBER_WORDS[p] === undefined)) return null;
  return parts.reduce((n, p) => n + NUMBER_WORDS[p], 0);
}

const NEGATED = /\b(?:no|not|never|isn'?t|wasn'?t|without|don'?t|won'?t|if|imagine|pretend)\s+(?:\w+\s+){0,3}$/i;
const negated = (text, index) => NEGATED.test(text.slice(0, index));

// ---- genre and look ---------------------------------------------------------------

const GENRES = [
  ['news', /\b(news|bulletin|newscast|broadcast)\b/i], ['documentary', /\b(documentary|mockumentary|historical|biograph)/i],
  ['game', /\b(game ?show|quiz|trivia|competition|sports?)\b/i], ['talk', /\b(talk ?show|late[- ]night|interview|panel|debate|podcast|radio)\b/i],
  ['educational', /\b(educational|explainer|lesson|tutorial)\b/i], ['mystery', /\b(mystery|detective|whodunn?it|noir|crime)\b/i],
  ['horror', /\b(horror|scary|ghost)\b/i], ['sci-fi', /\b(sci-?fi|science[- _]fiction|space)\b/i],
  ['commercial', /\b(commercial|advert)/i], ['comedy', /\b(comedy|sitcom|sketch|satire|funny)\b/i],
  ['kids', /\b(kids?|children|childrens)\b/i], ['drama', /\b(drama|thriller|romance)/i],
];
const genreKey = genre => GENRES.find(([, re]) => re.test(str(genre).replace(/_/g, ' ')))?.[0] ?? 'general';
// Seconds of scene per content graphic. Factual shows carry more than fiction.
const SECONDS_PER_CARD = { news: 8, game: 8, educational: 9, documentary: 11, talk: 12, commercial: 10, comedy: 18, kids: 18, 'sci-fi': 18, mystery: 22, drama: 28, horror: 28 };
const FACTUAL = new Set(['news', 'documentary', 'educational', 'talk', 'game']);
const KICKERS = { news: 'News', documentary: 'A documentary', game: 'The game show', talk: 'The talk show', educational: 'An explainer', mystery: 'A mystery', horror: 'A ghost story', 'sci-fi': 'Science fiction', comedy: 'A comedy', kids: 'A story for all ages', drama: 'A drama' };
const VARIANT_WORDS = {
  mystery: ['noir', 'mystery', 'cinematic', 'dark'], horror: ['horror', 'noir', 'dark', 'cinematic'], 'sci-fi': ['sci', 'space', 'neon', 'tech', 'future', 'glitch', 'hud'],
  comedy: ['sitcom', 'comedy', 'pop', 'playful', 'bold', 'retro'], kids: ['storybook', 'kids', 'playful', 'cartoon', 'pop'], news: ['news', 'broadcast', 'bulletin', 'urgent'],
  documentary: ['documentary', 'archive', 'archival', 'editorial', 'classic', 'elegant', 'serif'], game: ['game', 'arcade', 'show', 'neon', 'bold'],
  talk: ['talk', 'late', 'retro', 'studio', 'bold'], drama: ['cinematic', 'drama', 'elegant', 'classic', 'minimal'], educational: ['classroom', 'educational', 'clean', 'chalk'], commercial: ['bold', 'pop'],
};
const VARIANT_LOOKS = [[/noir|mystery/, ['noir']], [/minimal|vector/, ['minimal', 'clean', 'simple']], [/retro|1990s|vhs/, ['retro', 'vhs']], [/science|space/, ['sci', 'space', 'neon', 'hud']], [/comic|graphic-novel/, ['comic']], [/cartoon|sitcom/, ['sitcom', 'pop', 'playful', 'cartoon']], [/cinematic/, ['cinematic']]];

export function pickVariant(type, { genre = '', look = '', wanted = '', catalog } = {}) {
  const variants = graphicsCatalog(catalog)[type]?.variants ?? [];
  const layout = /minimal/i.test(look) && variants.includes('minimal') ? 'minimal' : LAYOUTS[type]?.[genreKey(genre)];
  const wants = [...words(wanted), ...(VARIANT_LOOKS.filter(([re]) => re.test(lower(look))).flatMap(([, w]) => w)), ...(VARIANT_WORDS[genreKey(genre)] ?? [])];
  for (const w of wants) { const hit = variants.find(v => lower(v).includes(w)); if (hit) return hit; }
  return !wanted && variants.includes(layout) ? layout : undefined;
}

// ---- lines ------------------------------------------------------------------------

function actorIndex(cast) {
  const people = arr(cast).map((c, i) => (isObj(c) ? { id: String(c.actorId ?? c.id ?? i), alt: c.id, name: str(c.name) || String(c.id ?? ''), role: str(c.role), description: str(c.description) } : { id: String(c), name: str(c), role: '', description: '' }));
  return ref => {
    if (ref === null || ref === undefined || ref === -1 || ref === '') return null;
    if (Number.isInteger(ref)) return people[ref] ?? null;
    const key = lower(String(ref));
    return people.find(p => lower(p.id) === key || lower(String(p.alt ?? '')) === key || lower(p.name) === key) ?? null;
  };
}

function timeLines(lines, find) {
  let at = 0;
  return arr(lines).filter(isObj).map((line, index) => {
    const duration = Math.max(0, num(line.duration) ?? 3);
    const text = str(line.text);
    const row = { index, start: at, end: at + duration, duration, text, silent: line.silent === true || !text, action: str(line.action), who: find(line.actorId ?? line.speaker),
      emotion: lower(line.emotion ?? line.direction?.[line.actorId]?.emotion), close: /close|reaction/.test(lower(line.shot)) || num(line.zoom) >= 2.2, sideBusy: line.sideBusy === true };
    at += duration;
    return row;
  });
}

const TENDER = /\b(tears?|cries|crying|sobs?|weeps?|embraces?|hugs?|kiss(?:es)?|trembl\w+|heartbroken|confess\w*|whispers?|holds (?:his|her|their) hand)\b/i;
const STRONG_EMOTION = new Set(['shy', 'exhausted', 'angry', 'sad', 'triumphant']);

// Seconds nobody may draw over: the laugh, and faces the audience should read.
function protectedWindows(rows, { genre, isLast }) {
  const out = [];
  const spoken = rows.filter(r => !r.silent);
  const comic = ['comedy', 'kids', 'talk', 'commercial'].includes(genre);
  if (spoken.length > 1 && (comic || isLast)) { const punch = spoken.at(-1); out.push({ start: punch.start, end: punch.end, index: punch.index, why: 'punchline' }); }
  for (const r of rows) {
    const tender = TENDER.test(r.action);
    if (tender || (STRONG_EMOTION.has(r.emotion) && r.close)) out.push({ start: r.start, end: r.end, index: r.index, why: 'emotional close-up' });
  }
  return out;
}

// ---- content detection: each rule needs the material to be in the line ---------------

// A headline may lose a trailing phrase ("… with nobody aboard") but never the
// words that turn its meaning round.
function headline(text, max = 48) {
  const whole = fitText(text, max);
  if (whole) return capFirst(whole);
  const source = stripEnd(sentences(text)[0] ?? '');
  let cut = 0;
  for (const m of source.matchAll(/\s(?=(?:with|that|which|who|while|after|before|because|as|in|on|at|from|by|for|and|when|where|to|about|across|over)\b)/gi)) if (m.index <= max) cut = m.index;
  const head = stripEnd(source.slice(0, cut));
  return head.split(' ').length >= 3 && !/\b(?:not|no|never|unless|if|until|without|except|only|but|nobody|fake|false|n't)\b/i.test(source.slice(cut).replace(/with nobody/i, '')) ? capFirst(head) : '';
}
const sentences = text => str(text).match(/[^.!?]+[.!?]*/g)?.map(s => s.trim()).filter(Boolean) ?? [];

function splitItems(text) {
  return str(text).replace(/[.!?].*$/, '').split(/\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map(s => str(s).replace(/^(?:the|a|an)\s+/i, '')).filter(Boolean);
}
const asItems = labels => labels.map(label => ({ label: capFirst(label) }));

const PRONOUN = /^(he|she|they|it|we|you|i|who|someone|somebody|nobody|everyone|this|that|and|but|so|then)$/i;
const RULES = [
  // Breaking news, only when somebody says so.
  row => {
    const m = /\bbreaking news\b\s*[:,.!—–-]*\s*(?:tonight\s*,?\s*)?|^\s*breaking\s*[:—–]\s*/i.exec(row.text);
    if (!m || negated(row.text, m.index)) return null;
    const title = headline(sentences(row.text.slice(m.index + m[0].length))[0]);
    return title.split(' ').length >= 2 ? { type: 'breaking', title, kicker: 'Breaking news', else: { type: 'ticker', title: 'BREAKING NEWS', detail: title } } : null;
  },
  row => {
    const m = /\b((?:red|intruder|security|storm|flood|tornado|missile|collision|evacuation|weather|avalanche|proximity|perimeter)\s+(?:alert|warning|alarm)|evacuate(?:\s+the\s+[\w-]+)?|hull breach|abandon ship)\b/i.exec(row.text);
    if (!m || negated(row.text, m.index) || /\?/.test(row.text.slice(m.index))) return null;
    const rest = sentences(row.text).find(s => !s.includes(m[0]) && s.split(' ').length > 2);
    return { type: 'alert', title: capFirst(m[1].toLowerCase()), detail: rest ? fitText(rest, 80) : '' };
  },
  // A spoken deadline that can truthfully reach zero before the scene ends.
  (row, ctx) => {
    const m = new RegExp(`\\b(?:t[- ]minus|you have|we have|in|only|just)\\s+(${NUM})\\s*seconds?\\b`, 'i').exec(row.text) ?? new RegExp(`\\bt[- ]minus\\s+(${NUM})\\b`, 'i').exec(row.text);
    const seconds = m && parseNumber(m[1]);
    if (!seconds || seconds < 3 || seconds > 15 || negated(row.text, m.index) || row.start + seconds > ctx.end) return null;
    const after = str(row.text.slice(m.index + m[0].length)).match(/^(?:to|until|before)\s+([^.!?,]+)/i);
    return { type: 'countdown', title: headline(after ? after[0] : `${seconds} seconds`), detail: '', duration: seconds, exact: true };
  },
  row => {
    const m = /\b([A-Z][\w'’.-]+(?: [A-Z][\w'’.-]+)?),? (\d{1,3})\s*[,;]\s*(?:and )?([A-Z][\w'’.-]+(?: [A-Z][\w'’.-]+)?),? (\d{1,3})\b/.exec(row.text);
    if (!m || !/\b(score|points?|leads?|final|goals?|runs|board)\b/i.test(row.text) || m[1].length > 12 || m[3].length > 12) return null;
    return { type: 'scoreboard', title: m[1], detail: m[3], scoreA: Number(m[2]), scoreB: Number(m[4]) };
  },
  row => {
    const m = /\b(?:text(?:s|ed)?|message[sd]?|voicemail|note|telegram|email(?:ed)?|e-mail)\b[^“"]{0,40}[“"]([^”"]{3,120})[”"]/i.exec(`${row.text}`) ?? /\b(?:text|message|voicemail|note|telegram|email|phone screen)\b[^“"]{0,40}[“"]([^”"]{3,120})[”"]/i.exec(row.action);
    const body = m && fitText(m[1], 80);
    if (!body) return null;
    const from = /\bfrom ((?:[A-Z][\w'’-]+)(?: [A-Z][\w'’-]+)?)/.exec(`${row.text} ${row.action}`)?.[1] ?? /\b([A-Z][\w'’-]+) (?:texted|messaged|emailed|wrote)\b/.exec(row.text)?.[1];
    return { type: 'message', title: from && !PRONOUN.test(from) ? from : 'New message', detail: body };
  },
  row => {
    const m = /[“"]([^”"]{12,140})[”"]/.exec(row.text) ?? /(?:^|[\s,:])['‘]([A-Z][^'’]{12,140}[.!?,]?)['’](?=\s|$|[.,])/.exec(row.text);
    if (!m || m[1].split(' ').length < 4) return null;
    const quote = fitText(m[1], 140);
    const by = /\b((?:[A-Z][\w'’-]+)(?: [A-Z][\w'’-]+){0,2}|[Mm]y \w+|[Tt]he \w+(?: \w+)?)\s+(?:once |always |used to )?(?:said|says|say|wrote|told|warned|called)\b/.exec(row.text.replace(m[0], ' '))?.[1];
    return quote && by && !PRONOUN.test(by) ? { type: 'quote', title: capFirst(by), detail: quote } : null;
  },
  // Percentages become a number on screen; idioms such as "110 percent" do not.
  (row, ctx) => {
    const m = new RegExp(`\\b(${NUM})\\s*(?:%|per ?cent\\b)\\s*(of\\s+)?([^.!?;,—–]*)`, 'i').exec(row.text);
    const value = m && parseNumber(m[1]);
    if (!m || value === null || value > 100 || negated(row.text, m.index)) return null;
    const about = str(m[3]).replace(/^(?:our|all|every)\s+/i, '');
    if (value === 100 && !FACTUAL.has(ctx.genre) || about.split(' ').length < 2 || /^(sure|certain|positive|yours)\b/i.test(about)) return null;
    const label = headline(about, 45);
    return label ? { type: 'stat', title: m[2] ? `Of ${label[0].toLowerCase()}${label.slice(1)}` : label, detail: '', items: [{ label: '%', value }], variant: 'ring', else: Number.isInteger(value) ? { type: 'chart', title: capFirst(label.replace(/^the /i, '')), detail: '', percent: value } : null } : null;
  },
  (row, ctx) => {
    if (!FACTUAL.has(ctx.genre)) return null;
    const m = new RegExp(`(\\$?${NUM}(?:\\s+(?:hundred|thousand|million|billion))?)\\s+((?:dollars|people|miles|kilometres|kilometers|residents|years|families|homes|votes|tons|tonnes|feet|metres|meters|species|workers|visitors|jobs)\\b[^.!?;,]*)`, 'i').exec(row.text);
    if (!m || negated(row.text, m.index)) return null;
    const value = parseNumber(m[1]);
    const big = value >= 20 || m[1].startsWith('$');
    const label = headline(m[2], 60);
    const shown = /^\D/.test(m[1]) && !m[1].startsWith('$') ? capFirst(lower(m[1])) : m[1];
    const unit = m[1].startsWith('$') ? 'dollars' : lower(m[2].split(' ')[0]);
    return big && label ? { type: 'stat', title: headline(m[2]) || capFirst(unit), detail: '', items: [{ label: unit, value }], else: { type: 'explainer', title: `${shown} ${m[2].split(' ')[0]}`, detail: label.split(' ').length > 1 ? capFirst(label.split(' ').slice(1).join(' ')) : '' } } : null;
  },
  (row, ctx) => {
    if (!['documentary', 'news', 'educational'].includes(ctx.genre)) return null;
    const m = /^(?:back )?in (1[0-9]{3}|20[0-9]{2})\s*,?\s+(.+)$/i.exec(sentences(row.text)[0] ?? '');
    const detail = m && capFirst(fitText(m[2], 80)), short = m && stripEnd(m[2]).length <= 48 && capFirst(stripEnd(m[2]));
    return detail ? { type: 'fact', title: short || m[1], detail: short ? '' : detail, ...(short ? { kicker: m[1] } : {}), else: { type: 'explainer', title: m[1], detail } } : null;
  },
  row => {
    const m = new RegExp(`\\b(${NUM}|the|my|your|our)\\s+((?:\\w+\\s+)?(?:rules|steps|reasons|ingredients|suspects|things|clues|demands|tips|questions|options|promises))\\b[^:.—–]{0,30}[:—–.]\\s*(.+)$`, 'i').exec(row.text);
    if (!m) return null;
    const items = splitItems(m[3]);
    if (items.length < 3 || items.length > 6 || items.some(i => i.length > 32 || i.split(' ').length > 5)) return null;
    const title = headline(`${/^\d|^(?:the|my|your|our)$/i.test(m[1]) ? '' : m[1] + ' '}${m[2]}`);
    return { type: 'list', title, items: asItems(items), else: { type: 'explainer', title, detail: joinWhole(items.map(capFirst), ' • ', 80), need: items.length } };
  },
  row => {
    if (!/\b(?:vote|poll|phone lines|audience (?:decides?|choice))\b/i.test(row.text)) return null;
    const m = /[:—–?,]\s*(?:is it |should (?:we|she|he|they) )?([\w' -]{2,32}?),?\s+or\s+([\w' -]{2,32}?)[?.!]/i.exec(row.text);
    if (!m) return null;
    const items = asItems([m[1], m[2]].map(s => str(s).replace(/^(?:the|a|an)\s+/i, '')));
    return items.every(i => i.label.split(' ').length <= 4) ? { type: 'poll', title: `${items[0].label} or ${lower(items[1].label)}?`.slice(0, 48), detail: '', items } : null;
  },
  row => {
    const m = /\b((?:the )?[A-Z][\w'’-]*(?: [A-Z][\w'’-]*){0,2}) (?:versus|vs\.?) ((?:the )?[A-Z][\w'’-]*(?: [A-Z][\w'’-]*){0,2})\b/.exec(row.text);
    if (!m || m[1].length > 22 || m[2].length > 22) return null;
    return { type: 'versus', title: `${capFirst(m[1])} vs ${capFirst(m[2])}`, items: asItems([m[1], m[2]]) };
  },
  row => {
    const m = /\bcoming up(?: next| after the break)?\s*[:,—–-]?\s+(.{6,})$/i.exec(row.text);
    const title = m && !negated(row.text, m.index) && headline(sentences(m[1])[0]);
    return title ? { type: 'coming-up', title, detail: '' } : null;
  },
  row => {
    const m = /\b(?:caller|on line (?:one|two|three|\d))\b.{0,30}?\b((?:[A-Z][\w'’-]+)) from ((?:[A-Z][\w'’-]+)(?: [A-Z][\w'’-]+)?)/.exec(row.text);
    return m ? { type: 'call-in', title: m[1], detail: `Calling from ${m[2]}` } : null;
  },
  row => {
    const m = new RegExp(`\\b(${NUM}) (?:stars? )?out of (five|ten|5|10)\\b(?: stars)?`, 'i').exec(row.text);
    const score = m && parseNumber(m[1]), of = m && parseNumber(m[2]);
    return m && score <= of && /\b(stars?|review|rate|rating|critic)\b/i.test(row.text) ? { type: 'rating', title: `${score} out of ${of} stars`, items: [{ label: 'Stars', value: of === 10 ? score / 2 : score }], variant: 'stars' } : null;
  },
  row => {
    const m = /\b(minus |negative )?(\d{1,2})\s*(?:°\s*C|degrees celsius|celsius)\b/i.exec(row.text);
    return m ? { type: 'weather', title: capFirst(/\b(sunny|cloudy|rain|snow|fog|storms?|clear|windy)\b/i.exec(row.text)?.[1] ?? 'Forecast'), detail: '', celsius: (m[1] ? -1 : 1) * Number(m[2]) } : null;
  },
];

// `covered` is true when a side panel would sit on the speaker's face.
function resolveType(card, cat, covered = false) {
  if (!card?.title) return null;
  if (cat[card.type] && !(covered && cat[card.type].lane === 'side')) return card;
  const alt = card.else;
  return alt?.title && cat[alt.type] && (!alt.need || alt.detail.split(' • ').length === alt.need) ? alt : null;
}

// ---- hints from a model or an author ---------------------------------------------------

function corpusOf({ scene, lines, cast, title }) {
  return new Set(words([title, scene?.title, scene?.name, scene?.summary, scene?.setting, scene?.location, ...arr(cast).map(c => (isObj(c) ? `${c.name} ${c.role}` : c)), ...arr(lines).map(l => `${l?.text ?? ''} ${l?.action ?? ''}`)].join(' ')).flatMap(w => [w, w.replace(/s$/, '')]).concat(arr(lines).flatMap(l => (str(l?.text).match(new RegExp(NUM, 'gi')) ?? []).map(n => String(parseNumber(n))))));
}

// Keeps what is well formed and written from the scene. Anything else is dropped
// with a reason; a bad hint must never fail an episode.
export function validateGraphicsHints(hints, { scene, lines, cast, title, catalog, trusted = false } = {}) {
  const cat = graphicsCatalog(catalog);
  const accepted = [], rejected = [];
  if (hints !== undefined && hints !== null && !Array.isArray(hints)) rejected.push({ hint: null, reason: 'graphics must be a list' });
  const corpus = trusted ? null : corpusOf({ scene, lines, cast, title });
  const grounded = text => { const list = words(text).map(w => w.replace(/%$/, '')).filter(Boolean); return !list.length || list.filter(w => corpus.has(w) || corpus.has(w.replace(/s$/, ''))).length / list.length >= 0.6; };
  const known = n => corpus.has(String(Math.abs(n)));
  for (const raw of arr(hints)) {
    const drop = reason => rejected.push({ hint: isObj(raw) ? raw.type ?? null : null, reason });
    if (!isObj(raw)) { drop('not an object'); continue; }
    if (!cat[raw.type]) { drop(`unknown type ${String(raw.type).slice(0, 24)}`); continue; }
    if (!trusted && AUTOMATIC.has(raw.type)) { drop(`${raw.type} is placed automatically`); continue; }
    const board = raw.type === 'scoreboard';
    const heading = board ? str(raw.title).slice(0, 12) : fitText(raw.title, 48);
    if (!heading) { drop('no usable title'); continue; }
    const cue = { type: raw.type, title: heading };
    const detail = board ? str(raw.detail).slice(0, 12) : fitText(raw.detail, cat[raw.type].detailMax);
    if (detail || trusted) cue.detail = detail;
    if (str(raw.kicker) && str(raw.kicker).length <= 24) cue.kicker = str(raw.kicker);
    if (cat[raw.type].variants.includes(raw.variant)) cue.variant = raw.variant;
    if (arr(graphics.cueIcons).includes(raw.icon)) cue.icon = raw.icon;
    const items = arr(raw.items).filter(i => isObj(i) && str(i.label) && str(i.label).length <= 32).slice(0, 6)
      .map(i => ({ label: str(i.label), ...(num(i.value) !== null ? { value: i.value } : {}), ...(str(i.detail) && str(i.detail).length <= 40 ? { detail: str(i.detail) } : {}) }));
    if (items.length) cue.items = items;
    for (const key of ['percent', 'celsius', 'scoreA', 'scoreB']) if (Number.isInteger(raw[key])) cue[key] = raw[key];
    if (raw.type === 'chart' && !(cue.percent >= 0 && cue.percent <= 100)) { drop('chart needs a percent from 0 to 100'); continue; }
    if (raw.type === 'weather' && !(cue.celsius >= -100 && cue.celsius <= 100)) { drop('weather needs a Celsius temperature'); continue; }
    if (board && !(detail && cue.scoreA >= 0 && cue.scoreB >= 0)) { drop('scoreboard needs two teams and scores'); continue; }
    if (raw.type === 'stat' && !items.some(i => num(i.value) !== null)) { drop('stat needs a number'); continue; }
    if (['list', 'poll', 'versus', 'leaderboard'].includes(raw.type) && items.length < 2) { drop(`${raw.type} needs at least two items`); continue; }
    if (!trusted) {
      if (!grounded([cue.title, cue.detail, ...items.map(i => `${i.label} ${i.detail ?? ''}`)].join(' '))) { drop('its words are not in the scene'); continue; }
      const values = [cue.percent, cue.celsius, cue.scoreA, cue.scoreB, ...items.map(i => i.value)].filter(v => num(v) !== null);
      if (!values.every(known)) { drop('its numbers are not in the scene'); continue; }
    }
    if (Number.isInteger(raw.line) && raw.line >= 0) cue.line = raw.line;
    for (const key of ['offset', 'at', 'duration']) if (num(raw[key]) !== null && raw[key] >= 0) cue[key] = raw[key];
    accepted.push(cue);
  }
  return { hints: accepted, rejected };
}

// ---- lanes ---------------------------------------------------------------------------

// One cue per lane, nothing beside a full-screen card, at most two things at once.
function createTrack(cat, placed = []) {
  const cues = placed.slice();
  const span = c => c.start + c.duration;
  const conflicts = (cue, gap = 0.2) => cues.filter(c => cue.start < span(c) + gap && c.start < span(cue) + gap
    && (cat[c.type]?.lane === cat[cue.type]?.lane || cat[c.type]?.lane === 'full' || cat[cue.type]?.lane === 'full'));
  // Two things may share the screen, but they do not arrive together.
  const jostled = cue => cues.find(c => Math.abs(cue.start - c.start) < 1.2 - 1e-6 && c.type !== 'scoreboard');
  const crowded = cue => cues.filter(c => cue.start < span(c) && c.start < span(cue)).length >= 2;
  return { cues, conflicts,
    place(cue, { latest = cue.start, blocked = [], limit = Infinity } = {}) {
      let next = cue;
      for (let i = 0; i < 12; i++) {
        const beat = jostled(next); if (beat && round(beat.start + 1.2) <= latest) { next = { ...next, start: round(beat.start + 1.2), ...(next.exact ? {} : { duration: Math.max(cat[next.type]?.minDuration ?? 1.2, next.duration - 1.2 + (next.start - beat.start)) }) }; continue; }
        const hit = conflicts(next), wall = blocked.find(w => next.start < w.end && w.start < span(next));
        if (!hit.length && !wall && !crowded(next)) {
          const over = next.start + next.duration - limit;
          if (over > 0.01) { if (next.exact || next.duration - over < (cat[next.type]?.minDuration ?? 1.2)) return null; next = { ...next, duration: round(next.duration - over) }; }
          cues.push(next); return next;
        }
        // Trim to finish before the obstacle when enough time remains, else wait for it to pass.
        const stop = Math.min(...hit.map(c => c.start - 0.2), wall ? wall.start : Infinity);
        const min = cat[next.type]?.minDuration ?? 1.2;
        if (!next.exact && stop - next.start >= min) { next = { ...next, duration: round(stop - next.start) }; if (crowded(next)) return null; continue; }
        const start = round(Math.max(...hit.map(c => span(c) + 0.25), wall ? wall.end + 0.05 : 0, next.start + 0.05));
        if (start > latest) return null;
        next = { ...next, start };
      }
      return null;
    } };
}

// ---- places ----------------------------------------------------------------------------

const PLACE_NAMES = { 'dining-room': 'The dining room', railway: 'The railway station', 'mining-town': 'The mining town', archive: 'The archive', 'town-hall': 'The town hall', spacecraft: 'Aboard the ship', orbit: 'In orbit', 'detective-office': 'The detective’s office', submarine: 'Aboard the submarine', street: 'The street', restaurant: 'The restaurant', cafe: 'The café', park: 'The park', apartment: 'The apartment', kitchen: 'The kitchen', classroom: 'The classroom', library: 'The library', banquet: 'The banquet hall', garage: 'The garage', studio: 'The studio' };
const PLACE_WORD = /\b(ridge|valley|creek|bay|point|hill|lane|avenue|road|lake|river|room|office|archive|library|street|station|kitchen|galley|hall|hold|bridge|lab|house|town|city|pier|harbour|school|park|garden|caf[eé]|diner|restaurant|bar|stacks|roof(?:top)?|basement|attic|court(?:room)?|market|harbou?r|dock|lighthouse|mine|studio|desk|deck|ship|station|platform|garage|workshop|farm|forest|beach|island|tower|castle|museum|hospital|church|bank|shop|store|bakery|outside|inside|behind|beneath)\b/i;
const TIME_PHRASE = new RegExp(`\\b((?:the )?next (?:morning|day|night|evening|week)|(?:${NUM}|a few|several|many) (?:minutes?|hours?|days?|weeks?|months?|years?) (?:later|earlier)|later that (?:day|night|evening)|the following (?:day|morning|night)|moments later|meanwhile|midnight|\\d{1,2}:\\d{2}(?:\\s?[ap]\\.?m\\.?)?)(?=\\W|$)`, 'i');
const LIGHT_LABEL = { day: 'Day', dusk: 'Dusk', night: 'Night' };
const placeKey = scene => lower(scene?.setting ?? scene?.place ?? scene?.location).replace(/[^a-z0-9]+/g, ' ');
const sceneTitle = scene => { const t = str(scene?.title ?? scene?.name); return /^(scene|untitled|act)\b[\s\d#-]*$/i.test(t) ? '' : t; };

export function placeLabel(scene) {
  const title = sceneTitle(scene);
  if (title && title.length <= 48 && PLACE_WORD.test(title)) return title;
  for (const value of [scene?.place, scene?.location]) {
    const v = str(value);
    if (PLACE_NAMES[v]) return PLACE_NAMES[v];
    if (v && v.length <= 48) return capFirst(v.replace(/[-_]/g, ' '));
  }
  return '';
}

function moveOf(scene, previous, rows) {
  const jump = [sceneTitle(scene), str(scene?.timeOfDay), str(scene?.summary).slice(0, 80), rows[0]?.silent ? rows[0].action : ''].map(t => TIME_PHRASE.exec(t)?.[1]).find(Boolean);
  const place = placeKey(scene) !== placeKey(previous);
  const light = scene?.lighting && previous?.lighting && scene.lighting !== previous.lighting;
  const time = jump ? capFirst(jump) : light ? LIGHT_LABEL[scene.lighting] ?? '' : '';
  return { place, jump: jump ? capFirst(jump) : '', time, moved: place || Boolean(time) };
}

// ---- roles -----------------------------------------------------------------------------

const EMPTY_ROLE = /^(lead|support(?:ing)?|cast|friend|foil|main|secondary|performer|protagonist|antagonist|character|narrator|hero|villain|speaker)( character| role| lead)?$/i;
export function roleLabel(person) {
  const role = sanitizeRoleLabel(person?.role);
  if (role && !EMPTY_ROLE.test(role)) return capFirst(role);
  const m = /^(?:[A-Z][\w'’-]*(?: [A-Z][\w'’-]*)? is )?(?:an?|the)\s+([^,.;]{4,40}?)(?=\s+(?:who|with|that|whose|and)\b|[,.;]|$)/i.exec(str(person?.description));
  const label = m && sanitizeRoleLabel(m[1]);
  return label && label.split(' ').length <= 5 && !EMPTY_ROLE.test(label) ? capFirst(label) : '';
}

// ---- planners --------------------------------------------------------------------------

// The catalog's variants are layouts; these suit the genre when they exist.
const LAYOUTS = {
  'title-card': { mystery: 'poster', horror: 'poster', drama: 'center', documentary: 'center', comedy: 'center', kids: 'center', 'sci-fi': 'split', news: 'strip', talk: 'strip', game: 'poster', educational: 'split', commercial: 'poster' },
  breaking: { news: 'band' }, 'lower-third': { news: 'split' }, chapter: { documentary: 'numeral' },
};
const URGENT = new Set(['breaking', 'ticker', 'alert', 'countdown', 'scoreboard']);
const CONTENT_SECONDS = { scoreboard: 7, list: 5.5, poll: 5, ticker: 6, versus: 3.5, breaking: 5 };
const isSilentScene = rows => rows.length > 0 && rows.every(r => r.silent);

function finish(cue, cat, normalize) {
  const { exact, line, offset, at, else: _alt, need, ...out } = cue;
  out.start = round(out.start); out.duration = round(out.duration); out.detail ??= '';
  const fields = cat[out.type]?.fields;
  if (fields) for (const key of ['kicker', 'icon', 'items', 'variant']) if (!fields.includes(key) && !(key === 'variant' && cat[out.type].variants.length)) delete out[key];
  if (out.icon === undefined) delete out.icon;
  if (out.kicker === undefined) delete out.kicker;
  if (!cat[out.type]?.variants.includes(out.variant)) delete out.variant;
  if (!normalize) return out;
  const attempts = [out, (({ kicker, icon, items, variant, ...rest }) => rest)(out)];
  for (const attempt of attempts) { try { return graphics.normalizeCues([attempt])[0]; } catch { /* try the plainer cue */ } }
  return null;
}

function openingCue({ title, tagline, kicker, rows, genre, look, cat, catalog, setting }) {
  const text = fitText(title, 48) || joinWhole(str(title).split(' '), ' ', 48);
  if (!text) return null;
  const first = rows[0];
  const card = cat['title-card'];
  // A full-screen title may not swallow the first line of dialogue.
  const room = !first ? 3 : first.silent ? first.end : first.duration * 0.55;
  const total = rows.at(-1)?.end ?? 3;
  const want = num(setting?.duration) ?? (first?.silent ? 3.4 : 2.4);
  const base = { title: text, detail: fitText(setting?.detail ?? tagline, 80) };
  if (card && (card.lane !== 'full' || room >= card.minDuration) && total > card.minDuration) {
    return { type: 'title-card', start: 0, duration: clamp(want, card.minDuration, Math.max(card.minDuration, card.lane === 'full' ? room : want)), ...base, kicker, variant: setting?.variant ?? pickVariant('title-card', { genre, look, catalog }) };
  }
  return cat.bumper ? { type: 'bumper', start: 0, duration: clamp(want, 0.5, Math.max(0.5, total - 0.4)), ...base } : null;
}

function creditsCue({ title, cast, rows, cat, setting }) {
  if (!cat.credits) return null;
  const total = rows.at(-1)?.end ?? 0;
  if (total < 2) return null;
  const last = [...rows].reverse().find(r => !r.silent);
  const tail = last ? total - last.end : total;
  // Let the closing line land first; roll over whatever quiet follows it.
  const least = Math.min(1.4, total * 0.3);
  const duration = clamp(num(setting?.duration) ?? (tail >= 1.4 ? Math.min(4, tail) : clamp((last?.duration ?? 0) * 0.4, least, 2.6)), 0.5, total * 0.45);
  const heading = setting?.title ?? (title && title.length <= 26 ? title : 'Starring');
  const names = joinWhole(arr(cast).map(c => str(isObj(c) ? c.name : c)).filter(n => n && !/^narrator$/i.test(n)), ' • ', 80);
  return { type: 'credits', start: total - duration, duration, title: str(heading).slice(0, 48), detail: str(setting?.detail ?? names).slice(0, 80) };
}

/**
 * Cues for one scene, with `start` relative to the scene. `hints` are optional
 * suggestions; `previousScene`, `introduced` and `settings` are optional context
 * that planEpisodeGraphics supplies. Without them a later scene shows its place
 * card only when it states one, and names are only strapped in the first scene.
 */
export function planSceneGraphics({ scene = {}, lines = [], cast = [], genre = '', look = '', sceneIndex = 0, sceneCount = 1, duration, title = '', hints, catalog,
  tagline = '', previousScene, visited, introduced, settings = {}, trustedHints = false, notes = [] } = {}) {
  const cat = graphicsCatalog(catalog), find = actorIndex(cast), key = genreKey(genre);
  const rows = timeLines(lines.length ? lines : scene.lines, find);
  const end = Math.max(num(duration) ?? 0, rows.at(-1)?.end ?? 0);
  if (!(end > 0)) return [];
  const isLast = sceneIndex >= sceneCount - 1;
  const silent = isSilentScene(rows) || /silent|mime|wordless/i.test(genre);
  const minimal = /minimal/i.test(`${look}`);
  const track = createTrack(cat);
  const blocked = protectedWindows(rows, { genre: key, isLast });
  const names = introduced ?? new Set(sceneIndex === 0 ? [] : arr(cast).map(c => String(isObj(c) ? c.actorId ?? c.id ?? c.name : c)));
  const place = (cue, opts) => { const done = track.place(cue, { limit: end, ...opts }); if (!done) notes.push(`No clear moment for ${cue.type} “${cue.title}”`); return done; };

  if (sceneIndex === 0 && settings.opening !== false && end >= 1.5) {
    const open = openingCue({ title, tagline, kicker: silent || minimal ? undefined : KICKERS[key], rows, genre: silent ? 'silent' : key, look, cat, catalog, setting: isObj(settings.opening) ? settings.opening : null });
    if (open) track.place(open);
  }
  if (isLast && settings.credits !== false) {
    const close = creditsCue({ title, cast, rows, cat, setting: isObj(settings.credits) ? settings.credits : null });
    // Very short scenes keep the opening whole and the credits after it.
    if (close) { const opened = track.cues[0]; if (opened && opened.start + opened.duration > close.start - 0.1) opened.duration = Math.max(0.5, close.start - 0.15); if (close.start > 0.6) track.cues.push(close); }
  }

  // An authored programme strap ("Starring the crew of the Reliant").
  if (sceneIndex === 0 && isObj(settings.lowerThird) && cat['lower-third']) {
    const strap = settings.lowerThird, start = num(strap.start) ?? (track.cues[0] ? track.cues[0].start + track.cues[0].duration + 0.25 : 0.4);
    if (end - start >= 0.8) place({ type: 'lower-third', title: fitText(strap.title ?? title, 48) || 'Tonight', detail: fitText(strap.detail, 80), start, duration: Math.min(num(strap.duration) ?? 3, end - start) }, { latest: end * 0.5 });
  }

  const checked = validateGraphicsHints(hints, { scene, lines: rows, cast, title, catalog, trusted: trustedHints });
  for (const r of checked.rejected) notes.push(`Skipped ${r.hint ?? 'a graphic'}: ${r.reason}`);
  const startOf = hint => (rows[hint.line] ? rows[hint.line].start + (hint.offset ?? 0.3) : hint.at ?? 0);
  if (trustedHints) {
    for (const hint of checked.hints) {
      const start = clamp(startOf(hint), 0, end - 0.2);
      place({ ...hint, start, duration: Math.min(hint.duration ?? 3, end - start) }, { latest: end - 1 });
    }
  }

  // Where and when, but only if the story actually moved.
  const known = previousScene !== undefined;
  const move = moveOf(scene, known ? previousScene : scene, rows);
  // Going back somewhere the audience knows needs no caption unless time has passed.
  if (move.place && visited?.has(placeKey(scene)) && !move.jump) move.moved = false;
  const opensDocumentary = sceneIndex === 0 && key === 'documentary';
  if (settings.sceneCards !== false && (sceneIndex > 0 || opensDocumentary) && (known ? move.moved : move.jump || str(scene.place)) || opensDocumentary && settings.sceneCards !== false) {
    const label = placeLabel(scene), quiet = rows[0]?.silent;
    const chapterFits = cat.chapter && (cat.chapter.lane !== 'full' || (quiet && rows[0].duration >= cat.chapter.minDuration));
    const heading = sceneTitle(scene);
    const chapter = chapterFits && !minimal && !opensDocumentary && (move.jump && !move.place || key === 'documentary' && heading);
    const time = lower(label).includes(lower(move.time)) ? '' : move.time;
    const card = chapter
      ? { type: 'chapter', title: fitText(move.jump && !move.place ? move.jump : heading, 48), detail: joinWhole([label, time].filter((v, i, a) => v && lower(v) !== lower(move.jump && !move.place ? move.jump : heading) && a.indexOf(v) === i), ' • ', 80), variant: pickVariant('chapter', { genre: key, look, catalog }) }
      : cat.location && label ? { type: 'location', title: label, detail: opensDocumentary ? 'Archival map' : time, variant: opensDocumentary && cat.location.variants.includes('map') ? 'map' : undefined } : null;
    if (card?.title) place({ ...card, start: 0.15, duration: Math.min(chapter ? 3 : 2.8, end - 0.3) }, { latest: Math.min(end * 0.5, opensDocumentary ? 6 : 2), blocked: opensDocumentary && isLast ? [] : blocked });
  }

  const strapNames = () => {
    const strapLimit = silent ? 0 : minimal ? 1 : FACTUAL.has(key) ? 4 : 2;
    let straps = 0;
    if (cat['lower-third'] && settings.lowerThird !== false) for (const row of rows) {
      if (row.silent || !row.who || names.has(row.who.id) || row.text.split(' ').length < 3) continue;
      if (/^(narrator|announcer|voice)$/i.test(row.who.name)) { names.add(row.who.id); continue; }
      if (straps >= strapLimit) break;
      const start = row.start + 0.4, min = cat['lower-third'].minDuration;
      // The caption names whoever is talking, so a strap may not outlast its owner.
      const next = rows[row.index + 1], until = !next || (!next.silent && next.who?.id !== row.who.id) ? row.end : Math.min(end, next.end);
      const latest = row.end - min;
      const done = latest >= start && track.place({ type: 'lower-third', title: row.who.name.slice(0, 48), detail: roleLabel(row.who), variant: pickVariant('lower-third', { genre: key, look, catalog }), start, duration: Math.min(3.6, until - start) }, { latest, blocked, limit: until });
      // No room under this line: their next one will do.
      if (done) { names.add(row.who.id); straps++; }
    }
  };

  // Cards for material the dialogue really contains.
  const per = SECONDS_PER_CARD[key] ?? 18;
  let budget = silent ? 0 : minimal ? (FACTUAL.has(key) ? 1 : 0) : clamp(Math.round(end / per), 1, 3);
  const candidates = [];
  if (!trustedHints) for (const hint of checked.hints) candidates.push({ row: rows[hint.line] ?? null, card: hint, hinted: true });
  for (const row of rows) if (!row.silent || row.action) {
    for (const rule of RULES) { const card = resolveType(rule(row, { genre: key, end }), cat, row.sideBusy); if (card) { candidates.push({ row, card }); break; } }
  }
  const seen = new Set();
  const starts = [];
  const placeCards = list => { for (const { row, card, hinted } of list.sort((a, b) => (a.row?.start ?? a.card.at ?? 0) - (b.row?.start ?? b.card.at ?? 0))) {
    const taken = card.type + (row?.index ?? '');
    if (budget <= 0 || seen.has(card.type) || seen.has(`line${row?.index}`)) continue;
    if (row && blocked.some(w => w.index === row.index)) { notes.push(`Kept ${card.type} off a ${blocked.find(w => w.index === row.index).why}`); continue; }
    const start = row ? row.start + 0.3 : card.at ?? 0;
    if (starts.some(s => Math.abs(start - s) < 4)) continue;
    if (row?.sideBusy && cat[card.type].lane === 'side') { notes.push(`${card.type} would cover the speaker`); continue; }
    const min = cat[card.type].minDuration, limit = row ? Math.min(end, row.end + 2.5) : end;
    const full = cat[card.type].lane === 'full';
    // A full-screen card hides the speaker and the caption, so it needs a quiet beat.
    if (full && row && !row.silent) { notes.push(`${card.type} needs a quiet beat`); continue; }
    const seconds = card.exact ? card.duration : clamp(card.duration ?? CONTENT_SECONDS[card.type] ?? 4, min, Math.max(min, Math.min(8, limit - start)));
    if (start + seconds > end + 0.01) continue;
    const done = place({ variant: pickVariant(card.type, { genre: key, look, catalog }), ...card, start, duration: seconds }, { latest: row ? row.end - 0.6 : end - min, blocked });
    if (!done) continue;
    seen.add(card.type); seen.add(`line${row?.index}`); seen.add(taken); budget--; starts.push(done.start);
    if (hinted) notes.push(`Used the suggested ${card.type}`);
  } };

  // News that will not wait goes first, then name straps the first time a
  // character says something that matters, then everything else.
  placeCards(candidates.filter(c => URGENT.has(c.card.type)));
  strapNames();
  placeCards(candidates.filter(c => !URGENT.has(c.card.type)));

  return track.cues.map(c => finish(c, cat, !catalog)).filter(Boolean).sort((a, b) => a.start - b.start || a.duration - b.duration);
}

/** Whole-episode plan: absolute cue times plus plain notes on what was left out. */
export function planEpisodeGraphics({ scenes = [], cast = [], genre = '', look = '', title = '', tagline = '', settings = {}, hints = {}, catalog, edits = [] } = {}) {
  const introduced = new Set(), visited = new Set(), notes = [], cues = [], spans = [];
  let at = 0, previous;
  scenes.forEach((entry, i) => {
    const scene = entry.scene ?? entry, lines = entry.lines ?? scene.lines ?? [];
    const duration = lines.reduce((n, l) => n + (num(l?.duration) ?? 0), 0);
    if (num(entry.start) !== null) at = entry.start;
    const hint = hints[scene.id];
    const planned = planSceneGraphics({ scene, lines, cast, genre, look, sceneIndex: i, sceneCount: scenes.length, duration, title, tagline, catalog, previousScene: previous ?? null, visited, introduced, notes,
      settings, hints: isObj(hint) ? hint.cues : hint, trustedHints: isObj(hint) && hint.trusted === true });
    cues.push(...planned.map(c => ({ ...c, start: round(at + c.start) })));
    spans.push({ id: scene.id, start: at, end: at + duration, scene, lines });
    at += duration; previous = scene; visited.add(placeKey(scene));
  });
  const edited = applyGraphicsEdits(cues, edits, { spans, cast, genre, look, title, tagline, catalog });
  return { cues: edited.cues, notes: [...notes, ...edited.notes], spans };
}

// ---- requests in plain language ------------------------------------------------------------

// Words people use, most specific first. `all` means every graphic.
const NAMES = [
  ['breaking', /\bbreaking(?:[- ]news)?(?: (?:banner|strap|graphic|bar|card|overlay|alert))?\b/], ['title-card', /\b(?:title|opening) (?:card|graphic|screen|slate|bumper)s?\b|\bopening titles?\b|\bbumpers?\b/],
  ['lower-third', /\blower[- ]?thirds?\b|\bname (?:strap|tag|card|graphic|caption)s?\b|\bchyrons?\b|\bnameplates?\b/],
  ['credits', /\b(?:closing |end )?credits\b(?! scene)/], ['ticker', /\b(?:news )?tickers?\b|\bcrawl\b/], ['scoreboard', /\bscore ?boards?\b/],
  ['countdown', /\bcount ?down(?: clock| timer| graphic)?\b/], ['coming-up', /\bcoming[- ]up (?:card|graphic|banner|next)\b/], ['location', /\blocation (?:card|graphic|caption)s?\b|\bplace cards?\b/],
  ['chapter', /\bchapter (?:card|title|graphic)s?\b/], ['alert', /\balert (?:banner|graphic|card|overlay)s?\b/], ['quote', /\b(?:pull[- ])?quote (?:card|graphic)s?\b|\bpull[- ]quotes?\b/],
  ['fact', /\bfact (?:card|box|graphic|pop-?up)s?\b/], ['stat', /\bstat(?:istic)?s? (?:card|graphic|box)s?\b/], ['list', /\blist (?:card|graphic)s?\b/], ['poll', /\bpoll (?:card|graphic|results?)\b|\b(?:audience|viewer) polls?\b/],
  ['leaderboard', /\bleader ?boards?\b/], ['versus', /\b(?:versus|vs\.?) (?:card|graphic|screen)s?\b/], ['message', /\b(?:text )?message (?:card|bubble|graphic|overlay|pop-?up)s?\b/],
  ['call-in', /\bcall[- ]in (?:card|graphic|banner)\b|\bcaller id\b/], ['now-playing', /\bnow[- ]playing (?:card|graphic|banner)?\b/], ['rating', /\brating (?:card|graphic)s?\b|\bstar rating\b/],
  ['stinger', /\bstingers?\b/], ['weather', /\bweather (?:card|graphic|map|banner)s?\b/], ['chart', /\bchart (?:graphic|card)?s?\b/], ['clock', /\bclock (?:graphic|overlay)\b/], ['explainer', /\bexplainer (?:card|graphic)s?\b/],
  ['all', /\b(?:all (?:the |of the )?)?(?:on-?screen )?(?:graphics|overlays|straps|banners)\b/], ['title-card', /\bthe titles?\b(?= (?:bigger|larger|smaller|longer|shorter|more|noir|retro))/],
];
const REMOVE = /\b(remove|delete|drop|lose|cut|hide|kill|get rid of|take (?:out|off|away)|turn off|no more|without)\b/;
const ADD = /\b(add|put|include|insert|show|bring in|give (?:me|us|it|the)|use|need|want|with|create)\b/;
const CHANGE = /\b(make|change|turn|set|move|shift|rename|reword|restyle|say|says|read|should|keep|hold|bigger|larger|smaller|longer|shorter)\b/;

export function detectGraphicsRequest(text) {
  const requests = [], rest = [];
  const raw = String(text ?? '');
  // Split on sentence ends and on "and <verb>", but never inside quotation marks.
  const quoted = [];
  const safe = raw.replace(/[“"][^”"]*[”"]/g, m => `\u0001${quoted.push(m) - 1}\u0001`);
  const restore = s => s.replace(/\u0001(\d+)\u0001/g, (_, i) => quoted[i]);
  const parts = safe.split(/(?<=[.!?;])\s+|,?\s+(?:and|then|but|also)\s+(?=(?:please\s+)?(?:also\s+)?(?:add|remove|delete|drop|make|change|put|include|show|hide|turn|give|rewrite|replace|rename|keep|preserve|cut|move|set)\b)/i).filter(p => p?.trim());
  for (const part of parts) {
    const low = part.toLowerCase();
    const hit = NAMES.map(([type, re]) => ({ type, m: re.exec(low) })).filter(h => h.m).sort((a, b) => (a.type === 'all') - (b.type === 'all') || a.m.index - b.m.index)[0];
    const before = hit ? low.slice(0, hit.m.index) : '';
    const action = !hit ? null : REMOVE.test(before) && !/\b(?:don'?t|do not|never)\s+\w*\s*(?:remove|delete|drop|cut)\b/.test(before) ? 'remove' : CHANGE.test(low) && !/\b(?:add|put|insert|include)\b/.test(before) ? 'update' : ADD.test(before) || /^\s*(?:a|an|some|the)?\s*$/.test(before) ? 'add' : null;
    // "Add a breaking news scene" is about the story, not the graphics.
    const story = hit && (/^\s*(?:scene|segment|episode|sequence|music|sound|joke|character|broadcast|report|story|show|desk|anchor|style|parody|announcement)\b/.test(low.slice(hit.m.index + hit.m[0].length))
      || /\b(?:replace|rewrite|turn|scene with)\b/.test(before) && !/\b(?:banner|strap|graphic|card|overlay|ticker|title|credits|third)/.test(hit.m[0]));
    if (!action || story || (hit.type === 'all' && action === 'add')) { rest.push(restore(part)); continue; }
    const full = restore(part), after = low.slice(hit.m.index + hit.m[0].length);
    const said = /[“"]([^”"]{1,120})[”"]/.exec(full)?.[1] ?? /\b(?:saying|that says|to say|reading|that reads|to read|titled)\s+(.{2,100}?)(?:\s+(?:in|on|during|at) (?:the )?(?:\w+ )?scene\b.*)?[.!?]?$/i.exec(full)?.[1];
    const out = { action, cueType: hit.type, text: full.trim() };
    if (said) out.title = str(said);
    if (action === 'update') {
      const style = (/\b(noir|retro|minimal|cinematic|comic|neon|elegant|bold|playful|classic|storybook|sci-?fi|vhs|clean|dark|urgent|modern|glitch|documentary|poster|center|split|strip)\b/.exec(`${before} ${after}`) ?? [])[1];
      if (style) out.style = style;
      if (/\b(bigger|larger|huge|full[- ]screen|big)\b/.test(low)) out.size = 'bigger';
      else if (/\b(smaller|subtler|discreet|tiny)\b/.test(low)) out.size = 'smaller';
      if (/\blonger\b/.test(low)) out.hold = 'longer'; else if (/\bshorter|quicker|briefer\b/.test(low)) out.hold = 'shorter';
      if (!out.title && !out.style && !out.size && !out.hold) { rest.push(full); continue; }
    }
    requests.push(out);
  }
  return { requests, rest: rest.join(' ').trim() };
}

const SPOKEN = { breaking: 'breaking news banner', 'title-card': 'title card', 'lower-third': 'name strap', location: 'location card', chapter: 'chapter card', alert: 'alert banner', quote: 'quote card', fact: 'fact card', stat: 'stat card', list: 'list card', message: 'message card', versus: 'versus card', rating: 'rating card', bumper: 'title strap', explainer: 'explainer strap', credits: 'credits', all: 'on-screen graphics' };
const spokenName = type => SPOKEN[type] ?? String(type).replace(/-/g, ' ');
const FAMILY = { 'title-card': ['title-card', 'bumper'], breaking: ['breaking'], location: ['location'], chapter: ['chapter'] };
const matchesEdit = (cue, edit, spans) => (edit.cueType === 'all' || (FAMILY[edit.cueType] ?? [edit.cueType]).includes(cue.type) || (edit.cueType === 'ticker' && cue.type === 'ticker'))
  && (!edit.sceneId || spans.some(s => s.id === edit.sceneId && cue.start >= s.start - 0.01 && cue.start < s.end));

const SUBSTITUTE = { breaking: 'ticker', 'title-card': 'bumper', chapter: 'location', fact: 'explainer', alert: 'explainer', list: 'explainer', quote: 'explainer', stat: 'explainer' };
// The nearest layout for a word a person might use. Colour and type follow the
// episode's look, so a "noir" card in a bright comedy is a layout, not a repaint.
const STYLE_LAYOUTS = { noir: ['poster', 'flash'], cinematic: ['poster'], dark: ['poster'], bold: ['poster', 'big', 'stack', 'oversized'], urgent: ['flash'], classic: ['center', 'classic', 'band'], elegant: ['center', 'classic'], modern: ['split'], clean: ['strip', 'minimal'], minimal: ['strip', 'minimal'], playful: ['center', 'badge'], retro: ['center', 'classic'] };
const SIZE_LAYOUTS = { bigger: ['poster', 'oversized', 'big', 'stack', 'split'], smaller: ['strip', 'minimal', 'margin', 'band', 'note'] };
const layoutFor = (names, variants, current) => arr(names).find(n => variants.includes(n) && n !== current);
const BIG = /big|large|hero|full|bold|epic|cinematic|wide|giant|marquee/i, SMALL = /small|minimal|compact|subtle|mini|clean/i;

// Text for a graphic that was asked for by name but not worded: always from the scene.
function wordFor(type, span, ctx) {
  const rows = timeLines(span.lines, actorIndex(ctx.cast));
  const cat = graphicsCatalog(ctx.catalog);
  for (const row of rows) for (const rule of RULES) { const card = rule(row, { genre: genreKey(ctx.genre), end: rows.at(-1).end }); if (card?.type === type) return { ...card, row }; }
  const spoken = rows.filter(r => !r.silent).sort((a, b) => Number(/\?/.test(a.text)) - Number(/\?/.test(b.text)) || a.start - b.start);
  if (type === 'title-card' || type === 'bumper') return { title: fitText(ctx.title, 48), detail: fitText(ctx.tagline, 80) };
  if (type === 'location' || type === 'chapter') return { title: type === 'chapter' && sceneTitle(span.scene) || placeLabel(span.scene), detail: LIGHT_LABEL[span.scene.lighting] ?? '' };
  if (type === 'credits') return creditsCue({ title: ctx.title, cast: ctx.cast, rows, cat, setting: null });
  if (type === 'lower-third') { const row = rows.find(r => r.who); return row ? { title: row.who.name, detail: roleLabel(row.who), row } : null; }
  if (type === 'versus') { const pair = [...new Set(rows.map(r => r.who?.name).filter(Boolean))].slice(0, 2); return pair.length === 2 ? { title: `${pair[0]} vs ${pair[1]}`.slice(0, 48), items: asItems(pair) } : null; }
  if (type === 'quote') { const row = spoken.find(r => r.who && fitText(r.text, 140).split(' ').length >= 4); return row ? { title: row.who.name, detail: fitText(row.text, 140), row } : null; }
  if (type === 'message') { const row = spoken.find(r => r.who && fitText(r.text, 80)); return row ? { title: row.who.name, detail: fitText(row.text, 80), row } : null; }
  if (type === 'coming-up') { const next = ctx.spans?.[ctx.spans.indexOf(span) + 1]?.scene; return next && (headline(next.summary) || sceneTitle(next)) ? { title: headline(next.summary) || sceneTitle(next), detail: '' } : null; }
  if (['breaking', 'alert', 'ticker', 'explainer', 'stinger'].includes(type)) {
    const summary = str(span.scene.summary);
    const line = headline(summary) || sceneTitle(span.scene) || spoken.map(r => headline(sentences(r.text)[0])).find(Boolean) || '';
    const detail = [summary, ...spoken.map(r => r.text)].map(t => capFirst(fitText(t, 80))).find(t => t && lower(t) !== lower(line)) ?? '';
    return line ? { title: line, detail, ...(type === 'breaking' ? { kicker: 'Breaking news' } : {}) } : null;
  }
  return null; // Numbers, scores and options cannot be made up.
}

const NEEDS_ITEMS = new Set(['stat', 'list', 'poll', 'leaderboard', 'versus']);
// Entries typed into a request: "340 people", "tea, coffee, cake", "tea or coffee", "Ada vs Bo".
function itemsFrom(type, text) {
  if (type === 'stat') {
    const m = new RegExp(`^(\\$?${NUM}(?:\\s+(?:hundred|thousand|million|billion))?)\\s*(%|per ?cent)?\\s*(.*)$`, 'i').exec(text), value = m && parseNumber(m[1]);
    if (!m || value === null) return null;
    const unit = m[2] ? '%' : m[1].startsWith('$') ? 'dollars' : str(m[3]).split(' ')[0].slice(0, 32);
    return { title: headline(m[3]) || capFirst(unit), items: [{ label: unit || 'total', value }] };
  }
  const labels = (type === 'versus' ? text.split(/\s+(?:versus|vs\.?|against)\s+/i) : splitItems(text)).map(str).filter(Boolean);
  if (labels.length < 2 || labels.length > 6 || labels.some(l => l.length > 32)) return null;
  return { items: asItems(labels), title: type === 'versus' ? text.slice(0, 48) : type === 'poll' ? `${labels.join(' or ').slice(0, 47)}?` : headline(text) || capFirst(labels[0]) };
}

/** Applies user requests to a cue list (absolute times). Never throws; explains itself in notes. */
export function applyGraphicsEdits(input, edits, { spans = [], catalog, ...ctx } = {}) {
  const cat = graphicsCatalog(catalog), notes = [], changed = [];
  let cues = arr(input).map(c => ({ ...c }));
  const total = spans.at(-1)?.end ?? Math.max(0, ...cues.map(c => c.start + c.duration));
  const keep = cue => finish(cue, cat, !catalog);
  for (const edit of arr(edits)) {
    if (!isObj(edit)) continue;
    const label = spokenName(edit.cueType);
    const scope = edit.sceneId ? spans.filter(s => s.id === edit.sceneId) : spans;
    if (edit.sceneId && !scope.length) { notes.push(`Scene ${edit.sceneId} is not in this episode, so the ${label} was left alone.`); continue; }
    if (edit.action === 'remove') {
      const before = cues.length;
      cues = cues.filter(c => !matchesEdit(c, edit, spans));
      if (before === cues.length) notes.push(`There was no ${label} to remove.`);
      else changed.push(`Removed ${before - cues.length > 1 && !label.endsWith('s') ? `${before - cues.length} ${label}s` : `the ${label}`}${edit.sceneId ? ` from ${edit.sceneId}` : ''}`);
      continue;
    }
    if (edit.action === 'update') {
      const found = cues.filter(c => matchesEdit(c, edit, spans)), hits = edit.title ? found.slice(0, 1) : found;
      if (!hits.length) { notes.push(`There is no ${label} to change.`); continue; }
      for (const cue of hits) {
        const next = { ...cue }, said = [];
        const full = edit.cueType === 'title-card' && cue.type === 'bumper' && cat['title-card'] && (edit.size === 'bigger' || edit.style);
        if (full) { next.type = 'title-card'; said.push('used the full title card'); }
        const variants = cat[next.type]?.variants ?? [];
        const variant = edit.variant && variants.includes(edit.variant) ? edit.variant : edit.style ? pickVariant(next.type, { wanted: edit.style, catalog }) : edit.size ? variants.find(v => (edit.size === 'bigger' ? BIG : SMALL).test(v)) : undefined;
        const near = !edit.variant && (edit.style ? layoutFor(STYLE_LAYOUTS[edit.style] ?? [edit.style], variants) : edit.size ? layoutFor(SIZE_LAYOUTS[edit.size].slice(0, SIZE_LAYOUTS[edit.size].includes(cue.variant) ? SIZE_LAYOUTS[edit.size].indexOf(cue.variant) : 9), variants) : undefined);
        const matched = variant && (!edit.style || edit.variant || lower(variant).includes(lower(edit.style).replace('-', '').slice(0, 3)));
        if (!matched && near && near !== cue.variant) {
          next.variant = near; said.push(`${near} layout`);
          if (/^(noir|retro|minimal|cinematic)$/.test(edit.style) && !lower(ctx.look).includes(edit.style)) notes.push(`Its colours follow the episode’s look; ask for a ${edit.style} look to change those too.`);
        } else if (!matched && near && edit.style) notes.push(`The ${label} already uses the ${near} layout, the closest to ${edit.style}.`);
        else if (matched && (variant !== cue.variant || full)) { next.variant = variant; said.push(`${variant} style`); }
        else if (edit.style && !matched) notes.push(`This ${label} has no ${edit.style} style, so its look was left alone.`);
        if (edit.title) { const t = fitText(edit.title, 48); if (t) { next.title = t; said.push(`now reads “${t}”`); } else notes.push('That wording is too long for one line (48 characters).'); }
        if (edit.detail !== undefined) { next.detail = fitText(edit.detail, 80); said.push('changed the second line'); }
        if (edit.hold || (edit.size === 'bigger' && !said.length)) {
          const factor = edit.hold === 'shorter' ? 0.65 : 1.5;
          const wall = Math.min(total, ...cues.filter(c => c !== cue && c.start >= cue.start + cue.duration - 0.01 && (cat[c.type]?.lane === cat[next.type]?.lane || cat[next.type]?.lane === 'full' || cat[c.type]?.lane === 'full')).map(c => c.start - 0.1));
          const held = clamp(cue.duration * factor, cat[next.type]?.minDuration ?? 1, Math.max(cue.duration, wall - cue.start));
          if (Math.abs(held - cue.duration) > 0.05) { next.duration = held; said.push(`held ${edit.hold === 'shorter' ? 'for less' : 'for longer'}`); }
          if (edit.size === 'bigger') notes.push(`This ${label} has no larger size here, so it stays on screen longer instead.`);
        }
        const done = said.length ? keep(next) : null;
        if (done) { cues[cues.indexOf(cue)] = done; changed.push(`${capFirst(label)}: ${said.join(', ')}`); }
      }
      continue;
    }
    // add
    const type = cat[edit.cueType] ? edit.cueType : cat[SUBSTITUTE[edit.cueType]] ? SUBSTITUTE[edit.cueType] : null;
    if (!type) { notes.push(`The ${label} graphic is not available.`); continue; }
    const opening = ['title-card', 'bumper'].includes(type);
    const span = scope.length && edit.sceneId ? scope[0] : type === 'credits' ? spans.at(-1) : spans[0];
    if (!span) { notes.push(`There is no scene to put the ${label} in.`); continue; }
    const written = edit.title || edit.items ? {} : wordFor(edit.cueType, span, { ...ctx, spans, catalog });
    if (!written) { notes.push(`The ${label} needs its wording or numbers from you: the script does not contain any.`); continue; }
    const { row, else: _alt, need: _need, exact, type: _t, start: _s, ...copy } = written;
    if (type === 'ticker' && edit.cueType === 'breaking' && !edit.title) { copy.detail = copy.title; copy.title = 'BREAKING NEWS'; }
    const own = Object.fromEntries(['kicker', 'variant', 'icon', 'items', 'percent', 'celsius', 'scoreA', 'scoreB', 'detail'].filter(k => edit[k] !== undefined).map(k => [k, edit[k]]));
    if (edit.title) { const t = fitText(edit.title, type === 'scoreboard' ? 12 : 48) || (type === 'ticker' ? 'BREAKING NEWS' : ''); if (!t) { notes.push('That wording is too long for one line (48 characters).'); continue; } copy.title = t; if (type === 'ticker' && t === 'BREAKING NEWS') copy.detail = str(edit.title).slice(0, 240); }
    if (NEEDS_ITEMS.has(type) && !own.items && !copy.items) {
      const items = itemsFrom(type, str(edit.title));
      if (!items) { notes.push(`The ${label} needs its ${type === 'stat' ? 'number' : 'entries'}, for example ${type === 'stat' ? '“340 people”' : '“tea, coffee, cake”'}.`); continue; }
      Object.assign(copy, items);
    }
    if (edit.cueType === 'breaking' && type === 'breaking') copy.kicker ??= 'Breaking news';
    // Unless a time was given, look for a gap long enough before pushing anything aside.
    const lane = cat[type].lane, least = Math.max(cat[type].minDuration, 2.4);
    const gapAt = from => {
      const near = cues.filter(c => cat[c.type]?.lane === lane || lane === 'full' || cat[c.type]?.lane === 'full' || ['bumper', 'title-card'].includes(c.type)).sort((a, b) => a.start - b.start);
      for (const c of near) { if (c.start + c.duration <= from) continue; if (c.start - from >= least + 0.15) break; from = round(c.start + c.duration + 0.15); }
      return from + least <= span.end ? from : null;
    };
    const wish = row ? span.start + row.start + 0.2 : span.start + 0.2;
    const at = num(edit.at) !== null ? span.start + edit.at : num(edit.start) !== null ? edit.start : type === 'credits' ? Math.max(span.start, total - 3) : opening ? span.start : gapAt(wish) ?? wish;
    const following = Math.min(Infinity, ...cues.filter(c => cat[c.type]?.lane === lane && c.start >= at + least).map(c => c.start - 0.15 - at));
    const seconds = Math.min(num(edit.duration) ?? copy.duration ?? Math.min(CONTENT_SECONDS[type] ?? 4, following), span.end - at);
    const cue = keep({ ...copy, ...own, variant: own.variant ?? pickVariant(type, { ...ctx, wanted: edit.style, catalog }), type, start: at, duration: Math.max(0.5, seconds) });
    if (!cue) { notes.push(`The ${label} could not be made from that wording.`); continue; }
    // The user asked for this one, so planned graphics give way to it.
    cues = cues.filter(c => !(c.type === type && Math.abs(c.start - cue.start) < 0.5 && c.title === cue.title));
    cues = cues.flatMap(c => {
      const clash = c.start < cue.start + cue.duration + 0.1 && cue.start < c.start + c.duration + 0.1 && (cat[c.type]?.lane === lane || lane === 'full' || cat[c.type]?.lane === 'full');
      if (!clash) return [c];
      const min = cat[c.type]?.minDuration ?? 1, tail = cue.start + cue.duration + 0.15;
      if (cue.start - 0.15 - c.start >= min) return [{ ...c, duration: round(cue.start - 0.15 - c.start) }];
      if (['credits', 'title-card', 'bumper'].includes(c.type) && c.start + c.duration - tail >= 0.8) return [{ ...c, start: round(tail), duration: round(c.start + c.duration - tail) }];
      if (['title-card', 'bumper', 'credits'].includes(c.type)) { const end = c.start + c.duration; if (c.start <= cue.start) { cue.start = round(end + 0.15); cue.duration = round(Math.max(0.8, Math.min(cue.duration, span.end - cue.start))); return [c]; } cue.duration = round(Math.max(0.8, c.start - 0.15 - cue.start)); return [c]; }
      const later = c.start + c.duration + (tail - c.start);
      const host = spans.find(s => c.start >= s.start - 0.01 && c.start < s.end);
      if (host && later <= host.end && !['countdown', 'scoreboard'].includes(c.type)) return [{ ...c, start: round(tail) }];
      return [];
    });
    cues.push(cue);
    if (type !== edit.cueType) notes.push(`This version has no ${label}, so it uses the ${spokenName(type)}.`);
    changed.push(`Added ${label === 'credits' ? '' : /^[aeiou]/.test(label) ? 'an ' : 'a '}${label} “${type === 'ticker' ? cue.detail || cue.title : cue.title}”${edit.sceneId ? ` in ${edit.sceneId}` : ''}`);
  }
  cues.sort((a, b) => a.start - b.start || a.duration - b.duration);
  return { cues: resolveOverlaps(cues, cat, arr(input).length !== cues.length || changed.length > 0), notes, changed };
}

// Last guard: one cue per lane, and nothing on screen too briefly to read.
function resolveOverlaps(cues, cat, edited) {
  if (!edited) return cues;
  const out = [], keepAlways = new Set(['title-card', 'bumper', 'credits']);
  for (const cue of cues) {
    const prior = out.filter(c => cat[c.type]?.lane === cat[cue.type]?.lane && c.start + c.duration > cue.start + 0.01).at(-1);
    if (prior) prior.duration = round(cue.start - 0.05 - prior.start);
    if (prior && prior.duration < (keepAlways.has(prior.type) ? 0.5 : Math.min(1.2, cat[prior.type]?.minDuration ?? 1.2))) out.splice(out.indexOf(prior), 1);
    out.push(cue);
  }
  return out;
}
