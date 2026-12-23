// AssetRizz audio bridge: genre-matched underscore + timed SFX for RizzTV.
// Discovers the MIT sfx-skill / music-skill trees from assetrizz-hermes, renders
// through FluidSynth + a General MIDI SoundFont when available, and falls back
// cleanly when those tools are missing. Speech synthesis stays off unless
// voiceEnabled is explicitly true (default false; zero paid speech).
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import {
  mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRecipe, encodeWav, SOUND_SAMPLE_RATE } from './sound-library.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000;
const MUSIC_LUFS = -18;
const SFX_LUFS = -13;
const MIX_LUFS = -16;

const which = (bin) => {
  const found = spawnSync('which', [bin], { encoding: 'utf8' });
  return found.status === 0 ? found.stdout.trim() : null;
};

const run = (cmd, args, opts = {}) => new Promise((resolvePromise) => {
  const child = spawn(cmd, args, {
    cwd: opts.cwd,
    env: { ...process.env, ...(opts.env || {}) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  const cap = 16 * 1024 * 1024;
  const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* already gone */ } }, opts.timeout ?? 180000);
  child.stdout.on('data', (chunk) => { stdout = (stdout + chunk).slice(-cap); });
  child.stderr.on('data', (chunk) => { stderr = (stderr + chunk).slice(-cap); });
  child.on('error', (error) => {
    clearTimeout(timer);
    resolvePromise({ status: 1, stdout, stderr, error });
  });
  child.on('close', (status) => {
    clearTimeout(timer);
    resolvePromise({ status: status ?? 1, stdout, stderr });
  });
});

const sha = (value) => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

function isDir(path) {
  try { return Boolean(path) && statSync(path).isDirectory(); } catch { return false; }
}
function isFile(path) {
  try { return Boolean(path) && statSync(path).isFile(); } catch { return false; }
}

function skillRoots() {
  const envRoots = [
    process.env.ASSETRIZZ_AUDIO_ROOT,
    process.env.ASSETRIZZ_HERMES_ROOT,
  ].filter(Boolean);
  const candidates = [
    ...envRoots,
    '/workspace/assetrizz-hermes',
    resolve(ROOT, '..', 'assetrizz-hermes'),
    join(homedir(), '.hermes', 'plugins', 'assetrizz-hermes'),
    join(ROOT, 'vendor', 'assetrizz-hermes'),
  ];
  const seen = new Set();
  const roots = [];
  for (const raw of candidates) {
    const path = resolve(raw);
    if (seen.has(path) || !isDir(path)) continue;
    seen.add(path);
    roots.push(path);
  }
  return roots;
}

function findSkill(kind) {
  const folder = kind === 'sfx' ? 'sound-effects' : 'music-production';
  const entry = kind === 'sfx' ? join('scripts', 'sfx.py') : join('scripts', 'studio.py');
  for (const root of skillRoots()) {
    const direct = join(root, folder, entry);
    const nested = join(root, 'skills', folder, entry);
    if (isFile(direct)) return { root, skillDir: join(root, folder), script: direct };
    if (isFile(nested)) return { root, skillDir: join(root, 'skills', folder), script: nested };
  }
  return null;
}

export function findSoundfont() {
  const named = [
    process.env.RIZZTV_SOUNDFONT_PATH,
    process.env.SOUND_FONT,
    process.env.SOUND_FONT_PATH,
  ].filter(Boolean);
  for (const path of named) if (isFile(path)) return resolve(path);
  const preferred = [
    '/usr/share/sounds/sf2/FluidR3_GM.sf2',
    '/usr/share/soundfonts/FluidR3_GM.sf2',
    '/usr/share/sounds/sf2/default-GM.sf2',
  ];
  for (const path of preferred) if (isFile(path)) return path;
  const dirs = ['/usr/share/sounds/sf2', '/usr/share/soundfonts', join(homedir(), '.soundfonts')];
  for (const dir of dirs) {
    if (!isDir(dir)) continue;
    const hit = readdirSync(dir).find(name => name.toLowerCase().endsWith('.sf2'));
    if (hit) return join(dir, hit);
  }
  return null;
}

export function detectAudioCapabilities() {
  const sfx = findSkill('sfx');
  const music = findSkill('music');
  const fluidsynth = which('fluidsynth');
  const ffmpeg = which('ffmpeg');
  const soundfontPath = findSoundfont();
  const python = which('python3') || which('python');
  return {
    sfxAvailable: Boolean(sfx && python),
    musicAvailable: Boolean(music && python),
    fluidsynthAvailable: Boolean(fluidsynth),
    soundfontPath,
    ffmpegAvailable: Boolean(ffmpeg),
    pythonAvailable: Boolean(python),
    hermesRoot: sfx?.root || music?.root || null,
    sfxSkill: sfx?.script || null,
    musicSkill: music?.script || null,
    voiceEnabled: false,
  };
}

export function resolveAudioControls(options = {}, episode = {}, capabilities = detectAudioCapabilities()) {
  const src = {
    ...(episode?.audioControls && typeof episode.audioControls === 'object' ? episode.audioControls : {}),
    ...(options?.audioControls && typeof options.audioControls === 'object' ? options.audioControls : {}),
    ...options,
  };
  const defaultsOn = src.audioDefaults === true || process.env.RIZZTV_ASSETRIZZ_AUDIO === '1';
  const sfxDefault = defaultsOn && (capabilities.sfxAvailable || capabilities.ffmpegAvailable);
  const musicDefault = defaultsOn && capabilities.fluidsynthAvailable && Boolean(capabilities.soundfontPath);
  const sfxEnabled = src.sfxEnabled === undefined ? sfxDefault : src.sfxEnabled === true;
  const musicEnabled = src.musicEnabled === undefined ? musicDefault : src.musicEnabled === true;
  return {
    sfxEnabled,
    musicEnabled,
    musicVolume: Number.isFinite(src.musicVolume) ? clamp(src.musicVolume, 0, 1) : 0.35,
    sfxVolume: Number.isFinite(src.sfxVolume) ? clamp(src.sfxVolume, 0, 1) : 0.75,
    musicMood: typeof src.musicMood === 'string' ? src.musicMood : (typeof src.mood === 'string' ? src.mood : null),
    genre: typeof src.genre === 'string' ? src.genre : null,
    voiceEnabled: src.voiceEnabled === true,
    audioDefaults: defaultsOn,
  };
}

