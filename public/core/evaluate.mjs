import { ease, lerp, clamp } from "../../lib/easing.mjs";
import { buildVisemeTrack, visemeAt, idleBlinkAt, dialogueDuration } from "../../lib/visemes.mjs";
import { projectDuration } from "../../lib/schema.mjs";
import { generateMotion, sampleMotion } from "../../lib/motions.mjs";
import { normalizeActing } from "../../lib/acting.mjs";

const visemeCache = new Map();

// Studio dialogue cues reuse TV's acting vocabulary. Cues fill in idle/speaking
// poses only; an explicit motion clip or pose on the actor still wins.
const ACTING_GESTURES = { present: "point", point: "point", wave: "wave", nod: "nod", skeptical: "shrug", surprised: "shrug", laugh: "nod", think: "bow", concerned: "bow", cheer: "celebrate" };
const actingCache = new Map();

function actingCue(value) {
  if (!value) return undefined;
  try { return normalizeActing(value); } catch { return undefined; }
}

function actingPose(action, intensity, side, seconds, duration) {
  const gesture = ACTING_GESTURES[action];
  if (!gesture) return undefined;
  const level = intensity * (action === "present" ? 0.6 : 1);
  if (!(level > 0)) return undefined;
  const span = Math.min(3, Math.max(0.2, duration));
  const key = [action, gesture, level, side, span].join("|");
  let motion = actingCache.get(key);
  if (!motion) {
    motion = generateMotion({ id: "acting", name: action, gesture, intensity: level, side: side ? "left" : "right", duration: span });
    actingCache.set(key, motion);
  }
  return sampleMotion(motion, seconds);
}

export function locateTime(project, time) {
  let t = Math.max(0, time);
  const total = projectDuration(project);
  if (t > total) t = total;
  let acc = 0;
  for (let si = 0; si < project.scenes.length; si++) {
    const scene = project.scenes[si];
    for (let bi = 0; bi < scene.beats.length; bi++) {
      const beat = scene.beats[bi];
      const next = acc + beat.duration;
      if (t <= next || (si === project.scenes.length - 1 && bi === scene.beats.length - 1)) {
        return { scene, beat, sceneIndex: si, beatIndex: bi, localT: Math.max(0, t - acc), sceneStart: acc - scene.beats.slice(0, bi).reduce((s, b) => s + b.duration, 0), beatStart: acc, total };
      }
      acc = next;
    }
  }
  const scene = project.scenes[0];
  return { scene, beat: scene.beats[0], sceneIndex: 0, beatIndex: 0, localT: 0, sceneStart: 0, beatStart: 0, total };
}

function actorStateAt(project, scene, actor, timeInfo) {
  let x = actor.x, y = actor.y, scale = actor.scale, flip = !!actor.flip;
  let clip = "idle";
  let clipTime, poseDelta;
  let hop = 0;
  const { beat, localT, beatIndex } = timeInfo;
  // Apply completed motions from earlier beats in this scene, then the current beat.
  for (let bi = 0; bi <= beatIndex; bi++) {
    const b = scene.beats[bi];
    const t = bi < beatIndex ? b.duration : localT;
    for (const a of b.actions || []) {
      if (a.type !== "motion" || a.target !== actor.id) continue;
      const start = a.start || 0;
      const dur = a.duration || Math.max(0.001, b.duration - start);
      if (t < start) continue;
      const u = ease(a.ease || "easeInOutCubic", clamp((t - start) / dur, 0, 1));
      if (a.clip) {
        const motion = scene.motions?.find(m => m.id === a.clip);
        if (motion || a.localClip) {
          if (bi === beatIndex && t <= start + dur) {
            clipTime = t - start;
            clip = motion ? "apose" : a.clip;
            poseDelta = motion ? sampleMotion(motion, clipTime) : undefined;
          }
        } else {
          clip = a.clip;
          clipTime = poseDelta = undefined;
        }
      }
      if (a.to) {
        const fromX = x, fromY = y;
        x = lerp(fromX, a.to[0], bi < beatIndex || t >= start + dur ? 1 : u);
        y = lerp(fromY, a.to[1], bi < beatIndex || t >= start + dur ? 1 : u);
      }
      if (a.hop) hop = Math.sin(Math.PI * clamp((t - start) / dur, 0, 1)) * (a.hop === true ? 40 : a.hop);
      if (a.bounce) scale = actor.scale * (1 + 0.08 * Math.sin((t - start) * Math.PI * 4) * (1 - u));
      if (a.clip === "walk" && a.to && a.to[0] < actor.x) flip = true;
      if (a.clip === "walk" && a.to && a.to[0] > actor.x) flip = false;
    }
  }
  return { ...actor, x, y: y - hop, scale, flip, clip, clipTime, poseDelta, hop };
}

