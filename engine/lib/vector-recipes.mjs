// Procedural original vector artwork recipes for Asset Forge.
// Every recipe is a deterministic pure function of its parameters (main
// colour, palette overrides, enabled parts, variant and label). Recipes return
// raw vector documents that are normalized by lib/vector-art.mjs before use.

const COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const LABEL_MAX = 40;

function recipeFail(message) {
  throw new Error(`Vector art: ${message}`);
}
function hexColor(value, label = 'color') {
  if (typeof value !== 'string' || !COLOR_RE.test(value.trim())) recipeFail(`${label} must be #rgb, #rrggbb or #rrggbbaa`);
  let digits = value.trim().toLowerCase().slice(1);
  if (digits.length === 3) digits = digits.split('').map(c => c + c).join('');
  return `#${digits}`;
}
function recipeLabel(value, fallback) {
  if (value === undefined) return fallback ?? '';
  if (typeof value !== 'string') recipeFail('label must be text');
  if (/[\u0000-\u001f\u007f]/.test(value)) recipeFail('label contains control characters');
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length > LABEL_MAX) recipeFail(`label must be 1–${LABEL_MAX} characters`);
  return trimmed;
}
export function recipeDefaults(recipe, lighting = 'day') {
  return {...recipe.colors, ...(recipe.lighting?.[lighting] ?? {})};
}
export function resolveRecipeParams(recipe, input = {}, {hintColor, lighting = 'day'} = {}) {
  const base = recipeDefaults(recipe, lighting);
  const rawPalette = input.palette ?? {};
  if (rawPalette === null || typeof rawPalette !== 'object' || Array.isArray(rawPalette)) recipeFail('palette must be an object');
  const keys = Object.keys(rawPalette);
  if (keys.length > 16) recipeFail('palette supports up to 16 colour roles');
  const palette = {};
  for (const key of keys.sort()) {
    if (!Object.hasOwn(recipe.colors, key)) recipeFail(`palette role "${key}" is not defined for ${recipe.preset}`);
    palette[key] = hexColor(rawPalette[key], `palette.${key}`);
  }
  let color;
  if (input.color !== undefined) {
    color = hexColor(input.color);
    if (palette[recipe.main] !== undefined && palette[recipe.main] !== color) {
      recipeFail(`palette.${recipe.main} conflicts with color`);
    }
  } else if (palette[recipe.main] !== undefined) {
    color = palette[recipe.main];
  } else if (hintColor !== undefined) {
    color = hexColor(hintColor);
  } else color = base[recipe.main];
  if (Object.hasOwn(palette, recipe.main)) delete palette[recipe.main];
  let parts;
  if (input.parts === undefined) parts = [...recipe.parts];
  else {
    if (!Array.isArray(input.parts) || input.parts.length < 1 || input.parts.length > recipe.parts.length) {
      recipeFail(`parts must list 1–${recipe.parts.length} parts of ${recipe.preset}`);
    }
    const requested = new Set();
    for (const part of input.parts) {
      if (typeof part !== 'string' || !recipe.parts.includes(part)) {
        recipeFail(`unknown part ${JSON.stringify(part)} for ${recipe.preset}; allowed: ${recipe.parts.join(', ')}`);
      }
      requested.add(part);
    }
    parts = recipe.parts.filter(part => requested.has(part));
  }
  let variant = recipe.variants?.[0];
  if (input.variant !== undefined) {
    if (typeof input.variant !== 'string' || !(recipe.variants ?? []).includes(input.variant)) {
      recipeFail(`variant for ${recipe.preset} must be one of ${(recipe.variants ?? []).join(', ')}`);
    }
    variant = input.variant;
  }
  const label = recipeLabel(input.label, recipe.defaultLabel);
  return {
    color, palette: Object.keys(palette).length ? palette : undefined, parts, variant, label
  };
}
export function buildRecipeArt(recipe, params, lighting = 'day') {
  const palette = {...recipeDefaults(recipe, lighting), ...(params.palette ?? {})};
  palette[recipe.main] = params.color;
  const active = new Set(params.parts ?? recipe.parts);
  return recipe.build({
    p: palette, on: name => active.has(name), parts: params.parts ?? [...recipe.parts],
    label: params.label ?? recipe.defaultLabel ?? '', variant: params.variant ?? recipe.variants?.[0] ?? 'default',
    lighting, size: recipe.size
  });
}

// Small DSL helpers keep the recipe functions compact and readable.
const R = (x, y, w, h, fill, rx, stroke, sw, extra = {}) => ({
  kind: rx ? 'roundRect' : 'rect', x, y, w, h, ...(rx ? {rx, ry: rx} : {}),
  ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {}), ...extra
});
const C = (cx, cy, r, fill, stroke, sw) => ({kind: 'circle', cx, cy, r, ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {})});
const E = (cx, cy, rx, ry, fill, stroke, sw, extra = {}) => ({kind: 'ellipse', cx, cy, rx, ry, ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {}), ...extra});
const P = (d, stroke, sw, fill, extra = {}) => ({kind: 'path', d, ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {}), ...extra});
const PL = (points, stroke, sw, fill, extra = {}) => ({kind: 'polyline', points, ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {}), ...extra});
const PG = (points, fill, stroke, sw, extra = {}) => ({kind: 'polygon', points, ...(fill ? {fill} : {}), ...(stroke ? {stroke, strokeWidth: sw ?? 4} : {}), ...extra});
const T = (text, x, y, size, fill, align = 'center', maxWidth, extra = {}) => ({
  kind: 'text', text, x, y, size, fill, ...(align !== 'left' ? {align} : {}), ...(maxWidth ? {maxWidth} : {}), ...extra
});
const G = (x, y, items, extra = {}) => ({kind: 'group', items, ...(x || y ? {transform: {x, y}} : {}), ...extra});

// ---------------------------------------------------------------------------
// Composite vectors, steam wisps and sparks reused across recipes
// ---------------------------------------------------------------------------
function steamWisp(x, y, height, phase, p, width = 8) {
  const dx = Math.round(width * 2.2 * 10) / 10;
  const d = `M ${x} ${y} Q ${x + dx} ${Math.round((y - height * 0.28) * 10) / 10} ${x} ${Math.round((y - height * 0.55) * 10) / 10} ` +
    `Q ${x - dx} ${Math.round((y - height * 0.82) * 10) / 10} ${x} ${Math.round(y - height)}`;
  return P(d, p.steam ?? '#ffffff', width, null, {opacity: 0.78, anim: {type: 'steam', speed: 0.5, amplitude: 42, phase}});
}
function sparkle(x, y, r, fill, phase = 0) {
  return PG([[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28],
    [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]], fill, null, 0,
  {opacity: 0.92, anim: {type: 'pulse', speed: 0.45, amplitude: 12, phase}});
}

// ---------------------------------------------------------------------------
// 1. Commercial hood-type dishwasher with a pulled-out plate rack and steam
// ---------------------------------------------------------------------------
function buildDishwasher({p, on, label}) {
  const items = [];
  if (on('steam')) items.push(steamWisp(150, 46, 42, 0, p), steamWisp(196, 44, 48, 0.34, p), steamWisp(246, 46, 40, 0.67, p));
  if (on('legs')) {
    items.push(R(74, 306, 34, 26, p.steel, 6, p.ink, 5), R(272, 306, 34, 26, p.steel, 6, p.ink, 5));
    items.push(R(64, 328, 54, 10, p.ink, 4), R(262, 328, 54, 10, p.ink, 4));
  }
  if (on('body')) {
    items.push(R(58, 100, 264, 214, p.body, 14, p.ink, 6));
    items.push(R(72, 284, 236, 18, p.steel, 6, p.ink, 4));
  }
  if (on('hood')) {
    items.push(R(44, 34, 292, 80, p.hood, 16, p.ink, 6));
    items.push(R(128, 42, 124, 10, p.steel, 5, p.ink, 3));
    for (let i = 0; i < 5; i++) items.push(R(66 + i * 22, 60, 12, 34, p.dark, 5));
    items.push(R(196, 60, 118, 34, p.steel, 8, p.ink, 3));
  }
  if (on('controls')) {
    items.push(R(76, 120, 228, 42, p.dark, 9, p.ink, 4));
    items.push(R(90, 128, 84, 26, p.ink, 5));
    items.push(T('WASH 82°', 132, 146, 13, p.green, 'center', 74));
    items.push(C(202, 141, 11, p.green, p.ink, 3), C(232, 141, 11, p.accent, p.ink, 3), C(262, 141, 11, p.red, p.ink, 3));
  }
  if (on('porthole')) {
    items.push(C(208, 220, 58, p.steel, p.ink, 6));
    items.push(C(208, 220, 48, p.glass, p.ink, 4));
    items.push(C(208, 220, 36, p.glassHi, p.ink, 3));
    items.push(E(196, 208, 14, 9, '#ffffff', null, 0, {opacity: 0.55, anim: {type: 'shine', speed: 0.5, amplitude: 6, phase: 0.2}}));
    items.push(P('M 176 248 Q 208 262 240 248', null, 0, null, {stroke: p.dark, strokeWidth: 4}));
  }
  if (on('rack')) {
    items.push(R(6, 258, 140, 72, p.dark, 10, p.ink, 5));
    items.push(R(14, 286, 124, 12, p.steel, 4, p.ink, 3));
    items.push(R(14, 306, 124, 12, p.steel, 4, p.ink, 3));
    for (let i = 0; i < 5; i++) {
      items.push(E(24 + i * 25, 258, 9, 30, p.plate, p.ink, 3));
      items.push(E(24 + i * 25, 256, 4, 18, p.glassHi, null, 0, {opacity: 0.55}));
    }
    items.push(R(10, 288, 132, 9, p.steel, 4));
  }
  if (on('suds')) {
    items.push(C(34, 246, 11, p.suds, p.ink, 3), C(58, 238, 8, p.suds, p.ink, 3), C(18, 234, 7, p.suds, p.ink, 3));
    items.push(C(320, 326, 9, p.suds, p.ink, 3), C(338, 316, 6, p.suds, p.ink, 2));
  }
  if (on('label') && label) {
    items.push(R(190, 122, 104, 26, p.labelPlate, 5, p.ink, 3));
    items.push(T(label, 242, 140, 12, p.labelInk, 'center', 94));
  }
  return {width: 380, height: 340, items};
}

