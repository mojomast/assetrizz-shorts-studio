import { episode } from './network.mjs';
import { normalizeActing } from './acting.mjs';
import { normalizeCamera } from './camera.mjs';
import { normalizeCues } from './graphics.mjs';
import { syncStage, absorbStage } from './stage.mjs';

export const presetKinds = ['episode', 'lines', 'acting', 'camera', 'graphics', 'branding'];
export const maxPresetBytes = 2_000_000;

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function identifier(id) {
  check(typeof id === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(id), 'Invalid preset ID');
  return id;
}

function text(value, max) {
  check(typeof value === 'string' && value.trim() && value.length <= max, `Expected 1–${max} characters`);
  return value.trim();
}

// Store creative decisions only. Never carry recordings, approval records or inventory IDs.
function script(data) {
  const { title, kind, cast, lines, cues, editorial, set, rigs, motions, stage, resources, markers } = data;
  check(Array.isArray(lines) && lines.length <= 500, 'Expected 1–500 lines');
  const { id, ...clean } = episode({ id: 'preview', title, kind, cast, cues, set, rigs, motions, stage, resources, markers,
    editorial: { mode: editorial === undefined ? 'fiction' : editorial?.mode },
    lines: Array.from(lines, ({ audio, ...line }) => line),
  });
  return clean;
}

