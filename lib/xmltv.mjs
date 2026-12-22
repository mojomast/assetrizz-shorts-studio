// Structural XMLTV validator based on the XMLTV DTD:
// - tv root with channel+ and programme* children
// - channel@id unique, display-name+
// - programme@start/@stop/@channel required, title+
// - start/stop are YYYYMMDDhhmmss +hhmm (or -hhmm) with a valid calendar date
// - programme channel references a declared channel; listings are ordered and
//   non-overlapping per channel (half-open intervals).
// It is a structural checker for local RizzTV guide output, not a full XML
// schema processor. No external dependencies.

const PROGRAMME_CHILDREN = new Set([
  'title', 'sub-title', 'desc', 'credits', 'date', 'category', 'keyword', 'language',
  'orig-language', 'length', 'icon', 'url', 'country', 'episode-num', 'video', 'audio',
  'previously-shown', 'premiere', 'last-chance', 'new', 'subtitles', 'rating',
  'star-rating', 'review', 'image',
]);
const CHANNEL_CHILDREN = new Set(['display-name', 'icon', 'url']);
const TV_CHILDREN = new Set(['channel', 'programme']);
const DATE_PATTERN = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2}) ([+-])(\d{2})(\d{2})$/;
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function leap(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year, month) {
  return [31, leap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function parseXmltvDate(value) {
  if (typeof value !== 'string') return null;
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi, s, sign, oh, om] = match;
  const year = Number(y), month = Number(mo), day = Number(d);
  const hour = Number(h), minute = Number(mi), second = Number(s);
  const offH = Number(oh), offM = Number(om);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;
  if (offM > 59 || offH > 14 || (offH === 14 && offM > 0)) return null;
  const local = Date.UTC(year, month - 1, day, hour, minute, second);
  const date = new Date(local);
  if (year < 100) date.setUTCFullYear(year);
  const offsetMinutes = (offH * 60 + offM) * (sign === '-' ? -1 : 1);
  return { ms: date.getTime() - offsetMinutes * 60000, offsetMinutes, localMs: date.getTime() };
}

function decodeText(raw, errors, where) {
  if (!raw) return '';
  let text = raw;
  const invalid = /&(?!#\d+;|#x[0-9a-fA-F]+;|[A-Za-z][A-Za-z0-9]*;)/.exec(text);
  if (invalid) errors.push(`${where}: unescaped '&' in text`);
  text = text.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]*);/g, (whole, name) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) { errors.push(`${where}: invalid numeric entity ${whole}`); return whole; }
      return String.fromCodePoint(code);
    }
    if (!Object.hasOwn(NAMED_ENTITIES, name)) { errors.push(`${where}: unknown entity ${whole}`); return whole; }
    return NAMED_ENTITIES[name];
  });
  return text;
}