// ---------------------------------------------------------------------------
// 2. Broken refrigerator: dented doors, crack, hazard tape, OUT OF ORDER note
// ---------------------------------------------------------------------------
function buildBrokenFridge({p, on, label, variant}) {
  const items = [];
  if (on('puddle')) {
    items.push(E(176, 388, 86, 10, p.puddle, null, 0, {opacity: 0.8}));
    items.push(E(196, 384, 40, 5, '#ffffff', null, 0, {opacity: 0.35}));
  }
  const dent = variant === 'dented';
  items.push(G(6, 0, [
    R(56, 36, 196, 350, p.body, 16, p.ink, 6),
    ...(on('doors') ? [
      R(68, 48, 172, 138, p.door, 10, p.ink, 4),
      R(68, 198, 172, 176, p.lower, 10, p.ink, 4)
    ] : []),
    ...(on('crack') ? [
      PL([[98, 62], [124, 90], [110, 108], [146, 132], [134, 154], [166, 176]], p.crack, 5),
      PL([[124, 90], [146, 80], [158, 64]], p.crack, 3),
      PL([[134, 154], [112, 172]], p.crack, 3),
      PG([[116, 108], [138, 120], [128, 144], [108, 136]], p.crack, null, 0, {opacity: 0.18})
    ] : []),
    ...(on('handle') ? [
      R(220, 78, 10, 66, p.handle, 5, p.ink, 3),
      R(220, 232, 10, 86, p.handle, 5, p.ink, 3)
    ] : []),
    ...(dent ? [E(196, 260, 26, 20, p.lower, p.ink, 3), P('M 178 254 Q 196 272 214 254', null, 0, null, {stroke: p.crack, strokeWidth: 4})] : []),
    ...(on('magnets') ? [
      C(92, 84, 11, p.magnet, p.ink, 3),
      R(114, 68, 20, 20, p.tape, 4, p.ink, 3),
      PG([[86, 122], [100, 136], [86, 150], [72, 136]], p.accent, p.ink, 3)
    ] : []),
    ...(on('note') && label ? [
      R(96, 242, 116, 56, p.note, 8, p.ink, 4),
      R(134, 234, 40, 12, p.tape, 4, p.ink, 3),
      T(label, 154, 276, 15, p.noteInk, 'center', 104)
    ] : []),
    ...(on('tape') ? [
      G(148, 128, [R(-62, -10, 124, 20, p.tape, 3, p.ink, 3), R(-42, -10, 12, 20, p.ink), R(-8, -10, 12, 20, p.ink), R(26, -10, 12, 20, p.ink)], {transform: {x: 148, y: 128, rotate: 28}})
    ] : []),
    ...(on('cord') ? [
      P('M 252 334 C 282 336 288 364 270 386', p.ink, 6),
      R(262, 380, 20, 12, p.handle, 4, p.ink, 3)
    ] : [])
  ], dent ? {transform: {x: 6, y: 0, rotate: 2}} : {}));
  return {width: 300, height: 400, items};
}

// ---------------------------------------------------------------------------
// 3. Wedding cake: four tiers, piping, rose cascade, heart topper, plaque
// ---------------------------------------------------------------------------
function buildWeddingCake({p, on, label}) {
  const items = [];
  if (on('stand')) {
    items.push(E(160, 396, 132, 14, p.stand, p.ink, 4));
    items.push(R(140, 360, 40, 32, p.gold, 8, p.ink, 4));
    items.push(E(160, 358, 116, 14, p.standTop, p.ink, 4));
  }
  if (on('tiers')) {
    const tiers = [[50, 270, 220, 88, 0], [74, 200, 172, 74, 1], [98, 144, 124, 60, 2], [120, 96, 80, 52, 3]];
    for (const [x, y, w, h, i] of tiers) {
      items.push(R(x, y, w, h, i % 2 ? p.icingAlt : p.icing, 12, p.ink, 4));
      items.push(R(x + 8, y + h - 14, w - 16, 8, p.icingShade, 4, null, 0, {opacity: 0.7}));
    }
  }
  if (on('piping')) {
    const rows = [[276, 50, 220, 9], [206, 74, 172, 8], [150, 98, 124, 7], [102, 120, 80, 6]];
    for (const [y, x, w, step] of rows) {
      const count = Math.max(3, Math.round(w / (step * 3.2)));
      for (let i = 0; i < count; i++) {
        const cx = x + (w * (i + 0.5)) / count;
        items.push(E(cx, y, step * 0.8, step * 0.55, p.ribbon, null, 0, {opacity: 0.9}));
      }
      items.push(R(x + 6, y + 8, w - 12, 4, p.gold, 2, null, 0, {opacity: 0.8}));
    }
  }
  if (on('flowers')) {
    const roses = [[92, 218, 15], [122, 252, 13], [88, 286, 16], [130, 312, 12], [102, 338, 10]];
    for (const [x, y, r] of roses) {
      items.push(E(x + 18, y - 10, r * 1.1, r * 0.55, p.leaf, p.ink, 2.5));
      items.push(E(x - 16, y + 6, r * 0.9, r * 0.5, p.leaf, p.ink, 2.5));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        items.push(C(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, i % 2 ? p.rose : p.roseLight, p.ink, 2.5));
      }
      items.push(C(x, y, r * 0.34, p.gold, p.ink, 2.5));
    }
  }
  if (on('topper')) {
    items.push(G(160, 72, [
      P('M 0 16 C -28 -4 -20 -32 0 -15 C 20 -32 28 -4 0 16 Z', p.ink, 4, p.ribbon),
      C(-14, 14, 11, null, p.gold, 4), C(14, 14, 11, null, p.gold, 4)
    ]));
  }
  if (on('plaque') && label) {
    items.push(R(94, 296, 132, 38, p.plaque, 9, p.ink, 4));
    items.push(T(label, 160, 321, 16, p.plaqueInk, 'center', 118));
  }
  if (on('sparkles')) {
    items.push(sparkle(72, 120, 11, p.spark, 0), sparkle(248, 148, 10, p.spark, 0.3), sparkle(232, 64, 8, p.spark, 0.6), sparkle(66, 238, 9, p.spark, 0.45));
  }
  return {width: 320, height: 420, items};
}

// ---------------------------------------------------------------------------
// 4. Rolling office chair: five-star chrome base, casters, gas lift, cushions
// ---------------------------------------------------------------------------
function buildOfficeChair({p, on, label, variant}) {
  const items = [];
  const task = variant === 'task';
  if (on('wheels')) {
    const wheels = [[52, 372], [104, 390], [150, 394], [196, 390], [248, 372]];
    for (const [x, y] of wheels) items.push(C(x, y, 12, p.wheel, p.ink, 4));
  }
  if (on('base')) {
    const legs = [[52, 360], [104, 376], [196, 376], [248, 360]];
    for (const [x, y] of legs) {
      items.push(P(`M 150 342 L ${x} ${y}`, p.ink, 15, null));
      items.push(P(`M 150 342 L ${x} ${y}`, p.chrome, 8, null));
    }
  }
  if (on('gaslift')) {
    items.push(R(138, 270, 24, 80, p.chrome, 8, p.ink, 4));
    items.push(R(146, 280, 8, 58, p.chromeHi, 4, null, 0, {opacity: 0.65}));
    items.push(R(126, 338, 48, 14, p.frame, 6, p.ink, 4));
  }
  if (on('seat')) {
    items.push(R(76, 232, 148, 42, p.fabric, 18, p.ink, 5));
    items.push(R(92, 239, 116, 10, p.fabricHi, 5, null, 0, {opacity: 0.55}));
    items.push(P('M 88 262 H 212', null, 0, null, {stroke: p.fabricShade, strokeWidth: 3}));
  }
  if (on('back')) {
    const top = task ? 112 : 82;
    items.push(R(88, top, 124, 150, p.fabric, 24, p.ink, 5));
    items.push(R(102, top + 14, 96, 104, p.fabricShade, 16, p.ink, 3));
    if (task) for (let i = 0; i < 5; i++) items.push(R(110, top + 26 + i * 17, 80, 5, p.fabricHi, 2, null, 0, {opacity: 0.65}));
    else items.push(R(112, top + 28, 16, 68, p.fabricHi, 8, null, 0, {opacity: 0.4}));
    if (on('lumbar')) items.push(R(104, 180, 92, 22, p.fabricHi, 8, p.ink, 3));
  }
  if (on('armrests')) {
    for (const side of [-1, 1]) {
      const x = 150 + side * 94;
      items.push(R(x - 9, 192, 18, 54, p.frame, 7, p.ink, 4));
      items.push(R(x - 30, 182, 60, 18, p.frame, 8, p.ink, 4));
      items.push(R(x - 24, 186, 48, 5, p.chrome, 2, null, 0, {opacity: 0.5}));
    }
  }
  if (on('label') && label) {
    items.push(R(112, 204, 76, 20, p.plaque, 5, p.ink, 3));
    items.push(T(label, 150, 218, 11, p.plaqueInk, 'center', 68));
  }
  return {width: 300, height: 400, items};
}