export function episodeDurationSec(episode) {
  return (episode?.lines ?? []).reduce((sum, line) => sum + (Number.isFinite(line?.duration) ? line.duration : 0), 0);
}

function lineStarts(episode) {
  const starts = [];
  let t = 0;
  for (const line of episode?.lines ?? []) {
    starts.push(t);
    t += Number.isFinite(line?.duration) ? line.duration : 0;
  }
  return starts;
}

const GENRE_ALIASES = {
  comedy: 'sitcom', sitcom: 'sitcom', diner: 'sitcom', workplace: 'workplace_comedy',
  workplace_comedy: 'workplace_comedy', sketch: 'sketch_comedy', sketch_comedy: 'sketch_comedy',
  drama: 'character_drama', character_drama: 'character_drama', family: 'character_drama',
  mystery: 'mystery', sci_fi: 'science_fiction', scifi: 'science_fiction', science_fiction: 'science_fiction',
  documentary: 'historical_documentary', historical_documentary: 'historical_documentary',
  mockumentary: 'mockumentary', news: 'news_report', news_report: 'news_report',
  educational_explainer: 'educational_explainer', panel_discussion: 'panel_discussion',
  interview: 'interview', late_night_talk_show: 'late_night_talk_show',
  childrens_adventure: 'childrens_adventure', silent: 'silent_visual_comedy',
  silent_visual_comedy: 'silent_visual_comedy', talk: 'interview', game: 'sketch_comedy',
};

function episodeSpokenLineCount(episode) {
  const lines = Array.isArray(episode?.lines) ? episode.lines : [];
  return lines.filter(line => line && line.silent !== true && String(line.text ?? line.dialogue ?? '').trim()).length;
}

function genreBlob(episode, options = {}) {
  const scenes = Array.isArray(episode?.stage?.scenes) ? episode.stage.scenes : [];
  return [
    episode?.title, episode?.studio?.brief, episode?.studio?.genreTag, episode?.kind, episode?.genre,
    options.brief, options.title,
    typeof episode?.brief === 'string' ? episode.brief : episode?.brief?.raw,
    episode?.brief?.structured?.genre, episode?.brief?.structured?.tone,
    ...scenes.flatMap(scene => [scene?.name, scene?.location, scene?.setting]),
  ].filter(v => typeof v === 'string').join(' ').toLowerCase().replace(/[_-]+/g, ' ');
}

const SILENT_CUES = /\b(silent|wordless|no dialogue|without dialogue|pantomime|slapstick|visual comedy|physical comedy|0 spoken lines|zero spoken lines)\b/;
const INTERVIEW_CUES = /\b(interview|interviews|podcast|news|broadcast interview|talk show guest)\b/;
const COMEDY_CUES = /\b(comedy|comedic|sitcom|diner|banter|funny|screwball|humou?r|humorous)\b/;

export function resolveGenre(episode, options = {}) {
  const raw = options.genre || episode?.audioControls?.genre || episode?.studio?.genreTag
    || episode?.kind || episode?.genre || '';
  const key = String(raw).toLowerCase().replace(/[\s-]+/g, '_');
  const blob = genreBlob(episode, options);
  const lines = Array.isArray(episode?.lines) ? episode.lines : [];
  const explicitSilent = /silent/.test(key);
  // Silent / visual comedy wins over generic aliases such as "comedy" -> sitcom.
  if (explicitSilent || SILENT_CUES.test(blob) || (lines.length > 0 && episodeSpokenLineCount(episode) === 0)) {
    return 'silent_visual_comedy';
  }
  if (key === 'talk' || key === 'interview') {
    // "talk" is the conversational format, not necessarily an interview: diner
    // banter and other comedies get the warm sitcom score. Reserve the interview
    // bed for actual interviews, podcasts and news.
    if (COMEDY_CUES.test(blob) && !INTERVIEW_CUES.test(blob)) return 'sitcom';
    if (INTERVIEW_CUES.test(blob)) return key === 'talk' && /\bnews\b/.test(blob) ? 'news_report' : 'interview';
    return key === 'interview' ? 'interview' : 'sitcom';
  }
  if (GENRE_ALIASES[key]) return GENRE_ALIASES[key];
  if (/diner|sitcom|gilded spoon|comedy/.test(blob)) return 'sitcom';
  if (/mystery|detective/.test(blob)) return 'mystery';
  if (/sci ?fi|space|starship/.test(blob)) return 'science_fiction';
  if (/news|bulletin/.test(blob)) return 'news_report';
  if (/documentar/.test(blob)) return 'historical_documentary';
  if (/drama/.test(blob)) return 'character_drama';
  return 'sitcom';
}

