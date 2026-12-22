// Single validated reducer. Every human, agent, and collaborator edit is an op.
import { ASPECTS, collectIds, findAction, findActor, findBeat, repairProject, uniqueId, validateProject } from "./schema.mjs";
import { dialogueDuration } from "./visemes.mjs";
import { normalizeActing } from "./acting.mjs";

function clone(p) { return structuredClone(p); }

// Acting cues share the TV line format ({action, reaction, intensity}). A null cue clears it.
function setActing(action, value) {
  if (value == null) { delete action.acting; return; }
  action.acting = normalizeActing(value);
}

function ensureScene(project, sceneId) {
  const scene = project.scenes.find((s) => s.id === sceneId) || project.scenes[0];
  if (!scene) throw new Error("no scene");
  return scene;
}

function assignId(project, prefix, hint) {
  return uniqueId(collectIds(project), prefix, hint);
}

function unknownBeat(project, id) {
  const ids = (project.scenes || []).flatMap((s) => (s.beats || []).map((b) => b.id));
  return "unknown beat " + id + (ids.length ? "; valid beat IDs: " + ids.join(", ") : "");
}

function applyOne(project, op) {
  const name = op.op || op.type;
  if (!name) throw new Error("op missing name");

  if (name === "new_project") {
    const next = repairProject({ title: op.title || "Untitled short", stage: { aspect: op.aspect || "16:9" } }).project;
    next.id = project.id;
    next.meta.revision = project.meta.revision;
    return next;
  }
  if (name === "replace_project") {
    const { project: next } = repairProject(op.project || op);
    next.id = op.keepId === false ? next.id : project.id;
    return next;
  }
  if (name === "append_scenes") {
    const extra = repairProject({ scenes: op.scenes || [] }).project.scenes;
    project.scenes.push(...extra);
    return project;
  }
  if (name === "set_title") {
    project.title = String(op.title || project.title).slice(0, 120);
    return project;
  }
  if (name === "set_stage") {
    if (op.aspect && ASPECTS[op.aspect]) {
      project.stage.aspect = op.aspect;
      project.stage.width = ASPECTS[op.aspect].width;
      project.stage.height = ASPECTS[op.aspect].height;
    }
    if (op.fps) project.stage.fps = op.fps;
    if (op.background) project.stage.background = op.background;
    if (typeof op.letterbox === "boolean") project.stage.letterbox = op.letterbox;
    return project;
  }
  if (name === "add_cast") {
    const id = op.id && !project.cast[op.id] ? op.id : assignId(project, "cast", op.label || op.base || "cast");
    project.cast[id] = {
      kind: op.kind || "rig",
      source: op.source || (op.kind === "sprite" ? "assetrizz-static" : "assetrizz-rigs"),
      base: op.base,
      slug: op.slug,
      parts: op.parts || {},
      accessories: op.accessories || {},
      clothing: op.clothing || {},
      flip: !!op.flip,
      label: op.label || id,
    };
    op._assigned = { cast: id };
    return project;
  }
  if (name === "update_cast") {
    const c = project.cast[op.id];
    if (!c) throw new Error("unknown cast " + op.id);
    for (const k of ["base", "slug", "label", "kind", "source", "flip"]) if (op[k] !== undefined) c[k] = op[k];
    if (op.parts) c.parts = { ...(c.parts || {}), ...op.parts };
    if (op.accessories) c.accessories = { ...(c.accessories || {}), ...op.accessories };
    if (op.clothing) c.clothing = { ...(c.clothing || {}), ...op.clothing };
    return project;
  }
  if (name === "remove_cast") {
    delete project.cast[op.id];
    return project;
  }
  if (name === "random_cast") {
    return applyOne(project, { ...op, op: "add_cast", kind: "rig", base: op.base, label: op.label || "Random" });
  }
  if (name === "add_scene") {
    const id = op.id && !collectIds(project).has(op.id) ? op.id : assignId(project, "s", op.name || "scene");
    const scene = {
      id,
      name: op.name || "Scene",
      background: op.background || { layers: [] },
      actors: op.actors || [],
      props: op.props || [],
      transitionIn: op.transitionIn || { type: "cut", duration: 0 },
      beats: op.beats || [{ id: assignId(project, "b", id + "_b1"), duration: 2, actions: [] }],
    };
    const idx = op.index == null ? project.scenes.length : Math.max(0, Math.min(project.scenes.length, op.index));
    project.scenes.splice(idx, 0, scene);
    op._assigned = { scene: id };
    return project;
  }
  if (name === "update_scene") {
    const scene = project.scenes.find((s) => s.id === op.id);
    if (!scene) throw new Error("unknown scene " + op.id);
    if (op.name) scene.name = op.name;
    if (op.background) scene.background = op.background;
    if (op.transitionIn) scene.transitionIn = op.transitionIn;
    return project;
  }
  if (name === "remove_scene") {
    if (project.scenes.length <= 1) throw new Error("cannot remove the last scene");
    project.scenes = project.scenes.filter((s) => s.id !== op.id);
    return project;
  }
  if (name === "duplicate_scene") {
    const src = project.scenes.find((s) => s.id === op.id);
    if (!src) throw new Error("unknown scene " + op.id);
    const copy = structuredClone(src);
    const remap = new Map();
    const used = collectIds(project);
    const take = (old, prefix, hint) => {
      const nid = uniqueId(used, prefix, hint);
      used.add(nid);
      remap.set(old, nid);
      return nid;
    };
    copy.id = take(src.id, "s", (src.name || "scene") + "_copy");
    copy.name = (src.name || "Scene") + " copy";
    for (const layer of copy.background?.layers || []) layer.id = take(layer.id, "bg", copy.id + "_layer");
    for (const actor of copy.actors || []) actor.id = take(actor.id, "a", actor.cast || "actor");
    for (const prop of copy.props || []) prop.id = take(prop.id, "p", "prop");
    for (const beat of copy.beats || []) {
      beat.id = take(beat.id, "b", copy.id + "_beat");
      for (const act of beat.actions || []) {
        act.id = take(act.id, act.type || "act", beat.id);
        if (act.speaker && remap.has(act.speaker)) act.speaker = remap.get(act.speaker);
        if (act.target && remap.has(act.target)) act.target = remap.get(act.target);
      }
    }
    const idx = project.scenes.findIndex((s) => s.id === src.id);
    project.scenes.splice(idx + 1, 0, copy);
    op._assigned = { scene: copy.id };
    return project;
  }
  if (name === "set_background") {
    const scene = ensureScene(project, op.scene);
    if (op.color) project.stage.background = op.color;
    if (op.gradient) project.stage.background = op.gradient;
    if (op.slug) {
      scene.background = scene.background || { layers: [] };
      scene.background.layers = [{
        id: assignId(project, "bg", scene.id + "_back"),
        ref: { source: "assetrizz-static", slug: op.slug },
        slug: op.slug,
        parallax: 1,
      }];
    } else if (op.clear) {
      scene.background = { layers: [] };
    }
    return project;
  }
  if (name === "reorder_scenes") {
    const order = op.order || [];
    project.scenes.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    return project;
  }
  if (name === "set_transition") {
    const scene = project.scenes.find((s) => s.id === op.scene);
    if (!scene) throw new Error("unknown scene " + op.scene);
    scene.transitionIn = { type: op.transition || op.type || "cut", duration: op.duration ?? 0.6, ...(op.params || {}) };
    return project;
  }
  if (name === "add_beat") {
    const scene = ensureScene(project, op.scene);
    const id = op.id && !collectIds(project).has(op.id) ? op.id : assignId(project, "b", scene.id + "_beat");
    const beat = { id, duration: op.duration || 2, actions: op.actions || [], durationLocked: !!op.durationLocked };
    const idx = op.index == null ? scene.beats.length : Math.max(0, Math.min(scene.beats.length, op.index));
    scene.beats.splice(idx, 0, beat);
    op._assigned = { beat: id };
    return project;
  }
  if (name === "update_beat") {
    const hit = findBeat(project, op.id);
    if (!hit) throw new Error(unknownBeat(project, op.id));
    if (op.duration != null) {
      hit.beat.duration = Math.max(0.2, Number(op.duration));
      if (op.durationLocked == null) hit.beat.durationLocked = true;
    }
    if (typeof op.durationLocked === "boolean") hit.beat.durationLocked = op.durationLocked;
    if (op.name) hit.beat.name = op.name;
    return project;
  }
  if (name === "remove_beat") {
    const hit = findBeat(project, op.id);
    if (!hit) throw new Error(unknownBeat(project, op.id));
    if (hit.scene.beats.length <= 1) throw new Error("cannot remove the last beat");
    hit.scene.beats = hit.scene.beats.filter((b) => b.id !== op.id);
    return project;
  }
  if (name === "duplicate_beat") {
    const hit = findBeat(project, op.id);
    if (!hit) throw new Error(unknownBeat(project, op.id));
    const copy = structuredClone(hit.beat);
    const used = collectIds(project);
    copy.id = uniqueId(used, "b", hit.beat.id + "_copy");
    used.add(copy.id);
    copy.name = (hit.beat.name || hit.beat.id) + " copy";
    for (const act of copy.actions || []) {
      act.id = uniqueId(used, act.type || "act", copy.id);
      used.add(act.id);
    }
    const idx = hit.scene.beats.findIndex((b) => b.id === hit.beat.id);
    hit.scene.beats.splice(idx + 1, 0, copy);
    op._assigned = { beat: copy.id };
    return project;
  }
  if (name === "reorder_beats") {
    const scene = ensureScene(project, op.scene);
    const order = op.order || [];
    scene.beats.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    return project;
  }
  if (name === "split_beat") {
    const hit = findBeat(project, op.id);
    if (!hit) throw new Error(unknownBeat(project, op.id));
    const at = Math.max(0.1, Math.min(hit.beat.duration - 0.1, Number(op.at) || hit.beat.duration / 2));
    const nid = assignId(project, "b", hit.beat.id + "_b");
    const right = { id: nid, duration: hit.beat.duration - at, actions: [] };
    const leftActs = [];
    for (const a of hit.beat.actions) {
      if ((a.start || 0) >= at) right.actions.push({ ...a, start: (a.start || 0) - at });
      else leftActs.push(a);
    }
    hit.beat.actions = leftActs;
    hit.beat.duration = at;
    const idx = hit.scene.beats.indexOf(hit.beat);
    hit.scene.beats.splice(idx + 1, 0, right);
    op._assigned = { beat: nid };
    return project;
  }
  if (name === "place_actor" || name === "add_sprite") {
    const scene = ensureScene(project, op.scene);
    const list = name === "add_sprite" || op.kind === "sprite" ? (scene.props ||= []) : scene.actors;
    const id = op.id && !collectIds(project).has(op.id) ? op.id : assignId(project, name === "add_sprite" ? "p" : "a", op.cast || op.slug || "actor");
    const item = {
      id,
      cast: op.cast,
      slug: op.slug,
      ref: op.ref,
      x: op.x ?? project.stage.width * 0.5,
      y: op.y ?? project.stage.height * 0.9,
      scale: op.scale ?? (name === "add_sprite" ? 1 : 0.42),
      z: op.z ?? 10,
      flip: !!op.flip,
    };
    list.push(item);
    op._assigned = { actor: id };
    return project;
  }
  if (name === "update_actor" || name === "scale_actor" || name === "set_actor_z") {
    const hit = findActor(project, op.target || op.id);
    if (!hit) throw new Error("unknown actor " + (op.target || op.id));
    if (op.x != null) hit.actor.x = Number(op.x);
    if (op.y != null) hit.actor.y = Number(op.y);
    if (op.scale != null) hit.actor.scale = Math.max(0.05, Number(op.scale));
    if (op.z != null) hit.actor.z = Number(op.z);
    if (typeof op.flip === "boolean") hit.actor.flip = op.flip;
    if (op.rotation != null) hit.actor.rotation = Number(op.rotation);
    if (op.opacity != null) hit.actor.opacity = Math.max(0, Math.min(1, Number(op.opacity)));
    if (op.cast) hit.actor.cast = op.cast;
    return project;
  }
  if (name === "remove_actor") {
    const hit = findActor(project, op.target || op.id);
    if (!hit) throw new Error("unknown actor " + (op.target || op.id));
    const id = hit.actor.id;
    hit.scene.actors = (hit.scene.actors || []).filter((a) => a.id !== id);
    hit.scene.props = (hit.scene.props || []).filter((p) => p.id !== id);
    for (const beat of hit.scene.beats || []) {
      beat.actions = (beat.actions || []).filter((a) => a.target !== id && a.speaker !== id);
    }
    return project;
  }
  if (name === "move_actor") {
    const hit = findActor(project, op.target || op.id);
    if (!hit) throw new Error("unknown actor " + (op.target || op.id));
    if (op.beat) {
      const bh = findBeat(project, op.beat);
      if (!bh) throw new Error(unknownBeat(project, op.beat));
      const id = assignId(project, "m", "move");
      bh.beat.actions.push({
        id, type: "motion", target: hit.actor.id, clip: op.clip || "walk",
        to: op.to || [op.x ?? hit.actor.x, op.y ?? hit.actor.y],
        start: op.start || 0, duration: op.duration || 1.2, ease: op.ease || "easeInOutCubic",
      });
      op._assigned = { action: id };
    } else {
      if (op.x != null) hit.actor.x = op.x;
      if (op.y != null) hit.actor.y = op.y;
      if (op.to) { hit.actor.x = op.to[0]; hit.actor.y = op.to[1]; }
    }
    return project;
  }
  if (name === "actor_motion") {
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error(unknownBeat(project, op.beat));
    const id = op.id && !collectIds(project).has(op.id) ? op.id : assignId(project, "m", "motion");
    bh.beat.actions.push({
      id, type: "motion", target: op.target, clip: op.clip || "idle",
      start: op.start || 0, duration: op.duration || bh.beat.duration, ease: op.ease || "linear",
      to: op.to, hop: op.hop, bounce: op.bounce,
    });
    op._assigned = { action: id };
    return project;
  }
  if (name === "set_expression") {
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error(unknownBeat(project, op.beat));
    const id = assignId(project, "e", "expr");
    bh.beat.actions.push({ id, type: "expression", target: op.target, viseme: op.viseme || op.expression || "neutral", start: op.start || 0, duration: op.duration || 1 });
    op._assigned = { action: id };
    return project;
  }
  if (name === "flip_actor") {
    const hit = findActor(project, op.target || op.id);
    if (!hit) throw new Error("unknown actor");
    hit.actor.flip = op.flip == null ? !hit.actor.flip : !!op.flip;
    return project;
  }
  if (name === "attach_prop") {
    const cast = project.cast[op.cast];
    if (!cast) throw new Error("unknown cast " + op.cast);
    cast.accessories = cast.accessories || {};
    if (op.slot && op.accessory) cast.accessories[op.slot] = op.accessory;
    if (op.slot && (op.accessory === "" || op.accessory == null) && op.clear) delete cast.accessories[op.slot];
    return project;
  }
  if (name === "equip_clothing") {
    const cast = project.cast[op.cast];
    if (!cast) throw new Error("unknown cast " + op.cast);
    cast.clothing = cast.clothing || {};
    if (op.slot && op.clothing) cast.clothing[op.slot] = op.clothing;
    if (op.slot && op.clear) delete cast.clothing[op.slot];
    return project;
  }
  if (name === "add_dialogue") {
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error(unknownBeat(project, op.beat));
    const id = op.id && !collectIds(project).has(op.id) ? op.id : assignId(project, "d", "line");
    const text = String(op.text || "");
    const action = {
      id, type: "dialogue", speaker: op.speaker, text, bubble: op.bubble || "speech",
      start: op.start || 0, duration: dialogueDuration(text, op.duration),
      fx: op.fx || ["typewriter"], anchor: op.anchor || "head_top", keep: !!op.keep,
    };
    if (Object.hasOwn(op, "acting")) setActing(action, op.acting);
    bh.beat.actions.push(action);
    op._assigned = { action: id };
    return project;
  }
  if (name === "set_dialogue") {
    const hit = op.id ? findAction(project, op.id) : null;
    if (hit) {
      if (op.text != null) hit.action.text = String(op.text);
      if (op.bubble) hit.action.bubble = op.bubble;
      if (op.speaker) hit.action.speaker = op.speaker;
      if (op.fx) hit.action.fx = op.fx;
      if (op.start != null || op.at != null) hit.action.start = Math.max(0, Number(op.start ?? op.at));
      if (op.offsetX != null) hit.action.offsetX = Number(op.offsetX);
      if (op.offsetY != null) hit.action.offsetY = Number(op.offsetY);
      if (op.duration != null) hit.action.duration = op.duration;
      else if (op.text != null) hit.action.duration = dialogueDuration(hit.action.text);
      if (Object.hasOwn(op, "acting")) {
        if (hit.action.type !== "dialogue") throw new Error("acting applies to dialogue actions");
        setActing(hit.action, op.acting);
      }
      return project;
    }
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error("unknown dialogue");
    const line = (bh.beat.actions || []).find((a) => a.type === "dialogue" && (!op.id || a.id === op.id));
    if (!line) throw new Error("unknown dialogue");
    if (op.text != null) line.text = String(op.text);
    if (op.bubble) line.bubble = op.bubble;
    if (Object.hasOwn(op, "acting")) setActing(line, op.acting);
    return project;
  }
  if (name === "remove_dialogue") {
    const hit = findAction(project, op.id);
    if (!hit) throw new Error("unknown dialogue " + op.id);
    hit.beat.actions = hit.beat.actions.filter((a) => a.id !== op.id);
    return project;
  }
  if (name === "update_action") {
    const hit = findAction(project, op.id);
    if (!hit) throw new Error("unknown action " + op.id);
    const a = hit.action;
    if (op.start != null || op.at != null) a.start = Math.max(0, Number(op.start ?? op.at));
    if (op.duration != null) a.duration = Math.max(0.05, Number(op.duration));
    if (op.ease) a.ease = op.ease;
    if (op.clip) a.clip = op.clip;
    if (op.to) a.to = op.to;
    if (op.scale != null) a.scale = Number(op.scale);
    if (op.rotation != null) a.rotation = Number(op.rotation);
    if (op.opacity != null) a.opacity = Number(op.opacity);
    if (op.trauma != null) a.trauma = Number(op.trauma);
    if (op.text != null) a.text = String(op.text);
    if (op.bubble) a.bubble = op.bubble;
    if (op.speaker) a.speaker = op.speaker;
    if (op.fx) a.fx = op.fx;
    if (op.offsetX != null) a.offsetX = Number(op.offsetX);
    if (op.offsetY != null) a.offsetY = Number(op.offsetY);
    if (op.move) a.move = op.move;
    if (op.shot) a.shot = op.shot;
    // null or "" clears a follow target; a falsy value never silently keeps the old target.
    if (op.target === null || op.target === "") delete a.target;
    else if (op.target) a.target = op.target;
    if (op.params) a.params = { ...(a.params || {}), ...op.params };
    if (op.viseme) a.viseme = op.viseme;
    if (Object.hasOwn(op, "acting")) {
      if (a.type !== "dialogue") throw new Error("acting applies to dialogue actions");
      setActing(a, op.acting);
    }
    return project;
  }
  if (name === "remove_action") {
    const hit = findAction(project, op.id);
    if (!hit) throw new Error("unknown action " + op.id);
    hit.beat.actions = hit.beat.actions.filter((a) => a.id !== op.id);
    return project;
  }
  if (name === "duplicate_action") {
    const hit = findAction(project, op.id);
    if (!hit) throw new Error("unknown action " + op.id);
    const copy = structuredClone(hit.action);
    copy.id = assignId(project, copy.type || "act", hit.action.id + "_copy");
    copy.start = (hit.action.start || 0) + 0.1;
    hit.beat.actions.push(copy);
    op._assigned = { action: copy.id };
    return project;
  }
  if (name === "camera_shot" || name === "camera_move" || name === "camera_follow" || name === "camera_shake") {
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error(unknownBeat(project, op.beat));
    const id = assignId(project, "c", "cam");
    const move = name === "camera_follow" ? "follow" : name === "camera_shake" ? "shake" : (op.move || op.shot || "static");
    bh.beat.actions.push({
      id, type: "camera", move, shot: op.shot, target: op.target, to: op.to,
      start: op.start || 0, duration: op.duration || bh.beat.duration, ease: op.ease || "easeInOutCubic",
      trauma: op.trauma,
    });
    op._assigned = { action: id };
    return project;
  }
  if (name === "letterbox") {
    project.stage.letterbox = op.on !== false;
    return project;
  }
  if (name === "add_fx") {
    const bh = findBeat(project, op.beat);
    if (!bh) throw new Error(unknownBeat(project, op.beat));
    const id = assignId(project, "f", "fx");
    bh.beat.actions.push({ id, type: "fx", fx: op.fx, params: op.params || {}, start: op.start || 0, duration: op.duration || bh.beat.duration });
    op._assigned = { action: id };
    return project;
  }
  if (name === "remove_fx") {
    const hit = findAction(project, op.id);
    if (!hit) throw new Error("unknown fx " + op.id);
    hit.beat.actions = hit.beat.actions.filter((a) => a.id !== op.id);
    return project;
  }
  if (name === "add_audio") {
    const id = assignId(project, "au", "audio");
    project.audio.push({ id, ref: op.ref, start: op.start || 0, gain: op.gain ?? 0.8 });
    op._assigned = { audio: id };
    return project;
  }
  if (name === "set_voice") {
    const cast = project.cast[op.cast];
    if (!cast) throw new Error("unknown cast " + op.cast);
    cast.voice = op.voice;
    return project;
  }
  if (name === "patch") {
    // JSON Patch escape hatch: only replace/add/remove on object paths.
    applyJsonPatch(project, op.patch || op.ops || []);
    return project;
  }
  throw new Error("unknown op " + name);
}

