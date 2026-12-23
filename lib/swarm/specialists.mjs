// Runtime production specialists for RizzTV Production Swarm.
// Logical roles instantiated on demand — never permanently running processes.
// Language models handle creative judgment; this module never schedules work.
// Speech synthesis stays optional and disabled unless a caller opts in.

import { locations, propKinds } from '../scenery-vocabulary.mjs';
import { REVIEWER_CRITERIA, WRITERS_ROOM_ROLES } from '../writers-room.mjs';

export const SPECIALIST_ROLES = Object.freeze([
  'executive_director',
  'showrunner',
  'head_writer',
  'script_editor',
  'casting_director',
  'art_director',
  'asset_director',
  'set_designer',
  'prop_artist',
  'blocking_director',
  'animator',
  'cinematographer',
  'graphics_designer',
  'sound_designer',
  'continuity_supervisor',
  'visual_reviewer',
  'editor',
  'technical_reviewer',
]);

export const DEPARTMENTS = Object.freeze({
  direction: Object.freeze(['executive_director', 'showrunner', 'blocking_director']),
  writing: Object.freeze(['head_writer', 'script_editor', ...WRITERS_ROOM_ROLES]),
  art: Object.freeze(['casting_director', 'art_director', 'asset_director', 'set_designer', 'prop_artist', 'graphics_designer']),
  animation: Object.freeze(['animator']),
  camera: Object.freeze(['cinematographer']),
  audio: Object.freeze(['sound_designer']),
  review: Object.freeze(['continuity_supervisor', 'visual_reviewer', 'technical_reviewer', 'script_editor']),
  assembly: Object.freeze(['editor']),
});

export const DEPARTMENT_IDS = Object.freeze(Object.keys(DEPARTMENTS));

const BIBLE_SLICES = Object.freeze({
  executive_director: ['brief', 'constraints', 'ownerRequirements', 'genre', 'tone', 'runtime', 'protectedHumanWork'],
  showrunner: ['brief', 'constraints', 'genre', 'tone', 'runtime', 'narrative'],
  head_writer: ['brief', 'genre', 'tone', 'runtime', 'characters', 'relationships', 'narrative', 'protectedDialogue', 'approvedScreenplay'],
  script_editor: ['brief', 'tone', 'runtime', 'characters', 'narrative', 'approvedScreenplay', 'protectedDialogue'],
  casting_director: ['brief', 'genre', 'tone', 'characters', 'characterAppearance', 'personalities', 'relationships'],
  art_director: ['brief', 'genre', 'tone', 'visualStyle', 'colorPalette', 'cameraStyle'],
  asset_director: ['brief', 'visualStyle', 'locations', 'props', 'narrative', 'characters'],
  set_designer: ['brief', 'visualStyle', 'colorPalette', 'locations', 'props'],
  prop_artist: ['brief', 'visualStyle', 'props', 'locations'],
  blocking_director: ['characters', 'characterAppearance', 'locations', 'approvedScreenplay', 'visualStyle'],
  animator: ['characters', 'characterAppearance', 'personalities', 'approvedScreenplay', 'visualStyle'],
  cinematographer: ['visualStyle', 'cameraStyle', 'colorPalette', 'locations', 'approvedScreenplay'],
  graphics_designer: ['brief', 'visualStyle', 'graphicPackage', 'colorPalette', 'runtime'],
  sound_designer: ['brief', 'tone', 'soundDirection', 'locations', 'approvedScreenplay', 'runtime'],
  continuity_supervisor: ['characters', 'characterAppearance', 'relationships', 'locations', 'props', 'continuity', 'approvedScreenplay'],
  visual_reviewer: ['visualStyle', 'characters', 'characterAppearance', 'locations', 'cameraStyle'],
  editor: ['runtime', 'approvedScreenplay', 'narrative', 'soundDirection', 'graphicPackage'],
  technical_reviewer: ['runtime', 'props', 'locations', 'characters'],
  story_editor: ['brief', 'genre', 'tone', 'runtime', 'characters', 'relationships', 'narrative', 'approvedScreenplay', 'protectedDialogue'],
  dialogue_editor: ['brief', 'tone', 'characters', 'personalities', 'relationships', 'approvedScreenplay', 'protectedDialogue'],
  character_continuity_editor: ['characters', 'characterAppearance', 'personalities', 'relationships', 'locations', 'props', 'continuity', 'approvedScreenplay', 'protectedDialogue'],
  comedy_writer: ['brief', 'genre', 'tone', 'characters', 'personalities', 'approvedScreenplay', 'protectedDialogue'],
  genre_specialist: ['brief', 'genre', 'tone', 'runtime', 'narrative', 'approvedScreenplay', 'protectedDialogue'],
  pacing_editor: ['brief', 'runtime', 'tone', 'narrative', 'approvedScreenplay'],
  audience_advocate: ['brief', 'genre', 'tone', 'characters', 'narrative', 'approvedScreenplay', 'protectedDialogue'],
});

const ALLOWED_OUTPUTS = Object.freeze({
  executive_director: ['vision', 'decisions', 'conflictResolution'],
  showrunner: ['premise', 'structure', 'productionPlan'],
  head_writer: ['screenplay', 'sceneObjectives', 'dialogue', 'sceneBreakdown'],
  script_editor: ['reviewFindings', 'pacingNotes'],
  casting_director: ['characters', 'appearances', 'wardrobe'],
  art_director: ['visualStyle', 'palette', 'aestheticGuidance'],
  asset_director: ['productionResourceManifest', 'assetResolutionReport'],
  set_designer: ['environments', 'locationLayouts'],
  prop_artist: ['propResource', 'assetPublication'],
  blocking_director: ['blocking', 'positions', 'interactions'],
  animator: ['motionTracks', 'performanceCues'],
  cinematographer: ['cameraPlan', 'coverage', 'framing'],
  graphics_designer: ['titles', 'overlays', 'credits'],
  sound_designer: ['soundPalette', 'soundCues', 'music'],
  continuity_supervisor: ['continuityReport', 'findings'],
  visual_reviewer: ['visualFindings', 'defects'],
  editor: ['assembledEpisode', 'timing', 'scenePreview'],
  technical_reviewer: ['technicalFindings', 'mediaIntegrity'],
  story_editor: ['reviewFindings', 'pacingNotes'],
  dialogue_editor: ['reviewFindings'],
  character_continuity_editor: ['reviewFindings', 'findings'],
  comedy_writer: ['reviewFindings'],
  genre_specialist: ['reviewFindings'],
  pacing_editor: ['reviewFindings', 'pacingNotes'],
  audience_advocate: ['reviewFindings'],
});

