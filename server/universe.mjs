import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { generateMotion, gestures } from '../lib/motions.mjs';

class InputError extends Error {}

function text(value, field, max = 128) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new InputError(`${field} must be 1–${max} characters.`);
  }
  return value.trim();
}

function upsert(rows, matches, record) {
  const existing = rows.find(matches);
  if (existing) Object.assign(existing, record);
  else rows.push(record);
  return existing || record;
}

const changes = { emotion: 128, goals: 500, appearance: 500 };
const profileFields = { ...changes, bio: 2000, personality: 500, history: 2000, direction: 500 };

function notes(input, fields) {
  const out = {};
  for (const [key, max] of Object.entries(fields)) {
    if (Object.hasOwn(input, key)) out[key] = input[key] === '' ? '' : text(input[key], key, max);
  }
  return out;
}

function performance(profile, events) {
  const current = { ...profile };
  const sources = {};
  for (const { reaction, id } of events) {
    if (!reaction) continue;
    for (const key of Object.keys(changes)) {
      if (reaction[key]) {
        current[key] = reaction[key];
        sources[key] = id;
      }
    }
  }
  const mood = current.emotion || '';
  const gesture = current.gesture || (/\b(happy|joyful|excited|proud)\b/i.test(mood) ? 'celebrate'
    : /\b(angry|furious|determined)\b/i.test(mood) ? 'point'
    : /\b(confused|uncertain|anxious)\b/i.test(mood) ? 'shrug'
    : /\b(sad|ashamed|sorry)\b/i.test(mood) ? 'bow' : 'nod');
  const restrained = /\b(shy|quiet|reserved|gentle)\b/i.test(current.personality || '');
  const intensity = restrained ? 0.4 : 0.8;
  const motion = generateMotion({ id: `story-${gesture}-${intensity * 10}`, name: `Story ${gesture}`, gesture, intensity });
  return { name: profile.name, current, sources, events, suggestion: { gesture, intensity, motion } };
}