function applyJsonPatch(doc, patch) {
  if (!Array.isArray(patch)) throw new Error("scene_patch must be an array");
  for (const p of patch) {
    const parts = String(p.path || "").split("/").slice(1).map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"));
    if (!parts.length) throw new Error("invalid patch path");
    let cur = doc;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (cur[k] == null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[k];
    }
    const last = parts[parts.length - 1];
    if (p.op === "remove") {
      if (Array.isArray(cur)) cur.splice(Number(last), 1);
      else delete cur[last];
    } else if (p.op === "add" && Array.isArray(cur) && last === "-") cur.push(p.value);
    else if (p.op === "add" || p.op === "replace") cur[last] = p.value;
    else throw new Error("unsupported patch op " + p.op);
  }
}

export function applyOp(project, op) {
  const next = clone(project);
  const work = { ...op };
  const result = applyOne(next, work);
  const repaired = repairProject(result);
  const check = validateProject(repaired.project);
  if (!check.ok) {
    const err = new Error(check.errors.join("; "));
    err.errors = check.errors;
    err.warnings = check.warnings;
    throw err;
  }
  repaired.project.meta.revision = (project.meta?.revision || 1) + 1;
  return { project: repaired.project, warnings: [...repaired.warnings, ...check.warnings], assigned: work._assigned };
}