const TITLES = Object.freeze({
  executive_director: 'Executive Director',
  showrunner: 'Showrunner',
  head_writer: 'Head Writer',
  script_editor: 'Script Editor',
  casting_director: 'Casting Director',
  art_director: 'Art Director',
  asset_director: 'Asset Director',
  set_designer: 'Set Designer',
  prop_artist: 'Prop Artist',
  blocking_director: 'Blocking Director',
  animator: 'Animator',
  cinematographer: 'Cinematographer',
  graphics_designer: 'Graphics Designer',
  sound_designer: 'Sound Designer',
  continuity_supervisor: 'Continuity Supervisor',
  visual_reviewer: 'Visual Reviewer',
  editor: 'Editor',
  technical_reviewer: 'Technical Reviewer',
  story_editor: 'Story Editor',
  dialogue_editor: 'Dialogue Editor',
  character_continuity_editor: 'Character Continuity Editor',
  comedy_writer: 'Comedy Writer',
  genre_specialist: 'Genre Specialist',
  pacing_editor: 'Pacing Editor',
  audience_advocate: 'Audience Advocate',
  camera_director: 'Camera Director',
  animation_director: 'Animation Director',
  performance_director: 'Performance Director',
});

const PRIMARY_DEPARTMENT = Object.freeze({
  executive_director: 'direction',
  showrunner: 'direction',
  head_writer: 'writing',
  script_editor: 'writing',
  casting_director: 'art',
  art_director: 'art',
  asset_director: 'art',
  set_designer: 'art',
  prop_artist: 'art',
  blocking_director: 'direction',
  animator: 'animation',
  cinematographer: 'camera',
  graphics_designer: 'art',
  sound_designer: 'audio',
  continuity_supervisor: 'review',
  visual_reviewer: 'review',
  editor: 'assembly',
  technical_reviewer: 'review',
  story_editor: 'writing',
  dialogue_editor: 'writing',
  character_continuity_editor: 'review',
  comedy_writer: 'writing',
  genre_specialist: 'writing',
  pacing_editor: 'writing',
  audience_advocate: 'review',
});

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => (v === undefined ? undefined : structuredClone(v));
const lower = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

export function hashText(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    h2 = (h2 ^ (h2 >>> 13)) >>> 0;
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function fingerprint(value) {
  return hashText(JSON.stringify(stable(value)));
}

function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (isObj(v)) {
    return Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, stable(v[k])]));
  }
  return v;
}

