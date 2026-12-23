// Creative intent extraction, requirement traceability and bounded correction.
// Pure and deterministic: no I/O, clocks, randomness or model calls.
// Used by the classic Director and by conversational writing/revision helpers.

export const REQUIREMENT_STATUSES = Object.freeze([
  'satisfied', 'partially_satisfied', 'unresolved', 'contradicted', 'unable_to_verify',
]);

export const INTENT_VERSION = 1;

const WORD_NUM = Object.freeze({
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90,
});

const GENRE_RULES = Object.freeze([
  ['comedy', /\b(comedy|sitcom|funny|humou?r|joke|gag|physical comedy)\b/i],
  ['mystery', /\b(mystery|detective|clue|whodunn?it|time loop)\b/i],
  ['documentary', /\b(documentary|mockumentary|interview|historical)\b/i],
  ['sci-fi', /\b(sci-?fi|science[- ]fiction|astronaut|spaceship|alien|retro science)\b/i],
  ['news', /\b(news|bulletin|anchor)\b/i],
  ['talk', /\b(talk show|debate|panel|moderator)\b/i],
  ['drama', /\b(drama|dramatic|thriller)\b/i],
  ['educational', /\b(educational|explainer|lesson)\b/i],
]);

const ROLE_PATTERNS = Object.freeze([
  [/\b((?:one|two|three|four|five|six|seven|eight|\d+)\s+)?((?:incompetent|nervous|overconfident|terrified|eccentric|former)\s+)?(astronauts?|cosmonauts?)\b/i, 'astronaut'],
  [/\b((?:one|two|three|four|five|six|\d+)\s+)?((?:intergalactic|real[- ]estate)\s+)?(aliens?|extraterrestrials?)\b/i, 'alien'],
  [/\b(real[- ]estate agents?|realtors?)\b/i, 'real estate agent'],
  [/\b(detectives?|investigators?)\b/i, 'detective'],
  [/\b(chefs?|cooks?)\b/i, 'chef'],
  [/\b(waiters?|waitresses?|servers?)\b/i, 'server'],
  [/\b(food critics?|critics?)\b/i, 'critic'],
  [/\b(dishwashers?)\b/i, 'dishwasher'],
  [/\b(captains?|commanders?)\b/i, 'captain'],
  [/\b(wizards?|mages?|witches?|sorcerers?)\b/i, 'wizard'],
  [/\b(moderators?|hosts?)\b/i, 'moderator'],
  [/\b(narrators?)\b/i, 'narrator'],
  [/\b(residents?)\b/i, 'resident'],
  [/\b(former residents?)\b/i, 'former resident'],
]);

const PROP_PATTERNS = Object.freeze([
  [/\b(wedding cake|cake)\b/i, 'wedding cake'],
  [/\b(moon)\b/i, 'moon'],
  [/\b(clock|11:47)\b/i, 'clock'],
  [/\b(map|maps)\b/i, 'map'],
  [/\b(pothole)\b/i, 'pothole'],
  [/\b(plate)\b/i, 'plate'],
  [/\b(espresso(?: machine)?|coffee machine)\b/i, 'espresso machine'],
  [/\b(spaceship|spacecraft|ship controls)\b/i, 'spacecraft'],
  [/\b(clue|visual clue)\b/i, 'clue'],
]);

const SETTING_PATTERNS = Object.freeze([
  [/\b(retro science[- ]fiction|retro sci-?fi)\b/i, 'retro science fiction'],
  [/\b(restaurant|kitchen|dining room)\b/i, 'restaurant'],
  [/\b(railway station|train station)\b/i, 'railway station'],
  [/\b(mining town|abandoned town)\b/i, 'abandoned mining town'],
  [/\b(local television|town hall|debate)\b/i, 'local television studio'],
  [/\b(spaceship interior|spacecraft interior)\b/i, 'spaceship interior'],
  [/\b(second earth|another earth)\b/i, 'second Earth'],
]);

function str(value, max = 400) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function lower(value) {
  return String(value ?? '').toLowerCase();
}