export function applyOps(project, ops, { partial = false } = {}) {
  let current = project;
  const applied = [];
  const warnings = [];
  const assigned = [];
  try {
    for (const op of ops) {
      const r = applyOp(current, op);
      current = r.project;
      applied.push(op);
      warnings.push(...r.warnings);
      if (r.assigned) assigned.push(r.assigned);
    }
    return { project: current, applied, warnings, assigned, ok: true };
  } catch (e) {
    if (partial) return { project: current, applied, warnings, assigned, ok: false, error: String(e.message || e), errors: e.errors };
    return { project, applied: [], warnings, assigned: [], ok: false, error: String(e.message || e), errors: e.errors || [String(e.message || e)] };
  }
}

export function createHistory(initial) {
  let present = repairProject(initial).project;
  const undo = [];
  const redo = [];
  const log = [];
  return {
    get project() { return present; },
    get log() { return log; },
    apply(ops, meta = {}) {
      const list = Array.isArray(ops) ? ops : [ops];
      const before = present;
      const result = applyOps(present, list, { partial: !!meta.partial });
      if (!result.ok) return result;
      undo.push(before);
      redo.length = 0;
      present = result.project;
      log.push({ at: new Date().toISOString(), author: meta.author || "user", ops: list, revision: present.meta.revision, label: meta.label || list.map((o) => o.op).join(", ") });
      return result;
    },
    undo() {
      if (!undo.length) return present;
      redo.push(present);
      present = undo.pop();
      return present;
    },
    redo() {
      if (!redo.length) return present;
      undo.push(present);
      present = redo.pop();
      return present;
    },
    replace(project) {
      undo.push(present);
      redo.length = 0;
      present = repairProject(project).project;
      return present;
    },
  };
}
