// Hand-rolled validator + repair for assetrizz-short/1 documents.
import { dialogueDuration } from "./visemes.mjs";

export const SCHEMA = "assetrizz-short/1";
export const ASPECTS = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export function slugId(prefix, hint) {
  const base = String(hint || prefix || "id")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || prefix || "id";
  const start = /^[a-z]/.test(base) ? base : (prefix || "id") + "_" + base;
  return start.slice(0, 48);
}

export function uniqueId(existing, prefix, hint) {
  const used = existing instanceof Set ? existing : new Set(existing || []);
  let id = slugId(prefix, hint);
  if (!used.has(id) && ID_RE.test(id)) return id;
  let n = 2;
  while (used.has(id + "_" + n)) n++;
  return id + "_" + n;
}

export function collectIds(project) {
  const ids = new Set();
  if (project?.id) ids.add(project.id);
  for (const scene of project?.scenes || []) {
    if (scene.id) ids.add(scene.id);
    for (const layer of scene.background?.layers || []) if (layer.id) ids.add(layer.id);
    for (const a of scene.actors || []) if (a.id) ids.add(a.id);
    for (const p of scene.props || []) if (p.id) ids.add(p.id);
    for (const beat of scene.beats || []) {
      if (beat.id) ids.add(beat.id);
      for (const act of beat.actions || []) if (act.id) ids.add(act.id);
    }
  }
  for (const au of project?.audio || []) if (au.id) ids.add(au.id);
  return ids;
}

