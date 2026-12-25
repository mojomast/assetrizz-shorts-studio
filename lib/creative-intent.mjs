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

// Names and exact words are the two requests a script can be checked for literally.
function extractRequiredNames(text) {
  const out = [];
  for (const m of text.matchAll(/(\w+)\s*,?\s+(?:named|called)\s+((?:(?:Dr|Mr|Mrs|Ms|Capt|Prof)\.\s+)?[A-Z][\p{L}'’-]*(?:\s+[A-Z][\p{L}'’-]*){0,2})/gu)) {
    if (!/^(show|episode|series|film|movie|short|documentary|comedy|mystery|sitcom|drama|program(?:me)?|ship|boat|town|city|place|restaurant|caf[eé]|bar|hotel|station|planet|book|song|game|team|company|is|it)$/i.test(m[1])) out.push(m[2].trim());
  }
  return unique(out).slice(0, 6);
}

function extractRequiredLines(text) {
  const out = [];
  for (const m of text.matchAll(/\b(?:says?|saying|shouts?|yells?|whispers?|the lines?|the words?|the phrase|catchphrase|punchline|last words?)\b[^."“”]{0,24}["“]([^"”]{3,160})["”]/gi)) out.push(m[1].trim());
  return unique(out).slice(0, 4);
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
  extractRequiredNames(raw).forEach((name, i) => requirements.push(requirement(`name-${i + 1}`, 'name', `Named character: ${name}`, { name })));
  extractRequiredLines(raw).forEach((line, i) => requirements.push(requirement(`line-${i + 1}`, 'line', `Required words: “${line}”`, { line })));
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
    case 'name':
      if (says(`${castText} ${screenplayText}`, req.expected.name)) return classify('satisfied', `${req.expected.name} is in the cast or script.`);
      return classify(chars.length || scenes.length ? 'unresolved' : 'unable_to_verify', `${req.expected.name} is not in the cast or script.`);
    case 'line':
      if (says(screenplayText, req.expected.line)) return classify('satisfied', 'The required words are in the script.');
      return classify(scenes.length ? 'unresolved' : 'unable_to_verify', 'The required words are not in the script.');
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

// ---- brief preflight -----------------------------------------------------------
// Runs on the finished script before anything is built. A false alarm costs a
// model call and can damage a good draft, so "unmet" needs strong evidence:
// something concrete was asked for and neither it nor any usual way of saying it
// appears. Everything softer is reported as unconfirmed, not as missing.

const plain = value => lower(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9:]+/g, ' ').trim();
const says = (haystack, needle) => { const n = plain(needle); return Boolean(n) && ` ${plain(haystack)} `.includes(` ${n} `); };

const SYNONYMS = [
  'astronaut cosmonaut spaceman spacewoman spacefarer crewmate crew pilot commander mission orbit spacesuit',
  'alien extraterrestrial martian creature visitor tentacle tentacles species planet being ufo',
  'realtor agent estate property listing broker',
  'detective investigator inspector sleuth gumshoe sergeant constable case investigate investigating evidence clue clues suspect',
  'chef cook cooks cooking kitchen baker sous culinary recipe',
  'server waiter waitress waitstaff maitre host hostess order table tray',
  'critic reviewer review reviewing stars columnist', 'dishwasher dishes sink suds scrub',
  'captain commander skipper chief helm', 'wizard mage witch sorcerer sorceress warlock magician spell wand magic',
  'moderator host presenter anchor chair emcee', 'narrator narration narrates voiceover storyteller', 'resident neighbour neighbor local villager townsperson citizen inhabitant lived',
  'plumber plumbing pipe pipes wrench leak drain', 'keeper caretaker warden custodian attendant tender', 'lighthouse beacon lamp tower lantern',
  'sandwich lunch hoagie sub panini blt bread snack', 'argue arguing argument quarrel fight fighting bicker bickering dispute row squabble accuse accuses blame disagree',
  'missing lost vanished gone stolen disappeared disappearance disappears vanish swiped took taken', 'find finds found discover discovers discovered uncover uncovers locate locates spot',
  'cake dessert frosting icing tier tiers slice pastry bride', 'moon lunar crater', 'clock watch time hands ticking tick chime hour midnight 11:47', 'map chart atlas route',
  'pothole hole crater asphalt', 'plate dish platter saucer', 'espresso coffee machine brew latte cappuccino barista', 'spacecraft spaceship ship rocket shuttle capsule cockpit controls console',
  'clue hint evidence trace footprint fingerprint', 'friend friends friendship pal pals buddy together', 'marry married marries wedding wed bride groom vows engaged propose proposes proposal ring',
  'win wins winner victory triumph champion', 'die dies dead death killed funeral', 'explode explodes explosion blast boom bang detonates', 'kiss kisses kissing', 'dance dances dancing waltz tango',
  'escape escapes escaped flee flees freedom', 'dog puppy hound pup', 'cat kitten feline', 'robot android machine droid bot', 'boss manager supervisor employer', 'doctor physician medic surgeon nurse', 'teacher professor instructor schoolteacher',
  'steal steals stole stolen theft thief robbery heist rob', 'afraid fear scared terrified nervous fright', 'party celebration celebrate birthday balloons', 'money cash dollars gold coins rich', 'rain storm raining downpour umbrella thunder',
];
const stem = word => word.replace(/(?:'s|’s)$/, '').replace(/ies$/, 'y').replace(/(?:sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(?:ing|ed)$/, m => (word.length - m.length >= 4 ? '' : m)).replace(/(.)\1$/, '$1').replace(/e$/, '');
const FAMILIES = SYNONYMS.map(row => new Set(row.split(' ').map(stem)));
const familyOf = word => { const st = stem(word); const all = new Set([st]); for (const f of FAMILIES) if (f.has(st)) for (const w of f) all.add(w); return all; };

const VAGUE = new Set('about after again against around away because becom become before begin begins being believe between both bring brings causes change changes character characters comedy could create decide decides documentary during ends ending episode every everyone everything feel feels first from funny gets give gives goes going happen happens have having into keep keeps kind last learn learns leave leaves like little look looks make makes many meet meets moment more most mystery need needs never next only other over people place produce realize realise realizes really same scene scenes second seconds short show shows some someone something start starts still story surprise take takes talk tell tells that their them then there they thing things this three through trying turn turns until very want wants ways week when where which while whole will with without work works world would write your twist final finally dramatic zoom camera close closeup slowly suddenly minute minutes discover'.split(' '));
const contentWords = text => unique(plain(text).split(' ').filter(w => w.length >= 4 && !VAGUE.has(w) && !/^\d+$/.test(w)));

function scriptIndex({ screenplay, characters }) {
  const scenes = scenesOf({ screenplay });
  const onScreen = scenes.map(scene => [scene.title, scene.location, scene.setting, ...(scene.props || []).map(blob), ...(scene.lines || []).flatMap(l => [l.text, l.action, l.prop])].filter(Boolean).join(' '));
  const cast = blob((characters || []).map(c => [c.name, c.role, c.description, c.personality, c.appearance]));
  const stems = text => new Set(plain(text).split(' ').flatMap(w => [stem(w)]));
  return { scenes, onScreen, cast, all: stems([...onScreen, cast].join(' ')), planned: stems(scenes.map(s => `${s.summary || ''} ${s.description || ''}`).join(' ')), last: stems(onScreen.at(-1) || ''), stems };
}
const present = (word, set) => [...familyOf(word)].some(w => set.has(w));

// "No narrator" and "over the moon" mention things nobody asked to see.
const NOT_ASKED = /\b(?:no|not an?|without(?: any| an?)?|avoid|never|instead of)\s+(?:[\w-]+\s+){0,2}?[\w-]+|\bover the moon\b|\b(?:has|have|had|got|haven'?t|without) (?:no |a |any )?clue\b|\bmaps? out\b|\bon the map\b|\b(?:up to the|on (?:his|her|their|my|your)) plate\b|\ba (?:whole )?host of\b|\bhosts? (?:an?|the|his|her|their)\b|\baround the clock\b|\bagainst the clock\b|\ba piece of cake\b|\bicing on the cake\b|\btakes? the cake\b/gi;

function preflightOne(req, index) {
  const yes = evidence => ({ status: 'satisfied', evidence });
  const no = evidence => ({ status: 'unresolved', evidence });
  const unsure = evidence => ({ status: 'unable_to_verify', evidence });
  const spoken = index.scenes.flatMap(s => s.lines || []);
  if (!spoken.length) return unsure('There is no script to check yet.');
  switch (req.kind) {
    case 'name': return says(`${index.cast} ${index.onScreen.join(' ')}`, req.expected.name) || says(`${index.cast} ${index.onScreen.join(' ')}`, req.expected.name.split(/\s+/).at(-1))
      ? yes(`${req.expected.name} is in the cast or script.`) : no(`Nobody called ${req.expected.name} is in the cast or script.`);
    case 'line': {
      if (says(index.onScreen.join(' '), req.expected.line)) return yes('The requested words are in the script.');
      return no(`Nobody says “${req.expected.line}”.`);
    }
    case 'character': {
      const hit = plain(req.expected.role).split(' ').some(w => present(w, index.all));
      return hit ? yes(`The cast or script includes the ${req.expected.role}.`) : no(`No ${req.expected.role} is in the cast or script.`);
    }
    case 'prop': {
      const head = plain(req.expected.prop).split(' ').at(req.expected.prop === 'espresso machine' ? 0 : -1);
      if (present(head, index.all)) return yes(`The script uses the ${req.expected.prop}.`);
      return present(head, index.planned) ? unsure(`The ${req.expected.prop} is in the scene plan but not in a line or action.`) : no(`The ${req.expected.prop} never appears in a line or action.`);
    }
    case 'clue':
      if (!/11:47/.test(req.expected.clue)) return unsure('A visual clue can only be confirmed on screen.');
      return /11:47|eleven forty[- ]seven/i.test(index.onScreen.join(' ')) ? yes('The clock reads 11:47 in the script.') : no('The script never shows 11:47.');
    case 'ending': {
      const target = /\bzoom\b/i.test(req.expected.ending) ? zoomTarget(req.expected.ending) : req.expected.ending;
      const need = contentWords(target);
      if (!need.length) return unsure(`The ending “${req.expected.ending}” cannot be confirmed from words alone.`);
      const near = need.filter(w => present(w, index.last)).length / need.length;
      if (near >= 0.5) return yes('The final scene plays the requested ending.');
      // Two or more concrete things asked for and none anywhere in the episode.
      if (need.length >= 2 && !need.some(w => present(w, index.all) || present(w, index.planned))) return no(`Nothing in the script matches the requested ending: ${req.expected.ending}.`);
      return unsure(`The ending “${req.expected.ending}” is not clear from the final scene’s words.`);
    }
    case 'event': {
      if (!/\babout\b/i.test(req.brief || '')) return unsure('The brief does not name one central event.');
      const need = contentWords(req.expected.event);
      if (need.length < 3) return unsure('The central event is too general to check by its words.');
      const share = need.filter(w => present(w, index.all)).length / need.length;
      if (share >= 0.5) return yes('The script covers the central event.');
      if (share === 0 && !need.some(w => present(w, index.planned))) return no(`Nothing in the script matches what the episode is about: ${req.expected.event}.`);
      return unsure('The script covers part of the central event in its own words.');
    }
    default: return null;
  }
}

/**
 * What the brief asked for against what the script (and later the episode)
 * holds. Same report shape as verifyRequirements, without counting the brief as
 * evidence for itself.
 */
export function preflightRequirements(intentInput, { screenplay, characters, concept, visual, episode } = {}) {
  const intent = intentInput?.requirements ? intentInput : extractCreativeIntent(intentInput?.raw || intentInput || '');
  const index = scriptIndex({ screenplay, characters });
  const literal = intent.raw.replace(NOT_ASKED, ' ');
  const wanted = { prop: new Set(extractProps(literal)), character: new Set(extractCharacters(literal).map(c => c.role)) };
  const described = lower(blob([concept?.genre, concept?.tone, concept?.kind, visual, episode?.artDirection, episode?.kind]));
  const results = intent.requirements.map(req => {
    let verdict = preflightOne({ ...req, brief: intent.raw }, index);
    if (verdict?.status === 'unresolved' && wanted[req.kind] && !wanted[req.kind].has(req.expected[req.kind === 'prop' ? 'prop' : 'role'])) {
      verdict = { status: 'unable_to_verify', evidence: `The brief mentions ${req.expected.prop || req.expected.role} without clearly asking for it.` };
    }
    if (!verdict) {
      if (req.kind === 'duration' || (req.kind === 'camera' && episode)) {
        verdict = evaluateRequirement(req, intent, { screenplay, characters, episode, ...(episode ? {} : { durationSeconds: undefined }) });
      } else {
        const want = req.expected.genre || req.expected.tone || req.expected.humor || req.expected.aesthetic || req.expected.setting || '';
        const words = plain(want).split(' ').filter(w => w.length > 2);
        const hit = want && (words.some(w => described.includes(w)) || (req.kind === 'setting' && words.some(w => present(w, index.all))));
        verdict = hit ? { status: 'satisfied', evidence: `The plan calls for ${want}.` } : { status: 'unable_to_verify', evidence: req.kind === 'camera' ? 'Camera moves are checked once the episode is built.' : `${req.text} cannot be confirmed from the script alone.` };
      }
    }
    return { id: req.id, kind: req.kind, text: req.text, expected: req.expected, status: verdict.status, evidence: str(verdict.evidence, 400) };
  });
  const counts = Object.fromEntries(REQUIREMENT_STATUSES.map(k => [k, results.filter(r => r.status === k).length]));
  const lost = results.filter(r => r.status === 'unresolved' || r.status === 'contradicted');
  return { version: INTENT_VERSION, requirements: results, counts, lost: lost.map(r => r.id), ok: lost.length === 0,
    summary: `${counts.satisfied} confirmed, ${lost.length} missing, ${counts.partially_satisfied + counts.unable_to_verify} not confirmed.` };
}

// Unmet requirements in the writers' room format, so one head-writer call can
// settle them together with the reviewers' notes. Duration has its own repair.
export function requirementFindings(report, screenplay) {
  const scenes = scenesOf({ screenplay });
  if (!scenes.length) return [];
  const turn = (scene, line) => ({ sceneId: scene.id, turnId: line >= 0 ? (scene.lines[line].turnId || scene.lines[line].id || `${scene.id}:turn-${String(line + 1).padStart(2, '0')}`) : null });
  const open = scene => (scene.lines || []).findIndex(l => l.protected !== true);
  const fixes = {
    name: r => `Call an existing character ${r.expected.name} in dialogue, or have the others speak about ${r.expected.name}. Do not add a new speaker id.`,
    line: r => `Have the most natural speaker say exactly: “${r.expected.line}”.`,
    character: r => `Make it plain in dialogue or action that an existing character is the ${r.expected.role}. Do not add a new speaker id.`,
    prop: r => `Put the ${r.expected.prop} into a line or a visible action where it affects the scene.`,
    clue: r => `Show it in a silent action: ${r.expected.clue}.`,
    ending: r => `Rework the last lines so the episode ends with ${r.expected.ending}.`,
    event: r => `Bring the scene back to what was asked for: ${r.expected.event}.`,
  };
  const missing = (report?.requirements || []).filter(r => r.status === 'unresolved' && fixes[r.kind]);
  // Naming the missing person already says what the premise lacks.
  const specific = missing.some(r => ['name', 'character'].includes(r.kind));
  return missing.filter(r => r.kind !== 'event' || !specific).slice(0, 6).map(r => {
    const scene = r.kind === 'ending' || r.kind === 'line' ? scenes.at(-1) : scenes[0];
    const line = r.kind === 'ending' ? (scene.lines || []).findLastIndex(l => l.protected !== true) : open(scene);
    return {
      findingId: `brief-${r.id}`, reviewerRole: 'brief_check', artifactRef: turn(scene, line),
      problem: `The brief asked for this and the script does not have it. ${r.evidence}`.slice(0, 400),
      audienceImpact: 'The person who asked for the episode will not find what they asked for.',
      proposedCorrection: fixes[r.kind](r).slice(0, 400), severity: 'major', confidence: 0.9,
    };
  });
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