function unique(list) {
  const out = [];
  for (const item of list) {
    const s = str(item, 200);
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

function numberFrom(token) {
  if (token == null) return null;
  const raw = String(token).toLowerCase().replace(/-/g, '');
  if (/^\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return WORD_NUM[raw] ?? null;
}

export function parseRequestedDuration(text) {
  const s = String(text ?? '');
  if (/\bhalf[- ](?:a\s+)?minute\b/i.test(s)) return 30;
  if (/\bquarter[- ](?:of a\s+|a\s+)?minute\b/i.test(s)) return 15;
  let m = s.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety)[\s-]*(minutes?|mins?)\b/i);
  if (m) {
    const n = numberFrom(m[1]);
    if (n != null) return Math.round(n * 60);
  }
  m = s.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety)[\s-]*(seconds?|secs?)\b/i);
  if (m) {
    const n = numberFrom(m[1]);
    if (n != null) return Math.round(n);
  }
  return null;
}

function detectGenre(text) {
  const hits = [];
  for (const [genre, re] of GENRE_RULES) if (re.test(text)) hits.push(genre);
  return hits[0] || 'general';
}

function detectTone(text) {
  if (/\bdry\b/i.test(text)) return 'dry';
  if (/\bdeadpan\b/i.test(text)) return 'deadpan';
  if (/\bwitty\b/i.test(text)) return 'witty';
  if (/\bdark\b/i.test(text)) return 'dark';
  if (/\bwarm\b/i.test(text)) return 'warm';
  if (/\bchaotic\b/i.test(text)) return 'chaotic';
  if (/\bsuspense/i.test(text)) return 'suspenseful';
  return '';
}

function detectHumor(text) {
  if (/\bdry\b/i.test(text)) return 'dry';
  if (/\bphysical comedy\b/i.test(text)) return 'physical';
  if (/\bslapstick\b/i.test(text)) return 'slapstick';
  if (/\bsatire\b/i.test(text)) return 'satirical';
  if (/\bcomedy|funny|joke|humou?r\b/i.test(text)) return 'comic';
  return '';
}

function countWord(token) {
  const n = numberFrom(token);
  return n && n > 0 ? n : 1;
}

function extractCharacters(text) {
  const found = [];
  for (const [re, role] of ROLE_PATTERNS) {
    const m = re.exec(text);
    if (!m) continue;
    const countToken = m[1] ? String(m[1]).trim().split(/\s+/)[0] : null;
    const trait = str(m[2] || '', 40);
    const count = countToken ? countWord(countToken) : 1;
    for (let i = 0; i < count; i++) {
      found.push({
        role,
        traits: trait ? [trait.replace(/\s+$/, '')] : [],
        label: count > 1 ? `${role} ${i + 1}` : role,
      });
    }
  }
  // Deduplicate identical singleton roles while keeping counted duplicates.
  const seen = new Map();
  const out = [];
  for (const item of found) {
    const key = item.role;
    const n = (seen.get(key) || 0) + 1;
    seen.set(key, n);
    if (item.label.endsWith(` ${n}`) || n === 1) out.push({ ...item, index: n });
  }
  return out.slice(0, 8);
}

function extractSetting(text) {
  for (const [re, setting] of SETTING_PATTERNS) if (re.test(text)) return setting;
  if (/\bspace\b/i.test(text)) return 'space';
  return '';
}

function extractAesthetic(text) {
  if (/\bretro\b/i.test(text) && /\bsci/i.test(text)) return 'retro science fiction';
  if (/\bnoir\b/i.test(text)) return 'noir';
  if (/\bcartoon|illustrated\b/i.test(text)) return 'illustrated cartoon';
  if (/\bdocumentary\b/i.test(text)) return 'documentary';
  return '';
}

function extractCentralEvent(text) {
  const about = text.match(/\babout\s+([^.]{8,180})/i);
  if (about) return str(about[1].replace(/\s+/g, ' '), 180);
  const accidentally = text.match(/\b(accidentally [^.]{8,140})/i);
  if (accidentally) return str(accidentally[1], 180);
  return str(text, 180);
}

function extractEnding(text) {
  const m = text.match(/\b(?:end(?:ing)? with|ends with|finish(?:es)? with|close(?:s)? on)\s+([^.]{4,160})/i);
  return m ? str(m[1], 160) : '';
}