const SCORE_SPECS = {
  sitcom: {
    mood: 'warm diner comedy', tempo: 100, drums: 40,
    parts: [
      { id: 'bass', role: 'bass', program: 32, pan: -0.18, level: -22, hp: 40, lp: 3500, reverb: -18 },
      { id: 'rhodes', role: 'harmony', program: 4, pan: 0.14, level: -24, hp: 90, lp: 7500, reverb: -14 },
      { id: 'piano', role: 'melody', program: 0, pan: -0.05, level: -26, hp: 80, lp: 9000, reverb: -16 },
    ],
    progression: [[60, 64, 67], [59, 62, 67], [57, 60, 64], [55, 59, 62]],
    bass: [36, 43, 41, 38],
    melody: [72, 71, 69, 67, 69, 71, 72, 74],
  },
  workplace_comedy: null,
  sketch_comedy: null,
  character_drama: {
    mood: 'warm family drama', tempo: 72, drums: null,
    parts: [
      { id: 'cello', role: 'melody', program: 42, pan: -0.12, level: -21, hp: 60, lp: 5000, reverb: -12 },
      { id: 'guitar', role: 'harmony', program: 24, pan: 0.16, level: -24, hp: 80, lp: 7000, reverb: -15 },
      { id: 'pad', role: 'texture', program: 89, pan: 0, level: -28, hp: 120, lp: 6000, reverb: -10 },
    ],
    progression: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 55, 59]],
    bass: [33, 31, 29, 28],
    melody: [64, 62, 60, 59, 60, 62, 64, 67],
  },
  mystery: {
    mood: 'tense muted pulse', tempo: 84, drums: 48,
    parts: [
      { id: 'strings', role: 'harmony', program: 48, pan: -0.08, level: -23, hp: 80, lp: 4500, reverb: -13 },
      { id: 'bass', role: 'bass', program: 32, pan: 0, level: -22, hp: 35, lp: 2500, reverb: -20 },
      { id: 'piano', role: 'melody', program: 0, pan: 0.1, level: -26, hp: 100, lp: 6000, reverb: -14 },
    ],
    progression: [[57, 60, 64], [56, 59, 63], [53, 57, 60], [55, 58, 62]],
    bass: [33, 32, 29, 31],
    melody: [69, 68, 67, 65, 67, 68, 69, 65],
  },
  science_fiction: {
    mood: 'tense sci-fi pulse', tempo: 92, drums: 48,
    parts: [
      { id: 'pad', role: 'texture', program: 90, pan: -0.1, level: -24, hp: 70, lp: 5000, reverb: -11 },
      { id: 'strings', role: 'harmony', program: 49, pan: 0.12, level: -25, hp: 90, lp: 4200, reverb: -12 },
      { id: 'bass', role: 'bass', program: 38, pan: 0, level: -22, hp: 30, lp: 1800, reverb: -18 },
    ],
    progression: [[60, 63, 67], [58, 62, 65], [56, 60, 63], [55, 58, 62]],
    bass: [36, 34, 32, 31],
    melody: [72, 70, 67, 65, 67, 70, 72, 75],
  },
  historical_documentary: {
    mood: 'clean broadcast bed', tempo: 78, drums: null,
    parts: [
      { id: 'piano', role: 'harmony', program: 0, pan: -0.06, level: -24, hp: 70, lp: 8000, reverb: -16 },
      { id: 'pad', role: 'texture', program: 89, pan: 0.08, level: -27, hp: 110, lp: 5500, reverb: -12 },
      { id: 'bass', role: 'bass', program: 32, pan: 0, level: -23, hp: 40, lp: 2200, reverb: -18 },
    ],
    progression: [[60, 64, 67], [57, 60, 64], [55, 59, 62], [53, 57, 60]],
    bass: [36, 33, 31, 29],
    melody: [67, 65, 64, 62, 64, 65, 67, 69],
  },
  news_report: {
    mood: 'clean news bed', tempo: 108, drums: null,
    parts: [
      { id: 'piano', role: 'harmony', program: 0, pan: 0, level: -25, hp: 90, lp: 7000, reverb: -18 },
      { id: 'pad', role: 'texture', program: 88, pan: 0.05, level: -28, hp: 140, lp: 5000, reverb: -14 },
      { id: 'bass', role: 'bass', program: 33, pan: -0.05, level: -23, hp: 45, lp: 2000, reverb: -20 },
    ],
    progression: [[62, 65, 69], [60, 64, 67], [57, 60, 64], [55, 59, 62]],
    bass: [38, 36, 33, 31],
    melody: [74, 72, 69, 67, 69, 72, 74, 76],
  },
  silent_visual_comedy: {
    mood: 'playful physical comedy', tempo: 118, drums: 48,
    parts: [
      { id: 'pizz', role: 'harmony', program: 45, pan: -0.16, level: -22, hp: 80, lp: 8000, reverb: -16 },
      { id: 'marimba', role: 'melody', program: 12, pan: 0.14, level: -23, hp: 120, lp: 9000, reverb: -15 },
      { id: 'flute', role: 'countermelody', program: 73, pan: 0.04, level: -26, hp: 200, lp: 10000, reverb: -13 },
    ],
    progression: [[60, 64, 67], [62, 65, 69], [59, 62, 67], [55, 59, 62]],
    bass: [36, 38, 35, 31],
    melody: [76, 74, 72, 71, 72, 74, 76, 79],
  },
};
SCORE_SPECS.workplace_comedy = SCORE_SPECS.sitcom;
SCORE_SPECS.sketch_comedy = SCORE_SPECS.silent_visual_comedy;
SCORE_SPECS.mockumentary = SCORE_SPECS.historical_documentary;
SCORE_SPECS.educational_explainer = SCORE_SPECS.historical_documentary;
SCORE_SPECS.panel_discussion = SCORE_SPECS.news_report;
SCORE_SPECS.interview = SCORE_SPECS.historical_documentary;
SCORE_SPECS.late_night_talk_show = SCORE_SPECS.sitcom;
SCORE_SPECS.childrens_adventure = SCORE_SPECS.silent_visual_comedy;

function scoreSpecFor(genre) {
  return SCORE_SPECS[genre] || SCORE_SPECS.sitcom;
}

function noteId(prefix, i) {
  return `${prefix}_${String(i).padStart(3, '0')}`;
}