// ---------------------------------------------------------------------------
// 5. Cash register: wooden drawer, brass crown, keypad, green display, crank
// ---------------------------------------------------------------------------
function buildCashRegister({p, on, label}) {
  const items = [];
  if (on('receipt')) {
    items.push(PG([[36, 136], [74, 136], [74, 242], [36, 232]], p.paper, p.ink, 4));
    for (let i = 0; i < 5; i++) items.push(R(44, 152 + i * 14, 22 - (i % 2) * 6, 4, p.paperInk, 2, null, 0, {opacity: 0.6}));
    items.push(R(44, 224, 22, 5, p.tomato, 2));
  }
  if (on('drawer')) {
    items.push(R(42, 258, 236, 56, p.body, 9, p.ink, 5));
    items.push(R(54, 268, 212, 36, p.bodyHi, 6, p.ink, 3));
    items.push(R(190, 280, 62, 12, p.brass, 6, p.ink, 3));
    items.push(R(70, 276, 46, 20, p.brass, 4, p.ink, 2.5));
    items.push(T('SALE', 93, 290, 10, p.ink, 'center', 40));
  }
  if (on('body')) {
    items.push(PG([[56, 260], [264, 260], [234, 154], [86, 154]], p.body, p.ink, 5));
    items.push(R(84, 86, 152, 76, p.bodyHi, 22, p.ink, 5));
    items.push(E(160, 122, 48, 24, p.brass, p.ink, 4));
    items.push(C(160, 122, 11, p.brassHi, p.ink, 3));
    items.push(T('REG', 160, 102, 12, p.ink, 'center', 60));
  }
  if (on('display')) {
    items.push(R(94, 170, 132, 36, p.screen, 8, p.ink, 4));
    items.push(T(label || '$0.00', 160, 194, 19, p.screenInk, 'center', 116));
  }
  if (on('keys')) {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 5; i++) {
        const x = 102 + i * 25 + row * 7, y = 222 + row * 20;
        const accent = row === 1 && i === 4;
        items.push(R(x, y, 18, 15, accent ? p.keyAccent : p.key, 5, p.ink, 3));
        items.push(R(x + 4, y + 4, 10, 3, p.keyInk, 1.5, null, 0, {opacity: 0.4}));
      }
    }
  }
  if (on('crank')) {
    items.push(C(262, 204, 15, p.brass, p.ink, 4));
    items.push(P('M 262 204 L 288 176', p.ink, 12, null));
    items.push(P('M 262 204 L 288 176', p.brass, 6, null));
    items.push(C(292, 168, 11, p.paperInk, p.ink, 4));
  }
  if (on('shine')) items.push(sparkle(212, 118, 9, p.spark, 0.2), sparkle(110, 236, 7, p.spark, 0.55));
  return {width: 320, height: 330, items};
}

// ---------------------------------------------------------------------------
// 6. Regional bank sign: hanging street sign or stone facade with columns
// ---------------------------------------------------------------------------
function bankEmblem(cx, cy, r, p) {
  const s = r / 30;
  return [
    C(cx, cy, r, p.trim, p.ink, 4),
    C(cx, cy, r * 0.78, p.trimLight, p.ink, 2.5),
    PG([[cx, cy - 20 * s], [cx + 21 * s, cy - 8 * s], [cx + 15 * s, cy - 8 * s], [cx + 15 * s, cy + 12 * s],
      [cx - 15 * s, cy + 12 * s], [cx - 15 * s, cy - 8 * s], [cx - 21 * s, cy - 8 * s]], p.panelDark, p.ink, 2),
    R(cx - 10 * s, cy - 5 * s, 5 * s, 14 * s, p.trimLight, 1, null, 0),
    R(cx - 2.5 * s, cy - 5 * s, 5 * s, 14 * s, p.trimLight, 1, null, 0),
    R(cx + 5 * s, cy - 5 * s, 5 * s, 14 * s, p.trimLight, 1, null, 0)
  ];
}
function lampGlow(x, y, r, p) {
  return C(x, y, r, {type: 'radial', cx: x, cy: y, r, stops: [{at: 0, color: p.glow}, {at: 1, color: p.glow + '00'}]}, null, 0);
}
function buildBankSign({p, on, label, variant}) {
  const items = [];
  const facade = variant === 'facade';
  if (!facade) {
    if (on('lamps')) items.push(lampGlow(52, 62, 46, p), lampGlow(388, 62, 46, p));
    if (on('posts')) {
      items.push(R(82, 160, 20, 132, p.post, 5, p.ink, 5), R(338, 160, 20, 132, p.post, 5, p.ink, 5));
      items.push(R(66, 284, 52, 12, p.post, 5, p.ink, 4), R(322, 284, 52, 12, p.post, 5, p.ink, 4));
      items.push(C(92, 152, 12, p.trim, p.ink, 4), C(348, 152, 12, p.trim, p.ink, 4));
    }
    items.push(R(34, 52, 372, 130, p.panel, 16, p.ink, 6));
    if (on('border')) items.push(R(46, 64, 348, 106, null, 11, p.trim, 5));
    if (on('emblem')) items.push(...bankEmblem(98, 120, 32, p));
    if (on('label')) {
      items.push(R(140, 88, 250, 66, p.panelDark, 10, p.trim, 3));
      items.push(T(label || 'REGIONAL BANK', 265, 131, 23, p.cream, 'center', 232));
    }
    if (on('lamps')) {
      items.push(R(42, 44, 20, 12, p.lamp, 4, p.ink, 3), R(378, 44, 20, 12, p.lamp, 4, p.ink, 3));
      items.push(C(52, 46, 7, p.glow, p.ink, 2), C(388, 46, 7, p.glow, p.ink, 2));
    }
  } else {
    if (on('steps')) {
      items.push(R(20, 274, 400, 12, p.stone, 5, p.ink, 4), R(6, 286, 428, 14, p.stoneDark, 5, p.ink, 4));
    }
    if (on('brick')) {
      items.push(R(12, 46, 416, 234, p.brick, 10, p.ink, 6));
      for (let i = 0; i < 5; i++) items.push(R(20, 196 + i * 16, 400, 4, p.brickDark, 2, null, 0, {opacity: 0.45}));
      items.push(R(2, 36, 436, 22, p.trim, 8, p.ink, 5));
    }
    if (on('lamps')) items.push(lampGlow(70, 72, 36, p), lampGlow(370, 72, 36, p));
    items.push(R(40, 62, 360, 108, p.panel, 14, p.ink, 6));
    if (on('border')) items.push(R(52, 74, 336, 84, null, 10, p.trim, 5));
    if (on('emblem')) items.push(...bankEmblem(98, 116, 30, p));
    if (on('label')) {
      items.push(R(142, 84, 242, 64, p.panelDark, 10, p.trim, 3));
      items.push(T(label || 'REGIONAL BANK', 263, 126, 22, p.cream, 'center', 226));
    }
    if (on('columns')) {
      for (const x of [46, 152, 344, 382]) {
        const w = x === 152 || x === 344 ? 34 : 28;
        items.push(R(x, 176, w, 98, p.stone, 4, p.ink, 4));
        items.push(R(x - 6, 172, w + 12, 12, p.stone, 5, p.ink, 3));
        items.push(R(x - 6, 266, w + 12, 12, p.stone, 5, p.ink, 3));
      }
    }
  }
  if (on('shine')) items.push(sparkle(facade ? 396 : 354, 74, 10, p.cream, 0.15), sparkle(facade ? 74 : 62, 168, 8, p.cream, 0.5));
  return {width: 440, height: 306, items};
}