function propStateAt(scene, prop, timeInfo) {
  let x = prop.x, y = prop.y, scale = prop.scale;
  let rotation = prop.rotation || 0;
  let opacity = prop.opacity ?? 1;
  const { beat, localT, beatIndex } = timeInfo;
  for (let bi = 0; bi <= beatIndex; bi++) {
    const b = scene.beats[bi];
    const t = bi < beatIndex ? b.duration : localT;
    for (const a of b.actions || []) {
      if (a.type !== "motion" || a.target !== prop.id) continue;
      const start = a.start || 0;
      const dur = a.duration || Math.max(0.001, b.duration - start);
      if (t < start) continue;
      const u = ease(a.ease || "easeInOutCubic", clamp((t - start) / dur, 0, 1));
      const done = bi < beatIndex || t >= start + dur;
      if (a.to) {
        x = lerp(x, a.to[0], done ? 1 : u);
        y = lerp(y, a.to[1], done ? 1 : u);
      }
      if (a.scale != null) scale = lerp(scale, a.scale, done ? 1 : u);
      if (a.rotation != null) rotation = lerp(rotation, a.rotation, done ? 1 : u);
      if (a.opacity != null) opacity = lerp(opacity, a.opacity, done ? 1 : u);
    }
  }
  return { ...prop, x, y, scale, rotation, opacity };
}

function cameraAt(project, scene, timeInfo, actors) {
  const stage = project.stage;
  let cam = { x: stage.width / 2, y: stage.height / 2, zoom: 1, rotation: 0 };
  const { beat, localT, beatIndex } = timeInfo;
  const applyCam = (a, t, b) => {
    const start = a.start || 0;
    const dur = a.duration || Math.max(0.001, b.duration - start);
    if (t < start) return;
    const u = ease(a.ease || "easeInOutCubic", clamp((t - start) / dur, 0, 1));
    if (a.move === "shake" || a.trauma) {
      const trauma = (a.trauma ?? 0.7) * (1 - u);
      const shake = trauma * trauma;
      cam.x += Math.sin(t * 37.1) * 18 * shake;
      cam.y += Math.cos(t * 29.7) * 12 * shake;
      cam.rotation += Math.sin(t * 21.3) * 0.03 * shake;
    }
    let target = a.to;
    if (a.shot && a.target) {
      const actor = actors.find((x) => x.id === a.target);
      if (actor) {
        const headY = actor.y - 1774 * (actor.scale || 0.42) * 0.82;
        if (a.shot === "wide") target = { x: stage.width / 2, y: stage.height / 2, zoom: 1 };
        else if (a.shot === "medium") target = { x: actor.x, y: actor.y - 280, zoom: 1.25 };
        else if (a.shot === "close" || a.shot === "closeup") target = { x: actor.x, y: headY, zoom: 1.7 };
        else if (a.shot === "extreme" || a.shot === "extreme_close") target = { x: actor.x, y: headY, zoom: 2.2 };
      }
    }
    if (a.move === "follow" && a.target) {
      const actor = actors.find((x) => x.id === a.target);
      if (actor) {
        const k = 4;
        const dt = 1 / (stage.fps || 30);
        let fx = cam.x, fy = cam.y;
        const steps = Math.max(1, Math.round((t - start) / dt));
        for (let i = 0; i < steps; i++) {
          fx += (actor.x - fx) * (1 - Math.exp(-k * dt));
          fy += (actor.y - 320 - fy) * (1 - Math.exp(-k * dt));
        }
        target = { x: fx, y: fy, zoom: a.to?.zoom || 1.15 };
      }
    }
    if (a.move === "dutch" || a.move === "tilt") cam.rotation = lerp(cam.rotation, a.to?.rotation ?? 0.12, u);
    if (target) {
      cam.x = lerp(cam.x, target.x ?? cam.x, u);
      cam.y = lerp(cam.y, target.y ?? cam.y, u);
      cam.zoom = lerp(cam.zoom, target.zoom ?? cam.zoom, u);
      if (target.rotation != null) cam.rotation = lerp(cam.rotation, target.rotation, u);
    } else if (a.move === "push_in" || a.move === "zoom") {
      cam.zoom = lerp(cam.zoom, a.to?.zoom || 1.35, u);
    } else if (a.move === "pan" && a.to) {
      cam.x = lerp(cam.x, a.to.x ?? cam.x, u);
      cam.y = lerp(cam.y, a.to.y ?? cam.y, u);
    } else if (a.move === "dolly" && a.to) {
      cam.x = lerp(cam.x, a.to.x ?? cam.x, u);
      cam.zoom = lerp(cam.zoom, a.to.zoom ?? 1.2, u);
    }
  };
  for (let bi = 0; bi <= beatIndex; bi++) {
    const b = scene.beats[bi];
    const t = bi < beatIndex ? b.duration : localT;
    for (const a of b.actions || []) if (a.type === "camera") applyCam(a, t, b);
  }
  return cam;
}

