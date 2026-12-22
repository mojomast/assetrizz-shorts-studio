import { projectDuration } from "./evaluate.mjs";

const PPS = 72;

function beatStarts(project) {
  const out = [];
  let t = 0;
  for (const scene of project.scenes || []) {
    for (const beat of scene.beats || []) {
      out.push({ scene, beat, start: t, end: t + beat.duration });
      t += beat.duration;
    }
  }
  return out;
}

function clipLabel(action, project) {
  if (action.type === "dialogue") return (action.text || "Dialogue").replace(/\s+/g, " ").slice(0, 28);
  if (action.type === "motion") {
    const actor = (project.scenes || []).flatMap((s) => s.actors || []).find((a) => a.id === action.target);
    const cast = actor ? project.cast?.[actor.cast] : null;
    return (cast?.label || action.target || "Motion") + " · " + (action.clip || "move");
  }
  if (action.type === "camera") return "Camera · " + (action.move || action.shot || "shot");
  if (action.type === "fx") return "FX · " + (action.fx || "fx");
  if (action.type === "expression") return "Expr · " + (action.viseme || "");
  return action.type || "clip";
}

function trackFor(action) {
  if (action.type === "camera") return "camera";
  if (action.type === "dialogue") return "dialogue";
  if (action.type === "fx") return "fx";
  return "motion";
}