// ---------------------------------------------------------------------------
// 7. Hands holding a serving plate (composite: sleeves, hands, platter, food)
// ---------------------------------------------------------------------------
function buildHandsPlate({p, on, label}) {
  const items = [];
  if (on('sleeves')) {
    items.push(PG([[0, 278], [56, 278], [118, 200], [84, 166]], p.sleeve, p.ink, 5));
    items.push(PG([[360, 278], [304, 278], [242, 200], [276, 166]], p.sleeve, p.ink, 5));
    items.push(PG([[80, 170], [112, 192], [96, 212], [64, 190]], p.cuff, p.ink, 4));
    items.push(PG([[280, 170], [248, 192], [264, 212], [296, 190]], p.cuff, p.ink, 4));
    items.push(P('M 24 278 L 62 220', null, 0, null, {stroke: p.suit, strokeWidth: 4, opacity: 0.5}));
  }
  if (on('platter')) {
    items.push(E(180, 142, 138, 58, p.plateShadow, p.ink, 5));
    items.push(E(180, 134, 136, 56, p.plateRim, p.ink, 5));
    items.push(E(180, 134, 114, 43, p.plate, p.ink, 3));
    items.push(E(180, 130, 92, 30, null, p.plateRim, 3, {}));
  }
  if (on('garnish')) {
    for (const [x, y, rot] of [[112, 134, -28], [248, 134, 28], [146, 152, -11], [214, 152, 11], [180, 160, 0]]) {
      items.push(E(x, y, 26, 10, p.green, p.ink, 3, {transform: {x, y, rotate: rot}}));
    }
    items.push(E(180, 128, 68, 30, p.food, p.ink, 4));
    items.push(E(168, 120, 34, 12, p.foodLight, null, 0, {opacity: 0.75}));
    for (const [x, y] of [[130, 114], [228, 114], [180, 104]]) {
      items.push(C(x, y, 10, p.tomato, p.ink, 3), C(x - 3, y - 3, 3, '#ffffff', null, 0, {opacity: 0.5}));
    }
    for (const [x, y] of [[152, 140], [206, 140], [180, 148]]) items.push(C(x, y, 5, p.foodLight, p.ink, 2));
  }
  if (on('hands')) {
    const hand = mirror => G(0, 0, [
      R(-34, -24, 68, 48, p.skin, 22, p.ink, 4),
      R(-22, -40, 13, 34, p.skin, 6, p.ink, 3),
      R(-6, -44, 13, 38, p.skin, 6, p.ink, 3),
      R(10, -40, 13, 34, p.skin, 6, p.ink, 3),
      R(24, -6, 22, 13, p.skinShade, 6, p.ink, 3)
    ], {transform: {x: mirror ? 278 : 82, y: 178, rotate: mirror ? 28 : -28, ...(mirror ? {scaleX: -1} : {})}});
    items.push(hand(false), hand(true));
  }
  if (on('steam')) {
    items.push(steamWisp(156, 96, 38, 0.1, p, 6), steamWisp(196, 92, 42, 0.45, p, 6));
  }
  if (on('label') && label) {
    items.push(R(114, 166, 132, 28, p.labelPlate, 7, p.ink, 3));
    items.push(T(label, 180, 185, 13, p.labelInk, 'center', 120));
  }
  if (on('shine')) items.push(sparkle(286, 102, 9, p.spark, 0.25), sparkle(70, 118, 8, p.spark, 0.6));
  return {width: 360, height: 280, items};
}

// ---------------------------------------------------------------------------
// 8. Composite dish-pit station: commercial dishwasher, sink, plates, bucket
// ---------------------------------------------------------------------------
function buildDishpit({p, on, label}) {
  const items = [];
  if (on('steam')) items.push(steamWisp(394, 152, 46, 0.2, p, 7), steamWisp(436, 150, 40, 0.6, p, 7));
  if (on('dishwasher')) {
    const sub = buildDishwasher({p: {...p, body: p.machine, hood: p.machineHi, labelPlate: p.labelPlate}, on: name =>
      on('dishwasher') && ['legs', 'body', 'hood', 'controls', 'porthole', 'rack', 'suds', 'steam'].includes(name), label: ''});
    items.push(G(0, 0, sub.items, {transform: {x: 8, y: 42, scale: 0.92}}));
  }
  if (on('sink')) {
    items.push(R(342, 232, 130, 120, p.steel, 8, p.ink, 5));
    items.push(R(356, 250, 46, 86, p.cabinet, 5, p.ink, 3));
    items.push(R(412, 250, 46, 86, p.cabinet, 5, p.ink, 3));
    items.push(E(360, 290, 4, 4, p.chrome, p.ink, 2), E(410, 290, 4, 4, p.chrome, p.ink, 2));
    items.push(R(332, 212, 148, 24, p.counter, 8, p.ink, 5));
    items.push(E(430, 224, 34, 8, p.dark, p.ink, 3));
    items.push(P('M 430 212 V 166 Q 430 146 410 150', p.ink, 12, null));
    items.push(P('M 430 212 V 166 Q 430 146 410 150', p.chrome, 6, null));
    items.push(C(452, 222, 7, p.chrome, p.ink, 3));
  }
  if (on('plates')) {
    for (let i = 0; i < 5; i++) items.push(E(362, 206 - i * 6, 30, 7, p.plate, p.ink, 2.5));
    items.push(E(362, 200, 18, 3, p.steam, null, 0, {opacity: 0.4}));
  }
  if (on('bucket')) {
    items.push(PG([[412, 300], [470, 300], [462, 352], [420, 352]], p.bucket, p.ink, 5));
    items.push(E(441, 300, 29, 8, p.dark, p.ink, 3));
    items.push(P('M 418 304 Q 441 330 464 304', null, 0, null, {stroke: p.chrome, strokeWidth: 4}));
  }
  if (on('suds')) {
    items.push(C(440, 292, 11, p.steam, p.ink, 3), C(458, 282, 8, p.steam, p.ink, 3), C(424, 284, 7, p.steam, p.ink, 3));
    items.push(C(398, 342, 8, p.steam, p.ink, 3), C(378, 350, 5, p.steam, p.ink, 2));
  }
  if (on('sign')) {
    items.push(R(326, 34, 146, 52, p.labelPlate, 11, p.ink, 5));
    items.push(R(334, 42, 130, 36, p.panel, 8));
    items.push(T(label || 'DISH PIT', 399, 66, 15, p.labelInk, 'center', 122));
  }
  return {width: 480, height: 360, items};
}

// Twin-handled presentation cup with a removable star finial.
function buildTrophy({p, on, label, variant}) {
  const items = [];
  if (on('handles')) {
    for (const side of [-1, 1]) {
      const x = distance => 150 + side * distance;
      const loop = `M ${x(74)} 94 C ${x(151)} 52 ${x(151)} 157 ${x(52)} 166`;
      items.push(P(loop, p.ink, 21), P(loop, p.metal, 13), P(loop, p.shine, 3));
    }
  }
  if (on('stem')) {
    items.push(P('M 126 190 Q 150 237 96 254 H 204 Q 150 237 174 190 Z', p.ink, 5, p.metal),
      P('M 142 211 Q 146 234 127 246', p.shine, 6),
      R(119, 198, 62, 14, p.metal, 7, p.ink, 4), R(88, 248, 124, 18, p.metal, 8, p.ink, 5));
  }
  if (on('cup')) {
    items.push(P('M 65 74 Q 68 198 150 202 Q 232 198 235 74 Z', p.ink, 6, p.metal),
      P('M 207 83 Q 206 168 146 198 Q 224 191 231 83 Z', null, 0, p.shade, {opacity: 0.56}),
      P('M 88 95 Q 91 143 118 164', p.shine, 12),
      R(56, 62, 188, 20, p.metal, 9, p.ink, 5), R(69, 67, 99, 5, p.shine, 2));
  }
  if (on('crest') && variant === 'star') {
    items.push(R(144, 36, 12, 26, p.metal, 3, p.ink, 4),
      PG([[150, 5], [158, 21], [176, 24], [163, 37], [166, 55],
        [150, 46], [134, 55], [137, 37], [124, 24], [142, 21]], p.metal, p.ink, 4),
      PG([[150, 14], [150, 32], [132, 26], [144, 24]], p.shine));
  }
  if (on('base')) {
    items.push(R(69, 262, 162, 60, p.base, 8, p.ink, 5), R(56, 315, 188, 19, p.base, 6, p.ink, 5));
  }
  if (on('plaque')) {
    items.push(R(82, 273, 136, 32, p.metal, 4, p.ink, 3), C(91, 289, 3, p.ink), C(209, 289, 3, p.ink));
    if (label) items.push(T(label, 150, 295, 17, p.ink, 'center', 104));
  }
  return {width: 300, height: 340, items};
}