function extractCameraDirections(text) {
  const out = [];
  if (/\bdramatic zoom\b/i.test(text)) out.push({ kind: 'zoom', dramatic: true, target: zoomTarget(text) });
  else if (/\bzoom(?:[- ]in)?\b/i.test(text)) out.push({ kind: 'zoom', dramatic: false, target: zoomTarget(text) });
  if (/\bopening exterior\b/i.test(text)) out.push({ kind: 'establishing', target: 'exterior' });
  if (/\bpush[- ]?in\b/i.test(text)) out.push({ kind: 'push-in', dramatic: /\bdramatic\b/i.test(text) });
  return out;
}

function zoomTarget(text) {
  const m = text.match(/\bzoom(?:[- ]in)?(?:\s+on)?\s+(?:the\s+)?([a-z][a-z '-]{1,40})/i);
  return m ? str(m[1], 40) : '';
}

function extractProps(text) {
  const out = [];
  for (const [re, label] of PROP_PATTERNS) if (re.test(text)) out.push(label);
  return unique(out);
}

function requirement(id, kind, text, expected) {
  return { id, kind, text, expected, source: 'prompt' };
}

export function extractCreativeIntent(prompt, options = {}) {
  const raw = str(typeof prompt === 'string' ? prompt : prompt?.raw || prompt?.text || '', 4000);
  const requestedDurationSeconds = parseRequestedDuration(raw);
  const durationSeconds = requestedDurationSeconds
    ?? (Number.isFinite(options.durationSeconds) ? Math.round(options.durationSeconds) : 60);
  const genre = detectGenre(raw);
  const characters = extractCharacters(raw);
  const setting = extractSetting(raw);
  const aesthetic = extractAesthetic(raw);
  const centralEvent = extractCentralEvent(raw);
  const humor = detectHumor(raw);
  const tone = detectTone(raw) || humor || '';
  const props = extractProps(raw);
  const ending = extractEnding(raw);
  const cameraDirections = extractCameraDirections(raw);
  const visualClues = [];
  if (/\bclue\b/i.test(raw)) visualClues.push('early visual clue');
  if (/\b11:47\b/.test(raw)) visualClues.push('clock reaching 11:47');

  const requirements = [];
  if (genre && genre !== 'general') requirements.push(requirement('genre', 'genre', `Genre: ${genre}`, { genre }));
  if (requestedDurationSeconds) {
    requirements.push(requirement('duration', 'duration', `Duration: approximately ${requestedDurationSeconds} seconds`, { durationSeconds: requestedDurationSeconds }));
  }
  characters.forEach((ch, i) => {
    requirements.push(requirement(`character-${i + 1}`, 'character', `Character: ${ch.label}${ch.traits.length ? ` (${ch.traits.join(', ')})` : ''}`, ch));
  });
  if (setting) requirements.push(requirement('setting', 'setting', `Setting: ${setting}`, { setting }));
  if (aesthetic) requirements.push(requirement('aesthetic', 'aesthetic', `Aesthetic: ${aesthetic}`, { aesthetic }));
  if (centralEvent) requirements.push(requirement('central-event', 'event', `Central event: ${centralEvent}`, { event: centralEvent }));
  if (humor) requirements.push(requirement('humor', 'tone', `Humor: ${humor}`, { humor }));
  if (tone && tone !== humor) requirements.push(requirement('tone', 'tone', `Tone: ${tone}`, { tone }));
  props.forEach((prop, i) => requirements.push(requirement(`prop-${i + 1}`, 'prop', `Required prop or visual object: ${prop}`, { prop })));
  visualClues.forEach((clue, i) => requirements.push(requirement(`clue-${i + 1}`, 'clue', `Visual clue: ${clue}`, { clue })));
  if (ending) requirements.push(requirement('ending', 'ending', `Ending: ${ending}`, { ending }));
  cameraDirections.forEach((cam, i) => requirements.push(requirement(`camera-${i + 1}`, 'camera', `Camera: ${cam.kind}${cam.target ? ` on ${cam.target}` : ''}`, cam)));

  return {
    version: INTENT_VERSION,
    raw,
    genre,
    durationSeconds,
    requestedDurationSeconds,
    characters,
    setting,
    aesthetic,
    centralEvent,
    humor,
    tone,
    props,
    visualClues,
    ending,
    cameraDirections,
    requirements,
    editable: true,
  };
}

function blob(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  try { return JSON.stringify(value); } catch { return String(value); }
}

function containsAny(haystack, needles) {
  const h = lower(haystack);
  return needles.filter(Boolean).some(n => h.includes(lower(n)));
}

function tokens(text) {
  return lower(text).split(/[^a-z0-9:]+/).filter(w => w.length >= 4);
}

function overlapRatio(needles, haystack) {
  const need = unique(needles.flatMap(tokens));
  if (!need.length) return 0;
  const hay = lower(haystack);
  const hits = need.filter(t => hay.includes(t)).length;
  return hits / need.length;
}

function scenesOf(production) {
  if (Array.isArray(production?.screenplay?.scenes)) return production.screenplay.scenes;
  if (Array.isArray(production?.scenes)) return production.scenes;
  if (Array.isArray(production?.outline?.scenes)) return production.outline.scenes;
  return [];
}

function charactersOf(production) {
  if (Array.isArray(production?.characters)) return production.characters;
  if (Array.isArray(production?.cast)) return production.cast;
  if (Array.isArray(production?.casting)) return production.casting;
  return [];
}

function screenplayDuration(production) {
  const scenes = scenesOf(production);
  let total = 0;
  for (const scene of scenes) {
    for (const line of scene.lines || []) {
      const d = Number(line.duration);
      if (Number.isFinite(d) && d > 0) total += d;
    }
    if (!(scene.lines || []).length && Number.isFinite(Number(scene.targetSeconds))) total += Number(scene.targetSeconds);
  }
  if (!total && Number.isFinite(Number(production?.durationSeconds))) total = Number(production.durationSeconds);
  if (!total && Number.isFinite(Number(production?.episode?.duration))) total = Number(production.episode.duration);
  return total;
}

function cameraKeyframes(production) {
  const frames = [];
  const collect = (camera) => {
    if (!camera) return;
    if (Array.isArray(camera.keyframes)) frames.push(...camera.keyframes);
    if (Number.isFinite(camera.zoom)) frames.push({ zoom: camera.zoom });
  };
  for (const scene of scenesOf(production)) {
    collect(scene.camera);
    for (const line of scene.lines || []) collect(line.camera);
  }
  for (const line of production?.episode?.lines || []) collect(line.camera);
  if (Array.isArray(production?.cameraKeyframes)) frames.push(...production.cameraKeyframes);
  if (Array.isArray(production?.cameraPlan?.keyframes)) frames.push(...production.cameraPlan.keyframes);
  return frames;
}

function classify(status, evidence, extra = {}) {
  return { status, evidence: str(evidence, 400), ...extra };
}

function evaluateRequirement(req, intent, production) {
  const text = blob(production);
  const scenes = scenesOf(production);
  const chars = charactersOf(production);
  const outlineText = blob(production.outline || production.concept || {});
  const screenplayText = blob(production.screenplay || scenes);
  const castText = blob(chars);
  const cameraText = blob(production.cameraPlan || production.sceneDirections || cameraKeyframes(production));

  switch (req.kind) {
    case 'genre': {
      const want = req.expected.genre;
      if (containsAny(text, [want, want.replace('-', ' ')])) return classify('satisfied', `Production text mentions ${want}.`);
      if (production.brief?.genre && production.brief.genre !== want && production.brief.genre !== 'general') {
        return classify('contradicted', `Brief genre is ${production.brief.genre}, requested ${want}.`);
      }
      return classify(scenes.length || chars.length ? 'unresolved' : 'unable_to_verify', `No evidence of genre ${want} in outline, screenplay or casting.`);
    }
    case 'duration': {
      const target = req.expected.durationSeconds;
      const actual = screenplayDuration(production);
      if (!actual) return classify('unable_to_verify', 'No timed screenplay or episode duration is available.');
      const delta = Math.abs(actual - target);
      const tol = Math.max(5, target * 0.15);
      if (delta <= tol) return classify('satisfied', `Timed duration ${round1(actual)}s is within ${round1(tol)}s of ${target}s.`);
      if (delta <= tol * 2) return classify('partially_satisfied', `Timed duration ${round1(actual)}s is near the ${target}s request.`);
      return classify('contradicted', `Timed duration ${round1(actual)}s misses the requested ${target}s.`);
    }
    case 'character': {
      const role = req.expected.role;
      const traits = req.expected.traits || [];
      const pool = `${castText} ${screenplayText} ${outlineText}`;
      if (!chars.length && !scenes.length) return classify('unable_to_verify', `No casting or screenplay is available to verify ${role}.`);
      const roleHit = containsAny(pool, [role, role.replace(/s$/, '')]);
      const traitHit = !traits.length || containsAny(pool, traits);
      if (roleHit && traitHit) return classify('satisfied', `Casting or screenplay includes ${role}${traits.length ? ` with ${traits.join(', ')}` : ''}.`);
      if (roleHit) return classify('partially_satisfied', `${role} appears, but requested traits (${traits.join(', ')}) are missing.`);
      return classify('unresolved', `${role} is not present in casting or screenplay.`);
    }
    case 'setting': {
      const setting = req.expected.setting;
      if (containsAny(`${outlineText} ${screenplayText} ${text}`, setting.split(/\s+/).filter(w => w.length > 3))) {
        return classify('satisfied', `Setting language for "${setting}" appears in the production.`);
      }
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', `Setting "${setting}" is not evidenced in scenes or outline.`);
    }
    case 'aesthetic': {
      const aesthetic = req.expected.aesthetic;
      if (containsAny(text, aesthetic.split(/\s+/))) return classify('satisfied', `Aesthetic "${aesthetic}" is present.`);
      return classify(production.visual || production.artDirection ? 'unresolved' : 'unable_to_verify', `Aesthetic "${aesthetic}" is not evidenced.`);
    }
    case 'event': {
      const event = req.expected.event;
      const ratio = overlapRatio([event], `${outlineText} ${screenplayText}`);
      if (ratio >= 0.45) return classify('satisfied', `Screenplay/outline covers the central event (${Math.round(ratio * 100)}% keyword overlap).`);
      if (ratio >= 0.2) return classify('partially_satisfied', `Only partial coverage of the central event (${Math.round(ratio * 100)}% keyword overlap).`);
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', 'Central event is not evidenced in outline or screenplay.');
    }
    case 'tone': {
      const want = req.expected.humor || req.expected.tone;
      if (containsAny(text, [want])) return classify('satisfied', `Tone marker "${want}" appears in the production.`);
      if (want === 'dry' && containsAny(screenplayText, ['of course', 'naturally', 'anyway'])) {
        return classify('partially_satisfied', 'Dialogue has dry understatement, but the brief tone is not labelled.');
      }
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', `Tone "${want}" is not evidenced.`);
    }
    case 'prop': {
      const prop = req.expected.prop;
      if (containsAny(text, [prop])) return classify('satisfied', `Prop "${prop}" appears in the production data.`);
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', `Prop "${prop}" is not present.`);
    }
    case 'clue': {
      const clue = req.expected.clue;
      if (containsAny(text, clue.split(/\s+/).filter(w => w.length > 3))) return classify('satisfied', `Visual clue "${clue}" is referenced.`);
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', `Visual clue "${clue}" is not evidenced.`);
    }
    case 'ending': {
      const ending = req.expected.ending;
      const last = scenes.at(-1);
      const lastText = blob(last || production.episode?.lines?.slice(-3) || '');
      if (!last && !production.episode) return classify('unable_to_verify', 'No final scene is available.');
      const ratio = overlapRatio([ending], lastText + ' ' + cameraText);
      if (ratio >= 0.3 || containsAny(lastText + cameraText, ending.split(/\s+/).filter(w => w.length > 3))) {
        return classify('satisfied', `Final scene or camera plan reflects the requested ending.`);
      }
      return classify('unresolved', `Requested ending "${ending}" is not evidenced in the final scene.`);
    }
    case 'camera': {
      const cam = req.expected;
      const frames = cameraKeyframes(production);
      if (cam.kind === 'zoom') {
        const zooms = frames.map(f => Number(f.zoom)).filter(n => Number.isFinite(n));
        if (zooms.length >= 2 && Math.max(...zooms) > Math.min(...zooms) + 0.05) {
          return classify('satisfied', `Camera keyframes change zoom from ${Math.min(...zooms)} to ${Math.max(...zooms)}.`);
        }
        if (containsAny(cameraText + blob(scenes.at(-1)), ['zoom'])) {
          return classify('partially_satisfied', 'A zoom is mentioned, but animated keyframes with a visible zoom change are missing.');
        }
        return classify(frames.length || scenes.length ? 'unresolved' : 'unable_to_verify', 'Requested zoom has no visible camera change.');
      }
      if (containsAny(cameraText + text, [cam.kind, cam.target].filter(Boolean))) {
        return classify('satisfied', `Camera direction ${cam.kind} is present.`);
      }
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', `Camera direction ${cam.kind} is not evidenced.`);
    }
    default:
      return classify('unable_to_verify', `No verifier is defined for requirement kind ${req.kind}.`);
  }
}

function round1(v) {
  return Math.round(Number(v) * 10) / 10;
}

export function verifyRequirements(intentInput, production = {}) {
  const intent = intentInput?.requirements ? intentInput : extractCreativeIntent(intentInput?.raw || intentInput || '');
  const results = (intent.requirements || []).map(req => {
    const verdict = evaluateRequirement(req, intent, production || {});
    return {
      id: req.id,
      kind: req.kind,
      text: req.text,
      expected: req.expected,
      status: verdict.status,
      evidence: verdict.evidence,
    };
  });
  const counts = Object.fromEntries(REQUIREMENT_STATUSES.map(s => [s, 0]));
  for (const row of results) counts[row.status] = (counts[row.status] || 0) + 1;
  const lost = results.filter(r => r.status === 'unresolved' || r.status === 'contradicted');
  return {
    version: INTENT_VERSION,
    intent,
    requirements: results,
    counts,
    lost: lost.map(r => r.id),
    ok: lost.length === 0 && results.every(r => r.status === 'satisfied' || r.status === 'partially_satisfied' || r.status === 'unable_to_verify'),
    summary: `${counts.satisfied} satisfied, ${counts.partially_satisfied} partial, ${counts.unresolved} unresolved, ${counts.contradicted} contradicted, ${counts.unable_to_verify} unverifiable.`,
  };
}

export function planTargetedCorrections(report, { maxCorrections = 8 } = {}) {
  const corrections = [];
  for (const req of report?.requirements || []) {
    if (req.status !== 'unresolved' && req.status !== 'contradicted' && req.status !== 'partially_satisfied') continue;
    if (corrections.length >= maxCorrections) break;
    if (req.kind === 'camera' && req.expected?.kind === 'zoom') {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'camera.zoom',
        bounded: true,
        instruction: `Add an animated zoom${req.expected.dramatic ? ' (dramatic)' : ''}${req.expected.target ? ` on ${req.expected.target}` : ''} with start and end keyframes.`,
      });
    } else if (req.kind === 'character') {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'cast.ensure',
        bounded: true,
        instruction: `Cast a visible ${req.expected.role}${req.expected.traits?.length ? ` (${req.expected.traits.join(', ')})` : ''} without replacing unrelated characters.`,
      });
    } else if (req.kind === 'prop' || req.kind === 'clue') {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'prop.ensure',
        bounded: true,
        instruction: `Make "${req.expected.prop || req.expected.clue}" visible in the relevant scene.`,
      });
    } else if (req.kind === 'duration') {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'timing.scale',
        bounded: true,
        instruction: `Adjust scene timing toward ${req.expected.durationSeconds}s without replacing authored dialogue.`,
      });
    } else if (req.kind === 'ending') {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'ending.restore',
        bounded: true,
        instruction: `Restore the requested ending: ${req.expected.ending}`,
      });
    } else {
      corrections.push({
        id: `fix-${req.id}`,
        requirementId: req.id,
        action: 'brief.reinforce',
        bounded: true,
        instruction: `Reinforce requirement: ${req.text}`,
      });
    }
  }
  return { corrections, bounded: true, maxCorrections };
}

