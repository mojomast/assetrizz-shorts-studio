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
  [/\b(traffic cone|\bcone\b)\b/i, { kind: 'vector', art: 'traffic-cone' }],
  [/\b(brass ticket|\bticket\b|stub)\b/i, { kind: 'vector', art: 'brass-ticket' }],
  [/\b(swinging cage|\bcage\b)\b/i, { kind: 'vector', art: 'swinging-cage' }],
  [/\b(sonar(?: screen)?|scope)\b/i, { kind: 'vector', art: 'sonar-screen' }],
  [/\b(pressure gauge|\bgauge\b)\b/i, { kind: 'vector', art: 'pressure-gauge' }],
  [/\b((?:antique\s+)?(?:brass\s+)?(?:submarine\s+)?periscope)\b/i, { kind: 'vector', art: 'periscope' }],
  [/\b(telescope)\b/i, { kind: 'vector', art: 'telescope' }],
  [/\b(coffee machine|espresso machine)\b/i, { kind: 'vector', art: 'coffee-machine' }],
  [/\b(wedding cake|\bcake\b)\b/i, { kind: 'cake' }],
  [/\b(podium|lectern|\bdesk\b)\b/i, { kind: 'podium' }],
]);

export function isLiteralBox(text) {
  const s = String(text ?? '');
  return LITERAL_BOX.test(s) && !NOT_A_BOX.test(s);
}

export function routeHeroPropThroughDirector(text, resolution = null) {
  if (resolution && (resolution.source === 'human_pinned' || resolution.source === 'assetrizz' || resolution.priority === 'human_pinned' || resolution.priority === 'assetrizz')) {
    return {
      source: resolution.source || resolution.priority,
      resolution,
      fallbackReason: null,
    };
  }
  const hero = resolveHeroProp(text);
  return {
    source: resolution?.source || 'procedural_svg',
    hero,
    resolution,
    fallbackReason: resolution?.fallbackReason || resolution?.reason || 'No suitable AssetRizz artwork; using disclosed procedural fallback.',
  };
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
  if (/cone/.test(s)) return 'traffic-cone';
  if (/ticket|stub/.test(s)) return 'brass-ticket';
  if (/cage/.test(s)) return 'swinging-cage';
  if (/periscope/.test(s)) return 'periscope';
  if (/telescope/.test(s)) return 'telescope';
  if (/sonar|\bscope\b/.test(s)) return 'sonar-screen';
  if (/gauge/.test(s)) return 'pressure-gauge';
  if (/coffee|espresso/.test(s)) return 'coffee-machine';
  if (/cake/.test(s)) return 'cake';
  if (/podium|lectern|desk/.test(s)) return 'podium';
  return 'generic-hero';
}

export function isGenericHeroArt(art) {
  const items = Array.isArray(art?.items) ? art.items : [];
  if (!items.length) return true;
  const cream = items.some(item => item?.fill === '#efe4cc' || item?.fill === '#fff3cc');
  const stamp = items.some(item => item?.kind === 'text' && /^(PROP|ORIGINAL ART|[A-Z ]{3,12})$/.test(String(item.text || '')));
  return cream && stamp;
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
