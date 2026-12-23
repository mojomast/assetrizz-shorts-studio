// Production-wide visual compatibility across the 23 upstream style packs
// plus the riggable puppet character system.

export const STYLE_MODES = Object.freeze(['strict', 'prefer', 'flexible', 'mixed_media']);

export const STYLE_FAMILIES = Object.freeze({
  pixel: 'pixel',
  cartoon: 'cartoon',
  painterly: 'painterly',
  craft: 'craft',
  print: 'print',
  dimensional: 'dimensional',
  neon: 'neon',
  puppet: 'puppet',
});

const PACKS = {
  pixel_16bit: pack('pixel_16bit', '16-bit pixel', 'pixel', true, 'three-quarter top-down', 1, ['#140C1C', '#442434', '#30346D', '#4E4A4E', '#854C30', '#346524', '#D04648', '#757161', '#597DCE', '#D27D2C', '#8595A1', '#6DAA2C', '#D2AA99', '#6DC2CA', '#DAD45E', '#DEEED6']),
  pixel_32: pack('pixel_32', '32px pixel', 'pixel', true, 'three-quarter top-down', 1, ['#000000', '#222034', '#45283C', '#663931', '#8F563B', '#DF7126', '#D9A066', '#EEC39A', '#FBF236', '#99E550', '#6ABE30', '#37946E']),
  retro_8bit: pack('retro_8bit', 'Retro 8-bit', 'pixel', true, 'three-quarter top-down', 1, ['#1B0326', '#F2E6C8', '#C43C3C', '#2E8B6A']),
  monochrome_1bit: pack('monochrome_1bit', 'Monochrome 1-bit', 'pixel', true, 'three-quarter top-down', 1, ['#0D0D0D', '#F5F0E6']),
  cozy_cartoon: pack('cozy_cartoon', 'Cozy cartoon', 'cartoon', false, 'three-quarter', 3, ['#3B2A22', '#7A4E3A', '#C9895A', '#F3D7B5', '#F7E7C6', '#E8A0A0', '#E07A5F', '#81B29A', '#3D5A4C', '#F2CC8F']),
  cel_shaded_anime: pack('cel_shaded_anime', 'Cel-shaded anime', 'cartoon', false, 'three-quarter', 2, ['#1A1420', '#3A2A28', '#7A5040', '#D4A07A', '#F3D2B8', '#FFF6EC', '#1E2A4A', '#3A5A9A']),
  flat_vector_ui: pack('flat_vector_ui', 'Flat vector UI', 'cartoon', false, 'orthographic front', 2, ['#1B1F2A', '#2E3548', '#4A5570', '#E8ECF4', '#FFFFFF', '#3D7CFF', '#2EC4B6', '#F4D35E']),
  hand_painted_fantasy: pack('hand_painted_fantasy', 'Hand-painted fantasy', 'painterly', false, 'three-quarter', 0, ['#1A120B', '#3B2414', '#6B3A1F', '#A85B2B', '#D4A056', '#F0E2B6', '#2C4A3A', '#4F7A4E']),
  storybook_gouache: pack('storybook_gouache', 'Storybook gouache', 'painterly', false, 'three-quarter', 0, ['#1A1410', '#2A1C14', '#6A3A22', '#D48A4A', '#F0C878', '#F7E8C8', '#F4D0B0', '#E05A4A']),
  ink_watercolor: pack('ink_watercolor', 'Ink watercolor', 'painterly', false, 'three-quarter', 1.5, ['#1A1410', '#2C241C', '#5A3A28', '#8C5A32', '#C9A36A', '#F0E4C8', '#1E2A4A', '#3D5A8A']),
  chalk_crayon: pack('chalk_crayon', 'Chalk crayon', 'painterly', false, 'three-quarter', 2, ['#1A1A18', '#2A2A28', '#8A8A82', '#F4F0E4', '#FFFFFF', '#E85A4A', '#F0A020']),
  paper_cutout: pack('paper_cutout', 'Paper cutout', 'craft', false, 'slight three-quarter', 0, ['#2B1D14', '#6B3A22', '#C46A2E', '#E8B84A', '#F3E2C0', '#F7F0E4', '#7A1F1F']),
  claymation: pack('claymation', 'Claymation', 'craft', false, 'three-quarter studio', 0, ['#2A1C16', '#5A3324', '#A85A32', '#E09A5A', '#F0D2A0', '#F7EDE0', '#8C1E1E']),
  stained_glass: pack('stained_glass', 'Stained glass', 'craft', false, 'orthographic panel', 4, ['#0A0A0A', '#1A1A1A', '#3A2A18', '#7A1212', '#C43C3C', '#D4A018', '#F0E6A0']),
  gothic_woodcut: pack('gothic_woodcut', 'Gothic woodcut', 'print', false, 'flattened print', 2, ['#140C08', '#1A1008', '#3B2A1A', '#5A3E28', '#7A5A3A', '#C4A35A', '#E8D8B8']),
  ukiyo_e_inspired: pack('ukiyo_e_inspired', 'Ukiyo-e inspired', 'print', false, 'flattened woodblock', 2, ['#111111', '#1A1410', '#1E3A5C', '#3A5A7A', '#C43C2A', '#8A3A28']),
  art_deco_poster: pack('art_deco_poster', 'Art deco poster', 'print', false, 'poster elevation', 2, ['#11110E', '#1A2A4A', '#0E3A3A', '#2A2A28', '#4A0E0E', '#8A1E1E', '#D4AF37']),
  blueprint_line: pack('blueprint_line', 'Blueprint line', 'print', false, 'technical elevation', 1.5, ['#0A2A5A', '#0E3A6E', '#145A96', '#1E6AA8', '#7AB0D8', '#D8E8F8', '#FFFFFF']),
  lowpoly_render: pack('lowpoly_render', 'Low-poly render look', 'dimensional', false, 'three-quarter studio', 0, ['#2B2F36', '#5A6170', '#A7B0BE', '#F2F4F8', '#E07A3D', '#F0C36A']),
  isometric_voxel: pack('isometric_voxel', 'Isometric voxel', 'dimensional', false, '30-degree isometric', 0, ['#1E1E24', '#3A3A44', '#6A6A78', '#C8C8D4', '#F4F4FA', '#C45A2A']),
  dark_scifi: pack('dark_scifi', 'Dark sci-fi', 'neon', false, 'three-quarter', 1, ['#070B12', '#101826', '#1C2A3A', '#334155', '#94A3B8', '#E2E8F0', '#22D3EE']),
  cyberpunk_neon: pack('cyberpunk_neon', 'Cyberpunk neon', 'neon', false, 'three-quarter', 1, ['#07080D', '#0A0C12', '#12141C', '#1C2430', '#8A9AAA', '#E8EEF4', '#1AE0E8']),
  vaporwave_synth: pack('vaporwave_synth', 'Vaporwave synth', 'neon', false, 'three-quarter', 1, ['#16081F', '#2A1038', '#4A2A6A', '#7A5CFF', '#3DE0FF', '#FF4AD8', '#FFB86B']),
  riggable_puppet: pack('riggable_puppet', 'Riggable HD puppet', 'puppet', false, 'front-facing A-pose', 1.5, ['#1C191A', '#3A3230', '#6B5B53', '#A48D7A', '#D9B89B', '#EFE6D8', '#2F4858', '#B85D43']),
};