export function emptyProject(partial = {}) {
  const aspect = partial.stage?.aspect && ASPECTS[partial.stage.aspect] ? partial.stage.aspect : "16:9";
  const size = ASPECTS[aspect];
  return {
    schema: SCHEMA,
    id: partial.id || "proj_untitled",
    title: partial.title || "Untitled short",
    stage: {
      aspect,
      width: partial.stage?.width || size.width,
      height: partial.stage?.height || size.height,
      fps: partial.stage?.fps || 30,
      background: partial.stage?.background || "#0b0b12",
      letterbox: !!partial.stage?.letterbox,
    },
    cast: partial.cast || {},
    scenes: partial.scenes || [],
    audio: partial.audio || [],
    meta: { revision: partial.meta?.revision || 1, pluginsRequired: partial.meta?.pluginsRequired || [] },
  };
}

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function repairProject(input) {
  const warnings = [];
  const src = input && typeof input === "object" ? structuredClone(input) : {};
  const project = emptyProject(src);
  project.id = typeof src.id === "string" && src.id ? src.id : project.id;
  project.title = typeof src.title === "string" && src.title.trim() ? src.title.trim().slice(0, 120) : project.title;
  if (src.stage && typeof src.stage === "object") {
    const aspect = ASPECTS[src.stage.aspect] ? src.stage.aspect : project.stage.aspect;
    const size = ASPECTS[aspect];
    project.stage.aspect = aspect;
    project.stage.width = Math.max(320, Math.round(num(src.stage.width, size.width)));
    project.stage.height = Math.max(320, Math.round(num(src.stage.height, size.height)));
    project.stage.fps = [24, 30, 60].includes(Number(src.stage.fps)) ? Number(src.stage.fps) : 30;
    if (typeof src.stage.background === "string") project.stage.background = src.stage.background;
    project.stage.letterbox = !!src.stage.letterbox;
  }
  project.cast = src.cast && typeof src.cast === "object" ? src.cast : {};
  project.audio = Array.isArray(src.audio) ? src.audio : [];
  project.meta = {
    revision: Math.max(1, Math.round(num(src.meta?.revision, 1))),
    pluginsRequired: Array.isArray(src.meta?.pluginsRequired) ? src.meta.pluginsRequired : [],
  };
  // Versioned optional bridge extension: TV episode fields Studio cannot render natively.
  // Opaque to Studio render/editor; preserved by repair so a TV->Studio->TV trip is lossless.
  if (src.tv !== undefined) {
    if (src.tv && typeof src.tv === "object" && !Array.isArray(src.tv)) {
      project.tv = structuredClone(src.tv);
      project.tv.version = 1;
    } else {
      warnings.push("dropped invalid tv extension");
    }
  }

  const ids = new Set([project.id]);
  const scenes = Array.isArray(src.scenes) ? src.scenes : [];
  project.scenes = scenes.map((scene, si) => {
    const s = scene && typeof scene === "object" ? scene : {};
    if (!s.id || !ID_RE.test(s.id) || ids.has(s.id)) {
      s.id = uniqueId(ids, "s", s.name || "scene_" + (si + 1));
      warnings.push("assigned scene id " + s.id);
    }
    ids.add(s.id);
    s.name = typeof s.name === "string" && s.name ? s.name : "Scene " + (si + 1);
    s.background = s.background && typeof s.background === "object" ? s.background : { layers: [] };
    s.background.layers = Array.isArray(s.background.layers) ? s.background.layers : [];
    s.background.layers = s.background.layers.map((layer, li) => {
      const L = layer && typeof layer === "object" ? layer : {};
      if (!L.id || ids.has(L.id)) L.id = uniqueId(ids, "bg", s.id + "_layer_" + li);
      ids.add(L.id);
      L.parallax = num(L.parallax, 1);
      return L;
    });
    s.actors = Array.isArray(s.actors) ? s.actors : [];
    s.actors = s.actors.map((actor, ai) => {
      const a = actor && typeof actor === "object" ? actor : {};
      if (!a.id || ids.has(a.id)) a.id = uniqueId(ids, "a", a.cast || "actor_" + ai);
      ids.add(a.id);
      a.x = num(a.x, project.stage.width * 0.5);
      a.y = num(a.y, project.stage.height * 0.9);
      a.scale = num(a.scale, project.stage.aspect === "9:16" ? 0.52 : 0.42);
      a.z = num(a.z, 10);
      a.flip = !!a.flip;
      // Optional TV stage path keys (episode-time seconds). Studio ignores them for rendering.
      if (a.tvPath !== undefined) {
        a.tvPath = Array.isArray(a.tvPath) ? a.tvPath.filter(k => k && typeof k === "object" && Number.isFinite(Number(k.at))).map(k => ({
          at: Math.min(15000, Math.max(0, num(k.at, 0))), x: num(k.x, a.x), y: num(k.y, a.y),
          ...(k.scale !== undefined ? { scale: Math.max(.01, Math.min(20, num(k.scale, 1))) } : {}),
        })) : [];
      }
      return a;
    });
    s.props = Array.isArray(s.props) ? s.props : [];
    s.props = s.props.map((prop, pi) => {
      const p = prop && typeof prop === "object" ? prop : {};
      if (!p.id || ids.has(p.id)) p.id = uniqueId(ids, "p", "prop_" + pi);
      ids.add(p.id);
      p.x = num(p.x, project.stage.width * 0.5);
      p.y = num(p.y, project.stage.height * 0.7);
      p.scale = num(p.scale, 1);
      p.z = num(p.z, 5);
      p.rotation = num(p.rotation, 0);
      p.opacity = Math.max(0, Math.min(1, num(p.opacity, 1)));
      // Optional TV stage prop data (kind path keys, active range, owner). Kept on the prop so
      // it travels with the scene; props without tvKind remain ordinary Studio sprite props.
      if (p.path !== undefined) {
        p.path = Array.isArray(p.path) ? p.path.filter(k => k && typeof k === "object" && Number.isFinite(Number(k.at))).map(k => ({
          at: Math.min(15000, Math.max(0, num(k.at, 0))), x: num(k.x, p.x), y: num(k.y, p.y),
          ...(k.scale !== undefined ? { scale: Math.max(.01, Math.min(20, num(k.scale, 1))) } : {}),
        })) : [];
      }
      if (p.start !== undefined) p.start = Math.min(15000, Math.max(0, num(p.start, 0)));
      if (p.end !== undefined) p.end = Math.min(15000, Math.max(0, num(p.end, 0)));
      return p;
    });
    if (s.transitionIn && typeof s.transitionIn === "object") {
      s.transitionIn.duration = Math.max(0, num(s.transitionIn.duration, 0.6));
    }
    s.beats = Array.isArray(s.beats) ? s.beats : [];
    if (!s.beats.length) {
      s.beats = [{ id: uniqueId(ids, "b", s.id + "_beat"), duration: 2, actions: [] }];
      ids.add(s.beats[0].id);
      warnings.push("scene " + s.id + " had no beats; added a hold beat");
    }
    s.beats = s.beats.map((beat, bi) => {
      const b = beat && typeof beat === "object" ? beat : {};
      if (!b.id || ids.has(b.id)) b.id = uniqueId(ids, "b", s.id + "_b" + (bi + 1));
      ids.add(b.id);
      b.duration = Math.max(0.2, num(b.duration, 2));
      b.actions = Array.isArray(b.actions) ? b.actions : [];
      b.actions = b.actions.map((act, ai) => {
        const a = act && typeof act === "object" ? act : { type: "motion" };
        if (!a.id || ids.has(a.id)) a.id = uniqueId(ids, a.type || "act", b.id + "_" + ai);
        ids.add(a.id);
        a.start = Math.max(0, num(a.start, 0));
        if (a.type === "dialogue") {
          a.text = typeof a.text === "string" ? a.text : "";
          a.bubble = a.bubble || "speech";
          a.duration = dialogueDuration(a.text, a.duration);
          a.offsetX = num(a.offsetX, 0);
          a.offsetY = num(a.offsetY, 0);
        } else if (a.duration != null) {
          a.duration = Math.max(0, num(a.duration, 0));
        }
        return a;
      });
      if (!b.durationLocked) {
        let need = b.duration;
        for (const a of b.actions) {
          const end = (a.start || 0) + (a.duration || 0);
          if (end > need) need = end;
        }
        b.duration = Math.max(0.2, need);
      }
      return b;
    });
    return s;
  });

  if (!project.scenes.length) {
    const sid = uniqueId(ids, "s", "scene_1");
    ids.add(sid);
    const bid = uniqueId(ids, "b", "beat_1");
    project.scenes = [{
      id: sid, name: "Scene 1",
      background: { layers: [] }, actors: [], props: [],
      transitionIn: { type: "cut", duration: 0 },
      beats: [{ id: bid, duration: 2, actions: [] }],
    }];
    warnings.push("project had no scenes; added a blank scene");
  }
  return { project, warnings };
}