export function applyTargetedCorrections(productionInput, correctionsInput) {
  const production = productionInput && typeof productionInput === 'object' ? structuredClone(productionInput) : {};
  const corrections = Array.isArray(correctionsInput) ? correctionsInput : correctionsInput?.corrections || [];
  const applied = [];
  if (!production.screenplay) production.screenplay = { scenes: Array.isArray(production.scenes) ? production.scenes : [] };
  if (!Array.isArray(production.screenplay.scenes)) production.screenplay.scenes = [];
  if (!Array.isArray(production.characters)) production.characters = [];
  const scenes = production.screenplay.scenes;
  const last = scenes.at(-1);

  for (const fix of corrections.slice(0, 8)) {
    if (fix.action === 'camera.zoom' && last) {
      const lines = Array.isArray(last.lines) ? last.lines : [];
      const target = lines.at(-1) || (last.lines = [{ speaker: null, text: '', silent: true, action: 'Hold on the requested subject.', duration: 3 }], last.lines[0]);
      const endZoom = /dramatic/i.test(fix.instruction) ? 1.65 : 1.5;
      target.camera = {
        easing: 'smooth',
        keyframes: [
          { at: 0, x: 640, y: 360, zoom: 1 },
          { at: 1, x: 640, y: 320, zoom: endZoom },
        ],
      };
      target.zoom = endZoom;
      applied.push({ ...fix, applied: true, detail: `Wrote zoom keyframes ending at ${endZoom}.` });
    } else if (fix.action === 'cast.ensure') {
      const role = (fix.instruction.match(/visible ([^(]+)/) || [])[1]?.trim() || 'character';
      if (!production.characters.some(c => lower(c.role || c.name).includes(lower(role.split(' ')[0])))) {
        production.characters.push({
          id: `req-${production.characters.length + 1}`,
          name: role.replace(/\b\w/g, ch => ch.toUpperCase()),
          role,
          description: fix.instruction,
        });
      }
      applied.push({ ...fix, applied: true, detail: `Ensured cast includes ${role}.` });
    } else if (fix.action === 'prop.ensure' && last) {
      if (!Array.isArray(last.props)) last.props = [];
      const label = (fix.instruction.match(/"([^"]+)"/) || [])[1] || 'required prop';
      if (!last.props.some(p => lower(p.label || p).includes(lower(label)))) last.props.push({ kind: 'vector', label });
      applied.push({ ...fix, applied: true, detail: `Added visible prop ${label} to the final scene.` });
    } else if (fix.action === 'timing.scale') {
      const target = Number((fix.instruction.match(/(\d+)s/) || [])[1]);
      const actual = screenplayDuration(production);
      if (target > 0 && actual > 0) {
        const factor = target / actual;
        for (const scene of scenes) {
          for (const line of scene.lines || []) {
            const d = Number(line.duration);
            if (Number.isFinite(d) && d > 0) line.duration = Math.max(1, Math.min(30, Math.round(d * factor * 10) / 10));
          }
        }
        applied.push({ ...fix, applied: true, detail: `Scaled line durations by ${round1(factor)} without rewriting dialogue.` });
      } else {
        applied.push({ ...fix, applied: false, detail: 'Timing correction skipped; no timed lines were available.' });
      }
    } else if (fix.action === 'ending.restore' && last) {
      if (!Array.isArray(last.lines)) last.lines = [];
      const note = fix.instruction.replace(/^Restore the requested ending:\s*/i, '');
      last.lines.push({ speaker: null, text: '', silent: true, action: note.slice(0, 200), duration: 3, kind: 'action' });
      applied.push({ ...fix, applied: true, detail: 'Added a silent ending beat that preserves authored dialogue.' });
    } else {
      if (!Array.isArray(production.directives)) production.directives = [];
      production.directives.push(fix.instruction);
      applied.push({ ...fix, applied: true, detail: 'Recorded a bounded reinforcement directive.' });
    }
  }

  return { production, applied, authoredDialoguePreserved: true };
}

export function correctLostRequirements(intent, production, options = {}) {
  const before = verifyRequirements(intent, production);
  const plan = planTargetedCorrections(before, options);
  if (!plan.corrections.length) return { report: before, corrections: [], production, applied: [] };
  const result = applyTargetedCorrections(production, plan);
  const after = verifyRequirements(intent, result.production);
  return { before, after, corrections: plan.corrections, production: result.production, applied: result.applied };
}

export function looksLikeProductionBrief(text) {
  const s = String(text ?? '').trim();
  if (s.length < 40) return false;
  if (!/\b(create|make|write|produce)\b/i.test(s)) return false;
  if (!/\b(episode|comedy|mystery|documentary|sitcom|short)\b/i.test(s)) return false;
  return Boolean(parseRequestedDuration(s) || /\babout\b/i.test(s) || extractCreativeIntent(s).requirements.length >= 4);
}