function payload(kind, data) {
  check(data && typeof data === 'object' && !Array.isArray(data), 'Expected preset data');
  switch (kind) {
    case 'episode': return script(data);
    case 'lines': {
      // Original v1 bundles omitted cast entirely. New captures retain the source
      // stage so actor, prop and scene references survive JSON exchange.
      const { title, kind: genre, ...excerpt } = script({ title: 'Excerpt', kind: 'talk',
        cast: data.cast ?? ['A','B'], stage: data.stage, resources: data.resources,
        lines: data.lines, editorial: data.editorial, motions: data.motions });
      if (excerpt.motions) excerpt.motions = excerpt.motions.filter(m => excerpt.lines.some(l =>
        l.clips?.includes(m.id) || Object.values(l.performances ?? {}).includes(m.id)));
      return excerpt;
    }
    case 'acting': return normalizeActing(data);
    case 'camera': {
      const { shot = 'auto', camera, focus, zoom } = data;
      check(['auto', 'wide', 'left', 'right'].includes(shot), 'Unknown shot');
      const result = { shot };
      if (camera !== undefined) result.camera = normalizeCamera(camera);
      if (focus !== undefined) {
        check(Array.isArray(focus) && focus.length <= 4096, 'Expected focus IDs');
        result.focus = Array.from(focus, key => {
          check(typeof key === 'string' && /^[\w-][\w.-]{0,127}$/.test(key) && !Object.hasOwn(Object.prototype,key), 'Invalid focus ID');
          return key;
        });
      }
      if (zoom !== undefined) {
        check(Number.isFinite(zoom) && zoom >= .5 && zoom <= 5, 'Expected zoom 0.5–5');
        result.zoom = zoom;
      }
      return result;
    }
    case 'graphics': {
      const cues = normalizeCues(data.cues);
      check(cues?.length, 'Add graphics before capturing this preset');
      return { cues };
    }
    case 'branding':
      check(typeof data.accent === 'string' && /^#[a-f\d]{6}$/i.test(data.accent), 'Expected #rrggbb');
      return { logo: text(data.logo, 16), accent: data.accent };
  }
}

export function normalizePresets(items) {
  check(Array.isArray(items) && items.length <= 100, 'Expected up to 100 presets');
  const ids = new Set();
  const result = Array.from(items, item => {
    check(item?.version === 1, 'Unsupported preset version');
    const { id, name, kind, favorite = false, variantOf, data } = item;
    check(!ids.has(identifier(id)), 'Duplicate preset ID');
    ids.add(id);
    check(presetKinds.includes(kind), 'Unknown preset kind');
    check(typeof favorite === 'boolean', 'Invalid favorite');
    const clean = { version: 1, id, name: text(name, 80), kind, favorite, data: payload(kind, data) };
    if (variantOf !== undefined) {
      check(identifier(variantOf) !== id, 'A variant cannot reference itself');
      clean.variantOf = variantOf;
    }
    return clean;
  });
  check(new TextEncoder().encode(JSON.stringify(result)).length <= maxPresetBytes, 'Preset library exceeds 2 MB');
  return result;
}

function range(lines, first, last) {
  check(Number.isInteger(first) && Number.isInteger(last) && first >= 0 && first <= last && last < lines.length,
    'Choose a valid line range');
}

export function capturePreset(kind, { program, station, first = 0, last = first }) {
  check(presetKinds.includes(kind), 'Unknown preset kind');
  if (kind === 'branding') return payload(kind, station);
  if (kind === 'episode' || kind === 'graphics') return payload(kind, program);
  range(program.lines, first, kind === 'lines' ? last : first);
  const line = program.lines[first];
  if (kind === 'lines') return payload(kind, { ...program, lines: program.lines.slice(first, last + 1) });
  return payload(kind, kind === 'acting' ? line.acting ?? {} : line);
}

function retarget(data, program) {
  const lines = structuredClone(data.lines);
  const { stage, cast } = program;
  if (data.stage) {
    check(stage, 'Choose a staged target for this sequence');
    for (const line of lines) {
      line.sceneId ??= data.stage.scenes[0].id;
      // Do not let stale source indexes bind a different performer.
      delete line.speaker;
      delete line.clips;
    }
    syncStage({ stage, lines });
  } else if (stage) {
    for (const line of lines) {
      check(line.speaker < cast.length, 'Target is missing a speaker');
      if (line.clips) {
        check(line.clips.slice(cast.length).every(c => c === 'auto'), 'Target is missing a performer');
        line.clips = cast.map((_, i) => line.clips[i] ?? 'auto');
      }
    }
    absorbStage({ stage: structuredClone(stage), lines, cast, rigs: program.rigs });
  }
  return lines;
}

// The preview and transaction must agree, including the fallback to a scripted shot.
export function presetOperation(item, { program, station, first = 0, last = first }) {
  const [{ kind, data }] = normalizePresets([item]);
  if (kind === 'branding') return { type: 'station.save', station: { ...station, ...data } };
  let next = { ...program };
  if (kind === 'episode') {
    next = { id: program.id, ...data };
    if (program.editorial?.mode === 'factual') next.editorial = { mode: 'factual' };
  } else if (kind === 'graphics') next.cues = data.cues;
  else {
    range(program.lines, first, kind === 'lines' ? first : last);
    next.lines = program.lines.slice();
    if (kind === 'lines') {
      check(next.lines.length + data.lines.length <= 500, 'Insertion would exceed 500 lines');
      if(data.motions?.length){
        next.motions=[...(program.motions||[])];
        for(const motion of data.motions){
          const old=next.motions.find(m=>m.id===motion.id);
          if(old)check(JSON.stringify(old)===JSON.stringify(motion),'A different animation already uses '+motion.id);
          else next.motions.push(motion);
        }
      }
      if (data.resources?.length) {
        next.resources = [...(program.resources ?? [])];
        for (const ref of data.resources) {
          if (!next.resources.some(r => r.id === ref.id && r.version === ref.version)) next.resources.push(ref);
        }
      }
      next.lines.splice(first + 1, 0, ...retarget(data, program));
      if ([program.editorial?.mode, data.editorial.mode].includes('factual')) next.editorial = { mode: 'factual' };
    } else {
      if (kind === 'camera' && (data.focus || data.zoom !== undefined)) check(program.stage, 'Choose a staged target for this camera');
      for (let i = first; i <= last; i++) {
        const line = { ...next.lines[i] };
        if (kind === 'acting') line.acting = data;
        else {
          delete line.camera;
          delete line.focus;
          delete line.zoom;
          Object.assign(line, data);
        }
        next.lines[i] = line;
      }
    }
  }
  return { type: 'episode.save', episode: next.stage ? episode(next) : next };
}

export function importPresets(file, existing, newId) {
  check(file?.version === 1 && file.format === 'tv-presets', 'Expected a tv-presets v1 file');
  const incoming = normalizePresets(file.items);
  const ids = new Map(incoming.map(item => [item.id, newId()]));
  return normalizePresets([...existing, ...incoming.map(item => ({ ...item, id: ids.get(item.id),
    variantOf: ids.get(item.variantOf) }))]);
}
