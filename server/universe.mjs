import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { generateMotion, gestures } from '../lib/motions.mjs';

class InputError extends Error {}
class ConflictError extends Error { status = 409; }

function text(value, field, max = 128) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new InputError(`${field} must be 1–${max} characters.`);
  }
  return value.trim();
}

function worldOf(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const world = text(value, 'World', 64).toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(world)) {
    throw new InputError('World must contain lowercase letters, numbers, hyphens or underscores.');
  }
  return world;
}

function inWorld(world) {
  return row => !world || row?.world === world;
}

function upsert(rows, matches, record) {
  const existing = rows.find(matches);
  if (existing) Object.assign(existing, record);
  else rows.push(record);
  return existing || record;
}

// Reaction changes apply only after an episode wins and only to explicit witnesses.
// Goal/motivation fields are intentionally broad enough for long-form serials while
// still remaining plain editable strings in the single-file local store.
const changes = {
  emotion: 128, goals: 500, appearance: 500, motivations: 1000, reputation: 1000,
  employment: 200, possessions: 1000, skills: 1000, conflicts: 1000, arcs: 1000
};
const profileFields = {
  ...changes, bio: 2000, personality: 500, quirks: 500, habits: 500, ambitions: 1000,
  family: 1000, secrets: 1000, preferences: 1000, history: 2000, direction: 500
};

function notes(input, fields) {
  const out = {};
  for (const [key, max] of Object.entries(fields)) {
    if (Object.hasOwn(input, key)) out[key] = input[key] === '' ? '' : text(input[key], key, max);
  }
  return out;
}

function performance(profile, events, world) {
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
  const energetic = /\b(bold|dramatic|excitable|energetic|theatrical)\b/i.test(current.personality || '');
  const intensity = restrained ? 0.4 : energetic ? 0.95 : 0.8;
  const motion = generateMotion({ id: `story-${gesture}-${intensity * 10}`, name: `Story ${gesture}`, gesture, intensity });
  return {
    name: profile.name, ...(world || profile.world ? { world: world || profile.world } : {}), current, sources, events,
    suggestion: {
      gesture, intensity, motion,
      pace: restrained ? 'measured' : energetic ? 'brisk' : 'natural',
      posture: /\b(angry|furious|determined)\b/i.test(mood) ? 'forward' : /\b(sad|ashamed|sorry|tired)\b/i.test(mood) ? 'low' : 'open'
    }
  };
}

