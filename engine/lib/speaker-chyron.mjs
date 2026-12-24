// Speaker chyron / lower-third sanitizer. On-screen text keeps the character
// name and an optional concise role, never internal casting notes.

const INTERNAL_PREFIX = /^(?:principal\s*\d+|lead|supporting|extra|cast|speaker|role)\s*[—–\-:]\s*/i;
const DIRECTOR_PROMPT = /\b(speaking lead|overconfiden\w*|director|casting note|internal|prompt)\b/i;

export function sanitizeRoleLabel(role) {
  let text = String(role ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  text = text.replace(INTERNAL_PREFIX, '');
  text = text.split(/[;|]/)[0].trim();
  text = text.replace(/\s+[—–-]\s+.*$/, '').trim();
  if (!text || DIRECTOR_PROMPT.test(text)) {
    const cleaned = text.replace(DIRECTOR_PROMPT, '').replace(/\s+/g, ' ').trim();
    if (!cleaned || DIRECTOR_PROMPT.test(cleaned) || cleaned.length < 3) return '';
    text = cleaned;
  }
  if (/^(cast|speaker|role|lead|character)$/i.test(text)) return '';
  const clipped = text.slice(0, 28).trim();
  let out = text.length > 28 && clipped.includes(' ') ? (clipped.replace(/\s+\S*$/, '').trim() || clipped) : clipped;
  const trailing = /\s+(a|an|the|of|to|for|and|or|in|on|at|by|with|from)$/i;
  while (trailing.test(out)) out = out.replace(trailing, '').trim();
  return out;
}

export function sanitizeSpeakerChyron(name, role) {
  const cleanName = String(name ?? '').replace(/\s+/g, ' ').trim() || 'Narration';
  let label = sanitizeRoleLabel(role);
  // Avoid a repeated "Name  /  Name" chyron when the role just restates the character name.
  const norm = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (label && norm(label) === norm(cleanName)) label = '';
  return label ? `${cleanName}  /  ${label}` : cleanName;
}

export function sanitizeLowerThirdTitle(title) {
  const text = String(title ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return text;
  if (/principal\s*\d+/i.test(text) || /;/.test(text) || INTERNAL_PREFIX.test(text)) {
    const [name, role] = text.split(/\s*[\/|]\s*/);
    return sanitizeSpeakerChyron(name.replace(INTERNAL_PREFIX, '').trim() || name, role ?? text);
  }
  return text.slice(0, 48);
}