function buildTrack({ id, role, program, drums = false, bank = 0, notes, pan, level, hp, lp, reverb, range }) {
  const performance = { notes: {}, cc: [] };
  notes.forEach((note, i) => {
    performance.notes[note.id] = { velocity: note.velocity ?? (drums ? 52 : 70) };
    delete notes[i].velocity;
  });
  return {
    id, name: id, role, engine: 'soundfont', program, bank: drums ? 128 : bank, drums,
    range: range || (drums ? [35, 59] : [28, 96]),
    notes, performance,
    mix: {
      level_dbfs: level, pan, highpass: hp, lowpass: lp, reverb_db: reverb,
    },
  };
}

export function buildScoreSong(episode, options = {}) {
  const duration = Math.max(0.25, options.duration ?? (episodeDurationSec(episode) || 8));
  const genre = resolveGenre(episode, options);
  const spec = scoreSpecFor(genre);
  const tempo = spec.tempo;
  const beatsNeeded = Math.max(8, Math.ceil((duration + 0.25) * tempo / 60));
  const bars = Math.max(2, Math.ceil(beatsNeeded / 4));
  const totalBeats = bars * 4;
  const tracks = [];

  spec.parts.forEach((part, partIndex) => {
    const notes = [];
    if (part.role === 'bass') {
      for (let beat = 0; beat < totalBeats; beat++) {
        const pitch = spec.bass[Math.floor(beat / 4) % spec.bass.length] + (beat % 2 === 1 ? 7 : 0);
        notes.push({ id: noteId(part.id, notes.length), on: beat, duration: 0.9, pitch: clamp(pitch, 28, 55), velocity: 74 });
      }
    } else if (part.role === 'harmony' || part.role === 'texture') {
      for (let bar = 0; bar < bars; bar++) {
        const chord = spec.progression[bar % spec.progression.length];
        chord.forEach((pitch) => {
          notes.push({
            id: noteId(part.id, notes.length), on: bar * 4, duration: part.role === 'texture' ? 3.8 : 3.4,
            pitch, velocity: part.role === 'texture' ? 54 : 62,
          });
        });
      }
    } else {
      for (let i = 0, beat = 0; beat < totalBeats; i++, beat += 1) {
        const pitch = spec.melody[i % spec.melody.length];
        notes.push({ id: noteId(part.id, notes.length), on: beat, duration: 0.85, pitch, velocity: 66 });
      }
    }
    tracks.push(buildTrack({ ...part, notes }));
    void partIndex;
  });

  if (spec.drums != null) {
    const notes = [];
    for (let i = 0; i < totalBeats * 2; i++) {
      const on = i * 0.5;
      const pitch = i % 4 === 0 ? 36 : (i % 2 === 0 ? 38 : 42);
      notes.push({ id: noteId('drums', notes.length), on, duration: 0.2, pitch, velocity: pitch === 42 ? 42 : 56 });
    }
    tracks.push(buildTrack({
      id: 'drums', role: 'drums', program: spec.drums, drums: true, notes,
      pan: 0.04, level: -26, hp: 50, lp: 12000, reverb: -20,
    }));
  }

  return {
    schema: 'music-production/v1',
    title: `${episode?.title || 'Episode'} underscore`,
    version: '1.0',
    brief: `${spec.mood} underscore for ${genre}`,
    clock: { bars, meter: [4, 4], tempo: [[0, tempo]], tail_seconds: 4 },
    sections: [{ id: 'theme', start_bar: 0, bars, intent: spec.mood }],
    tracks,
    mix: { chain: 'bus', rules: 2, target_lufs: MUSIC_LUFS, dynamics: genre.includes('drama') || genre.includes('documentary') ? 'wide' : 'glue' },
    performance: { version: 2 },
    genre,
    mood: spec.mood,
  };
}

const SFX_RULES = [
  { tag: 'door_slam', pattern: /\b(slam(?:s|med)?|door slams?)\b/i, recipe: 'impact.thud', params: { base_hz: 70, length: 0.35 }, gain: 0.9 },
  { tag: 'knock', pattern: /\b(knocks?|knocking)\b/i, recipe: 'impact.wood_knock', params: { base_hz: 190, hollow_db: -3 }, gain: 0.8 },
  { tag: 'door', pattern: /\b(opens? (?:the )?door|door(?:way)?|closes? (?:the )?door|enters?|walks? in|steps? in)\b/i, recipe: 'impact.wood_knock', params: { base_hz: 160, length: 0.35 }, gain: 0.72 },
  { tag: 'footstep', pattern: /\b(walks?|steps?|footsteps?|paces?|enters?)\b/i, kind: 'footstep', gain: 0.55 },
  { tag: 'pour', pattern: /\b(pours?|pouring|poured|refill(?:s|ed|ing)?|tops? (?:up|off)|coffee pot|carafe|drips?|dripping)\b/i, kind: 'pour', gain: 0.66 },
  { tag: 'bell', pattern: /\b(bells?|dings?|chimes?|counter bell|service bell|desk bell)\b/i, recipe: 'magic.pickup_chime', params: { base_hz: 1320, gap: 0.08 }, gain: 0.7 },
  { tag: 'clink', pattern: /\b(mug|cup|glass|clink|dish|plate|saucer)\b/i, recipe: 'impact.glass_tink', params: { base_hz: 2100, hardness: 0.7 }, gain: 0.7 },
  { tag: 'steam', pattern: /\b(steam|hiss|dishwasher|kettle|espresso)\b/i, kind: 'steam', gain: 0.62 },
  { tag: 'paper', pattern: /\b(paper|newspaper|menu|box|rustle|unwrap)\b/i, kind: 'paper', gain: 0.58 },
  { tag: 'whoosh', pattern: /\b(whoosh|swings?|dashes?|runs?|rushes)\b/i, recipe: 'impact.swing', params: { peak_hz: 850, length: 0.38 }, gain: 0.68 },
  { tag: 'impact', pattern: /\b(crash|drops?|falls?|thud|hits?|punch|cake)\b/i, recipe: 'impact.thud', params: { base_hz: 85, hardness: 0.45 }, gain: 0.86 },
  { tag: 'sting', pattern: /\b(sting|reveal|suddenly|gasp|oh no|twist)\b/i, recipe: 'magic.pickup_chime', params: { base_hz: 660 }, gain: 0.64 },
];

