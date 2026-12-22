// Procedural sound HTTP/agent API. Mounted under /api/sound/ by the network
// router. Voice synthesis stays disabled; all audio is original procedural
// synthesis rendered locally with no paid providers.
import {
  catalog, searchCatalog, getRecipe, resolveRecipeParams, renderRecipeWav, soundCategories, SOUND_SAMPLE_RATE,
} from '../lib/sound-library.mjs';
import { cueRecipeList, cueRecipeCues, soundSchema, soundBuses, soundLimits } from '../lib/sound-cues.mjs';
import {
  mixEpisode, mixEpisodeSoundtrack, normalizeMixerCues, normalizeSoundMix, normalizeSoundSettings,
  appendEpisodeCues, isTimelineCueList, deriveSoundCues,
} from '../lib/sound-mix.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });
const isRecord = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const MIX_KEYS = ['targetLufs', 'ceilingDb', 'duck', 'duckOn', 'busGains', 'normalize', 'from', 'to', 'sampleRate'];
const RECIPE_OPTION_KEYS = ['duration', 'at', 'intensity'];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function sendWav(res, wav, headers = {}) {
  const buffer = Buffer.from(wav.buffer, wav.byteOffset, wav.byteLength);
  res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': buffer.length, 'Cache-Control': 'no-store', ...headers });
  res.end(buffer);
}
function queryInt(value, name, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback } = {}) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string' && !/^-?\d+$/.test(value.trim())) throw fail(400, `${name} must be an integer`);
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw fail(400, `${name} must be an integer ${min}–${max}`);
  return n;
}