export function renderTimeline(studio) {
  const { $, state } = studio;
  const box = $("timeline");
  if (!box || !state.project) return;
  const total = Math.max(0.5, projectDuration(state.project));
  // Fit the timeline to the available pane width at load/resize; only very long
  // projects fall back to an intentional horizontal scroll inside this box.
  const LABEL_W = 140;
  const boxWidth = box.clientWidth || 960;
  const pps = Math.max(10, Math.min(PPS, (boxWidth - LABEL_W - 28) / total));
  const width = Math.max(boxWidth, Math.ceil(total * pps + LABEL_W + 28));
  state.timelineMetrics = { pps, labelW: LABEL_W };
  box.innerHTML = "";
  box.classList.add("tlRoot");

  const tools = document.createElement("div");
  tools.className = "tlTools";
  const addBtn = (label, fn) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    tools.appendChild(b);
  };
  addBtn("+ Motion/Walk", () => studio.addClip?.("motion"));
  addBtn("+ Dialogue", () => studio.addClip?.("dialogue"));
  addBtn("+ Camera Move", () => studio.addClip?.("camera"));
  addBtn("+ Transition", () => studio.addClip?.("transition"));
  addBtn("+ Screen FX", () => studio.addClip?.("fx"));
  addBtn("Duplicate clip", () => studio.duplicateSelectedClip?.());
  addBtn("Delete clip", () => studio.deleteSelectedClip?.());
  box.appendChild(tools);

  const ruler = document.createElement("div");
  ruler.className = "tlRuler";
  ruler.style.width = width + "px";
  const tickStep = pps >= 24 ? 0.5 : 1;
  const labelStep = pps >= 40 ? 1 : pps >= 20 ? 2 : pps >= 10 ? 5 : 10;
  for (let t = 0; t <= total + 0.001; t += tickStep) {
    const tick = document.createElement("span");
    tick.className = "tlTick";
    tick.style.left = LABEL_W + t * pps + "px";
    const seconds = Math.round(t);
    tick.textContent = Math.abs(t - seconds) < 1e-6 && seconds % labelStep === 0 ? seconds + "s" : "";
    ruler.appendChild(tick);
  }
  const playhead = document.createElement("div");
  playhead.className = "tlPlayhead";
  playhead.id = "tlPlayhead";
  playhead.style.left = LABEL_W + state.time * pps + "px";
  ruler.appendChild(playhead);
  const scrubTo = (clientX) => {
    const rect = ruler.getBoundingClientRect();
    const t = Math.max(0, Math.min(total, (clientX - rect.left - LABEL_W) / pps));
    state.time = t;
    studio.draw();
    playhead.style.left = LABEL_W + t * pps + "px";
    $("timeLabel").textContent = t.toFixed(2) + "s / " + total.toFixed(2) + "s";
  };
  ruler.onpointerdown = (e) => {
    ruler.setPointerCapture(e.pointerId);
    scrubTo(e.clientX);
    const move = (ev) => scrubTo(ev.clientX);
    const up = () => {
      ruler.removeEventListener("pointermove", move);
      ruler.removeEventListener("pointerup", up);
    };
    ruler.addEventListener("pointermove", move);
    ruler.addEventListener("pointerup", up);
  };
  box.appendChild(ruler);

  const beatsRow = document.createElement("div");
  beatsRow.className = "tlTrack tlBeats";
  beatsRow.style.width = width + "px";
  const beatLab = document.createElement("div");
  beatLab.className = "tlLabel";
  beatLab.textContent = "Beats";
  beatsRow.appendChild(beatLab);
  for (const info of beatStarts(state.project)) {
    const el = document.createElement("div");
    el.className = "tlBeat" + (state.selectedBeat === info.beat.id ? " active" : "");
    el.dataset.beatId = info.beat.id;
    el.style.left = LABEL_W + info.start * pps + "px";
    el.style.width = Math.max(24, info.beat.duration * pps) + "px";
    el.textContent = info.beat.name || info.beat.id;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "Beat " + (info.beat.name || info.beat.id) + ", " + info.beat.duration.toFixed(1) + " seconds");
    el.onclick = (e) => {
      if (e.target.classList.contains("tlTrim")) return;
      state.selectedBeat = info.beat.id;
      state.selectedScene = info.scene.id;
      state.selectedAction = null;
      state.selectedActor = null;
      state.time = info.start;
      studio.refresh();
    };
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
    };
    const trim = document.createElement("span");
    trim.className = "tlTrim right";
    trim.onpointerdown = (e) => {
      e.stopPropagation();
      const startX = e.clientX;
      const orig = info.beat.duration;
      const move = (ev) => {
        info.beat.duration = Math.max(0.2, orig + (ev.clientX - startX) / pps);
        el.style.width = info.beat.duration * pps + "px";
        studio.draw();
      };
      const up = async () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        const duration = info.beat.duration;
        info.beat.duration = orig;
        await studio.applyLocal([{ op: "update_beat", id: info.beat.id, duration, durationLocked: true }]);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    el.appendChild(trim);
    beatsRow.appendChild(el);
  }
  box.appendChild(beatsRow);

  const tracks = [
    ["camera", "Camera & Transitions"],
    ["motion", "Characters / Motion"],
    ["dialogue", "Dialogue / Bubbles"],
    ["fx", "Props / FX"],
  ];
  const starts = beatStarts(state.project);
  for (const [id, label] of tracks) {
    const row = document.createElement("div");
    row.className = "tlTrack tl-" + id;
    row.style.width = width + "px";
    const lab = document.createElement("div");
    lab.className = "tlLabel";
    lab.textContent = label;
    row.appendChild(lab);
    if (id === "camera") {
      for (const scene of state.project.scenes) {
        if (!scene.transitionIn || scene.transitionIn.type === "cut") continue;
        const first = starts.find((s) => s.scene.id === scene.id);
        if (!first) continue;
        const chip = document.createElement("div");
        chip.className = "tlClip camera";
        chip.style.left = LABEL_W + first.start * pps + "px";
        chip.style.width = Math.max(24, (scene.transitionIn.duration || 0.6) * pps) + "px";
        chip.textContent = "⇢ " + scene.transitionIn.type;
        chip.tabIndex = 0;
        chip.setAttribute("role", "button");
        chip.setAttribute("aria-label", "Transition " + scene.transitionIn.type + " on " + (scene.name || scene.id));
        chip.onclick = () => {
          state.selectedBeat = first.beat.id;
          state.selectedScene = scene.id;
          state.selectedAction = null;
          state.inspectorFocus = "transition";
          studio.showTab("inspect");
          studio.refresh();
          studio.revealInspector?.();
        };
        chip.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chip.click(); }
        };
        row.appendChild(chip);
      }
    }
    for (const info of starts) {
      for (const action of info.beat.actions || []) {
        if (trackFor(action) !== id) continue;
        const clip = document.createElement("div");
        clip.className = "tlClip " + id + (state.selectedAction === action.id ? " active" : "");
        clip.dataset.actionId = action.id;
        const start = action.start || 0;
        const dur = action.duration || Math.max(0.3, info.beat.duration - start);
        clip.style.left = LABEL_W + (info.start + start) * pps + "px";
        clip.style.width = Math.max(24, dur * pps) + "px";
        const label = clipLabel(action, state.project);
        clip.textContent = label;
        clip.title = label;
        clip.tabIndex = 0;
        clip.setAttribute("role", "button");
        clip.setAttribute("aria-label", "Clip " + label + ", starts " + start.toFixed(2) + " seconds, lasts " + dur.toFixed(2) + " seconds");
        clip.onkeydown = (e) => {
          if (e.target !== clip) return;
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); studio.selectClip?.(action, info); }
        };
        clip.onclick = (e) => {
          if (e.target.classList.contains("tlTrim")) return;
          studio.selectClip?.(action, info);
        };
        const bindTrim = (edge) => {
          const handle = document.createElement("span");
          handle.className = "tlTrim " + edge;
          handle.onpointerdown = (e) => {
            e.stopPropagation();
            const startX = e.clientX;
            const origStart = action.start || 0;
            const origDur = action.duration || dur;
            const move = (ev) => {
              const dx = (ev.clientX - startX) / pps;
              if (edge === "left") {
                action.start = Math.max(0, origStart + dx);
                action.duration = Math.max(0.1, origDur - dx);
              } else action.duration = Math.max(0.1, origDur + dx);
              clip.style.left = LABEL_W + (info.start + (action.start || 0)) * pps + "px";
              clip.style.width = Math.max(24, (action.duration || 0.3) * pps) + "px";
              studio.draw();
            };
            const up = async () => {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", up);
              const next = { start: action.start || 0, duration: action.duration || origDur };
              action.start = origStart;
              action.duration = origDur;
              await studio.applyLocal([{ op: "update_action", id: action.id, start: next.start, duration: next.duration }]);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
          };
          clip.appendChild(handle);
        };
        bindTrim("left");
        bindTrim("right");
        clip.onpointerdown = (e) => {
          if (e.target.classList.contains("tlTrim")) return;
          const startX = e.clientX;
          const origStart = action.start || 0;
          let moved = false;
          const move = (ev) => {
            const dx = (ev.clientX - startX) / pps;
            if (Math.abs(dx) > 0.02) moved = true;
            action.start = Math.max(0, origStart + dx);
            clip.style.left = LABEL_W + (info.start + action.start) * pps + "px";
            studio.draw();
          };
          const up = async () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            if (!moved) return;
            const nextStart = action.start || 0;
            action.start = origStart;
            await studio.applyLocal([{ op: "update_action", id: action.id, start: nextStart }]);
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        };
        row.appendChild(clip);
      }
    }
    box.appendChild(row);
  }
}

export { PPS, beatStarts };