// ---------------------------------------------------------------------------
// Vector prop recipe registry
// ---------------------------------------------------------------------------
export const VECTOR_PROP_RECIPES = Object.freeze({
  'vector-dishwasher': {
    preset: 'vector-dishwasher', title: 'Commercial dishwasher', main: 'body', defaultLabel: 'WASH',
    aliases: ['commercial-dishwasher', 'hood-dishwasher', 'industrial-dishwasher', 'restaurant-dishwasher'],
    parts: ['steam', 'legs', 'body', 'hood', 'controls', 'porthole', 'rack', 'suds', 'label'],
    tags: ['kitchen', 'appliance', 'dishpit', 'vector', 'original-art'],
    colors: {body: '#c9d6de', hood: '#b7c8d3', steel: '#8ea3b0', dark: '#223647', glass: '#4d7f93',
      glassHi: '#bfe8f2', plate: '#f7f2e5', accent: '#ffd166', green: '#5be3a1', red: '#ff7a6b',
      ink: '#14202d', labelPlate: '#102131', labelInk: '#fff3cc', steam: '#ffffff', suds: '#ffffff'},
    build: buildDishwasher
  },
  'broken-fridge': {
    preset: 'broken-fridge', title: 'Broken refrigerator', main: 'body', defaultLabel: 'OUT OF ORDER',
    aliases: ['broken-refrigerator', 'out-of-order-fridge', 'dented-fridge'],
    parts: ['puddle', 'doors', 'crack', 'handle', 'magnets', 'note', 'tape', 'cord'],
    variants: ['dented', 'standard'],
    tags: ['kitchen', 'appliance', 'repair', 'vector', 'original-art'],
    colors: {body: '#d9e2e6', door: '#eef3f4', lower: '#cfdbe0', handle: '#6f818c', ink: '#1b2833',
      crack: '#3a4a56', tape: '#f2c94c', note: '#fff3cc', noteInk: '#8f1d1d', puddle: '#7fc4e6',
      magnet: '#d64545', accent: '#ffd166'},
    build: buildBrokenFridge
  },
  'wedding-cake': {
    preset: 'wedding-cake', title: 'Wedding cake', main: 'icing', defaultLabel: 'JUST MARRIED',
    aliases: ['vector-wedding-cake', 'tiered-wedding-cake', 'four-tier-wedding-cake'],
    parts: ['stand', 'tiers', 'piping', 'flowers', 'topper', 'plaque', 'sparkles'],
    tags: ['banquet', 'wedding', 'celebration', 'vector', 'original-art'],
    colors: {icing: '#fff6e8', icingAlt: '#fdf0dc', icingShade: '#e9d8bf', stand: '#d7b37b', standTop: '#f4e7d2',
      gold: '#d9a441', ribbon: '#d96b86', leaf: '#4e955b', rose: '#f27d8f', roseLight: '#f9c1cf',
      ink: '#3b2a2b', plaque: '#6e3347', plaqueInk: '#fff3cc', spark: '#fff2b8'},
    build: buildWeddingCake
  },
  'office-chair': {
    preset: 'office-chair', title: 'Rolling office chair', main: 'fabric', defaultLabel: '',
    aliases: ['rolling-office-chair', 'desk-chair', 'swivel-chair', 'task-chair'],
    parts: ['wheels', 'base', 'gaslift', 'seat', 'back', 'lumbar', 'armrests', 'label'],
    variants: ['executive', 'task'],
    tags: ['office', 'furniture', 'vector', 'original-art'],
    colors: {fabric: '#3f5f8a', fabricHi: '#5b7fae', fabricShade: '#2c4568', frame: '#2a313c',
      chrome: '#b9c4cc', chromeHi: '#e6edf1', wheel: '#1a2029', ink: '#141c26',
      plaque: '#16202b', plaqueInk: '#fff3cc'},
    build: buildOfficeChair
  },
  'cash-register': {
    preset: 'cash-register', title: 'Cash register', main: 'body', defaultLabel: '$0.00',
    aliases: ['vintage-cash-register', 'till', 'antique-cash-register'],
    parts: ['receipt', 'drawer', 'body', 'display', 'keys', 'crank', 'shine'],
    tags: ['shop', 'retail', 'bank', 'vector', 'original-art'],
    colors: {body: '#7c4a35', bodyHi: '#a3664a', brass: '#d9a441', brassHi: '#f5d27a', ink: '#2a1917',
      screen: '#10231f', screenInk: '#8ef0c0', key: '#f2e7cf', keyAccent: '#d96b4c', keyInk: '#2b1c1a',
      paper: '#fff7e0', paperInk: '#3c2f2a', tomato: '#c0392b', spark: '#fff2b8'},
    build: buildCashRegister
  },
  'bank-sign': {
    preset: 'bank-sign', title: 'Regional bank sign', main: 'panel', defaultLabel: 'HARBOUR DISTRICT BANK',
    aliases: ['regional-bank-sign', 'bank-marquee', 'bank-facade', 'local-bank-sign'],
    parts: ['border', 'emblem', 'label', 'posts', 'lamps', 'columns', 'steps', 'brick', 'shine'],
    variants: ['hanging', 'facade'],
    tags: ['bank', 'sign', 'regional', 'vector', 'original-art'],
    colors: {panel: '#1f4e5f', panelDark: '#163a47', trim: '#d9a441', trimLight: '#f5d27a', cream: '#fff3cc',
      ink: '#12222b', post: '#31424c', lamp: '#3b4a54', glow: '#ffe9a6', brick: '#8a5a48', brickDark: '#6f4638',
      stone: '#f1e3c8', stoneDark: '#d9cbb4'},
    build: buildBankSign
  },
  'hands-plate': {
    preset: 'hands-plate', title: 'Hands holding a serving plate', main: 'sleeve', defaultLabel: 'SERVICE',
    aliases: ['hands-and-plate', 'hands-holding-plate', 'serving-hands', 'hands-platter'],
    parts: ['sleeves', 'platter', 'garnish', 'hands', 'steam', 'label', 'shine'],
    tags: ['banquet', 'serving', 'hands', 'composite', 'vector', 'original-art'],
    colors: {sleeve: '#22405a', suit: '#152b3e', cuff: '#f7f2e5', skin: '#e8b48c', skinShade: '#c98f6c',
      ink: '#2a2025', plate: '#f7f2e5', plateRim: '#d9c7a8', plateShadow: '#c9b493', food: '#d98c4a',
      foodLight: '#f5c26b', green: '#5fa35f', tomato: '#d94c4c', labelPlate: '#12222b', labelInk: '#fff3cc',
      steam: '#ffffff', spark: '#fff2b8'},
    build: buildHandsPlate
  },
  'dishpit': {
    preset: 'dishpit', title: 'Dish-pit station (composite)', main: 'machine', defaultLabel: 'DISH PIT',
    aliases: ['composite-dishpit', 'dishpit-station', 'dish-pit-station', 'dish-station'],
    parts: ['steam', 'dishwasher', 'sink', 'plates', 'bucket', 'suds', 'sign'],
    tags: ['kitchen', 'dishpit', 'composite', 'vector', 'original-art'],
    colors: {machine: '#c9d6de', machineHi: '#b7c8d3', steel: '#8ea3b0', dark: '#223647', cabinet: '#5f7f8f',
      chrome: '#c8d3da', counter: '#d7dde2', plate: '#f7f2e5', bucket: '#d9a441', panel: '#1f4e5f',
      labelPlate: '#102131', labelInk: '#fff3cc', ink: '#14202d', steam: '#ffffff', suds: '#ffffff',
      green: '#5be3a1', accent: '#ffd166', red: '#ff7a6b', glass: '#4d7f93', glassHi: '#bfe8f2',
      plateShadow: '#000000'},
    build: buildDishpit
  },
  trophy: {
    preset: 'trophy', title: 'Award trophy', main: 'metal', aliases: ['award', 'loving-cup', 'award-trophy'],
    parts: ['handles', 'stem', 'cup', 'crest', 'base', 'plaque'], variants: ['star', 'plain'],
    tags: ['award', 'celebration', 'prize', 'vector', 'original-art'],
    colors: {metal: '#d4a63a', shine: '#fff4bf', shade: '#74380d', base: '#433646', ink: '#241a25'},
    build: buildTrophy
  }
});