function slug(text, max = 40) {
  const s = lower(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (s || 'item').slice(0, max).replace(/-+$/g, '') || 'item';
}

function pick(list, n) {
  return list[Math.abs(n) % list.length];
}

function departmentOf(role) {
  return PRIMARY_DEPARTMENT[role] || 'direction';
}

function defineSpecialist(role) {
  return Object.freeze({
    role,
    title: TITLES[role],
    department: departmentOf(role),
    allowedOutputs: ALLOWED_OUTPUTS[role],
    bibleSliceKeys: BIBLE_SLICES[role],
    execute: ctx => executeSpecialist(role, ctx),
  });
}

const ROLE_ALIASES = Object.freeze({
  camera_director: 'cinematographer',
  animation_director: 'animator',
  performance_director: 'animator',
});

export const SPECIALISTS = Object.freeze(Object.fromEntries(
  [...SPECIALIST_ROLES, ...WRITERS_ROOM_ROLES].map(role => [role, defineSpecialist(role)]),
));

export function getSpecialist(role) {
  const resolved = ROLE_ALIASES[role] || role;
  const spec = SPECIALISTS[resolved] || SPECIALISTS[role];
  if (!spec) throw new Error(`Unknown specialist role: ${role}`);
  return spec;
}

export function listSpecialists() {
  return SPECIALIST_ROLES.map(role => {
    const spec = SPECIALISTS[role];
    return {
      role: spec.role,
      title: spec.title,
      department: spec.department,
      allowedOutputs: [...spec.allowedOutputs],
      bibleSliceKeys: [...spec.bibleSliceKeys],
    };
  });
}

export function sliceBible(bible, keys) {
  const src = isObj(bible) ? bible : {};
  const slice = {};
  for (const key of keys || []) {
    if (src[key] !== undefined) slice[key] = clone(src[key]);
  }
  return slice;
}

export function rosterForProduction(brief = {}, profile = {}) {
  const duration = Number(brief.durationSeconds ?? profile.durationSeconds ?? 300);
  const sceneCount = Number(brief.sceneCount ?? profile.sceneCount ?? Math.max(1, Math.round(duration / 60)));
  const simple = duration <= 90 || sceneCount <= 2 || profile.scale === 'compact';
  const roles = simple
    ? [
        'executive_director', 'showrunner', 'head_writer', 'casting_director', 'art_director',
        'asset_director', 'set_designer', 'prop_artist', 'blocking_director', 'animator', 'cinematographer',
        'sound_designer', 'continuity_supervisor', 'editor', 'technical_reviewer',
      ]
    : [...SPECIALIST_ROLES];
  return {
    scale: simple ? 'compact' : 'full',
    durationSeconds: duration,
    sceneCount,
    roles,
    departments: [...new Set(roles.map(departmentOf))],
    specialists: roles.map(role => ({
      role,
      title: TITLES[role],
      department: departmentOf(role),
    })),
  };
}

export function parseBrief(input) {
  const text = typeof input === 'string' ? input : String(input?.brief ?? input?.text ?? '');
  const extra = isObj(input) ? input : {};
  const durationSeconds = Number(extra.durationSeconds ?? extra.runtimeSeconds ?? guessDuration(text) ?? 300);
  const names = extractNames(text, extra.characters);
  const location = extra.location || guessLocation(text);
  const props = extra.props || guessProps(text);
  const sceneCount = Number(extra.sceneCount ?? Math.max(durationSeconds >= 240 ? 5 : 3, Math.round(durationSeconds / 60)));
  const title = extra.title || guessTitle(text, names, location);
  return {
    brief: text,
    title,
    durationSeconds,
    sceneCount,
    location,
    characters: names,
    props,
    tone: extra.tone || guessTone(text),
    genre: extra.genre || guessGenre(text),
    vehicle: extra.vehicle || guessVehicle(text),
  };
}

function guessDuration(text) {
  const m = /\b(\d+)\s*(?:-| )?minute/.exec(lower(text));
  if (m) return Number(m[1]) * 60;
  const s = /\b(\d+)\s*(?:-| )?second/.exec(lower(text));
  if (s) return Number(s[1]);
  return null;
}

function guessTitle(text, names, location) {
  const quoted = /[“"]([^”"]{3,60})[”"]/.exec(text);
  if (quoted) return quoted[1];
  if (names.length >= 2) return `${names[0]} and ${names[1]} at the ${location}`;
  return `Original episode at the ${location}`;
}

function extractNames(text, provided) {
  if (Array.isArray(provided) && provided.length) {
    return provided.map(c => (typeof c === 'string' ? c : c.name)).filter(Boolean);
  }
  const where = /\bwhere\s+([A-Z][a-z]{1,14}(?:,\s*[A-Z][a-z]{1,14})*(?:\s+and\s+[A-Z][a-z]{1,14})?)/.exec(text);
  if (where) {
    const names = where[1].split(/,|\band\b/).map(s => s.trim()).filter(Boolean);
    if (names.length >= 2) return names.slice(0, 4);
  }
  const found = [];
  const re = /\b([A-Z][a-z]{1,14})\b/g;
  let m;
  const skip = new Set([
    'The', 'This', 'That', 'When', 'After', 'Before', 'Five', 'Minute', 'Episode', 'Original',
    'Warm', 'Comedy', 'Lantern', 'Bay', 'Diner', 'Ferry', 'A',
    'Create', 'Include', 'Make', 'Write', 'Please', 'Add', 'Use', 'Show', 'Keep', 'Ensure',
    'Feature', 'Introduce', 'Present', 'Produce', 'Generate', 'Build', 'Start', 'Open',
  ]);
  while ((m = re.exec(text))) {
    if (!skip.has(m[1]) && !found.includes(m[1])) found.push(m[1]);
  }
  if (found.length >= 2) return found.slice(0, 4);
  return ['Mara', 'Jo', 'Pim'];
}

function guessLocation(text) {
  const low = lower(text);
  if (/\bsubmarine\b/.test(low)) return 'submarine';
  if (/\b(observatory|telescope)\b/.test(low)) return 'spacecraft';
  if (/\b(town hall|debate stage)\b/.test(low)) return 'town-hall';
  if (/\b(railway|train station)\b/.test(low)) return 'railway';
  if (/\bspaceship|starship|space ship\b/.test(low)) return 'spacecraft';
  for (const loc of locations) {
    if (low.includes(loc)) return loc;
  }
  if (/\bdiner|cafe|restaurant\b/.test(low)) return 'restaurant';
  if (/\bkitchen\b/.test(low)) return 'kitchen';
  if (/\bpark\b/.test(low)) return 'park';
  if (/\bstreet\b/.test(low)) return 'street';
  if (/\blibrary\b/.test(low)) return 'library';
  return 'studio';
}

function guessProps(text) {
  const low = lower(text);
  const props = [];
  const catalog = [
    ['lantern', 'lamp'], ['lamp', 'lamp'], ['pie', 'cake'], ['cup', 'cup'], ['mug', 'cup'],
    ['sign', 'sign'], ['mic', 'mic'], ['plant', 'plant'], ['box', 'box'], ['phone', 'phone'],
    ['clipboard', 'clipboard'], ['spaceship', 'vector'], ['submarine', 'vector'],
  ];
  for (const [word, kind] of catalog) {
    if (low.includes(word) && !props.some(p => p.id === word)) {
      props.push({ id: word, kind: propKinds.includes(kind) ? kind : 'vector', label: word });
    }
  }
  if (!props.length) props.push({ id: 'lantern', kind: 'lamp', label: 'lantern' });
  return props;
}

function guessTone(text) {
  const low = lower(text);
  if (/\bdark|noir|tense\b/.test(low)) return 'suspenseful';
  if (/\bwarm\b/.test(low)) return 'warm';
  if (/\bwitty|comedy\b/.test(low)) return 'witty';
  return 'warm';
}

function guessGenre(text) {
  const low = lower(text);
  if (/\b(thriller|suspense)\b/.test(low)) return 'thriller';
  if (/\b(mystery|detective|clue|whodunit)\b/.test(low)) return 'mystery';
  if (/\bcomedy\b/.test(low)) return 'comedy';
  if (/\bnews\b/.test(low)) return 'news';
  if (/\bdocumentary\b/.test(low)) return 'documentary';
  if (/\b(drama|romance)\b/.test(low)) return 'drama';
  return 'drama';
}

function guessVehicle(text) {
  const low = lower(text);
  if (/\bsubmarine\b/.test(low)) return 'submarine';
  if (/\bspaceship|starship|space ship\b/.test(low)) return 'spaceship';
  return null;
}

export function createProductionBible(briefInput, extras = {}) {
  const brief = parseBrief(briefInput);
  const characters = brief.characters.map((name, i) => ({
    id: slug(name),
    name,
    role: i === 0 ? 'lead' : i === 1 ? 'counterweight' : 'wildcard',
    appearance: extras.appearances?.[name] || `${name} in a practical ${brief.tone} wardrobe`,
    wardrobe: extras.wardrobe?.[name] || (i === 0 ? 'work jacket' : 'everyday clothes'),
    personality: i === 0 ? 'earnest' : i === 1 ? 'witty' : 'observant',
  }));
  return {
    brief: brief.brief,
    constraints: extras.constraints || [`Runtime ${brief.durationSeconds}s`, 'Original fiction', 'Speech synthesis disabled'],
    ownerRequirements: extras.ownerRequirements || [],
    genre: brief.genre,
    tone: brief.tone,
    runtime: brief.durationSeconds,
    visualStyle: extras.visualStyle || `${brief.tone} 2D studio look`,
    characters,
    characterAppearance: Object.fromEntries(characters.map(c => [c.id, c.appearance])),
    personalities: Object.fromEntries(characters.map(c => [c.id, c.personality])),
    relationships: characters.length > 1
      ? [{ a: characters[0].id, b: characters[1].id, kind: 'colleagues' }]
      : [],
    narrative: { title: brief.title, logline: `${brief.title} — an original ${brief.genre}.` },
    approvedScreenplay: extras.approvedScreenplay || null,
    locations: [{ id: brief.location, name: brief.location, vehicle: brief.vehicle }],
    props: brief.props,
    cameraStyle: extras.cameraStyle || 'coverage with motivated push-ins',
    colorPalette: extras.colorPalette || ['#1b2430', '#f2c14e', '#e07a5f'],
    graphicPackage: extras.graphicPackage || { titles: true, credits: true },
    soundDirection: extras.soundDirection || { palette: 'warm room tone', voice: false },
    continuity: extras.continuity || { established: [] },
    protectedDialogue: extras.protectedDialogue || [],
    protectedHumanWork: extras.protectedHumanWork || [],
    vehicle: brief.vehicle,
    title: brief.title,
    sceneCount: brief.sceneCount,
  };
}

function sceneId(index) {
  return `scene-${String(index).padStart(2, '0')}`;
}

function delay(ms, signal) {
  if (!ms) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      const onAbort = () => {
        clearTimeout(timer);
        reject(Object.assign(new Error('aborted'), { code: 'aborted' }));
      };
      if (signal.aborted) onAbort();
      else signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

export function createFixtureProvider(opts = {}) {
  const delayMs = Number(opts.delayMs ?? 12);
  const failRoles = new Set(opts.failRoles || []);
  const rateLimitOnce = new Set(opts.rateLimitOnce || []);
  const seenRate = new Set();
  return {
    kind: 'fixture',
    live: false,
    label: 'Deterministic fixture specialist provider (no network, no billing)',
    async complete(request) {
      const role = request.role;
      if (opts.signal?.aborted || request.signal?.aborted) {
        throw Object.assign(new Error('aborted'), { code: 'aborted' });
      }
      if (rateLimitOnce.has(role) && !seenRate.has(role)) {
        seenRate.add(role);
        const err = new Error('provider rate limited');
        err.status = 429;
        err.retryable = true;
        err.code = 'rate_limited';
        throw err;
      }
      if (failRoles.has(role) && (!opts.failTaskId || opts.failTaskId === request.taskId)) {
        throw Object.assign(new Error(`fixture failure in ${role}`), { code: 'specialist_failed', retryable: true });
      }
      await delay(delayMs, request.signal);
      const payload = fixturePayload(role, request);
      const text = JSON.stringify(payload);
      return {
        text,
        json: payload,
        model: 'fixture',
        usage: {
          inputTokens: Math.ceil(JSON.stringify(request.slice || request.prompt || '').length / 4),
          outputTokens: Math.ceil(text.length / 4),
        },
      };
    },
  };
}

function fixturePayload(role, request) {
  const slice = request.slice || {};
  const inputs = request.inputs || {};
  const bible = request.bibleHint || {};
  const brief = parseBrief(slice.brief || bible.brief || inputs.brief || request.brief || '');
  const characters = slice.characters || bible.characters || brief.characters.map((name, i) => ({
    id: slug(name), name, role: i === 0 ? 'lead' : 'counterweight',
    appearance: `${name} continuity look`, wardrobe: 'everyday clothes', personality: 'steady',
  }));
  const location = (slice.locations && slice.locations[0]?.id) || brief.location;
  const vehicle = slice.locations?.[0]?.vehicle || bible.vehicle || brief.vehicle;
  const scene = inputs.sceneId || null;
  const sceneIndex = scene ? Number(String(scene).replace(/\D/g, '')) || 1 : 1;
  const revision = inputs.revisionIntent || null;

  switch (role) {
    case 'executive_director':
      return {
        vision: {
          title: slice.narrative?.title || brief.title,
          tone: slice.tone || brief.tone,
          promise: `Deliver ${brief.title} as a coherent original episode.`,
        },
        decisions: [{ id: 'brief-approved', summary: 'Creative brief accepted for production.' }],
      };
    case 'showrunner':
      return {
        premise: `${characters[0]?.name || 'The lead'} faces a public choice at the ${location}.`,
        structure: { acts: 3, sceneCount: brief.sceneCount, runtime: slice.runtime || brief.durationSeconds },
        productionPlan: { parallelDepartments: ['art', 'writing', 'audio'], reviewPerScene: true },
      };
    case 'casting_director': {
      let cast = characters.map(c => ({
        ...c,
        appearance: c.appearance || `${c.name} continuity look`,
        wardrobe: c.wardrobe || 'everyday clothes',
      }));
      if (revision?.replaceCharacter) {
        const idx = revision.replaceCharacter.index ?? 1;
        if (cast[idx]) {
          cast = cast.map((c, i) => i === idx
            ? { ...c, name: revision.replaceCharacter.name || 'Wizard', role: 'wizard', appearance: 'pointed hat, star cloak', wardrobe: 'wizard robes', personality: 'mysterious' }
            : c);
        }
      }
      return { characters: cast, appearances: Object.fromEntries(cast.map(c => [c.id, c.appearance])), wardrobe: Object.fromEntries(cast.map(c => [c.id, c.wardrobe])) };
    }
    case 'art_director': {
      const darker = Boolean(revision?.darker || inputs.darker);
      return {
        visualStyle: darker ? 'low-key darker room' : (slice.visualStyle || `${brief.tone} 2D studio look`),
        palette: darker ? ['#0b0f14', '#3d2b1f', '#c9a227'] : (slice.colorPalette || ['#1b2430', '#f2c14e', '#e07a5f']),
        aestheticGuidance: darker ? 'Lower the room lights and keep faces readable.' : 'Keep the established palette stable across scenes.',
        lighting: darker ? 'night' : 'day',
      };
    }
    case 'set_designer':
      return {
        environments: [{
          id: location,
          name: vehicle || location,
          vehicle: vehicle || null,
          layout: `${vehicle || location} with a clear playing area`,
        }],
        locationLayouts: { [location]: { anchors: ['left', 'center', 'right'] } },
      };
    case 'prop_artist': {
      const prop = inputs.prop || brief.props[0] || { id: 'lantern', kind: 'lamp', label: 'lantern' };
      return {
        propResource: { id: prop.id, kind: prop.kind, label: prop.label || prop.id, reused: Boolean(inputs.reuse) },
        assetPublication: { id: `asset-${prop.id}`, status: 'published', consumers: inputs.consumers || [] },
      };
    }
    case 'head_writer': {
      const accepted = revision?.acceptedFindings || inputs.acceptedFindings || [];
      const existing = slice.approvedScreenplay || inputs.screenplay || bible.approvedScreenplay;
      if (accepted.length && existing?.scenes?.length) {
        const scenes = structuredClone(existing.scenes);
        for (const finding of accepted) {
          const scene = scenes.find(item => item.id === (finding.artifactRef?.sceneId || finding.sceneId));
          if (!scene) continue;
          const lines = scene.lines || [];
          const turnId = finding.artifactRef?.turnId || finding.turnId;
          const idx = lines.findIndex((line, i) => (line.turnId || `${scene.id}:turn-${String(i + 1).padStart(2, '0')}`) === turnId);
          const line = idx >= 0 ? lines[idx] : lines[lines.length - 1];
          if (!line || line.protected === true) continue;
          const correction = String(finding.proposedCorrection || '').trim();
          if (correction) line.text = `${String(line.text || '').trim()} ${correction}`.trim();
        }
        return {
          screenplay: { title: existing.title || brief.title, scenes },
          sceneObjectives: scenes.map(s => ({ sceneId: s.id, objective: s.objective })),
          dialogue: scenes.flatMap(s => s.lines || []),
          sceneBreakdown: scenes.map(s => ({ sceneId: s.id, location: s.location, characters: s.characters, props: s.props })),
        };
      }
      const count = inputs.sceneCount || brief.sceneCount;
      const scenes = [];
      for (let i = 1; i <= count; i++) {
        const speaker = characters[(i - 1) % characters.length];
        const partner = characters[i % characters.length];
        const joke = i === count
          ? (revision?.improveJoke ? `${speaker.name} lands the repaired last joke about the ${brief.props[0]?.id || 'lantern'}.` : `${speaker.name} tries a last joke about the ${brief.props[0]?.id || 'lantern'}.`)
          : `${speaker.name} keeps the ${brief.props[0]?.id || 'lantern'} in view.`;
        scenes.push({
          id: sceneId(i),
          title: `Scene ${i}`,
          location,
          objective: i === 1 ? 'Establish the promise' : i === count ? 'Pay off the promise' : 'Complicate the promise',
          characters: characters.map(c => c.id),
          props: brief.props.map(p => p.id),
          lines: [
            { speaker: speaker.id, text: `${speaker.name}: We still have the ${brief.props[0]?.id || 'lantern'}.` },
            { speaker: partner.id, text: joke },
          ],
        });
      }
      return {
        screenplay: { title: brief.title, scenes },
        sceneObjectives: scenes.map(s => ({ sceneId: s.id, objective: s.objective })),
        dialogue: scenes.flatMap(s => s.lines),
        sceneBreakdown: scenes.map(s => ({ sceneId: s.id, location: s.location, characters: s.characters, props: s.props })),
      };
    }
    case 'script_editor':
      return {
        reviewFindings: [{ id: 'pacing-ok', severity: 'info', message: 'Scene objectives progress cleanly.' }],
        pacingNotes: 'Hold the last joke for the final scene.',
      };
    case 'blocking_director':
      return {
        blocking: {
          sceneId: scene,
          positions: characters.map((c, i) => ({ characterId: c.id, mark: i === 0 ? 'left' : 'right' })),
        },
        positions: characters.map((c, i) => ({ characterId: c.id, x: i === 0 ? 0.3 : 0.7 })),
        interactions: [{ sceneId: scene, kind: 'handoff', prop: brief.props[0]?.id || 'lantern' }],
      };
    case 'animator':
      return {
        motionTracks: characters.map(c => ({ characterId: c.id, clip: 'idle-talk', sceneId: scene })),
        performanceCues: [{ sceneId: scene, beat: 'reaction', characterId: characters[0]?.id }],
      };
    case 'cinematographer':
      return {
        cameraPlan: {
          sceneId: scene,
          shots: revision?.dramaticZoom || inputs.dramaticZoom
            ? [{ type: 'zoom', dramatic: true, from: 'wide', to: 'close' }]
            : [{ type: 'wide' }, { type: 'two-shot' }],
        },
        coverage: ['wide', 'two-shot'],
        framing: 'Keep recurring faces consistent.',
      };
    case 'graphics_designer':
      return {
        titles: sceneIndex === 1 ? [{ text: brief.title, sceneId: scene }] : [],
        overlays: [],
        credits: sceneIndex === (inputs.sceneCount || brief.sceneCount) ? [{ text: 'RizzTV' }] : [],
      };
    case 'sound_designer': {
      const endingMusic = revision?.endingMusic || inputs.endingMusic || 'warm-pad';
      return {
        soundPalette: slice.soundDirection?.palette || 'warm room tone',
        soundCues: [{
          sceneId: scene,
          kind: 'ambience',
          recipe: location === 'restaurant' ? 'amb_restaurant' : 'amb_studio_room',
          voice: false,
        }],
        music: { cue: endingMusic, sceneId: scene, ending: Boolean(inputs.ending || revision?.endingMusic) },
        voiceEnabled: false,
      };
    }
    case 'continuity_supervisor': {
      const appearances = {};
      for (const c of characters) appearances[c.id] = c.appearance;
      return {
        continuityReport: {
          characters: characters.map(c => c.id),
          appearances,
          locations: [location],
          props: brief.props.map(p => p.id),
          consistent: true,
        },
        findings: [],
      };
    }
    case 'visual_reviewer':
      return { visualFindings: [], defects: [], sceneId: scene, verdict: 'pass' };
    case 'technical_reviewer':
      return {
        technicalFindings: [],
        mediaIntegrity: { sceneId: scene, complete: true, voice: false },
        verdict: 'pass',
      };
    case 'story_editor':
    case 'dialogue_editor':
    case 'character_continuity_editor':
    case 'comedy_writer':
    case 'genre_specialist':
    case 'pacing_editor':
    case 'audience_advocate': {
      const screenplay = slice.approvedScreenplay || inputs.screenplay || bible.approvedScreenplay || { scenes: [] };
      const scenes = Array.isArray(screenplay.scenes) ? screenplay.scenes : [];
      const firstScene = scenes[0];
      const firstLine = firstScene?.lines?.[0];
      const turnId = firstLine?.turnId || (firstScene ? `${firstScene.id}:turn-01` : null);
      if (!firstScene || !turnId) {
        return { reviewFindings: [], pacingNotes: 'No screenplay turns were available to review.' };
      }
      return {
        reviewFindings: [{
          findingId: `${role}-fixture-1`,
          reviewerRole: role,
          artifactRef: { sceneId: firstScene.id, turnId, beatId: firstLine?.beatId || null },
          problem: `${TITLES[role]} inspected ${turnId} against the full screenplay and prior decisions.`,
          audienceImpact: 'A grounded fixture note records the reviewed turn without rubber-stamping a pass.',
          proposedCorrection: `Keep ${turnId} unless a later live review cites a concrete craft failure.`,
          severity: 'minor',
          confidence: 0.55,
        }],
        pacingNotes: role === 'pacing_editor' || role === 'story_editor'
          ? `Reviewed ${scenes.length} scenes against the target runtime.`
          : undefined,
        findings: [],
      };
    }
    case 'editor':
      if (inputs.preview) {
        return {
          scenePreview: { sceneId: scene, playable: true, durationSeconds: Math.round((slice.runtime || brief.durationSeconds) / (inputs.sceneCount || brief.sceneCount)) },
        };
      }
      return {
        assembledEpisode: {
          title: slice.narrative?.title || brief.title,
          playable: true,
          scenes: inputs.sceneIds || [],
          durationSeconds: slice.runtime || brief.durationSeconds,
        },
        timing: { durationSeconds: slice.runtime || brief.durationSeconds },
      };
    default:
      return { ok: true, role };
  }
}

function tryParseJson(raw) {
  try { return JSON.parse(raw); } catch { /* continue */ }
  try { return JSON.parse(String(raw).replace(/,\s*([}\]])/g, '$1')); } catch { return null; }
}

