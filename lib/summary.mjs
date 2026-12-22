import { projectDuration } from "./schema.mjs";
import { formatStageSnapshot, stageSnapshot } from "./stage-context.mjs";

export function projectSummary(project, ctx = {}) {
  if (!project) return "(no project loaded)";
  const lines = [];
  lines.push("Title: " + (project.title || "Untitled") + "  id=" + project.id);
  lines.push("Stage: " + project.stage.aspect + " " + project.stage.width + "x" + project.stage.height + " @" + project.stage.fps + "fps  duration=" + projectDuration(project).toFixed(2) + "s");
  lines.push("Coordinates: stage pixels, origin top-left, +x right, +y down. Ground line is near y=" + Math.round(project.stage.height * 0.9) + ".");
  lines.push("Cast:");
  for (const [id, c] of Object.entries(project.cast || {})) {
    lines.push("  - " + id + " (" + (c.kind || "rig") + ") " + (c.label || c.base || c.slug || ""));
  }
  lines.push("Scenes:");
  for (const scene of project.scenes || []) {
    lines.push("  [" + scene.id + "] " + scene.name + "  actors=" + (scene.actors || []).map((a) => a.id + "@" + Math.round(a.x) + "," + Math.round(a.y)).join(", "));
    for (const beat of scene.beats || []) {
      const bits = (beat.actions || []).map((a) => {
        if (a.type === "dialogue") return a.id + " " + (a.speaker || "?") + ': "' + String(a.text || "").slice(0, 48) + '"';
        if (a.type === "camera") return a.id + " camera " + (a.move || "static");
        if (a.type === "motion") return a.id + " " + (a.clip || "motion") + " " + (a.target || "");
        if (a.type === "fx") return a.id + " fx " + (a.fx || "");
        return a.id + " " + (a.type || "action");
      });
      lines.push("    beat " + beat.id + " (" + Number(beat.duration).toFixed(2) + "s): " + (bits.join("; ") || "(empty)"));
    }
  }
  if (ctx.selectedIds?.length) lines.push("Selection: " + ctx.selectedIds.join(", "));
  if (ctx.selectedActor) lines.push("Selected object: " + ctx.selectedActor);
  if (ctx.playheadBeat) lines.push("Playhead beat: " + ctx.playheadBeat);
  if (typeof ctx.playheadTime === "number") lines.push("Playhead time: " + ctx.playheadTime.toFixed(2) + "s");
  lines.push("");
  lines.push("Live stage snapshot (JSON):");
  lines.push(formatStageSnapshot(ctx.snapshot || stageSnapshot(project, ctx)));
  return lines.join("\n");
}