function parseClockTime(label) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(label ?? '').trim());
  if (!match) return {h: 11, m: 47};
  return {h: Number(match[1]) % 12, m: Math.min(59, Number(match[2]))};
}
function clockHand(cx, cy, angle, length, stroke, sw) {
  const x = cx + Math.sin(angle) * length, y = cy - Math.cos(angle) * length;
  return P(`M ${cx} ${cy} L ${x.toFixed(1)} ${y.toFixed(1)}`, stroke, sw);
}
function buildStationClock({p, on, label}) {
  const time = parseClockTime(label || '11:47');
  const items = [];
  if (on('stand')) items.push(R(142, 210, 16, 110, p.post, 4, p.ink, 4));
  if (on('face')) {
    items.push(C(150, 140, 92, p.face, p.ink, 6), C(150, 140, 80, p.faceHi, p.ink, 3));
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      items.push(C(150 + Math.sin(a) * 64, 140 - Math.cos(a) * 64, 3.2, p.ink));
    }
  }
  if (on('hands')) {
    items.push(clockHand(150, 140, (time.h + time.m / 60) * Math.PI / 6, 38, p.ink, 5));
    items.push(clockHand(150, 140, time.m * Math.PI / 30, 56, p.accent, 4));
    items.push(C(150, 140, 5, p.ink));
  }
  if (on('label')) {
    items.push(R(96, 232, 108, 28, p.faceHi, 6, p.ink, 3));
    items.push(T(label || '11:47', 150, 252, 18, p.ink, 'center', 90));
  }
  return {width: 300, height: 280, items};
}
function buildEspresso({p, on, label}) {
  const items = [];
  if (on('body')) items.push(R(50, 40, 200, 230, p.body, 18, p.ink, 6), R(70, 56, 160, 42, p.bodyHi, 10, p.ink, 4));
  if (on('lamps')) items.push(C(100, 78, 8, p.green), C(150, 78, 8, p.amber), C(200, 78, 8, p.red));
  if (on('screen')) items.push(R(90, 112, 120, 32, p.screen, 8, p.ink, 3), T(label || 'BREW', 150, 134, 16, p.screenInk, 'center', 100));
  if (on('portafilter')) items.push(R(118, 156, 64, 18, p.metal, 4, p.ink, 3), P('M 96 186 H 204 L 190 250 H 110 Z', p.ink, 4, p.coffee));
  if (on('steam')) items.push(steamWisp(150, 176, 36, 0.2, p));
  return {width: 300, height: 290, items};
}
function buildNotebook({p, on, label}) {
  const items = [];
  if (on('cover')) items.push(R(70, 30, 160, 230, p.cover, 8, p.ink, 5));
  if (on('pages')) {
    items.push(R(86, 46, 128, 198, p.page, 4, p.ink, 3));
    for (let y = 70; y < 220; y += 22) items.push(R(98, y, 104, 3, p.rule));
  }
  if (on('clue')) items.push(C(188, 78, 10, p.clue));
  if (on('label') && label) {
    items.push(R(86, 228, 128, 24, p.page, 4, p.ink, 2));
    items.push(T(label, 150, 246, 14, p.ink, 'center', 120));
  }
  return {width: 300, height: 270, items};
}
function buildMap({p, on, label}) {
  const items = [];
  if (on('sheet')) items.push(R(30, 30, 240, 200, p.paper, 8, p.ink, 5));
  if (on('terrain')) {
    items.push(P('M 50 90 Q 110 70 150 110 Q 200 140 250 96', p.water, 4));
    items.push(P('M 60 160 Q 130 130 180 168 Q 220 190 250 150', p.road, 4));
    items.push(C(140, 120, 8, p.mark));
  }
  if (on('label')) {
    items.push(R(70, 196, 160, 28, p.paper, 4, p.ink, 2));
    items.push(T(label || 'MAP', 150, 216, 16, p.ink, 'center', 180));
  }
  return {width: 300, height: 240, items};
}
function buildPotholeSign({p, on, label}) {
  const items = [];
  if (on('post')) items.push(R(142, 150, 16, 140, p.post, 4, p.ink, 4));
  if (on('board')) items.push(R(50, 40, 200, 110, p.board, 10, p.ink, 5));
  if (on('label')) items.push(T(label || 'POTHOLE', 150, 104, 22, p.ink, 'center', 170));
  return {width: 300, height: 300, items};
}
function buildConsoleProp({p, on, label}) {
  const items = [];
  if (on('body')) items.push(R(30, 40, 240, 180, p.body, 16, p.trim, 6));
  if (on('screen')) items.push(R(54, 60, 192, 80, p.screen, 10, p.metal, 4), T(label || 'NAV', 150, 108, 22, p.screenInk, 'center', 160));
  if (on('lamps')) items.push(C(80, 180, 10, p.amber), C(120, 180, 10, p.red), C(160, 180, 10, p.green), C(200, 180, 10, p.accent));
  return {width: 300, height: 240, items};
}
function buildViewport({p, on}) {
  const items = [];
  if (on('frame')) items.push(C(150, 140, 100, p.frame, p.ink, 7), C(150, 140, 82, p.space, p.ink, 4));
  if (on('planet')) items.push(C(176, 128, 28, p.planet), C(164, 118, 8, p.land));
  if (on('stars')) items.push(C(120, 110, 2, p.star), C(150, 96, 2, p.star), C(132, 150, 2, p.star));
  return {width: 300, height: 260, items};
}
function buildPlanet({p, on}) {
  const items = [];
  if (on('globe')) items.push(C(150, 140, 78, p.globe, p.ink, 5));
  if (on('land')) items.push(E(124, 118, 22, 14, p.land), E(176, 158, 18, 12, p.land2));
  if (on('ring')) items.push(E(150, 140, 108, 22, null, p.ring, 4));
  return {width: 300, height: 250, items};
}
function buildPlate({p, on, label}) {
  const items = [];
  if (on('dish')) items.push(E(150, 150, 110, 36, p.plate, p.ink, 5), E(150, 150, 78, 22, p.well, p.ink, 3));
  if (on('food')) items.push(E(150, 148, 40, 14, p.food));
  if (on('label') && label) {
    items.push(R(80, 192, 140, 24, p.plate, 4, p.ink, 2));
    items.push(T(label, 150, 210, 14, p.ink, 'center', 140));
  }
  return {width: 300, height: 230, items};
}
function buildBook({p, on, label}) {
  const items = [];
  if (on('cover')) items.push(R(80, 30, 140, 210, p.cover, 6, p.ink, 5), R(88, 38, 14, 194, p.page));
  if (on('title')) items.push(R(112, 70, 88, 10, p.page), R(108, 108, 96, 32, p.page, 4), T(label || 'BOOK', 156, 130, 16, p.ink, 'center', 90));
  return {width: 300, height: 260, items};
}
function buildLampProp({p, on}) {
  const items = [];
  if (on('base')) items.push(E(150, 250, 48, 12, p.base, p.ink, 4), R(142, 90, 16, 160, p.stem, 4, p.ink, 3));
  if (on('shade')) items.push(PG([[110, 90], [190, 90], [214, 150], [86, 150]], p.shade, p.ink, 4));
  if (on('glow')) items.push(C(150, 150, 36, p.glow, null, 0));
  return {width: 300, height: 270, items};
}
function buildTelephone({p, on, label}) {
  const items = [];
  if (on('base')) items.push(R(70, 120, 160, 90, p.body, 12, p.ink, 5));
  if (on('handset')) items.push(R(86, 70, 128, 36, p.body, 16, p.ink, 5), C(104, 88, 14, p.body, p.ink, 4), C(196, 88, 14, p.body, p.ink, 4));
  if (on('keys')) for (const [x, y] of [[110, 150], [150, 150], [190, 150], [110, 178], [150, 178], [190, 178]]) items.push(C(x, y, 8, p.key, p.ink, 2));
  if (on('label') && label) items.push(T(label, 150, 200, 12, p.ink, 'center', 120));
  return {width: 300, height: 240, items};
}
function buildBrokenDishwasher({p, on, label}) {
  const items = [];
  if (on('body')) items.push(R(50, 50, 200, 210, p.body, 14, p.ink, 6));
  if (on('crack')) items.push(P('M 90 80 L 130 140 L 110 190 L 170 230', p.crack, 4));
  if (on('tape')) items.push(R(78, 120, 144, 18, p.tape, 2, p.ink, 2));
  if (on('label')) items.push(T(label || 'BROKEN', 150, 250, 16, p.ink, 'center', 140));
  return {width: 300, height: 280, items};
}
function buildPodiumMic({p, on, label}) {
  const items = [];
  if (on('podium')) items.push(R(80, 90, 140, 170, p.wood, 8, p.ink, 5), R(70, 80, 160, 24, p.woodHi, 6, p.ink, 4));
  if (on('mic')) items.push(R(144, 28, 12, 54, p.metal, 4, p.ink, 3), R(132, 18, 36, 28, p.mic, 12, p.ink, 4));
  if (on('label')) items.push(T(label || 'DEBATE', 150, 170, 16, p.ink, 'center', 110));
  return {width: 300, height: 280, items};
}