export function createSound({ get, change } = {}) {
  function network() { return typeof get === 'function' ? get() : null; }
  function episodeFor(body, { required = true } = {}) {
    if (body.episode !== undefined) {
      if (!isRecord(body.episode)) throw fail(400, 'episode must be an object');
      return { episode: structuredClone(body.episode), fromNetwork: false };
    }
    if (body.episodeId !== undefined) {
      if (typeof body.episodeId !== 'string' || !body.episodeId) throw fail(400, 'episodeId must be text');
      const found = network()?.episodes?.find(e => e.id === body.episodeId);
      if (!found) throw fail(404, 'Unknown episode');
      return { episode: structuredClone(found), fromNetwork: true };
    }
    if (required) throw fail(400, 'Provide episode or episodeId');
    return { episode: null, fromNetwork: false };
  }
  function stationFor(body) {
    if (body.station !== undefined) {
      if (!isRecord(body.station)) throw fail(400, 'station must be an object');
      return structuredClone(body.station);
    }
    if (body.stationId !== undefined) {
      if (typeof body.stationId !== 'string' || !body.stationId) throw fail(400, 'stationId must be text');
      const found = network()?.stations?.find(s => s.id === body.stationId);
      if (!found) throw fail(404, 'Unknown station');
      return structuredClone(found);
    }
    return undefined;
  }

  const canRead = ctx => Boolean(ctx.operator || ctx.agent);
  const can = (ctx, scope) => Boolean(ctx.operator || (ctx.agent && Array.isArray(ctx.scopes) && ctx.scopes.includes(scope)));

  function status() {
    const recipeCount = catalog().length;
    return {
      version: 1, engine: 'procedural', voice: 'disabled', voiceSynthesis: false, paidProviders: false,
      sampleRate: SOUND_SAMPLE_RATE, channels: 2, catalog: recipeCount, cueRecipes: cueRecipeList().length,
      limits: soundLimits, buses: soundBuses,
      defaults: { targetLufs: -16, ceilingDb: -1, duck: true, duckOn: 'all' },
      endpoints: {
        status: 'GET /api/sound/status', catalog: 'GET /api/sound/catalog?q=&category=&tag=&bus=&loop=',
        recipes: 'GET /api/sound/recipes', preview: 'GET /api/sound/preview/{recipeId}.wav?seed=&params=',
        mix: 'POST /api/sound/mix {episode|episodeId, station|stationId?, soundMix?, cues?, options?, format?}',
        apply: 'POST /api/sound/apply {episode|episodeId, recipe?|cue?, options?, save?:true, revision?}',
        derive: 'POST /api/sound/derive {episode|episodeId, options?:{at?,limit?}, save?:true, revision?}',
        schema: 'GET /api/sound/schema',
      },
      docs: 'docs/sound-design.md', integration: 'docs/sound-integration.md',
    };
  }

  function catalogRoute(url) {
    const q = url.searchParams.get('q') ?? undefined;
    const category = url.searchParams.get('category') ?? undefined;
    if (category !== undefined && category !== '' && !soundCategories.includes(category)) {
      throw fail(400, `Unknown category; expected one of ${soundCategories.join(', ')}`);
    }
    const tag = url.searchParams.get('tag') ?? undefined;
    const bus = url.searchParams.get('bus') ?? undefined;
    if (bus !== undefined && bus !== '' && !soundBuses.includes(bus)) throw fail(400, `bus must be one of ${soundBuses.join(', ')}`);
    let loop;
    const loopRaw = url.searchParams.get('loop');
    if (loopRaw !== null) {
      if (loopRaw !== 'true' && loopRaw !== 'false') throw fail(400, 'loop must be true or false');
      loop = loopRaw === 'true';
    }
    const offset = queryInt(url.searchParams.get('offset'), 'offset', { min: 0, fallback: 0 });
    const limit = queryInt(url.searchParams.get('limit'), 'limit', { min: 1, max: 200, fallback: 200 });
    const items = searchCatalog({ q, category: category || undefined, tag, bus: bus || undefined, loop });
    return {
      total: items.length, offset, limit, items: items.slice(offset, offset + limit),
      categories: [...soundCategories], buses: [...soundBuses], query: { q: q ?? '', category: category ?? null, tag: tag ?? null, bus: bus ?? null, loop: loop ?? null },
      count: catalog().length,
    };
  }

  function previewCuePack(res, url, id) {
    const pack = cueRecipeList().find(r => r.id === id);
    if (!pack) throw fail(404, `Unknown sound recipe or cue pack "${id}"`);
    for (const key of url.searchParams.keys()) if (!['id', 'duration', 'at', 'intensity'].includes(key)) throw fail(400, `Unknown preview option "${key}"`);
    const num = (name, fallback, min, max) => {
      const raw = url.searchParams.get(name);
      if (raw === null) return fallback;
      const n = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(n) || n < min || n > max) throw fail(400, `${name} must be ${min}–${max}`);
      return n;
    };
    const duration = num('duration', pack.defaultDuration, 8, soundLimits.durationMax);
    const at = num('at', 0, 0, soundLimits.atMax);
    const intensity = num('intensity', 1, 0.5, 1.5);
    let cues;
    try { cues = cueRecipeCues(id, { duration, at, intensity }); } catch (error) { throw fail(400, error.message); }
    let mix;
    try { mix = mixEpisode({ lines: [{ duration }], soundCues: cues }, { maxSeconds: at + duration }); }
    catch (error) { throw fail(400, error.message); }
    sendWav(res, mix.wav, {
      'Cache-Control': 'public, max-age=3600',
      'Content-Disposition': `inline; filename="${id}.wav"`,
      'X-Sound-Recipe': id, 'X-Sound-Kind': 'cue-pack', 'X-Sound-Duration': String(mix.duration),
      'X-Sound-Cues': String(mix.cues), 'X-Sound-Lufs': String(mix.lufs ?? ''), 'X-Sound-Voice': 'disabled',
    });
  }

  function previewRoute(res, url) {
    const pathMatch = url.pathname.match(/^\/api\/sound\/preview\/([A-Za-z0-9_]+)\.wav$/);
    let id = pathMatch?.[1] ?? url.searchParams.get('id') ?? undefined;
    if (typeof id !== 'string' || !id) throw fail(400, 'Provide a recipe id');
    let recipe = null;
    try { recipe = getRecipe(id); } catch { /* maybe a named cue pack */ }
    if (!recipe) return previewCuePack(res, url, id);
    const allowed = new Set(['id', 'params', 'seed', ...Object.keys(recipe.parameters ?? {})]);
    for (const key of url.searchParams.keys()) if (!allowed.has(key)) throw fail(400, `Unknown preview option "${key}"`);
    let params = {};
    const rawParams = url.searchParams.get('params');
    if (rawParams !== null) {
      let parsed;
      try { parsed = JSON.parse(rawParams); } catch { throw fail(400, 'params must be URL-encoded JSON'); }
      if (!isRecord(parsed)) throw fail(400, 'params must be a JSON object');
      params = { ...parsed };
    }
    for (const key of Object.keys(recipe.parameters ?? {})) {
      if (url.searchParams.has(key)) {
        const raw = url.searchParams.get(key);
        const spec = recipe.parameters[key];
        let value = raw;
        if (spec.type === 'number') value = Number(raw);
        else if (spec.type === 'integer') value = /^-?\d+$/.test(raw) ? Number(raw) : NaN;
        else if (spec.type === 'boolean') value = raw === 'true' ? true : raw === 'false' ? false : raw;
        params[key] = value;
      }
    }
    let resolved;
    try { resolved = resolveRecipeParams(id, params); } catch (error) { throw fail(400, error.message); }
    const seedRaw = url.searchParams.get('seed');
    const seed = seedRaw === null ? undefined : queryInt(seedRaw, 'seed', { min: 0, max: 0x7fffffff });
    const rendered = renderRecipeWav(id, resolved, { seed });
    sendWav(res, rendered.wav, {
      'Cache-Control': 'public, max-age=3600',
      'Content-Disposition': `inline; filename="${id}.wav"`,
      'X-Sound-Recipe': id, 'X-Sound-Kind': 'recipe', 'X-Sound-Duration': String(rendered.duration), 'X-Sound-Seed': String(rendered.seed),
      'X-Sound-Voice': 'disabled',
    });
  }

  function mixRoute(res, url, body) {
    const { episode, fromNetwork } = episodeFor(body);
    if (body.cues !== undefined) {
      if (!Array.isArray(body.cues)) throw fail(400, 'cues must be an array');
      episode.soundCues = body.cues;
    }
    const station = stationFor(body);
    const rawOptions = body.options ?? {};
    if (!isRecord(rawOptions)) throw fail(400, 'options must be an object');
    const soundMix = body.soundMix !== undefined ? body.soundMix : rawOptions.soundMix;
    // Validate soundMix up front for a clear 400.
    normalizeSoundMix(soundMix);
    const opts = {};
    for (const key of MIX_KEYS) {
      const value = body[key] !== undefined ? body[key] : rawOptions[key];
      if (value !== undefined) opts[key] = value;
    }
    for (const key of ['from', 'to']) if (opts[key] !== undefined) {
      if (!Number.isFinite(opts[key]) || opts[key] < 0 || opts[key] > 15000) throw fail(400, `${key} must be 0–15000 seconds`);
    }
    const from = opts.from ?? 0;
    if (opts.to !== undefined && opts.to <= from) throw fail(400, 'to must be greater than from');
    const { from: _from, to: _to, sampleRate: _sampleRate, ...mixerOptions } = opts;
    normalizeSoundSettings(mixerOptions, 'options');
    const mix = mixEpisodeSoundtrack(episode, { station, soundMix, ...mixerOptions, from, to: opts.to });
    if (!mix) throw fail(400, 'No sound cues or soundtrack settings to mix (silent default)');
    const meta = {
      duration: mix.duration, frames: mix.frames, sampleRate: mix.sampleRate, channels: mix.channels,
      lufs: mix.lufs, peakDb: mix.peakDb, peak: mix.peak, targetLufs: mix.targetLufs, ceilingDb: mix.ceilingDb,
      masterGain: mix.masterGain, cues: mix.cues, source: mix.source, buses: mix.buses, warnings: mix.warnings,
      range: mix.range, voice: 'disabled', bytes: mix.wav.length,
    };
    const format = url.searchParams.get('format') ?? body.format ?? 'wav';
    if (format === 'json') {
      return sendJson(res, 200, { ...meta, wav: `data:audio/wav;base64,${Buffer.from(mix.wav).toString('base64')}` });
    }
    if (format !== 'wav') throw fail(400, 'format must be wav or json');
    sendWav(res, mix.wav, {
      'Content-Disposition': 'inline; filename="soundtrack.wav"',
      'X-Sound-Cues': String(mix.cues), 'X-Sound-Lufs': String(mix.lufs ?? ''),
      'X-Sound-Peak-Db': String(mix.peakDb), 'X-Sound-Voice': 'disabled',
      'X-Sound-Source': String(mix.source), 'X-Sound-Duration': String(mix.duration),
    });
  }

  function cueOptions(body) {
    const raw = body.options ?? {};
    if (!isRecord(raw)) throw fail(400, 'options must be an object');
    for (const key of Object.keys(raw)) if (!RECIPE_OPTION_KEYS.includes(key)) throw fail(400, `Unknown cue option "${key}"`);
    const out = {};
    if (raw.duration !== undefined) {
      if (!Number.isFinite(raw.duration) || raw.duration < 8 || raw.duration > soundLimits.durationMax) throw fail(400, `duration must be 8–${soundLimits.durationMax} seconds`);
      out.duration = raw.duration;
    }
    if (raw.at !== undefined) {
      if (!Number.isFinite(raw.at) || raw.at < 0 || raw.at > soundLimits.atMax) throw fail(400, `at must be 0–${soundLimits.atMax} seconds`);
      out.at = raw.at;
    }
    if (raw.intensity !== undefined) {
      if (!Number.isFinite(raw.intensity) || raw.intensity < 0.5 || raw.intensity > 1.5) throw fail(400, 'intensity must be 0.5–1.5');
      out.intensity = raw.intensity;
    }
    return out;
  }

  function appendRoute(res, body, ctx, kind, scopes) {
    const { episode, fromNetwork } = episodeFor(body);
    const lineCount = episode.lines?.length ?? 0;
    let libraryCues, added, warnings = [];
    if (kind === 'apply') {
      const options = cueOptions(body);
      if (body.recipe !== undefined || body.preset !== undefined) {
        const name = body.recipe ?? body.preset;
        if (typeof name !== 'string' || !name) throw fail(400, 'recipe must be a cue recipe id');
        try { libraryCues = normalizeMixerCues(cueRecipeCues(name, options), { lineCount, warnings }); }
        catch (error) { throw fail(400, error.message); }
      } else if (body.cue !== undefined) {
        if (!isRecord(body.cue)) throw fail(400, 'cue must be an object');
        for (const key of Object.keys(options)) if (key !== 'at') throw fail(400, `Cue option ${key} only applies to recipes`);
        try {
          const raw = options.at !== undefined && body.cue.at === undefined && body.cue.start === undefined ? { ...body.cue, at: options.at } : body.cue;
          libraryCues = normalizeMixerCues([raw], { lineCount, warnings });
        } catch (error) { throw fail(400, error.message); }
      } else throw fail(400, 'Provide recipe or cue');
    } else {
      const raw = body.options ?? {};
      if (!isRecord(raw)) throw fail(400, 'options must be an object');
      for (const key of Object.keys(raw)) if (!['at', 'limit'].includes(key)) throw fail(400, `Unknown derive option "${key}"`);
      const at = raw.at ?? 0;
      const limit = raw.limit ?? 80;
      if (!Number.isFinite(at) || at < 0 || at > soundLimits.atMax) throw fail(400, `at must be 0–${soundLimits.atMax} seconds`);
      if (!Number.isInteger(limit) || limit < 1 || limit > soundLimits.cues) throw fail(400, `limit must be 1–${soundLimits.cues}`);
      try { libraryCues = normalizeMixerCues(deriveSoundCues(episode, { at, limit }), { lineCount, warnings }); }
      catch (error) { throw fail(400, error.message); }
    }
    added = libraryCues.length;
    const schema = body.save === true && fromNetwork ? 'timeline'
      : body.schema === 'timeline' ? 'timeline'
      : body.schema === 'library' ? 'library'
      : (isTimelineCueList(episode.soundCues) ? 'timeline' : fromNetwork ? 'timeline' : 'auto');
    if (!['timeline', 'library', 'auto'].includes(schema)) throw fail(400, 'schema must be timeline or library');
    let next;
    try {
      next = appendEpisodeCues(episode, libraryCues, { label: kind === 'apply' && (body.recipe ?? body.preset) ? String(body.recipe ?? body.preset).replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 16) : 'cue', schema });
    } catch (error) { throw fail(400, error.message); }
    if (body.save === true) {
      if (typeof change !== 'function') throw fail(400, 'Saving is not available');
      const revision = queryInt(body.revision, 'revision', { min: 0 });
      const updated = change({ revision, operations: [{ type: 'episode.save', episode: next }] }, Array.isArray(ctx.scopes) ? ctx.scopes : [], ctx.agent ? 'agent' : 'operator');
      const saved = updated.episodes.find(e => e.id === next.id);
      return sendJson(res, 200, {
        episode: saved ?? next, soundCues: (saved ?? next).soundCues ?? [], added,
        warnings, schema: isTimelineCueList((saved ?? next).soundCues) ? 'timeline' : 'library',
        saved: true, revision: updated.revision,
      });
    }
    return sendJson(res, 200, {
      episode: next, soundCues: next.soundCues ?? [], added, warnings,
      schema: isTimelineCueList(next.soundCues) ? 'timeline' : 'library', saved: false,
    });
  }

  return async function sound(req, res, url, body = {}, context = {}) {
    try {
      const { operator = false, agent = false, scopes = [], viewer = false } = context;
      if (viewer) return sendJson(res, 403, { error: 'Not authorized' });
      if (!canRead({ operator, agent, scopes })) return sendJson(res, 403, { error: 'Not authorized' });
      const p = url.pathname, method = req.method, post = method === 'POST';
      const payload = isRecord(body) ? body : {};
      if (p === '/api/sound' || p === '/api/sound/') return sendJson(res, 200, status());
      if (p === '/api/sound/status') {
        if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
        return sendJson(res, 200, status());
      }
      if (p === '/api/sound/schema') {
        if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
        return sendJson(res, 200, soundSchema);
      }
      if (p === '/api/sound/catalog') {
        if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
        return sendJson(res, 200, catalogRoute(url));
      }
      if (p === '/api/sound/recipes' || p === '/api/sound/cue-recipes') {
        if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
        const recipes = cueRecipeList();
        return sendJson(res, 200, { recipes, count: recipes.length });
      }
      if (p === '/api/sound/preview' || p.startsWith('/api/sound/preview/')) {
        if (method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
        return previewRoute(res, url);
      }
      if (p === '/api/sound/mix') {
        if (!post) return sendJson(res, 405, { error: 'Method not allowed' });
        if (!can({ operator, agent, scopes }, 'render')) return sendJson(res, 403, { error: 'Requires render permission' });
        return mixRoute(res, url, payload);
      }
      if (p === '/api/sound/apply' || p === '/api/sound/derive') {
        if (!post) return sendJson(res, 405, { error: 'Method not allowed' });
        if (!can({ operator, agent, scopes }, 'edit')) return sendJson(res, 403, { error: 'Requires edit permission' });
        return appendRoute(res, payload, { operator, agent, scopes }, p.endsWith('/apply') ? 'apply' : 'derive', scopes);
      }
      return sendJson(res, 404, { error: 'Unknown sound route' });
    } catch (error) {
      if (!res.headersSent) sendJson(res, error.status || 400, { error: error.message });
      else res.end();
    }
  };
}

export const soundApi = { createSound };