// Single operator server. The caller authenticates requests before dispatch.
export function createUniverse(dataDir, getNetwork) {
  const file = path.join(dataDir, 'universe.json');
  fs.mkdirSync(dataDir, { recursive: true });
  let db = { version: 1, characters: [], relationships: [], events: [], publications: [] };
  if (fs.existsSync(file)) {
    db = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (db.version !== 1 || ![db.characters, db.relationships, db.events, db.publications].every(Array.isArray)) {
      throw new Error('Unsupported universe.json format');
    }
  }

  function save(next) {
    const tmp = `${file}.${randomUUID()}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(next), { flag: 'wx', mode: 0o600, flush: true });
      fs.renameSync(tmp, file);
      db = next;
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }

  function roster(episodes) {
    const people = new Map(db.characters.map(c => [c.name, c]));
    for (const { cast } of episodes) {
      for (const raw of cast) {
        const name = raw.trim();
        if (name && !people.has(name)) people.set(name, { name, bio: '' });
      }
    }
    return people;
  }

  function publish(episodeId, pollId) {
    text(episodeId, 'Episode ID');
    text(pollId, 'Poll ID');
    if (db.publications.some(p => p.pollId === pollId)) return 0;
    const publishedAt = new Date().toISOString();
    const receipt = { episodeId, pollId, publishedAt };
    const relationships=structuredClone(db.relationships);
    let count = 0;
    const events = db.events.map(event => {
      if (event.status !== 'proposed' || event.episodeId !== episodeId) return event;
      count++;
      if(event.relationship){
        const {from,to,label}=event.relationship;
        upsert(relationships,r=>r.from===from&&r.to===to,{from,to,label,eventId:event.id});
      }
      return { ...event, status: 'published', ...receipt };
    });
    // Record even a zero-event win: a replay must never adopt later drafts.
    save({ ...db, events, relationships, publications: [...db.publications, receipt] });
    return count;
  }

  function handle(req, res, url, body) {
    const prefix = '/api/universe/';
    if (!url.pathname.startsWith(prefix)) return false;
    const route = url.pathname.slice(prefix.length);
    function reply(status, value) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(value));
      return true;
    }
    try {
      const { episodes } = getNetwork();
      const people = roster(episodes);
      function person(raw) {
        const name = text(raw, 'Character');
        if (!people.has(name)) throw new InputError(`Unknown character: ${name}`);
        return name;
      }
      if (req.method === 'GET' && route === 'state') {
        return reply(200, {
          characters: [...people.values()], relationships: db.relationships, events: db.events,
          episodes: episodes.map(({ id, title, cast }) => ({ id, title, cast })),
        });
      }
      if (req.method === 'GET' && ['knowledge', 'performance'].includes(route)) {
        const name = person(url.searchParams.get('name'));
        // Proposal order can differ from poll order. Preserve proposal order within a win.
        const order = new Map(db.publications.map((p, index) => [p.pollId, index]));
        const known = db.events.filter(e => e.status === 'published' && e.witnesses.includes(name));
        const ids = new Set(known.map(e => e.id));
        const events = known.sort((a, b) => order.get(a.pollId) - order.get(b.pollId)).map(event => {
          const copy = { ...event };
          if (!ids.has(copy.causeId)) delete copy.causeId;
          if (copy.reaction?.name !== name) delete copy.reaction;
          return copy;
        });
        if (route === 'performance') return reply(200, performance(people.get(name), events));
        return reply(200, { name, events });
      }
      if (req.method !== 'POST' || !['characters', 'relationships', 'events'].includes(route)) {
        return reply(404, { error: 'Unknown universe route.' });
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Expected a JSON object.');
      const next = structuredClone(db);
      function remember(raw) {
        const name = person(raw);
        if (!next.characters.some(c => c.name === name)) next.characters.push(people.get(name));
        return name;
      }
      let result;
      if (route === 'characters') {
        const name = text(body.name, 'Name');
        const fields = notes(body.bio === null ? { ...body, bio: '' } : body, profileFields);
        if (Object.hasOwn(body, 'gesture')) {
          if (body.gesture !== '' && !gestures.includes(body.gesture)) throw new InputError('Unknown gesture.');
          fields.gesture = body.gesture;
        }
        result = upsert(next.characters, c => c.name === name, { bio: '', ...people.get(name), name, ...fields });
      } else if (route === 'relationships') {
        const from = remember(body.from);
        const to = remember(body.to);
        if (from === to) throw new InputError('Choose two different characters.');
        const label = text(body.label, 'Relationship', 500);
        result = upsert(next.relationships, r => r.from === from && r.to === to, { from, to, label });
      } else {
        const episodeId = text(body.episodeId, 'Episode ID');
        const episode = episodes.find(e => e.id === episodeId);
        if (!episode) throw new InputError('Choose an existing episode.');
        if (!Array.isArray(body.witnesses)) throw new InputError('Supply an explicit witness list.');
        const witnesses = [...new Set(body.witnesses.map(remember))];
        result = {
          id: randomUUID(), episodeId, episodeTitle: episode.title, witnesses,
          summary: text(body.summary, 'Event', 2000), status: 'proposed', createdAt: new Date().toISOString(),
        };
        if (body.causeId !== undefined) {
          const id = text(body.causeId, 'Cause ID');
          if (!db.events.some(e => e.id === id && e.status === 'published')) throw new InputError('Choose a published cause.');
          result.causeId = id;
        }
        if(body.relationship!==undefined){
          const from=person(body.relationship?.from),to=person(body.relationship?.to);
          if(from===to||!witnesses.includes(from)||!witnesses.includes(to))throw new InputError('Select both relationship participants as distinct witnesses.');
          result.relationship={from,to,label:text(body.relationship.label,'Relationship',128)};
        }
        if (body.reaction !== undefined) {
          const name = person(body.reaction?.name);
          if (!witnesses.includes(name)) throw new InputError('The reacting character must be a witness.');
          const fields = notes(body.reaction, changes);
          if (!Object.values(fields).some(Boolean)) throw new InputError('Describe a change for this witness.');
          result.reaction = { name, ...fields };
        }
        next.events.push(result);
      }
      save(next);
      return reply(200, result);
    } catch (err) {
      if (err instanceof InputError) return reply(400, { error: err.message });
      throw err;
    }
  }

  return { handle, publish };
}