function dialoguesAt(scene, timeInfo) {
  const out = [];
  const { beat, localT, beatIndex } = timeInfo;
  for (let bi = 0; bi <= beatIndex; bi++) {
    const b = scene.beats[bi];
    const t = bi < beatIndex ? b.duration + 0.0001 : localT;
    for (const a of b.actions || []) {
      if (a.type !== "dialogue") continue;
      const start = a.start || 0;
      const dur = a.duration || dialogueDuration(a.text);
      const active = bi === beatIndex && t >= start && t <= start + dur;
      const recent = a.keep && bi < beatIndex;
      if (active || recent) out.push({ ...a, local: Math.max(0, t - start), duration: dur, beatId: b.id });
    }
  }
  return out;
}

function fxAt(scene, timeInfo) {
  const out = [];
  const { beat, localT } = timeInfo;
  for (const a of beat.actions || []) {
    if (a.type !== "fx") continue;
    const start = a.start || 0;
    const dur = a.duration || beat.duration;
    if (localT >= start && localT <= start + dur) out.push({ ...a, local: localT - start, duration: dur });
  }
  return out;
}

function visemeFor(dialogue, actorId, time) {
  if (dialogue && dialogue.speaker === actorId) {
    const key = dialogue.id + ":" + dialogue.text + ":" + dialogue.duration;
    if (!visemeCache.has(key)) visemeCache.set(key, buildVisemeTrack(dialogue.text, dialogue.duration, dialogue.id));
    return visemeAt(visemeCache.get(key), dialogue.local);
  }
  return idleBlinkAt(time, actorId);
}

export function evaluate(project, time) {
  const info = locateTime(project, time);
  const actors = (info.scene.actors || []).map((a) => actorStateAt(project, info.scene, a, info));
  const props = (info.scene.props || []).map((p) => propStateAt(info.scene, p, info));
  const camera = cameraAt(project, info.scene, info, actors);
  const dialogues = dialoguesAt(info.scene, info);
  const speaking = new Map(dialogues.map((d) => [d.speaker, d]));
  for (const actor of actors) {
    const line = speaking.get(actor.id);
    actor.viseme = visemeFor(line, actor.id, time);
    actor.talking = !!line;
    if (line && actor.clip === "idle" && actor.clipTime == null) actor.clip = "speaking";
    const expr = (info.beat.actions || []).find((a) => a.type === "expression" && a.target === actor.id && info.localT >= (a.start || 0) && info.localT <= (a.start || 0) + (a.duration || 1));
    if (expr) actor.viseme = expr.viseme;
  }
  // Acting presets: the speaker performs `action`, everyone else reacts with `reaction`.
  const activeLines = dialogues.filter((d) => d.beatId === info.beat.id && d.local >= 0 && d.local <= d.duration + 0.001);
  if (activeLines.some((d) => d.acting)) {
    for (let i = 0; i < actors.length; i++) {
      const actor = actors[i];
      if (actor.poseDelta != null || !["idle", "speaking"].includes(actor.clip)) continue;
      const own = activeLines.find((d) => d.speaker === actor.id);
      const line = own || activeLines.filter((d) => d.speaker !== actor.id).at(-1);
      const cue = actingCue(line?.acting);
      const id = own ? cue?.action : cue?.reaction;
      if (!cue || !id || id === "auto") continue;
      if (id === "deadpan") { actor.clip = "apose"; continue; }
      const pose = actingPose(id, cue.intensity ?? 1, i % 2, line.local, line.duration);
      if (pose) actor.poseDelta = pose;
    }
  }
  // transition window at scene start
  let transition = null;
  if (info.sceneIndex > 0 && info.beatIndex === 0) {
    const tr = info.scene.transitionIn;
    if (tr && tr.type && tr.type !== "cut" && info.localT < (tr.duration || 0.6) && info.beatStart === info.sceneStart) {
      transition = { ...tr, progress: clamp(info.localT / (tr.duration || 0.6), 0, 1) };
    }
  }
  return {
    time, info, scene: info.scene, beat: info.beat, actors, props, camera, dialogues,
    fx: fxAt(info.scene, info), transition, stage: project.stage, total: info.total,
  };
}

export { projectDuration };