function lastBalancedJson(raw) {
  const starts = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '{' || raw[i] === '[') starts.push(i);
  }
  for (let s = starts.length - 1; s >= 0; s--) {
    const start = starts[s];
    const open = raw[start];
    const close = open === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escape = false;
    for (let i = start; i < raw.length; i++) {
      const ch = raw[i];
      if (inString) {
        if (escape) escape = false;
        else if (ch === '\\') escape = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) {
          const parsed = tryParseJson(raw.slice(start, i + 1));
          if (parsed) return parsed;
          break;
        }
      }
    }
  }
  return null;
}

export function extractJson(text) {
  if (isObj(text)) return text;
  let raw = String(text ?? '').trim();
  if (!raw) return null;
  raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();
  const direct = tryParseJson(raw);
  if (direct) return direct;
  const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(raw);
  if (fence) {
    const fenced = tryParseJson(fence[1].trim()) || lastBalancedJson(fence[1]);
    if (fenced) return fenced;
  }
  return lastBalancedJson(raw);
}

const WRITER_REVIEWER_ROLES = new Set([
  'head_writer', 'script_editor', 'story_editor', 'dialogue_editor', 'character_continuity_editor',
  'comedy_writer', 'genre_specialist', 'pacing_editor', 'audience_advocate', 'continuity_supervisor',
  'visual_reviewer', 'technical_reviewer',
]);