function layerSound(id, category, layers, chain) {
  return { id, category, layers, ...(chain ? { chain } : {}) };
}

function foleyProjectSound(cue) {
  if (cue.kind === 'footstep') {
    return layerSound(cue.id, 'foley', [
      { source: { type: 'noise', color: 'brown' }, start: 0, length: 0.11, env: { attack: 0.002, decay: 0.108 }, filter: { type: 'lowpass', cutoff: 850 }, gain_db: -3 },
      { source: { type: 'modal', material: 'wood', hardness: 0.35 }, start: 0, length: 0.16, pitch: 130, env: { attack: 0.001, decay: 0.159 }, gain_db: -9 },
    ], { room: { size: 0.4, decay: 0.25, mix: 0.1 } });
  }
  if (cue.kind === 'steam') {
    return layerSound(cue.id, 'foley', [
      { source: { type: 'noise', color: 'white' }, start: 0, length: 0.65, env: { attack: 0.05, decay: 0.6 }, filter: { type: 'bandpass', cutoff: 4200, q: 0.7 }, gain_db: -5 },
    ]);
  }
  if (cue.kind === 'pour') {
    // Liquid pour: rising band-passed stream plus bubble-like gurgle, built from
    // the same sfx-skill layer sources used by the other foley kinds.
    return layerSound(cue.id, 'foley', [
      { source: { type: 'noise', color: 'pink' }, start: 0, length: 0.9, env: { attack: 0.08, decay: 0.82 }, filter: { type: 'bandpass', cutoff: 2600, q: 1.1 }, gain_db: -6 },
      { source: { type: 'noise', color: 'white' }, start: 0.05, length: 0.8, env: { attack: 0.1, decay: 0.7 }, filter: { type: 'bandpass', cutoff: 1100, q: 2.2 }, gain_db: -10 },
    ], { room: { size: 0.3, decay: 0.2, mix: 0.08 } });
  }
  if (cue.kind === 'paper') {
    return layerSound(cue.id, 'foley', [
      { source: { type: 'noise', color: 'pink' }, start: 0, length: 0.28, env: { attack: 0.01, decay: 0.27 }, filter: { type: 'highpass', cutoff: 1800 }, gain_db: -4 },
    ]);
  }
  return {
    id: cue.id, category: cue.recipe?.startsWith('magic.') ? 'magic' : 'impact',
    recipe: cue.recipe, params: cue.params || {},
  };
}

// Only the beat's own action / stage direction / dialogue. Static scene props
// (prop-plate, prop-box, ...) and scene names are deliberately excluded: they
// used to make clinks or paper rustles fire on almost every line.
function textBlob(line) {
  return [line?.action, line?.text, line?.dialogue, line?.direction, line?.stageDirection]
    .filter(v => typeof v === 'string' && v.trim()).join(' ');
}

// Drop a cue when the same sound already fired on the immediately preceding
// beat, so one sound never spams consecutive lines.
function dedupeConsecutiveCues(cues) {
  const out = [];
  let prevIndex = null;
  let prevTags = new Set();
  let curIndex = null;
  let curTags = new Set();
  for (const cue of cues) {
    const idx = cue.lineIndex;
    if (idx !== curIndex) {
      if (curIndex !== null) { prevIndex = curIndex; prevTags = curTags; }
      curIndex = idx;
      curTags = new Set();
    }
    if (prevIndex !== null && idx === prevIndex + 1 && prevTags.has(cue.tag)) continue;
    curTags.add(cue.tag);
    out.push(cue);
  }
  return out;
}

export function extractSfxCues(episode) {
  const starts = lineStarts(episode);
  const scenes = new Map((episode?.stage?.scenes || []).map(scene => [scene.id, scene]));
  const cues = [];
  (episode?.lines || []).forEach((line, index) => {
    const scene = scenes.get(line.sceneId) || episode?.stage?.scenes?.[0];
    const blob = textBlob(line);
    const start = starts[index] ?? 0;
    let matched = 0;
    for (const rule of SFX_RULES) {
      if (!rule.pattern.test(blob)) continue;
      const at = round(start + Math.min(0.35, (line.duration || 1) * 0.15), 3);
      const id = `${rule.tag}_${index}`.replace(/[^a-z0-9_]/g, '').slice(0, 32);
      cues.push({
        id: /^[a-z]/.test(id) ? id : `cue_${id}`,
        tag: rule.tag,
        lineIndex: index,
        recipe: rule.recipe || null,
        kind: rule.kind || null,
        params: rule.params || {},
        start: at,
        gain: rule.gain,
        seed: 11 + index,
      });
      matched++;
      if (matched >= 2) break;
    }
    if (!matched && index === 0) {
      cues.push({
        id: 'whoosh_open', tag: 'whoosh', recipe: 'impact.swing', kind: null,
        params: { peak_hz: 780, length: 0.42 }, start: 0.05, gain: 0.5, seed: 3,
      });
    }
  });
  if (!cues.length) {
    cues.push({
      id: 'sting_open', tag: 'sting', recipe: 'magic.pickup_chime', kind: null,
      params: { base_hz: 620 }, start: 0.08, gain: 0.55, seed: 5,
    });
  }
  return dedupeConsecutiveCues(cues).map(({ lineIndex, ...cue }) => cue).slice(0, 48);
}