function pack(id, title, family, pixel, perspective, lineWeight, palette) {
  return Object.freeze({
    id, title, family, pixel, perspective, lineWeight, palette: Object.freeze(palette),
    fallbackSvg: Object.freeze({
      lineWeight,
      palette,
      pixel,
      outline: pixel ? 'crisp 1px outline, no anti-aliasing' : `${lineWeight}px ${family} contour`,
    }),
  });
}

export const STYLE_PACKS = Object.freeze(PACKS);
export const UPSTREAM_STYLE_PACK_IDS = Object.freeze(
  Object.keys(PACKS).filter((id) => id !== 'riggable_puppet'),
);

const FAMILY_NEIGHBORS = Object.freeze({
  pixel: ['pixel'],
  cartoon: ['cartoon', 'puppet', 'painterly'],
  painterly: ['painterly', 'cartoon', 'puppet', 'print'],
  craft: ['craft', 'painterly', 'print'],
  print: ['print', 'painterly', 'craft'],
  dimensional: ['dimensional'],
  neon: ['neon', 'dimensional'],
  puppet: ['puppet', 'cartoon', 'painterly'],
});

export function getStylePack(id) {
  return STYLE_PACKS[id] || null;
}

export function normalizeStyleMode(mode) {
  const value = String(mode || 'prefer').toLowerCase().replace(/[-\s]+/g, '_');
  if (value === 'strict' || value === 'strict_matching') return 'strict';
  if (value === 'prefer' || value === 'prefer_matching') return 'prefer';
  if (value === 'flexible' || value === 'flexible_matching') return 'flexible';
  if (value === 'mixed_media' || value === 'mixed' || value === 'explicit_mixed_media') return 'mixed_media';
  return 'prefer';
}