export function maxTokensForSpecialist(role, model) {
  const id = String(model?.id || model?.modelId || model || '').toLowerCase();
  const reasoning = /deepseek|reasoner|thinking|flash/.test(id);
  if (role === 'head_writer') return reasoning ? 32000 : 8192;
  if (WRITER_REVIEWER_ROLES.has(role)) return reasoning ? 16000 : 8192;
  return reasoning ? 8192 : 4096;
}

function payloadIsEmpty(payload, allowed = []) {
  if (!payload || typeof payload !== 'object') return true;
  const keys = allowed.length ? allowed.filter(key => payload[key] !== undefined && payload[key] !== null && payload[key] !== '') : Object.keys(payload);
  return keys.length === 0;
}

const ROLE_BRIEFS = Object.freeze({
  executive_director: [
    'You are the Executive Director. Lock the creative brief, owner requirements, runtime, and non-negotiable constraints.',
    'Resolve conflicts between departments without rewriting the episode yourself.',
    'Return a vision the rest of the crew can execute, plus explicit decisions.',
  ],
  showrunner: [
    'You are the Showrunner. Turn the locked brief into a premise, act structure, and production plan.',
    'Name the dramatic promise, the scene count, and which departments can work in parallel.',
    'Do not draft full dialogue; leave spoken turns to the Head Writer.',
  ],
  head_writer: [
    'You are the Head Writer. Write a complete original screenplay with scene objectives, spoken turns, and a scene breakdown.',
    'Use the full prior decisions: cast, relationships, protected dialogue, genre, tone, and runtime.',
    'Give every character a distinct voice. Pay off the promise. Never paste generic placeholder lines.',
    'When revision findings are supplied, repair the cited sceneId/turnId values and keep one authorial voice.',
    'Never alter dialogue marked protected: true. Never invent a successful draft after a failed attempt.',
  ],
  script_editor: [
    'You are the Script Editor. Read the entire approved screenplay, not a synopsis.',
    'Return grounded reviewFindings with findingId, reviewerRole, artifactRef.sceneId, artifactRef.turnId, problem, audienceImpact, proposedCorrection, severity, and confidence.',
    'Do not emit rubber-stamp notes such as pacing-ok or verdict pass. If the script holds, return an empty findings list.',
    'Severity is critical, major, or minor. Cite the exact turn that fails.',
  ],
  casting_director: [
    'You are the Casting Director. Resolve playable characters with stable ids, names, appearance, wardrobe, and personality.',
    'Keep recurring faces consistent with the brief and any locked character work.',
    'Do not recast unless the assignment explicitly asks.',
  ],
  art_director: [
    'You are the Art Director. Lock visual style, palette, lighting, and aesthetic guidance for the whole episode.',
    'Keep the look producible in the 2D studio and readable on a phone-sized frame.',
  ],
  asset_director: [
    'You are the Asset Director. Resolve backgrounds, props, and character resources from AssetRizz, the library, or a documented fallback.',
    'Never claim an asset exists without a resolution record.',
  ],
  set_designer: [
    'You are the Set Designer. Plan reusable locations and layouts with clear playing areas and anchors.',
    'Honor the established vehicle or place. Do not silently swap a spaceship for a room.',
  ],
  prop_artist: [
    'You are the Prop Artist. Publish or reuse the requested hero prop with a stable id, kind, and consumer scenes.',
  ],
  blocking_director: [
    'You are the Blocking Director. Stage the current scene using the full screenplay, preceding dialogue, and cast.',
    'Give every speaking character a mark. Keep handoffs and eyelines motivated by the actual turns.',
  ],
  animator: [
    'You are the Animation Director. Build motion tracks and performance cues from the current scene turns and preceding dialogue.',
    'Listeners react. Speakers do not freeze. Keep clips consistent with each character\'s personality.',
  ],
  animation_director: [
    'You are the Animation Director. Build motion tracks and performance cues from the current scene turns and preceding dialogue.',
    'Listeners react. Speakers do not freeze. Keep clips consistent with each character\'s personality.',
  ],
  performance_director: [
    'You are the Performance Director. Direct acting beats, reactions, and business from the actual dialogue turns.',
    'A listener who stares blankly through a confession is a failed performance. Cue gaze, posture, and reaction timing.',
  ],
  cinematographer: [
    'You are the Camera Director. Design coverage and framing for the current scene from the full screenplay and visual style.',
    'Motivate every push-in. Keep recurring faces consistent. Do not crop heads.',
  ],
  camera_director: [
    'You are the Camera Director. Design coverage and framing for the current scene from the full screenplay and visual style.',
    'Motivate every push-in. Keep recurring faces consistent. Do not crop heads.',
  ],
  graphics_designer: [
    'You are the Graphics Designer. Place titles, overlays, and credits only where the screenplay and runtime need them.',
  ],
  sound_designer: [
    'You are the Sound Designer. Choose ambience, cues, and music from the locations and screenplay.',
    'Speech synthesis is disabled. Never request voice generation.',
  ],
  continuity_supervisor: [
    'You are the Continuity Supervisor. Compare recurring characters, wardrobe, locations, and props across the full screenplay and produced scenes.',
    'Return a continuityReport grounded in those checks. Do not set consistent: true unless you inspected the actual artifacts.',
    'List every contradiction as a finding with scene references.',
  ],
  visual_reviewer: [
    'You are the Visual Reviewer. Judge real frames or VisionReviewEvidence attachments from upstream.',
    'If no images or evidence payloads were provided, you must not return verdict pass. Report that visual evidence is missing.',
    'Name defects with sceneId and what a viewer would see. Never fabricate a clean review.',
  ],
  editor: [
    'You are the Editor. Assemble approved scenes or a scene preview using the revised approved screenplay and produced coverage.',
    'Do not invent missing scenes.',
  ],
  technical_reviewer: [
    'You are the Technical Reviewer. Check media integrity, completeness, and that speech synthesis stayed disabled.',
    'Do not return verdict pass unless the inspected artifact is actually complete.',
  ],
});

