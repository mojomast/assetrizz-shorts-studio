// Hero-prop routing: unmatched story objects become catalog kinds or
// procedural SVG art. Plain shipping crates are reserved for actual boxes.
import { propKinds } from './scenery-vocabulary.mjs';

const LITERAL_BOX = /\b(delivery box|cardboard box|storage box|archive box|toolbox|ammo box|crate|parcel|package|\bbox\b)\b/i;
const NOT_A_BOX = /\b(casebook|shoebox|shoe box|lunchbox)\b/i;

export const HERO_PROP_RULES = Object.freeze([
  [/\b((?:great\s+)?brass\s+clock(?:\s+pedestal)?|station clock|platform clock|railway clock|clock pedestal|\bclock\b)/i, { kind: 'clock', art: 'station-clock' }],
  [/\b(pocket watch|\bwatch\b)/i, { kind: 'vector', art: 'pocket-watch' }],
  [/\b(brass winding key|winding key|\bkey\b)/i, { kind: 'vector', art: 'winding-key' }],
  [/\b(leather casebook|casebook|bound book|\bbook\b|journal|diary|tome)\b/i, { kind: 'book', art: 'bound-book' }],
  [/\b(detective notebook|clue notebook|case notes|\bnotebook\b)\b/i, { kind: 'notebook', art: 'detective-notebook' }],
  [/\b(document|manuscript|letter|paperwork|file folder)\b/i, { kind: 'clipboard' }],
  [/\b(historical map|town map|documentary map|\bmap\b|atlas)\b/i, { kind: 'map', art: 'historical-map' }],
  [/\b(brass shift whistle|shift whistle|\bwhistle\b)\b/i, { kind: 'vector', art: 'shift-whistle' }],
  [/\b(copper toast spoon|toast spoon|\bspoon\b|fork|utensil)\b/i, { kind: 'vector', art: 'toast-spoon' }],
  [/\b(flour-dusted dish towel|dish towel|\btowel\b|dishcloth)\b/i, { kind: 'vector', art: 'dish-towel' }],
  [/\b(commercial dishwasher|broken dishwasher|\bdishwasher\b)\b/i, { kind: 'dishwasher', art: 'broken-dishwasher' }],
  [/\b(worn shoebox|shoebox|shoe box)\b/i, { kind: 'vector', art: 'worn-shoebox' }],
  [/\b(foundation stone|\bstone\b|cornerstone)\b/i, { kind: 'vector', art: 'foundation-stone' }],
  [/\b(kitchenware|serving plate|dinner plate|\bplate\b)\b/i, { kind: 'plate' }],
  [/\b(refrigerator|\bfridge\b|appliance)\b/i, { kind: 'fridge' }],
  [/\b(container|tin|canister)\b/i, { kind: 'vector', art: 'storage-tin' }],
]);

export function isLiteralBox(text) {
  const s = String(text ?? '');
  return LITERAL_BOX.test(s) && !NOT_A_BOX.test(s);
}

export function resolveHeroProp(text) {
  const s = String(text ?? '').trim();
  if (!s) return { kind: 'vector', art: 'generic-hero' };
  for (const [pattern, spec] of HERO_PROP_RULES) {
    if (pattern.test(s)) return { ...spec };
  }
  if (isLiteralBox(s)) return { kind: 'box' };
  return { kind: 'vector', art: artKindFromText(s) };
}

export function artKindFromText(text) {
  const s = String(text ?? '').toLowerCase();
  if (/clock/.test(s)) return 'station-clock';
  if (/watch/.test(s)) return 'pocket-watch';
  if (/\bkey\b/.test(s)) return 'winding-key';
  if (/book|casebook|journal/.test(s)) return 'bound-book';
  if (/map|atlas/.test(s)) return 'historical-map';
  if (/whistle/.test(s)) return 'shift-whistle';
  if (/spoon|utensil/.test(s)) return 'toast-spoon';
  if (/towel/.test(s)) return 'dish-towel';
  if (/dishwasher/.test(s)) return 'broken-dishwasher';
  if (/shoebox|shoe box/.test(s)) return 'worn-shoebox';
  if (/stone/.test(s)) return 'foundation-stone';
  return 'generic-hero';
}

export function catalogKindForHero(text, fallback = 'vector') {
  const spec = resolveHeroProp(text);
  if (spec.kind === 'vector') return 'vector';
  if (propKinds.includes(spec.kind)) return spec.kind;
  return fallback;
}

export function upgradeHeroProp(prop = {}) {
  const text = [prop.kind, prop.label, prop.name, prop.description, prop.prompt].filter(Boolean).join(' ');
  if (prop.kind && prop.kind !== 'box' && prop.kind !== 'vector' && propKinds.includes(prop.kind)) return prop;
  const spec = resolveHeroProp(text || prop.kind || '');
  if (spec.kind === 'box' && (prop.kind === 'box' || isLiteralBox(text))) return prop;
  const next = { ...prop, kind: spec.kind };
  if (spec.kind === 'vector') next.artKind = spec.art;
  if (spec.art && spec.kind !== 'vector') next.artKind = spec.art;
  return next;
}