export function styleFamily(id) {
  return STYLE_PACKS[id]?.family || null;
}

export function stylesCompatible(a, b, mode = 'prefer') {
  if (!a || !b) return { ok: false, score: 0, reason: 'missing style pack' };
  if (a === b) return { ok: true, score: 1, reason: 'identical style pack' };
  const resolved = normalizeStyleMode(mode);
  const left = STYLE_PACKS[a];
  const right = STYLE_PACKS[b];
  if (!left || !right) return { ok: false, score: 0, reason: 'unknown style pack' };

  if (resolved === 'mixed_media') {
    return { ok: true, score: left.family === right.family ? 0.7 : 0.35, reason: 'explicit mixed-media direction' };
  }
  if (resolved === 'strict') {
    return { ok: false, score: 0, reason: `strict matching rejects ${a} with ${b}` };
  }
  if (left.family === right.family) {
    return { ok: true, score: resolved === 'prefer' ? 0.82 : 0.9, reason: `same ${left.family} family` };
  }
  const puppetPair = (left.family === 'puppet' && ['cartoon', 'painterly'].includes(right.family))
    || (right.family === 'puppet' && ['cartoon', 'painterly'].includes(left.family));
  if (puppetPair && (resolved === 'prefer' || resolved === 'flexible')) {
    return { ok: true, score: 0.74, reason: 'illustrated riggable puppets pair with cartoon or painterly plates' };
  }
  if (resolved === 'prefer') {
    return { ok: false, score: 0.15, reason: `prefer matching keeps ${left.family} separate from ${right.family}` };
  }
  const neighbors = FAMILY_NEIGHBORS[left.family] || [];
  if (neighbors.includes(right.family)) {
    return { ok: true, score: 0.55, reason: `flexible matching allows neighboring ${left.family}/${right.family}` };
  }
  if (left.pixel !== right.pixel) {
    return { ok: false, score: 0, reason: 'pixel art is not mixed with non-pixel artwork without mixed-media direction' };
  }
  if (left.family === 'dimensional' || right.family === 'dimensional') {
    return { ok: false, score: 0.1, reason: 'isometric/low-poly perspective stays isolated unless mixed-media is explicit' };
  }
  return { ok: false, score: 0.1, reason: `${left.family} and ${right.family} require explicit mixed-media direction` };
}

export function rankStyleMatch(candidateStyle, preferredStyle, mode = 'prefer') {
  const result = stylesCompatible(preferredStyle, candidateStyle, mode);
  return { ...result, preferredStyle, candidateStyle, mode: normalizeStyleMode(mode) };
}

export function compatibleStylePacks(preferredStyle, mode = 'prefer') {
  const resolved = normalizeStyleMode(mode);
  return UPSTREAM_STYLE_PACK_IDS.filter((id) => stylesCompatible(preferredStyle, id, resolved).ok);
}

export function fallbackSvgHints(stylePack) {
  const packInfo = STYLE_PACKS[stylePack] || STYLE_PACKS.cozy_cartoon;
  return {
    style_pack: packInfo.id,
    family: packInfo.family,
    lineWeight: packInfo.lineWeight,
    palette: [...packInfo.palette],
    pixel: packInfo.pixel,
    outline: packInfo.fallbackSvg.outline,
    perspective: packInfo.perspective,
  };
}

export function characterBackgroundCompatibility(characterStyle, backgroundStyle, mode = 'prefer') {
  const character = characterStyle || 'riggable_puppet';
  return stylesCompatible(character, backgroundStyle, mode);
}

export function buildCompatibilityMatrix(mode = 'prefer') {
  const ids = [...UPSTREAM_STYLE_PACK_IDS, 'riggable_puppet'];
  const matrix = {};
  for (const a of ids) {
    matrix[a] = {};
    for (const b of ids) matrix[a][b] = stylesCompatible(a, b, mode);
  }
  return { mode: normalizeStyleMode(mode), families: STYLE_FAMILIES, packs: STYLE_PACKS, matrix };
}

export function assertNoArbitraryMix(styleIds, mode = 'prefer') {
  const unique = [...new Set((styleIds || []).filter(Boolean))];
  const resolved = normalizeStyleMode(mode);
  if (unique.length <= 1) return { ok: true, mode: resolved, conflicts: [] };
  const conflicts = [];
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const result = stylesCompatible(unique[i], unique[j], resolved);
      if (!result.ok) conflicts.push({ a: unique[i], b: unique[j], reason: result.reason });
    }
  }
  return { ok: conflicts.length === 0, mode: resolved, conflicts };
}
