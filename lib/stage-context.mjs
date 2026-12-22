// Compact, structured snapshot of the live stage for the AI Director.
import { findActor, findBeat, projectDuration } from "./schema.mjs";

function round(n) {
  return Math.round(Number(n) || 0);
}

function compactAction(a) {
  const out = { id: a.id, type: a.type };
  if (a.speaker) out.speaker = a.speaker;
  if (a.target) out.target = a.target;
  if (a.clip) out.clip = a.clip;
  if (a.move) out.move = a.move;
  if (a.fx) out.fx = a.fx;
  if (a.bubble) out.bubble = a.bubble;
  if (a.text) out.text = String(a.text).slice(0, 80);
  if (a.to) out.to = a.to;
  if (a.viseme) out.viseme = a.viseme;
  return out;
}

function locateBeat(project, beatId) {
  if (beatId) {
    const hit = findBeat(project, beatId);
    if (hit) return hit;
  }
  const scene = project.scenes?.[0];
  return scene ? { scene, beat: scene.beats?.[0] } : { scene: null, beat: null };
}

export function stageSnapshot(project, ctx = {}) {
  if (!project) {
    return { empty: true, note: "No project loaded." };
  }
  const selectedIds = (ctx.selectedIds || []).filter(Boolean);
  const selectedActorId = ctx.selectedActor || selectedIds.find((id) => findActor(project, id));
  const playheadBeat = ctx.playheadBeat || ctx.selectedBeat || null;
  const located = locateBeat(project, playheadBeat);
  const scene = (ctx.sceneId && project.scenes.find((s) => s.id === ctx.sceneId)) || located.scene || project.scenes[0];
  const beat = (located.beat && scene?.beats?.some((b) => b.id === located.beat.id) ? located.beat : scene?.beats?.[0]) || null;

  const placed = [];
  for (const actor of scene?.actors || []) {
    const cast = project.cast?.[actor.cast] || {};
    const motion = (beat?.actions || []).find((a) => a.type === "motion" && a.target === actor.id);
    const expr = (beat?.actions || []).find((a) => a.type === "expression" && a.target === actor.id);
    placed.push({
      actorId: actor.id,
      castId: actor.cast,
      name: cast.label || actor.cast || actor.id,
      base: cast.base || cast.slug || "",
      x: round(actor.x),
      y: round(actor.y),
      scale: Number((actor.scale ?? 0.42).toFixed(3)),
      z: actor.z ?? 10,
      facing: actor.flip ? "L" : "R",
      animation: motion?.clip || "idle",
      expression: expr?.viseme || "neutral",
      accessories: cast.accessories || {},
      clothing: cast.clothing || {},
    });
  }

  const props = (scene?.props || []).map((p) => ({
    id: p.id,
    slug: p.slug || p.ref?.slug || "",
    x: round(p.x),
    y: round(p.y),
    scale: Number((p.scale ?? 1).toFixed(3)),
    z: p.z ?? 5,
  }));

  let selected = null;
  if (selectedActorId) {
    const hit = findActor(project, selectedActorId);
    if (hit) {
      const cast = project.cast?.[hit.actor.cast] || {};
      selected = {
        kind: hit.prop ? "prop" : "actor",
        id: hit.actor.id,
        name: hit.prop ? (hit.actor.slug || hit.actor.id) : (cast.label || hit.actor.id),
        x: round(hit.actor.x),
        y: round(hit.actor.y),
        scale: hit.actor.scale,
        facing: hit.actor.flip ? "L" : "R",
      };
    }
  } else if (playheadBeat) {
    selected = { kind: "beat", id: playheadBeat };
  }

  return {
    project: {
      id: project.id,
      title: project.title,
      aspect: project.stage?.aspect,
      width: project.stage?.width,
      height: project.stage?.height,
      duration: Number(projectDuration(project).toFixed(2)),
      background: project.stage?.background,
    },
    scenes: (project.scenes || []).map((s) => ({ id: s.id, name: s.name, beats: (s.beats || []).length })),
    activeScene: scene ? {
      id: scene.id,
      name: scene.name,
      background: scene.background?.layers?.length
        ? { layers: scene.background.layers.map((l) => l.ref?.slug || l.slug).filter(Boolean) }
        : { color: project.stage?.background },
    } : null,
    activeBeat: beat ? {
      id: beat.id,
      name: beat.name || beat.id,
      duration: beat.duration,
      actions: (beat.actions || []).map(compactAction),
    } : null,
    cast: placed,
    props,
    selected,
    playheadTime: typeof ctx.playheadTime === "number" ? Number(ctx.playheadTime.toFixed(2)) : 0,
    availableActions: ctx.availableActions || [
      "add_cast", "place_actor", "move_actor", "actor_motion", "add_dialogue",
      "camera_shot", "camera_move", "add_fx", "add_scene", "add_beat", "set_stage",
    ],
  };
}

export function formatStageSnapshot(snapshot) {
  return JSON.stringify(snapshot, null, 2);
}