// Single operator server. The caller authenticates requests before dispatch.
export function createUniverse(dataDir, getNetwork) {
  const file = path.join(dataDir, 'universe.json');
  const historyFile = path.join(dataDir, 'universe-history.json');
  fs.mkdirSync(dataDir, { recursive: true });
  let db = { version: 1, revision: 0, characters: [], relationships: [], events: [], publications: [] };
  if (fs.existsSync(file)) {
    db = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (db.version !== 1 || ![db.characters, db.relationships, db.events, db.publications].every(Array.isArray)) {
      throw new Error('Unsupported universe.json format');
    }
    if (!Number.isSafeInteger(db.revision) || db.revision < 0) db.revision = 0;
  }
  let history = [];
  if (fs.existsSync(historyFile)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
      if (Array.isArray(loaded?.entries)) history = loaded.entries.slice(-20);
    } catch { history = []; }
  }

  function writeAtomic(target, value) {
    const tmp = `${target}.${randomUUID()}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(value), { flag: 'wx', mode: 0o600, flush: true });
      for (let attempt = 0; ; attempt++) {
        try { fs.renameSync(tmp, target); return; }
        catch (error) {
          if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 6) throw error;
          const until = Date.now() + 10 * 2 ** attempt;
          while (Date.now() < until) { /* brief synchronous backoff for local rename */ }
        }
      }
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }

  const snapshot = value => structuredClone({ ...value, revision: value.revision || 0 });

  function save(next, { action = 'update', record = true } = {}) {
    const previous = snapshot(db);
    const revised = { ...next, version: 1, revision: previous.revision + 1 };
    writeAtomic(file, revised);
    if (record) {
      history.push({ revision: previous.revision, at: new Date().toISOString(), action, snapshot: previous });
      if (history.length > 20) history = history.slice(-20);
      writeAtomic(historyFile, { version: 1, entries: history });
    }
    db = revised;
  }

  function checkRevision(body) {
    for (const key of ['revision', 'expectedRevision']) {
      if (!Object.hasOwn(body, key)) continue;
      if (!Number.isSafeInteger(body[key]) || body[key] !== (db.revision || 0)) {
        throw new ConflictError(`Universe revision conflict: current revision is ${db.revision || 0}.`);
      }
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
    const relationships = structuredClone(db.relationships);
    let count = 0;
    const events = db.events.map(event => {
      if (event.status !== 'proposed' || event.episodeId !== episodeId) return event;
      count++;
      if (event.relationship) {
        const { from, to, label } = event.relationship;
        const world = event.world ?? '';
        upsert(relationships, r => r.from === from && r.to === to && (r.world ?? '') === world,
          { ...(world ? { world } : {}), from, to, label, eventId: event.id });
      }
      return { ...event, status: 'published', ...receipt };
    });
    // Record even a zero-event win: a replay must never adopt later drafts.
    save({ ...db, events, relationships, publications: [...db.publications, receipt] }, { action: 'publish' });
    return count;
  }

  function knownFor(name, world) {
    const order = new Map(db.publications.map((p, index) => [p.pollId, index]));
    const known = db.events.filter(e => e.status === 'published' && e.witnesses.includes(name) && (!world || e.world === world));
    const ids = new Set(known.map(e => e.id));
    return known.sort((a, b) => order.get(a.pollId) - order.get(b.pollId)).map(event => {
      const copy = { ...event };
      if (!ids.has(copy.causeId)) delete copy.causeId;
      if (copy.reaction?.name !== name) delete copy.reaction;
      return copy;
    });
  }

  function analysis(world) {
    const currentBy = new Map();
    for (const profile of db.characters.filter(inWorld(world))) {
      currentBy.set(profile.name, performance(profile, knownFor(profile.name, world), world).current);
    }
    const unresolved = [];
    for (const [name, current] of currentBy) {
      const fields = ['arcs', 'conflicts', 'ambitions', 'secrets', 'goals', 'motivations']
        .filter(key => typeof current[key] === 'string' && current[key].trim());
      if (fields.length) unresolved.push({ name, fields: Object.fromEntries(fields.map(key => [key, current[key]])) });
    }
    const visibleEvents = db.events.filter(inWorld(world));
    const proposed = visibleEvents.filter(event => event.status === 'proposed');
    const usedCauses = new Set(visibleEvents.map(event => event.causeId).filter(Boolean));
    const contradictions = [];
    if (proposed.some(event => event.witnesses.length === 0)) {
      contradictions.push('Some proposed events have no witnesses; nobody can know them if published.');
    }
    const causes = db.events.filter(event => event.status === 'published' && !usedCauses.has(event.id));
    const suggestions = [];
    if (proposed.length) suggestions.push(`Review ${proposed.length} proposed event(s) for upcoming episodes.`);
    if (unresolved.length) suggestions.push(`${unresolved.length} character profile(s) carry unresolved arcs, conflicts or secrets.`);
    if (causes.length) suggestions.push(`${causes.length} published event(s) have not yet caused a later consequence.`);
    if (!suggestions.length) suggestions.push('No continuity follow-ups detected.');
    return {
      revision: db.revision || 0,
      counts: {
        characters: [...roster(getNetwork().episodes || []).values()].length,
        profiles: db.characters.length, relationships: db.relationships.length,
        proposedEvents: proposed.length, publishedEvents: db.events.length - proposed.length,
        publications: db.publications.length
      },
      unresolved, pendingProposals: proposed.map(e => ({ id: e.id, episodeId: e.episodeId, summary: e.summary })),
      contradictions,
      publishedWithoutConsequence: causes.map(e => ({ id: e.id, summary: e.summary, episodeId: e.episodeId })),
      suggestions
    };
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
        const world = worldOf(url.searchParams.get('world'));
        const worlds = [...new Set([...db.characters, ...db.relationships, ...db.events].map(row => row.world).filter(Boolean))];
        return reply(200, {
          revision: db.revision || 0,
          ...(world ? { world } : {}), worlds,
          characters: [...people.values()].filter(inWorld(world)),
          relationships: db.relationships.filter(inWorld(world)),
          events: db.events.filter(inWorld(world)),
          episodes: episodes.map(({ id, title, cast }) => ({ id, title, cast }))
        });
      }
      if (req.method === 'GET' && route === 'history') {
        return reply(200, {
          revision: db.revision || 0,
          history: history.map(({ revision, at, action }) => ({ revision, at, action }))
        });
      }
      if (req.method === 'GET' && route === 'analysis') return reply(200, analysis(worldOf(url.searchParams.get('world'))));
      if (req.method === 'GET' && route === 'context') {
        const world = worldOf(url.searchParams.get('world'));
        const requested = (url.searchParams.get('names') || '').split(',').map(s => s.trim()).filter(Boolean);
        const names = requested.length ? requested.map(person) : [...people.keys()];
        const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit')) || 50));
        const characters = names.map(name => {
          const profile = (world && db.characters.find(c => c.name === name && c.world === world)) || people.get(name);
          const known = knownFor(name, world);
          return { ...performance(profile, known, world), knownEventCount: known.length };
        });
        const reduced = rows => rows.slice(-limit).map(event => ({ id: event.id, episodeId: event.episodeId, episodeTitle: event.episodeTitle,
          witnesses: event.witnesses, summary: event.summary, status: event.status, causeId: event.causeId,
          reaction: event.reaction, relationship: event.relationship, ...(event.world ? { world: event.world } : {}) }));
        const visibleEvents = db.events.filter(inWorld(world));
        return reply(200, {
          revision: db.revision || 0, ...(world ? { world } : {}), characters,
          relationships: (requested.length ? db.relationships.filter(r => names.includes(r.from) || names.includes(r.to)) : db.relationships).filter(inWorld(world)),
          knownEvents: Object.fromEntries(names.map(name => [name, knownFor(name, world)])),
          publishedEvents: reduced(visibleEvents.filter(e => e.status === 'published')), proposedEvents: reduced(visibleEvents.filter(e => e.status === 'proposed'))
        });
      }
      if (req.method === 'GET' && ['knowledge', 'performance'].includes(route)) {
        const name = person(url.searchParams.get('name'));
        const world = worldOf(url.searchParams.get('world'));
        const events = knownFor(name, world);
        if (route === 'performance') {
          const profile = (world && db.characters.find(c => c.name === name && c.world === world)) || people.get(name);
          return reply(200, performance(profile, events, world));
        }
        return reply(200, { name, ...(world ? { world } : {}), events });
      }
      if (req.method !== 'POST' || !['characters', 'relationships', 'events', 'undo'].includes(route)) {
        return reply(404, { error: 'Unknown universe route.' });
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Expected a JSON object.');
      checkRevision(body);
      const world = worldOf(body.world);
      if (route === 'undo') {
        const steps = body.steps === undefined ? 1 : body.steps;
        if (!Number.isSafeInteger(steps) || steps < 1 || steps > 20) throw new InputError('Undo steps must be 1–20.');
        if (history.length < steps) throw new ConflictError('No earlier universe revision is available to undo.');
        const target = history[history.length - steps].snapshot;
        history = history.slice(0, history.length - steps);
        writeAtomic(historyFile, { version: 1, entries: history });
        const restored = { ...structuredClone(target), version: 1, revision: (db.revision || 0) + 1 };
        writeAtomic(file, restored);
        db = restored;
        return reply(200, { revision: db.revision, undone: steps });
      }
      const next = structuredClone(db);
      const sameWorld = row => (row.world ?? '') === (world ?? '');
      function remember(raw) {
        const name = person(raw);
        if (!next.characters.some(c => c.name === name)) {
          next.characters.push({ ...(people.get(name) || { bio: '' }), name, ...(world ? { world } : {}) });
        }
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
        const current = next.characters.find(c => c.name === name && sameWorld(c));
        const base = current ?? (!world ? people.get(name) : null) ?? { bio: '' };
        result = upsert(next.characters, c => c.name === name && sameWorld(c),
          { ...base, ...(world ? { world } : {}), name, ...fields });
        save(next, { action: 'character.save' });
      } else if (route === 'relationships') {
        const from = remember(body.from);
        const to = remember(body.to);
        if (from === to) throw new InputError('Choose two different characters.');
        const label = text(body.label, 'Relationship', 500);
        result = upsert(next.relationships, r => r.from === from && r.to === to && sameWorld(r),
          { from, to, label, ...(world ? { world } : {}) });
        save(next, { action: 'relationship.save' });
      } else {
        const episodeId = text(body.episodeId, 'Episode ID');
        const episode = episodes.find(e => e.id === episodeId);
        if (!episode) throw new InputError('Choose an existing episode.');
        if (!Array.isArray(body.witnesses)) throw new InputError('Supply an explicit witness list.');
        const witnesses = [...new Set(body.witnesses.map(remember))];
        result = {
          id: randomUUID(), episodeId, episodeTitle: episode.title, witnesses,
          ...(world ? { world } : {}),
          summary: text(body.summary, 'Event', 2000), status: 'proposed', createdAt: new Date().toISOString()
        };
        if (body.causeId !== undefined) {
          const id = text(body.causeId, 'Cause ID');
          if (!db.events.some(e => e.id === id && e.status === 'published' && (!world || (e.world ?? '') === world))) {
            throw new InputError('Choose a published cause.');
          }
          result.causeId = id;
        }
        if (body.relationship !== undefined) {
          const from = person(body.relationship?.from), to = person(body.relationship?.to);
          if (from === to || !witnesses.includes(from) || !witnesses.includes(to)) throw new InputError('Select both relationship participants as distinct witnesses.');
          result.relationship = { from, to, label: text(body.relationship.label, 'Relationship', 128) };
        }
        if (body.reaction !== undefined) {
          const name = person(body.reaction?.name);
          if (!witnesses.includes(name)) throw new InputError('The reacting character must be a witness.');
          const fields = notes(body.reaction, changes);
          if (!Object.values(fields).some(Boolean)) throw new InputError('Describe a change for this witness.');
          result.reaction = { name, ...fields };
        }
        next.events.push(result);
        save(next, { action: 'event.propose' });
      }
      return reply(200, result);
    } catch (err) {
      if (err instanceof InputError || err instanceof ConflictError) return reply(err.status || 400, { error: err.message });
      throw err;
    }
  }

  return { handle, publish };
}