export function planEpisodeAudio(episode, options = {}) {
  const capabilities = options.capabilities || detectAudioCapabilities();
  const controls = resolveAudioControls(options, episode, capabilities);
  const durationSec = Math.max(0.05, options.duration ?? episodeDurationSec(episode));
  const genre = resolveGenre(episode, { ...options, genre: controls.genre || options.genre });
  const song = buildScoreSong(episode, { duration: durationSec, genre, musicMood: controls.musicMood });
  const sfxCues = extractSfxCues(episode);
  return {
    version: 1,
    voiceEnabled: controls.voiceEnabled === true,
    durationSec: round(durationSec, 4),
    genre,
    mood: controls.musicMood || song.mood,
    controls,
    capabilities,
    music: {
      enabled: controls.musicEnabled,
      song,
      tailSeconds: song.clock.tail_seconds,
      targetLufs: MUSIC_LUFS,
    },
    sfx: {
      enabled: controls.sfxEnabled,
      cues: sfxCues,
      targetLufs: SFX_LUFS,
    },
  };
}

function sharedCacheRoot() {
  const root = process.env.RIZZTV_AUDIO_CACHE
    || join(process.env.DATA_DIR || tmpdir(), 'assetrizz-audio-cache');
  mkdirSync(root, { recursive: true });
  return root;
}

function cacheDir(outDir) {
  const dir = join(outDir, 'cache');
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function ensureMusicConfig(capabilities, workDir) {
  const music = findSkill('music');
  if (!music || !capabilities.fluidsynthAvailable || !capabilities.soundfontPath || !capabilities.ffmpegAvailable) return null;
  const cfgPath = join(workDir, 'music-config.json');
  if (!isFile(cfgPath)) {
    const configured = await run('python3', [
      music.script, 'configure',
      '--fluidsynth', which('fluidsynth'),
      '--ffmpeg', which('ffmpeg'),
      '--soundfont', capabilities.soundfontPath,
      '--output', cfgPath,
    ]);
    if (configured.status !== 0 || !isFile(cfgPath)) return null;
  }
  return { music, cfgPath };
}

function findWav(dir) {
  if (!isDir(dir)) return null;
  const preferred = ['master.wav', 'mixed.wav'];
  for (const name of preferred) {
    const path = join(dir, name);
    if (isFile(path)) return path;
  }
  const wavs = [];
  const walk = (folder) => {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      const st = statSync(path);
      if (st.isDirectory()) walk(path);
      else if (name.endsWith('.wav')) wavs.push(path);
    }
  };
  walk(dir);
  return wavs[0] || null;
}