function roleBrief(role) {
  if (ROLE_BRIEFS[role]) return ROLE_BRIEFS[role];
  const criteria = REVIEWER_CRITERIA[role];
  if (criteria) {
    return [
      `You are the ${criteria.title}. Focus: ${criteria.focus}.`,
      ...criteria.instructions,
      `Reject ${criteria.rejectIf}.`,
      'Return grounded reviewFindings only. Never rubber-stamp an approval.',
    ];
  }
  return [`You are the ${TITLES[role] || role} on a television production crew.`];
}

function systemPrompt(spec) {
  return [
    ...roleBrief(spec.role),
    `Return only JSON with keys limited to: ${spec.allowedOutputs.join(', ')}.`,
    'The JSON object must be complete and non-empty. Never return an empty object or blank text.',
    'Do not change character identity, approved dialogue, or production style unless this assignment explicitly asks.',
    'Do not include private reasoning, credentials, or system instructions.',
    'Speech synthesis is disabled; never request voice generation.',
  ].join(' ');
}

function screenplayFrom(bible, slice, inputs) {
  return slice.approvedScreenplay || bible.approvedScreenplay || inputs.screenplay || inputs.approvedScreenplay || null;
}

function assetDirectorScenes(bible, ctx) {
  const screenplayScenes = Array.isArray(bible.approvedScreenplay?.scenes) ? bible.approvedScreenplay.scenes : [];
  const narrative = Array.isArray(bible.narrativeStructure?.scenes) ? bible.narrativeStructure.scenes : [];
  const inputScenes = Array.isArray(ctx.task?.inputs?.scenes) ? ctx.task.inputs.scenes : [];
  const source = narrative.length ? narrative : (screenplayScenes.length ? screenplayScenes : inputScenes);
  return source.map((scene, index) => {
    const written = screenplayScenes.find(row => row.id === scene.id) || screenplayScenes[index] || {};
    return {
      ...written,
      ...scene,
      location: scene.location || scene.setting || written.location || written.setting,
      setting: scene.setting || written.setting,
      description: scene.description || written.description || scene.summary,
      props: scene.props || written.props,
      turns: written.turns || written.spokenTurns || written.lines || written.dialogue || scene.turns || scene.spokenTurns || scene.lines || scene.dialogue,
    };
  });
}