export function validateProject(project) {
  const errors = [];
  const warnings = [];
  if (!project || typeof project !== "object") return { ok: false, errors: ["project must be an object"], warnings };
  if (project.schema !== SCHEMA) errors.push("schema must be " + SCHEMA);
  if (!project.stage) errors.push("missing stage");
  if (project.tv !== undefined && (!project.tv || typeof project.tv !== "object" || Array.isArray(project.tv) || project.tv.version !== 1))
    errors.push("tv extension must be version 1");
  if (!Array.isArray(project.scenes) || !project.scenes.length) errors.push("project needs at least one scene");
  const ids = new Set();
  const castIds = new Set(Object.keys(project.cast || {}));
  for (const scene of project.scenes || []) {
    if (!scene.id) errors.push("scene missing id");
    else if (ids.has(scene.id)) errors.push("duplicate id " + scene.id);
    else ids.add(scene.id);
    for (const actor of scene.actors || []) {
      if (!actor.id) errors.push("actor missing id");
      else if (ids.has(actor.id)) errors.push("duplicate id " + actor.id);
      else ids.add(actor.id);
      if (actor.cast && !castIds.has(actor.cast)) warnings.push("actor " + actor.id + " references unknown cast " + actor.cast);
      if (actor.x < -200 || actor.x > (project.stage?.width || 1920) + 200) warnings.push("actor " + actor.id + " is off-stage");
    }
    const speakers = new Map();
    for (const beat of scene.beats || []) {
      if (!beat.id) errors.push("beat missing id");
      else if (ids.has(beat.id)) errors.push("duplicate id " + beat.id);
      else ids.add(beat.id);
      if (!(beat.duration > 0)) errors.push("beat " + beat.id + " needs a positive duration");
      for (const act of beat.actions || []) {
        if (!act.id) errors.push("action missing id");
        else if (ids.has(act.id)) errors.push("duplicate id " + act.id);
        else ids.add(act.id);
        if (act.type === "dialogue" && act.speaker) {
          const start = act.start || 0;
          const end = start + (act.duration || 0);
          const prev = speakers.get(act.speaker) || [];
          for (const w of prev) {
            if (start < w.end && end > w.start) warnings.push("overlapping dialogue for " + act.speaker + " in " + beat.id);
          }
          prev.push({ start, end });
          speakers.set(act.speaker, prev);
        }
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function findBeat(project, beatId) {
  for (const scene of project.scenes || []) {
    const beat = (scene.beats || []).find((b) => b.id === beatId);
    if (beat) return { scene, beat };
  }
  return null;
}

export function findActor(project, actorId) {
  for (const scene of project.scenes || []) {
    const actor = (scene.actors || []).find((a) => a.id === actorId);
    if (actor) return { scene, actor };
    const prop = (scene.props || []).find((p) => p.id === actorId);
    if (prop) return { scene, actor: prop, prop: true };
  }
  return null;
}

export function findAction(project, actionId) {
  for (const scene of project.scenes || []) {
    for (const beat of scene.beats || []) {
      const action = (beat.actions || []).find((a) => a.id === actionId);
      if (action) return { scene, beat, action };
    }
  }
  return null;
}

export function projectDuration(project) {
  let t = 0;
  for (const scene of project.scenes || []) {
    for (const beat of scene.beats || []) t += beat.duration || 0;
  }
  return t;
}