function parseXml(xml) {
  const errors = [];
  const source = String(xml ?? '').replace(/^\uFEFF/, '');
  let i = 0;
  const lineStarts = [0];
  for (let k = 0; k < source.length; k++) if (source.charCodeAt(k) === 10) lineStarts.push(k + 1);
  const lineAt = index => {
    let lo = 0, hi = lineStarts.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (lineStarts[mid] <= index) lo = mid; else hi = mid;
    }
    return lo + 1;
  };
  function skipSpace() { while (i < source.length && /\s/.test(source[i])) i++; }
  function skipMisc() {
    for (;;) {
      skipSpace();
      if (source.startsWith('<!--', i)) {
        const end = source.indexOf('-->', i + 4);
        if (end < 0) { errors.push('Unterminated XML comment'); i = source.length; return; }
        i = end + 3;
      } else if (source.startsWith('<?', i)) {
        const end = source.indexOf('?>', i + 2);
        if (end < 0) { errors.push('Unterminated processing instruction'); i = source.length; return; }
        i = end + 2;
      } else if (source.slice(i, i + 9).toUpperCase() === '<!DOCTYPE') {
        const end = source.indexOf('>', i);
        if (end < 0) { errors.push('Unterminated DOCTYPE'); i = source.length; return; }
        i = end + 1;
      } else return;
    }
  }
  function parseElement() {
    skipSpace();
    if (source[i] !== '<' || source[i + 1] === '/') {
      errors.push(`Line ${lineAt(i)}: expected element`);
      return null;
    }
    i++;
    const nameMatch = /^[A-Za-z_][\w:.-]*/.exec(source.slice(i, i + 128));
    if (!nameMatch) { errors.push(`Line ${lineAt(i)}: invalid element name`); return null; }
    const name = nameMatch[0];
    i += name.length;
    const attrs = {};
    const attrPattern = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
    for (;;) {
      skipSpace();
      if (source.startsWith('/>', i)) { i += 2; return { name, attrs, children: [], text: '', line: lineAt(i) }; }
      if (source[i] === '>') { i++; break; }
      attrPattern.lastIndex = i;
      const attr = attrPattern.exec(source);
      if (!attr) { errors.push(`Line ${lineAt(i)}: malformed attribute in <${name}>`); return null; }
      if (Object.hasOwn(attrs, attr[1])) errors.push(`Line ${lineAt(i)}: duplicate attribute ${attr[1]} on <${name}>`);
      attrs[attr[1]] = decodeText(attr[2] ?? attr[3] ?? '', errors, `Line ${lineAt(i)} <${name} @${attr[1]}>`);
      i += attr[0].length;
    }
    const node = { name, attrs, children: [], text: '', line: lineAt(i) };
    let text = '';
    for (;;) {
      if (i >= source.length) { errors.push(`Unclosed <${name}>`); return node; }
      if (source[i] === '<') {
        if (source.startsWith('</', i)) {
          i += 2;
          const close = /^[A-Za-z_][\w:.-]*/.exec(source.slice(i, i + 128));
          if (!close) { errors.push(`Line ${lineAt(i)}: malformed closing tag`); return node; }
          i += close[0].length;
          skipSpace();
          if (source[i] !== '>') { errors.push(`Line ${lineAt(i)}: expected '>' after </${close[0]}>`); return node; }
          i++;
          if (close[0] !== name) errors.push(`Line ${lineAt(i)}: closing </${close[0]}> does not match <${name}>`);
          node.text = text;
          return node;
        }
        if (source.startsWith('<!--', i)) {
          const end = source.indexOf('-->', i + 4);
          if (end < 0) { errors.push('Unterminated XML comment'); i = source.length; return node; }
          i = end + 3;
          continue;
        }
        if (source.startsWith('<![CDATA[', i)) {
          const end = source.indexOf(']]>', i + 9);
          if (end < 0) { errors.push('Unterminated CDATA'); i = source.length; return node; }
          text += source.slice(i + 9, end);
          i = end + 3;
          continue;
        }
        const child = parseElement();
        if (!child) return node;
        node.children.push(child);
      } else {
        const next = source.indexOf('<', i);
        const end = next < 0 ? source.length : next;
        text += decodeText(source.slice(i, end), errors, `Line ${lineAt(i)}`);
        i = end;
      }
    }
  }
  skipMisc();
  if (i >= source.length) return { root: null, errors: [...errors, 'Empty XML document'] };
  if (!source.startsWith('<tv', i) || /[A-Za-z0-9_:.-]/.test(source[i + 3] ?? '')) {
    // Still parse generically so the caller can report the wrong root.
  }
  const root = parseElement();
  if (root) {
    skipMisc();
    if (i < source.length) errors.push(`Line ${lineAt(i)}: unexpected content after root element`);
  }
  return { root, errors };
}

function validateAttributesOnlyError(node, allowed, errors) {
  for (const key of Object.keys(node.attrs)) {
    if (!allowed.includes(key)) errors.push(`Unexpected attribute ${key} on <${node.name}> at line ${node.line}`);
  }
}

function textOf(node) {
  return (node.text ?? '').trim();
}