export const NARRATIVE_PROP_RECIPES = Object.freeze({
  'station-clock': {
    preset: 'station-clock', title: 'Railway station clock', main: 'face', defaultLabel: '11:47',
    aliases: ['railway-clock', 'platform-clock', 'station-clock-1147', 'clock', 'brass-clock', 'clock-pedestal'],
    parts: ['stand', 'face', 'hands', 'label'],
    tags: ['railway', 'clock', 'mystery', 'vector', 'original-art'],
    colors: {face: '#f4efe0', faceHi: '#fffaf0', post: '#6b4a32', ink: '#243147', accent: '#b42318'},
    build: buildStationClock
  },
  'espresso-machine': {
    preset: 'espresso-machine', title: 'Espresso machine', main: 'body', defaultLabel: 'BREW',
    aliases: ['espresso', 'coffee-maker'],
    parts: ['body', 'lamps', 'screen', 'portafilter', 'steam'],
    tags: ['cafe', 'appliance', 'vector', 'original-art'],
    colors: {body: '#c8d3da', bodyHi: '#eef3f6', ink: '#2a313c', metal: '#9fb3c8', screen: '#10231f',
      screenInk: '#8ef0c0', green: '#5be3a1', amber: '#ffd166', red: '#ff6b5e', coffee: '#5b3a2a', steam: '#ffffff'},
    build: buildEspresso
  },
  'detective-notebook': {
    preset: 'detective-notebook', title: 'Detective notebook', main: 'cover', defaultLabel: 'CLUE',
    aliases: ['notebook', 'clue-notebook', 'case-notes'],
    parts: ['cover', 'pages', 'clue', 'label'],
    tags: ['mystery', 'detective', 'vector', 'original-art'],
    colors: {cover: '#3d4f6f', page: '#f4efe0', rule: '#c9b48a', clue: '#b42318', ink: '#1b2430'},
    build: buildNotebook
  },
  'historical-map': {
    preset: 'historical-map', title: 'Historical map', main: 'paper', defaultLabel: 'MAP',
    aliases: ['map', 'town-map', 'documentary-map'],
    parts: ['sheet', 'terrain', 'label'],
    tags: ['documentary', 'map', 'vector', 'original-art'],
    colors: {paper: '#e8d7a8', water: '#3f6f8f', road: '#8a5a32', mark: '#b42318', ink: '#2a2018'},
    build: buildMap
  },
  'pothole-sign': {
    preset: 'pothole-sign', title: 'Pothole landmark sign', main: 'board', defaultLabel: 'POTHOLE',
    aliases: ['pothole', 'landmark-sign', 'pothole-marker'],
    parts: ['post', 'board', 'label'],
    tags: ['debate', 'town', 'sign', 'vector', 'original-art'],
    colors: {board: '#d9a441', post: '#5b3a2e', ink: '#2a2018'},
    build: buildPotholeSign
  },
  'spacecraft-console': {
    preset: 'spacecraft-console', title: 'Spacecraft console', main: 'body', defaultLabel: 'NAV',
    aliases: ['console', 'bridge-console', 'ship-console'],
    parts: ['body', 'screen', 'lamps'],
    tags: ['scifi', 'console', 'vector', 'original-art'],
    colors: {body: '#1b2c47', trim: '#5d7ea3', screen: '#061320', screenInk: '#8ef7e8', metal: '#8fb2d4',
      amber: '#ffd166', red: '#ff6b5e', green: '#5be3a1', accent: '#37d6e0'},
    build: buildConsoleProp
  },
  'spacecraft-viewport': {
    preset: 'spacecraft-viewport', title: 'Spacecraft viewport', main: 'frame', defaultLabel: '',
    aliases: ['viewport', 'view-screen', 'bridge-window'],
    parts: ['frame', 'planet', 'stars'],
    tags: ['scifi', 'viewport', 'vector', 'original-art'],
    colors: {frame: '#8fb2d4', space: '#071226', planet: '#4fb3d9', land: '#6dbf67', star: '#eaf6ff', ink: '#08111d'},
    build: buildViewport
  },
  'orbital-planet': {
    preset: 'orbital-planet', title: 'Orbital planet', main: 'globe', defaultLabel: '',
    aliases: ['planet', 'second-earth', 'orbit-planet'],
    parts: ['globe', 'land', 'ring'],
    tags: ['scifi', 'planet', 'vector', 'original-art'],
    colors: {globe: '#4fb3d9', land: '#2a6f97', land2: '#6dbf67', ring: '#ffd79b', ink: '#08111d'},
    build: buildPlanet
  },
  'serving-plate': {
    preset: 'serving-plate', title: 'Serving plate', main: 'plate', defaultLabel: '',
    aliases: ['plate', 'dish', 'dinner-plate'],
    parts: ['dish', 'food', 'label'],
    tags: ['restaurant', 'plate', 'vector', 'original-art'],
    colors: {plate: '#f7f2e5', well: '#efe4cc', food: '#d98c4a', ink: '#2a2018'},
    build: buildPlate
  },
  'bound-book': {
    preset: 'bound-book', title: 'Bound book', main: 'cover', defaultLabel: 'BOOK',
    aliases: ['book', 'tome', 'archive-book', 'casebook', 'leather-casebook'],
    parts: ['cover', 'title'],
    tags: ['archive', 'book', 'vector', 'original-art'],
    colors: {cover: '#7a3040', page: '#f4efe0', ink: '#2a1810'},
    build: buildBook
  },
  'practical-lamp': {
    preset: 'practical-lamp', title: 'Practical lamp', main: 'shade', defaultLabel: '',
    aliases: ['desk-lamp', 'floor-lamp'],
    parts: ['base', 'shade', 'glow'],
    tags: ['lamp', 'practical', 'vector', 'original-art'],
    colors: {base: '#3a3030', stem: '#d9a441', shade: '#f0c878', glow: '#ffe6a855', ink: '#2a2018'},
    build: buildLampProp
  },
  telephone: {
    preset: 'telephone', title: 'Desk telephone', main: 'body', defaultLabel: '',
    aliases: ['desk-phone', 'handset'],
    parts: ['base', 'handset', 'keys', 'label'],
    tags: ['office', 'phone', 'vector', 'original-art'],
    colors: {body: '#5f7f8f', key: '#ffd166', ink: '#1b2430'},
    build: buildTelephone
  },
  'broken-dishwasher': {
    preset: 'broken-dishwasher', title: 'Broken dishwasher', main: 'body', defaultLabel: 'BROKEN',
    aliases: ['broken-dishwasher', 'dead-dishwasher', 'out-of-order-dishwasher', 'dishwasher', 'commercial-dishwasher'],
    parts: ['body', 'crack', 'tape', 'label'],
    tags: ['kitchen', 'appliance', 'comedy', 'vector', 'original-art'],
    colors: {body: '#c6d3db', crack: '#3a4a56', tape: '#f2c94c', ink: '#1b2833'},
    build: buildBrokenDishwasher
  },
  'debate-podium': {
    preset: 'debate-podium', title: 'Debate podium and microphone', main: 'wood', defaultLabel: 'DEBATE',
    aliases: ['podium-mic', 'town-hall-podium', 'debate-microphone'],
    parts: ['podium', 'mic', 'label'],
    tags: ['debate', 'podium', 'mic', 'vector', 'original-art'],
    colors: {wood: '#5a3a28', woodHi: '#7a5336', metal: '#9fb3c8', mic: '#e85243', ink: '#2a1810'},
    build: buildPodiumMic
  }
});