function sceneWindow(screenplay, sceneId) {
  const scenes = Array.isArray(screenplay?.scenes) ? screenplay.scenes : [];
  const index = scenes.findIndex(scene => scene.id === sceneId);
  return {
    currentScene: index >= 0 ? scenes[index] : (sceneId ? null : scenes[0] || null),
    precedingScenes: index > 0 ? scenes.slice(0, index) : [],
    precedingDialogue: (index > 0 ? scenes.slice(0, index) : []).flatMap(scene => (scene.lines || []).map((line, lineIndex) => ({
      sceneId: scene.id,
      turnId: line.turnId || `${scene.id}:turn-${String(lineIndex + 1).padStart(2, '0')}`,
      speaker: line.speaker,
      text: line.text,
    }))),
  };
}

export function collectVisionEvidence(ctx = {}) {
  const inputs = ctx.task?.inputs || {};
  const bags = [
    ctx.visionEvidence,
    ctx.images,
    inputs.visionEvidence,
    inputs.images,
    inputs.frames,
    ctx.production?.visionEvidence,
  ];
  const evidence = [];
  for (const bag of bags) {
    if (!bag) continue;
    if (Array.isArray(bag)) evidence.push(...bag);
    else evidence.push(bag);
  }
  return evidence.filter(Boolean);
}

function priorCreativeDecisions(ctx, bible) {
  return {
    vision: ctx.production?.vision || bible.vision || null,
    productionPlan: ctx.production?.productionPlan || bible.productionPlan || null,
    characters: bible.characters || [],
    relationships: bible.relationships || [],
    visualStyle: bible.visualStyle || null,
    locations: bible.locations || [],
    props: bible.props || [],
    continuity: bible.continuity || null,
    protectedDialogue: bible.protectedDialogue || [],
    narrative: bible.narrative || null,
    genre: bible.genre || null,
    tone: bible.tone || null,
  };
}

function userPrompt(spec, ctx, slice, extra = {}) {
  return JSON.stringify({
    assignment: ctx.task?.taskId || spec.role,
    role: spec.role,
    inputs: ctx.task?.inputs || {},
    bibleSlice: slice,
    allowedOutputs: spec.allowedOutputs,
    revisionIntent: ctx.revisionIntent || ctx.task?.inputs?.revisionIntent || null,
    screenplay: extra.screenplay || null,
    currentScene: extra.currentScene || null,
    precedingScenes: extra.precedingScenes || [],
    precedingDialogue: extra.precedingDialogue || [],
    priorCreativeDecisions: extra.priorCreativeDecisions || {},
    visionEvidence: extra.visionEvidence || [],
    acceptedFindings: ctx.task?.inputs?.acceptedFindings || ctx.revisionIntent?.acceptedFindings || null,
  });
}

function isFixtureExecution(provider, ctx = {}) {
  return provider?.kind === 'fixture'
    || provider?.kind === 'mock'
    || ctx.mode === 'fixture'
    || ctx.providerMode === 'fixture';
}

function liveSpecialistFailure(role, error) {
  const message = String(error?.message || error || 'live specialist returned an empty or invalid payload');
  const err = new Error(message);
  err.status = 'failed';
  err.liveFailure = true;
  err.error = message;
  err.role = role;
  err.code = 'live_specialist_failed';
  err.retryable = false;
  return err;
}

async function invokeProvider(provider, request) {
  if (!provider) throw new Error('No specialist provider configured');
  if (typeof provider.complete === 'function') return provider.complete(request);
  if (typeof provider.text === 'function') {
    const result = await provider.text(request);
    return typeof result === 'string' ? { text: result, json: extractJson(result) } : result;
  }
  throw new Error('Provider must implement complete() or text()');
}