export function validateXmltv(xml) {
  const parsed = parseXml(xml);
  const errors = [...parsed.errors];
  const warnings = [];
  if (!parsed.root) {
    return { ok: false, errors, warnings, channels: 0, programmes: 0, channelIds: [] };
  }
  const root = parsed.root;
  if (root.name !== 'tv') errors.push(`Root element must be <tv>, found <${root.name}>`);
  validateAttributesOnlyError(root, ['date', 'source-info-name', 'source-info-url', 'source-info-postal', 'generator-info-name', 'generator-info-url'], errors);
  if (textOf(root)) errors.push('Unexpected text directly inside <tv>');
  const channelIds = new Set();
  const channelList = [];
  const listings = new Map();
  let programmes = 0;
  for (const node of root.children) {
    if (!TV_CHILDREN.has(node.name)) {
      errors.push(`Line ${node.line}: unexpected child <${node.name}> of <tv>`);
      continue;
    }
    if (textOf(node)) errors.push(`Line ${node.line}: unexpected text directly inside <${node.name}>`);
    if (node.name === 'channel') {
      validateAttributesOnlyError(node, ['id', 'update'], errors);
      const id = node.attrs.id;
      if (typeof id !== 'string' || !id.trim()) errors.push(`Line ${node.line}: <channel> requires a non-empty id`);
      else if (channelIds.has(id)) errors.push(`Line ${node.line}: duplicate channel id ${id}`);
      else { channelIds.add(id); channelList.push(id); }
      let names = 0;
      for (const child of node.children) {
        if (!CHANNEL_CHILDREN.has(child.name)) {
          errors.push(`Line ${child.line}: unexpected <${child.name}> inside <channel>`);
          continue;
        }
        if (child.name === 'display-name') {
          validateAttributesOnlyError(child, ['lang'], errors);
          if (!textOf(child)) errors.push(`Line ${child.line}: <display-name> must not be empty`);
          else names++;
        }
        if (child.children.length) errors.push(`Line ${child.line}: <${child.name}> must not contain child elements`);
      }
      if (!names) errors.push(`Line ${node.line}: channel ${id ?? '(missing id)'} requires at least one non-empty <display-name>`);
      continue;
    }
    // programme
    programmes++;
    validateAttributesOnlyError(node, ['start', 'stop', 'pdc-start', 'vps-start', 'showview', 'videoplus', 'channel', 'clumpidx'], errors);
    const channel = node.attrs.channel;
    if (typeof channel !== 'string' || !channel) errors.push(`Line ${node.line}: <programme> requires channel`);
    else if (!channelIds.has(channel)) errors.push(`Line ${node.line}: <programme> references undeclared channel ${channel}`);
    const start = parseXmltvDate(node.attrs.start);
    const stop = parseXmltvDate(node.attrs.stop);
    if (!node.attrs.start) errors.push(`Line ${node.line}: <programme> requires start`);
    else if (!start) errors.push(`Line ${node.line}: invalid start date '${node.attrs.start}' (expected YYYYMMDDhhmmss +hhmm)`);
    if (!node.attrs.stop) errors.push(`Line ${node.line}: <programme> requires stop`);
    else if (!stop) errors.push(`Line ${node.line}: invalid stop date '${node.attrs.stop}' (expected YYYYMMDDhhmmss +hhmm)`);
    if (start && stop && start.ms >= stop.ms) {
      errors.push(`Line ${node.line}: programme start must be before stop (${node.attrs.start} → ${node.attrs.stop})`);
    }
    let titles = 0;
    for (const child of node.children) {
      if (!PROGRAMME_CHILDREN.has(child.name)) {
        errors.push(`Line ${child.line}: unexpected <${child.name}> inside <programme>`);
        continue;
      }
      if (child.name === 'title') {
        validateAttributesOnlyError(child, ['lang'], errors);
        if (!textOf(child)) errors.push(`Line ${child.line}: <title> must not be empty`);
        else titles++;
      }
    }
    if (!titles) errors.push(`Line ${node.line}: <programme> requires at least one non-empty <title>`);
    if (channel && start && stop && start.ms < stop.ms) {
      const list = listings.get(channel) ?? [];
      const previous = list.at(-1);
      if (previous) {
        if (start.ms < previous.start.ms) {
          errors.push(`Line ${node.line}: programmes for channel ${channel} are out of order (${node.attrs.start} before ${previous.startRaw})`);
        }
        if (start.ms < previous.stop.ms) {
          errors.push(`Line ${node.line}: programme for channel ${channel} overlaps previous listing (${node.attrs.start} < ${previous.stopRaw})`);
        }
      }
      list.push({ start, stop, startRaw: node.attrs.start, stopRaw: node.attrs.stop });
      listings.set(channel, list);
    }
  }
  if (!channelList.length) warnings.push('Guide declares no channels');
  return {
    ok: errors.length === 0, errors, warnings, channels: channelList.length, programmes, channelIds: channelList,
  };
}