export function vectorPropPresetNames() {
  return Object.keys(VECTOR_PROP_RECIPES);
}
export function narrativePropPresetNames() {
  return Object.keys(NARRATIVE_PROP_RECIPES);
}
export function findVectorPropRecipe(value) {
  if (typeof value !== 'string') return undefined;
  const key = value.trim().toLowerCase();
  if (Object.hasOwn(VECTOR_PROP_RECIPES, key)) return VECTOR_PROP_RECIPES[key];
  if (Object.hasOwn(NARRATIVE_PROP_RECIPES, key)) return NARRATIVE_PROP_RECIPES[key];
  for (const recipe of Object.values(VECTOR_PROP_RECIPES)) {
    if (recipe.aliases.includes(key)) return recipe;
  }
  for (const recipe of Object.values(NARRATIVE_PROP_RECIPES)) {
    if (recipe.aliases.includes(key)) return recipe;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Scene backdrop recipe: snowy Canadian main street (1280x720). Elements are
// original vector art: snow-capped storefronts, maple-leaf flags, pine trees,
// street lamps, chimney smoke and falling snow. Lighting changes the palette.
// ---------------------------------------------------------------------------
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function mapleLeaf(cx, cy, s, fill, stroke) {
  const shape = [[0, -10], [2.8, -4.4], [8, -6.6], [5.6, -1.6], [10.6, 1.2], [4.2, 2.8], [5.6, 8.4],
    [1.4, 5.6], [0, 11], [-1.4, 5.6], [-5.6, 8.4], [-4.2, 2.8], [-10.6, 1.2], [-5.6, -1.6], [-8, -6.6], [-2.8, -4.4]];
  return PG(shape.map(([x, y]) => [cx + x * s, cy + y * s]), fill, stroke, 2);
}
function snowBuilding(b, x, top, w, color, {rows = null} = {}) {
  const {p, on} = b;
  const items = [];
  const ink = p.ink, snow = p.snow, win = p.window;
  items.push(R(x, top, w, 546 - top, color, 0, ink, 4));
  if (on('snowbanks')) items.push(R(x - 6, top - 15, w + 12, 20, snow, 9, ink, 3));
  const cols = [x + w * 0.16, x + w * 0.58];
  const winW = w * 0.24;
  const winRows = rows ?? (top >= 300 ? [top + 24] : [top + 22, top + 58]);
  for (const y of winRows) {
    for (const wx of cols) items.push(R(wx, y, winW, 26, win, 4, ink, 3));
  }
  items.push(R(x + w * 0.1, 430, w * 0.46, 56, win, 5, ink, 3));
  if (on('buildings')) {
    const ax = x + w * 0.06, aw = w * 0.54;
    items.push(R(ax, 414, aw, 18, p.awning, 6, ink, 3));
    items.push(R(ax + aw * 0.2, 414, aw * 0.16, 18, p.trim, 2));
    items.push(R(ax + aw * 0.62, 414, aw * 0.16, 18, p.trim, 2));
  }
  items.push(R(x + w * 0.66, 460, w * 0.22, 86, p.door, 6, ink, 4));
  items.push(C(x + w * 0.66 + w * 0.15, 506, 3.5, p.trim));
  return items;
}
function buildSnowyStreet({p, on, label, lighting}) {
  const items = [];
  if (on('sky')) {
    items.push({kind: 'rect', x: 0, y: 0, w: 1280, h: 720, fill: {type: 'linear', x1: 0, y1: 0, x2: 0, y2: 720,
      stops: [{at: 0, color: p.skyTop}, {at: 1, color: p.skyBottom}]}});
  }
  if (on('sun')) {
    const sx = 1080, sy = 116, night = lighting === 'night';
    items.push(C(sx, sy, 150, {type: 'radial', cx: sx, cy: sy, r: 150, stops: [{at: 0, color: p.glow}, {at: 1, color: p.glow + '00'}]}));
    items.push(C(sx, sy, night ? 36 : 46, p.sun, null, 0, {opacity: 0.95}));
  }
  if (on('hills')) {
    items.push(PG([[0, 438], [160, 402], [340, 426], [520, 392], [700, 420], [900, 396], [1100, 420], [1280, 402], [1280, 560], [0, 560]], p.snowShade, null, 0));
    items.push(PG([[0, 474], [220, 448], [460, 468], [700, 444], [940, 470], [1180, 450], [1280, 464], [1280, 560], [0, 560]], p.snow, null, 0, {opacity: 0.9}));
  }
  if (on('buildings')) {
    const bs = [
      [20, 312, 200, p.b1], [210, 268, 210, p.b2], [410, 236, 230, p.b3],
      [630, 276, 210, p.b4], [830, 332, 220, p.b5], [1040, 292, 220, p.b6]
    ];
    bs.forEach(([x, top, w, color], index) => {
      const central = index === 2;
      items.push(...snowBuilding({p, on}, x, top, w, color, {rows: central ? [300, 340] : null}));
      if (index === 1 && on('smoke')) {
        items.push(steamWisp(x + 168, top - 18, 38, 0.12, {...p, steam: p.smoke}, 8));
        items.push(steamWisp(x + 182, top - 22, 32, 0.52, {...p, steam: p.smoke}, 7));
      }
      if (index === 3 && on('smoke')) {
        items.push(steamWisp(x + 40, top - 18, 36, 0.3, {...p, steam: p.smoke}, 8));
        items.push(steamWisp(x + 54, top - 22, 30, 0.7, {...p, steam: p.smoke}, 7));
      }
      if (central && on('sign')) {
        items.push(R(x + 40, top + 12, w - 80, 7, p.snow, 3, null, 0, {opacity: 0.9}));
        items.push(R(x + 34, top + 16, w - 68, 40, p.signPlate, 9, p.ink, 4));
        items.push(T(label || 'LANTERN BAY', x + w / 2, top + 43, 19, p.signInk, 'center', w - 92));
      }
    });
  }
  if (on('road')) {
    items.push(R(0, 546, 1280, 174, p.road, 0, null, 0));
    items.push(R(0, 590, 1280, 20, p.roadSnow, 8, null, 0, {opacity: 0.5}));
    items.push(R(0, 640, 1280, 26, p.roadSnow, 10, null, 0, {opacity: 0.42}));
    items.push(P('M 24 612 H 132 M 212 612 H 320 M 400 612 H 508 M 588 612 H 696 M 776 612 H 884 M 964 612 H 1072 M 1152 612 H 1256',
      p.roadSnow, 7, null, {opacity: 0.85}));
  }
  if (on('snowbanks')) {
    items.push(R(-12, 522, 1304, 50, p.snow, 24, p.snowShade, 5));
    items.push(E(130, 704, 180, 36, p.snow, p.snowShade, 5));
    items.push(E(1150, 706, 200, 40, p.snow, p.snowShade, 5));
    items.push(E(620, 716, 150, 26, p.snowShade, null, 0, {opacity: 0.85}));
    items.push(E(360, 716, 90, 18, p.snow, null, 0));
  }
  if (on('lamps')) {
    for (const [x, phase] of [[280, 0.1], [812, 0.45]]) {
      const flick = lighting === 'night' ? {type: 'flicker', speed: 1.1, amplitude: 16, phase} : {type: 'pulse', speed: 0.4, amplitude: 5, phase};
      items.push(R(x - 6, 232, 12, 322, p.pole, 5, p.ink, 4));
      items.push(P(`M ${x} 238 Q ${x + 26} 210 ${x + 54} 232`, p.pole, 8, null));
      items.push(C(x + 54, 248, 70, {type: 'radial', cx: x + 54, cy: 248, r: 70,
        stops: [{at: 0, color: p.glow}, {at: 1, color: p.glow + '00'}]}, null, 0, {opacity: 0.85, anim: flick}));
      items.push(R(x + 36, 228, 36, 18, p.lamp, 8, p.ink, 4));
      items.push(R(x + 34, 221, 40, 9, p.snow, 4));
    }
  }
  if (on('trees')) {
    for (const [x, base, phase] of [[556, 570, 0.15], [1092, 574, 0.5]]) {
      items.push(G(0, 0, [
        R(-12, -60, 24, 62, p.trunk, 5, p.ink, 4),
        PG([[0, -190], [46, -122], [-46, -122]], p.pine, p.ink, 4),
        PG([[0, -152], [62, -74], [-62, -74]], p.pineDark, p.ink, 4),
        PG([[0, -106], [78, -24], [-78, -24]], p.pine, p.ink, 4),
        E(0, -184, 22, 8, p.pineSnow, null, 0),
        E(0, -128, 38, 9, p.pineSnow, null, 0),
        E(0, -78, 52, 10, p.pineSnow, null, 0)
      ], {transform: {x, y: base}, anim: {type: 'sway', speed: 0.28, amplitude: 1.8, phase}}));
    }
  }
  if (on('flags')) {
    for (const [x, y, phase] of [[78, 318, 0.1], [886, 338, 0.42]]) {
      items.push(G(0, 0, [
        R(-3, -70, 6, 74, p.pole, 3, p.ink, 3),
        R(3, -68, 68, 40, p.flagRed, 3, p.ink, 3),
        R(19, -68, 36, 40, p.flagWhite, 0),
        mapleLeaf(37, -48, 1.55, p.maple, p.flagRed),
        R(0, -74, 74, 8, p.snow, 4)
      ], {transform: {x, y}, anim: {type: 'sway', speed: 0.45, amplitude: 2.6, phase}}));
    }
  }
  if (on('snowfall')) {
    const random = seeded(1962);
    for (let i = 0; i < 14; i++) {
      const x = 12 + random() * 1256, y = -10 + random() * 660, r = 2 + random() * 3.2;
      const speed = 0.2 + random() * 0.24, phase = random(), amplitude = 40 + random() * 34;
      items.push(C(Number(x.toFixed(1)), Number(y.toFixed(1)), Number(r.toFixed(2)), p.flake, null, 0,
        {opacity: 0.9, anim: {type: 'snow', speed: Number(speed.toFixed(2)), amplitude: Number(amplitude.toFixed(1)), phase: Number(phase.toFixed(2))}}));
    }
  }
  return {width: 1280, height: 720, items};
}

export const SCENE_BACKDROP_RECIPES = Object.freeze({
  'snowy-street': {
    preset: 'snowy-street', title: 'Snowy Canadian street', main: 'snow', defaultLabel: 'LANTERN BAY', location: 'street',
    aliases: ['snowy-canadian-street', 'winter-street', 'snowy-street-background'],
    parts: ['sky', 'sun', 'hills', 'buildings', 'road', 'snowbanks', 'lamps', 'trees', 'flags', 'sign', 'smoke', 'snowfall'],
    tags: ['street', 'location', 'set', 'winter', 'snow', 'canada', 'background', 'vector'],
    colors: {skyTop: '#7fb5e0', skyBottom: '#eaf3fa', sun: '#fff6d8', glow: '#fff0b3', cloud: '#ffffff',
      snow: '#f7fbff', snowShade: '#c6dcee', road: '#5d6f80', roadSnow: '#dbe9f4', ink: '#1f2c3a',
      trim: '#fff3cc', awning: '#c0392b', window: '#ffe6a3', door: '#5b3a2e', b1: '#b64a3c', b2: '#3f6f8f',
      b3: '#d9a441', b4: '#4f7d63', b5: '#7b5a8a', b6: '#a3543f', pine: '#2f6b58', pineDark: '#245448',
      pineSnow: '#eef7ff', trunk: '#5b3a2e', pole: '#33424f', lamp: '#3b4a54', flagRed: '#d93a34',
      flagWhite: '#ffffff', maple: '#d93a34', signPlate: '#1f3348', signInk: '#fff3cc', smoke: '#e8eef3',
      flake: '#ffffff'},
    lighting: {
      dusk: {skyTop: '#3d4f86', skyBottom: '#f2a16d', sun: '#ffd9a0', glow: '#ffd9a0', snow: '#f6ebe8',
        snowShade: '#b9c2d8', road: '#4a4f61', roadSnow: '#d8d3e0', window: '#ffe9a6', flake: '#fffaf2'},
      night: {skyTop: '#0e1b33', skyBottom: '#2c4468', sun: '#f5f1d8', glow: '#ffe29a', snow: '#d6e3f0',
        snowShade: '#8ea6c4', road: '#2a3546', roadSnow: '#a9bfd4', ink: '#0d1724', window: '#ffd980',
        flake: '#f2f7ff', signPlate: '#13263a'}
    },
    build: buildSnowyStreet
  }
});

export function sceneBackdropPresetNames() {
  return Object.keys(SCENE_BACKDROP_RECIPES);
}
export function findSceneBackdropRecipe(value) {
  if (typeof value !== 'string') return undefined;
  const key = value.trim().toLowerCase();
  if (Object.hasOwn(SCENE_BACKDROP_RECIPES, key)) return SCENE_BACKDROP_RECIPES[key];
  for (const recipe of Object.values(SCENE_BACKDROP_RECIPES)) {
    if (recipe.aliases.includes(key)) return recipe;
  }
  return undefined;
}