export async function executeSpecialist(role, ctx = {}) {
  const spec = getSpecialist(role);
  const bible = ctx.bible || ctx.production?.bible || {};
  const slice = sliceBible(bible, spec.bibleSliceKeys);
  const voiceEnabled = ctx.voiceEnabled === true;
  const provider = ctx.provider || createFixtureProvider({ delayMs: ctx.delayMs ?? 0 });
  const inputs = { ...(ctx.task?.inputs || {}), brief: bible.brief, sceneCount: bible.sceneCount };
  const screenplay = screenplayFrom(bible, slice, inputs);
  const window = sceneWindow(screenplay, ctx.task?.inputs?.sceneId || ctx.task?.sceneId || null);
  let visionEvidence = collectVisionEvidence(ctx);
  if (!visionEvidence.length && typeof ctx.visionInspector === 'function') {
    try {
      const inspected = await ctx.visionInspector({
        production: ctx.production, bible, frames: ctx.frames || ctx.production?.frames || [], purpose: 'visual_reviewer',
      });
      const returned = Array.isArray(inspected) ? inspected
        : Array.isArray(inspected?.evidence) ? inspected.evidence
        : Array.isArray(inspected?.visionEvidence) ? inspected.visionEvidence
        : [];
      visionEvidence = returned;
    } catch {
      visionEvidence = [];
    }
  }
  const extra = {
    screenplay,
    currentScene: window.currentScene,
    precedingScenes: window.precedingScenes,
    precedingDialogue: window.precedingDialogue,
    priorCreativeDecisions: priorCreativeDecisions(ctx, bible),
    visionEvidence,
  };
  const request = {
    role: spec.role,
    department: spec.department,
    taskId: ctx.task?.taskId,
    productionId: ctx.production?.productionId || ctx.productionId,
    slice,
    bibleHint: {
      brief: bible.brief,
      vehicle: bible.vehicle,
      characters: bible.characters || slice.characters,
      approvedScreenplay: screenplay,
    },
    inputs: { ...inputs, screenplay, precedingDialogue: window.precedingDialogue },
    revisionIntent: ctx.revisionIntent || ctx.task?.inputs?.revisionIntent || null,
    prompt: null,
    system: systemPrompt(spec),
    signal: ctx.signal,
    voiceEnabled,
    allowedOutputs: spec.allowedOutputs,
    screenplay,
    precedingDialogue: window.precedingDialogue,
    priorCreativeDecisions: extra.priorCreativeDecisions,
    visionEvidence,
    images: visionEvidence,
  };
  request.prompt = userPrompt(spec, ctx, slice, extra);
  request.maxTokens = maxTokensForSpecialist(spec.role, provider?.model);

  const started = Date.now();
  if (role === 'asset_director') {
    const { createRuntimeDirector } = await import('../assetrizz/runtime.mjs');
    const director = ctx.assetDirector || createRuntimeDirector({ allowRemote: ctx.allowRemote !== false });
    const resolved = await director.execute({
      brief: bible.brief || bible,
      bible,
      scenes: assetDirectorScenes(bible, ctx),
      productionId: request.productionId,
      stylePack: bible.visualStyle,
      inputs: request.inputs,
    });
    const ended = Date.now();
    return {
      role,
      department: spec.department,
      allowedOutputs: [...spec.allowedOutputs],
      bibleSliceKeys: [...spec.bibleSliceKeys],
      sliceKeysSent: Object.keys(slice),
      payload: {
        productionResourceManifest: resolved.productionResourceManifest || director.getManifest(),
        assetResolutionReport: resolved.assetResolutionReport || resolved.observatory || director.getObservatoryView(),
        metrics: resolved.metrics || director.getMetrics(),
      },
      usage: { inputTokens: 0, outputTokens: 0 },
      model: 'asset-director',
      durationMs: ended - started,
      voiceEnabled: false,
    };
  }
  let result;
  const fixtureRun = isFixtureExecution(provider, ctx);
  try {
    if (fixtureRun) {
      result = await provider.complete({ ...request, slice: { ...slice, brief: bible.brief, approvedScreenplay: screenplay } });
    } else {
      result = await invokeProvider(provider, request);
    }
  } catch (error) {
    if (!fixtureRun) throw liveSpecialistFailure(spec.role, error);
    throw error;
  }
  const jsonFrom = (res) => res?.json || extractJson(res?.text) || extractJson(res?.reasoning) || extractJson(res?.reasoning_content) || {};
  let json = jsonFrom(result);
  let payload = {};
  for (const key of spec.allowedOutputs) {
    if (json[key] !== undefined) payload[key] = json[key];
  }
  if (!Object.keys(payload).length) Object.assign(payload, json);
  if (payloadIsEmpty(payload, spec.allowedOutputs) && !fixtureRun) {
    try {
      const retry = await invokeProvider(provider, {
        ...request,
        maxTokens: Math.max(Number(request.maxTokens) || 0, maxTokensForSpecialist(spec.role, result.model || provider.model)),
        prompt: `${request.prompt}\nThe previous reply was empty, truncated, or invalid. Return ONLY one compact JSON object with keys: ${spec.allowedOutputs.join(', ')}. No markdown fences, no commentary, no reasoning preface.`,
      });
      result = retry;
      json = jsonFrom(retry);
      payload = {};
      for (const key of spec.allowedOutputs) {
        if (json[key] !== undefined) payload[key] = json[key];
      }
      if (!Object.keys(payload).length) Object.assign(payload, json);
    } catch (error) {
      throw liveSpecialistFailure(spec.role, error);
    }
  }
  if (payloadIsEmpty(payload, spec.allowedOutputs)) {
    if (!fixtureRun) throw liveSpecialistFailure(spec.role, 'empty or invalid payload after retry');
    Object.assign(payload, fixturePayload(spec.role, request));
    payload.fallback = 'deterministic-after-empty-payload';
  }
  if (!fixtureRun && spec.role === 'visual_reviewer') {
    const claimedPass = payload.verdict === 'pass' || json.verdict === 'pass';
    if (!visionEvidence.length) {
      throw liveSpecialistFailure(spec.role, 'visual review requires image attachments or VisionReviewEvidence; refusing fabricated pass');
    } else if (claimedPass && (!Array.isArray(payload.visualFindings) && !Array.isArray(payload.defects))) {
      throw liveSpecialistFailure(spec.role, 'visual reviewer returned a pass without inspectable findings');
    }
  }
  if (!fixtureRun && spec.role === 'continuity_supervisor' && payload.continuityReport?.consistent === true && payload.fallback) {
    throw liveSpecialistFailure(spec.role, 'refusing synthetic continuity pass');
  }
  if (!fixtureRun && (payload.verdict === 'pass' || payload.fallback) && payloadIsEmpty({ ...payload, verdict: undefined, fallback: undefined }, spec.allowedOutputs)) {
    throw liveSpecialistFailure(spec.role, 'refusing synthetic pass verdict');
  }
  if (role === 'sound_designer') {
    payload.voiceEnabled = false;
    if (Array.isArray(payload.soundCues)) {
      payload.soundCues = payload.soundCues.filter(cue => cue.kind !== 'voice' && cue.voice !== true);
    }
  }
  const ended = Date.now();
  return {
    role,
    department: spec.department,
    allowedOutputs: [...spec.allowedOutputs],
    bibleSliceKeys: [...spec.bibleSliceKeys],
    sliceKeysSent: Object.keys(slice),
    payload,
    usage: result.usage || { inputTokens: 0, outputTokens: 0 },
    model: result.model || provider.kind || 'unknown',
    durationMs: ended - started,
    voiceEnabled: false,
  };
}

export async function createLiveProvider(opts = {}) {
  const allowReal = opts.allowReal === true
    || process.env.TV_SWARM_ALLOW_REAL === '1'
    || process.env.TV_SHOWRUNNER_ALLOW_REAL === '1';
  if (!allowReal) {
    throw new Error('Live specialist inference requires TV_SWARM_ALLOW_REAL=1 or TV_SHOWRUNNER_ALLOW_REAL=1');
  }
  const { buildCatalog, resolveModel, defaultModelId, providerReady, collectSecrets, redactSecrets } = await import('../providers.mjs');
  const { streamModel } = await import('../../server/llm.mjs');
  const env = opts.env || process.env;
  const settings = opts.settings || {};
  const catalog = opts.catalog || buildCatalog({ env, settings });
  const wanted = opts.model || defaultModelId(catalog, settings);
  const model = resolveModel(catalog, wanted, '');
  if (!model || !providerReady(catalog, model)) {
    throw new Error('No authorized live model is configured for Production Swarm');
  }
  return {
    kind: 'model',
    live: true,
    model: model.id,
    label: `Live provider ${model.id}`,
    async complete(request) {
      const deltas = [];
      const result = await streamModel({
        catalog,
        model,
        system: request.system,
        messages: [{
          role: 'user',
          content: Array.isArray(request.images) && request.images.length
            ? JSON.stringify({ prompt: request.prompt, images: request.images, visionEvidence: request.visionEvidence || request.images })
            : request.prompt,
        }],
        opts: {
          temperature: settings.temperature,
          maxTokens: request.maxTokens || maxTokensForSpecialist(request.role, model),
          sessionId: request.productionId,
        },
        settings,
        env,
        onDelta: d => deltas.push(d),
        signal: request.signal,
      });
      const streamed = deltas.join('');
      const reasoning = String(result?.reasoning || result?.reasoning_content || '');
      const text = streamed || reasoning;
      const secrets = collectSecrets(catalog, settings, env);
      return {
        text: redactSecrets(text, secrets),
        reasoning: redactSecrets(reasoning, secrets),
        json: extractJson(streamed) || extractJson(reasoning) || extractJson(text),
        finish: result?.finish || null,
        model: model.id,
        usage: {
          inputTokens: result?.usage?.prompt_tokens || result?.usage?.input_tokens || 0,
          outputTokens: result?.usage?.completion_tokens || result?.usage?.output_tokens || 0,
        },
      };
    },
  };
}

export { fixturePayload };