async function renderMusicSkill(song, outDir, capabilities) {
  const work = mkdtempSync(join(tmpdir(), 'rizztv-music-'));
  try {
    const setup = await ensureMusicConfig(capabilities, work);
    if (!setup) return null;
    const songPath = join(work, 'song.json');
    const renderDir = join(work, 'render');
    writeFileSync(songPath, JSON.stringify(song, null, 2));
    const rendered = await run('python3', [setup.music.script, 'render', songPath, '--config', setup.cfgPath, '--output', renderDir], { timeout: 240000 });
    if (rendered.status !== 0) return { error: rendered.stderr || rendered.stdout };
    const wav = findWav(renderDir);
    if (!wav) return { error: 'music-skill produced no WAV' };
    const dest = join(outDir, 'score-raw.wav');
    copyFileSync(wav, dest);
    return { path: dest, engine: 'music-skill' };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function writeMidi(song, path) {
  const tempo = song.clock.tempo[0][1];
  const ticks = 480;
  const events = [];
  const push = (tick, bytes) => events.push({ tick, bytes });
  const vlq = (value) => {
    const out = [value & 0x7f];
    value >>= 7;
    while (value) { out.unshift((value & 0x7f) | 0x80); value >>= 7; }
    return out;
  };
  song.tracks.forEach((track, index) => {
    const channel = track.drums ? 9 : (index % 9);
    push(0, [0xff, 0x51, 0x03, (60000000 / tempo) >> 16, ((60000000 / tempo) >> 8) & 0xff, (60000000 / tempo) & 0xff]);
    if (!track.drums) push(0, [0xc0 | channel, track.program & 0x7f]);
    for (const note of track.notes) {
      const on = Math.round(note.on * ticks);
      const off = Math.round((note.on + note.duration) * ticks);
      const vel = track.performance?.notes?.[note.id]?.velocity ?? 72;
      push(on, [0x90 | channel, note.pitch & 0x7f, vel & 0x7f]);
      push(off, [0x80 | channel, note.pitch & 0x7f, 0]);
    }
  });
  events.sort((a, b) => a.tick - b.tick);
  const body = [];
  let last = 0;
  for (const event of events) {
    body.push(...vlq(event.tick - last), ...event.bytes);
    last = event.tick;
  }
  body.push(0x00, 0xff, 0x2f, 0x00);
  const header = Buffer.alloc(14);
  header.write('MThd', 0);
  header.writeUInt32BE(6, 4);
  header.writeUInt16BE(0, 8);
  header.writeUInt16BE(1, 10);
  header.writeUInt16BE(ticks, 12);
  const track = Buffer.alloc(8);
  track.write('MTrk', 0);
  track.writeUInt32BE(body.length, 4);
  writeFileSync(path, Buffer.concat([header, track, Buffer.from(body)]));
}

async function renderMusicFallback(song, outDir, capabilities) {
  if (!capabilities.fluidsynthAvailable || !capabilities.soundfontPath) return null;
  const midi = join(outDir, 'score.mid');
  const wav = join(outDir, 'score-raw.wav');
  writeMidi(song, midi);
  const rendered = await run('fluidsynth', ['-ni', '-g', '0.6', '-r', '48000', '-F', wav, capabilities.soundfontPath, midi], { timeout: 120000 });
  if (rendered.status !== 0 || !isFile(wav)) return { error: rendered.stderr || 'fluidsynth failed' };
  return { path: wav, engine: 'fluidsynth-fallback' };
}

async function renderSfxSkill(cues, outDir, capabilities) {
  const sfx = findSkill('sfx');
  if (!sfx) return null;
  const work = mkdtempSync(join(tmpdir(), 'rizztv-sfx-'));
  try {
    const unique = [];
    const seen = new Set();
    for (const cue of cues) {
      const key = sha({ recipe: cue.recipe, kind: cue.kind, params: cue.params, seed: cue.seed });
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push({ ...cue, cacheKey: key, soundId: `s${unique.length}` });
    }
    const project = {
      schema: 'sound-effects/1',
      title: 'RizzTV episode cues',
      variants: 1,
      channels: 2,
      seed: 17,
      level: { mode: 'match', ceiling_dbtp: -1.2, limit_db: 5, target_lufs: SFX_LUFS },
      style: { space: { size: 0.35, decay: 0.35, mix: 0.1 }, tilt_db: -1 },
      sounds: unique.map(cue => ({ ...foleyProjectSound({ ...cue, id: cue.soundId }) })),
    };
    const projectPath = join(work, 'project.json');
    const renderDir = join(work, 'render');
    writeFileSync(projectPath, JSON.stringify(project, null, 2));
    const rendered = await run('python3', [sfx.script, 'render', projectPath, '--output', renderDir], { timeout: 120000 });
    if (rendered.status !== 0) return { error: rendered.stderr || rendered.stdout };
    const master = join(renderDir, 'master');
    const files = {};
    unique.forEach((cue) => {
      const wav = join(master, `${cue.soundId}_01.wav`);
      if (!isFile(wav)) return;
      const dest = join(outDir, `sfx-${cue.cacheKey.slice(0, 16)}.wav`);
      copyFileSync(wav, dest);
      files[cue.cacheKey] = dest;
    });
    return { files, engine: 'sfx-skill', unique };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const FALLBACK_RECIPES = {
  footstep: 'footstep_tile', steam: 'dishwasher_steam', paper: 'paper_rustle', pour: 'dishwasher_steam',
  'impact.wood_knock': 'door_knock', 'impact.glass_tink': 'plate_clink',
  'impact.swing': 'whoosh_slow', 'impact.thud': 'impact_crash', 'magic.pickup_chime': 'music_jazz_sting',
};

function renderSfxFallback(cues, outDir) {
  const files = {};
  for (const cue of cues) {
    const key = sha({ recipe: cue.recipe, kind: cue.kind, params: cue.params, seed: cue.seed });
    if (files[key]) continue;
    const recipe = FALLBACK_RECIPES[cue.kind] || FALLBACK_RECIPES[cue.recipe] || 'whoosh_slow';
    try {
      const rendered = renderRecipe(recipe, {}, { seed: cue.seed || 1 });
      const wav = encodeWav(rendered.left, rendered.right, rendered.sampleRate || SOUND_SAMPLE_RATE);
      const dest = join(outDir, `sfx-${key.slice(0, 16)}.wav`);
      writeFileSync(dest, wav);
      files[key] = dest;
    } catch {
      // Skip a missing fallback recipe rather than failing the episode render.
    }
  }
  return { files, engine: 'sound-library-fallback' };
}

async function ffmpegMix({ duration, musicPath, sfxItems, voicePath, outPath, musicVolume, sfxVolume, dialogueWindows }) {
  const args = ['-y', '-hide_banner', '-nostats'];
  const filters = [];
  let input = 0;
  const labels = [];
  if (musicPath) {
    args.push('-i', musicPath);
    const fadeOutStart = Math.max(0, duration - 0.8);
    let chain = `[${input}:a]aformat=sample_rates=48000:channel_layouts=stereo,aloop=loop=-1:size=2000000000,atrim=0:${duration},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.35,afade=t=out:st=${fadeOutStart}:d=0.8,volume=${musicVolume}`;
    if (dialogueWindows.length) {
      const enable = dialogueWindows.map(w => `between(t,${w.start},${w.end})`).join('+');
      chain += `,volume=0.55:enable='${enable}'`;
    }
    chain += `[music]`;
    filters.push(chain);
    labels.push('[music]');
    input++;
  }
  sfxItems.forEach((item, i) => {
    args.push('-i', item.path);
    const delayMs = Math.max(0, Math.round(item.start * 1000));
    filters.push(`[${input}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${(item.gain ?? 1) * sfxVolume},adelay=${delayMs}|${delayMs}[sfx${i}]`);
    labels.push(`[sfx${i}]`);
    input++;
  });
  if (voicePath) {
    args.push('-i', voicePath);
    filters.push(`[${input}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${duration}[voice]`);
    labels.push('[voice]');
    input++;
  }
  if (!labels.length) return null;
  filters.push(`${labels.join('')}amix=inputs=${labels.length}:duration=longest:normalize=0,atrim=0:${duration},alimiter=limit=0.89,loudnorm=I=${MIX_LUFS}:TP=-1.5:LRA=11,aformat=sample_rates=48000:channel_layouts=stereo[mix]`);
  args.push('-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outPath);
  const mixed = await run('ffmpeg', args, { timeout: 120000 });
  if (mixed.status !== 0 || !isFile(outPath)) {
    throw new Error(mixed.stderr || 'ffmpeg mix failed');
  }
  return outPath;
}

function dialogueWindows(episode) {
  const windows = [];
  let t = 0;
  for (const line of episode?.lines ?? []) {
    const dur = Number.isFinite(line?.duration) ? line.duration : 0;
    if (!line?.silent && String(line?.text || '').trim()) windows.push({ start: round(t, 3), end: round(t + dur, 3) });
    t += dur;
  }
  return windows;
}

export async function renderEpisodeAudioTrack(episode, audioPlan, outDir, options = {}) {
  mkdirSync(outDir, { recursive: true });
  const capabilities = audioPlan?.capabilities || detectAudioCapabilities();
  const plan = audioPlan || planEpisodeAudio(episode, options);
  const duration = Math.max(0.05, options.duration ?? plan.durationSec ?? episodeDurationSec(episode));
  const cache = cacheDir(outDir);
  const shared = sharedCacheRoot();
  const provenance = {
    musicUsed: false,
    sfxCount: 0,
    soundfont: capabilities.soundfontPath,
    mixPath: null,
    durationSec: duration,
    engine: { music: null, sfx: null },
    voiceEnabled: plan.voiceEnabled === true,
    fallback: false,
  };

  let musicPath = null;
  if (plan.music?.enabled && plan.controls?.musicEnabled !== false) {
    const song = plan.music.song;
    const key = sha(song);
    const cached = join(cache, `music-${key}.wav`);
    const sharedCached = join(shared, `music-${key}.wav`);
    if (isFile(cached) || isFile(sharedCached)) {
      musicPath = isFile(cached) ? cached : sharedCached;
      if (!isFile(cached)) copyFileSync(sharedCached, cached);
      provenance.engine.music = 'cache';
    } else {
      let rendered = null;
      if (capabilities.musicAvailable) rendered = await renderMusicSkill(song, outDir, capabilities);
      if (!rendered?.path) rendered = await renderMusicFallback(song, outDir, capabilities);
      if (rendered?.path) {
        copyFileSync(rendered.path, cached);
        copyFileSync(rendered.path, sharedCached);
        musicPath = cached;
        provenance.engine.music = rendered.engine;
      } else {
        provenance.fallback = true;
      }
    }
    provenance.musicUsed = Boolean(musicPath);
  }

  const sfxItems = [];
  if (plan.sfx?.enabled && plan.controls?.sfxEnabled !== false) {
    const cues = plan.sfx.cues || [];
    const cachedFiles = {};
    let missing = false;
    for (const cue of cues) {
      const key = sha({ recipe: cue.recipe, kind: cue.kind, params: cue.params, seed: cue.seed });
      const local = join(cache, `sfx-${key.slice(0, 16)}.wav`);
      const sharedPath = join(shared, `sfx-${key.slice(0, 16)}.wav`);
      if (isFile(local)) cachedFiles[key] = local;
      else if (isFile(sharedPath)) {
        copyFileSync(sharedPath, local);
        cachedFiles[key] = local;
      } else missing = true;
    }
    let rendered = !missing && Object.keys(cachedFiles).length
      ? { files: cachedFiles, engine: 'cache' }
      : (capabilities.sfxAvailable ? await renderSfxSkill(cues, cache, capabilities) : null);
    if (!rendered?.files || !Object.keys(rendered.files).length) {
      rendered = renderSfxFallback(cues, cache);
      provenance.fallback = true;
    }
    if (rendered?.files) {
      for (const [key, path] of Object.entries(rendered.files)) {
        const sharedPath = join(shared, `sfx-${key.slice(0, 16)}.wav`);
        if (isFile(path) && !isFile(sharedPath)) copyFileSync(path, sharedPath);
      }
    }
    provenance.engine.sfx = rendered?.engine || null;
    for (const cue of cues) {
      const key = sha({ recipe: cue.recipe, kind: cue.kind, params: cue.params, seed: cue.seed });
      const path = rendered?.files?.[key];
      if (!path) continue;
      sfxItems.push({ path, start: cue.start, gain: cue.gain ?? 0.75 });
    }
    provenance.sfxCount = sfxItems.length;
  }

  if (!musicPath && !sfxItems.length) {
    return { wav: null, mixPath: null, provenance, plan };
  }
  if (!capabilities.ffmpegAvailable) {
    provenance.fallback = true;
    return { wav: null, mixPath: null, provenance, plan };
  }

  const mixPath = join(outDir, 'episode-mix.wav');
  try {
    await ffmpegMix({
      duration,
      musicPath,
      sfxItems,
      voicePath: plan.voiceEnabled && options.voicePath ? options.voicePath : null,
      outPath: mixPath,
      musicVolume: plan.controls?.musicVolume ?? 0.35,
      sfxVolume: plan.controls?.sfxVolume ?? 0.75,
      dialogueWindows: dialogueWindows(episode),
    });
  } catch (error) {
    provenance.fallback = true;
    provenance.error = String(error.message || error);
    return { wav: null, mixPath: null, provenance, plan };
  }
  const sharedMix = join(shared, `mix-${sha({ song: plan.music?.song, cues: plan.sfx?.cues, duration, controls: plan.controls })}.wav`);
  copyFileSync(mixPath, sharedMix);
  provenance.mixPath = mixPath;
  return { wav: readFileSync(mixPath), mixPath, sharedMixPath: sharedMix, provenance, plan, sampleRate: SR, channels: 2 };
}

export async function maybeRenderEpisodeAudio(episode, station, options = {}, range = {}) {
  const capabilities = detectAudioCapabilities();
  const controls = resolveAudioControls(options, episode, capabilities);
  if (!controls.sfxEnabled && !controls.musicEnabled) return null;
  const duration = Number.isFinite(range.duration) ? range.duration : episodeDurationSec(episode);
  const ephemeral = !options.audioOutDir;
  const outDir = options.audioOutDir || mkdtempSync(join(tmpdir(), 'rizztv-audio-'));
  try {
    const plan = planEpisodeAudio(episode, { ...options, ...controls, duration, capabilities });
    const rendered = await renderEpisodeAudioTrack(episode, plan, outDir, { ...options, duration });
    if (!rendered?.wav) return null;
    if (ephemeral && rendered.sharedMixPath) rendered.provenance.mixPath = rendered.sharedMixPath;
    return rendered;
  } catch {
    return null;
  } finally {
    if (ephemeral) rmSync(outDir, { recursive: true, force: true });
  }
}

export { MUSIC_LUFS, SFX_LUFS, MIX_LUFS };
