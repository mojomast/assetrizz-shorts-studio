// Starter projects for the "+ New Short" flow. Every template is a valid
// assetrizz-short/1 document after repairProject().
import { ASPECTS, emptyProject, repairProject } from "./schema.mjs";

export const TEMPLATES = [
  {
    id: "blank",
    name: "Blank Stage",
    blurb: "Empty 16:9 scene. Place a cast and start directing.",
    aspect: "16:9",
  },
  {
    id: "dialogue",
    name: "2-Character Dialogue",
    blurb: "Four beats ready for a two-hander conversation.",
    aspect: "16:9",
  },
  {
    id: "monologue",
    name: "Solo Monologue",
    blurb: "Three beats for a single speaker addressing camera.",
    aspect: "16:9",
  },
  {
    id: "action",
    name: "Action Beat",
    blurb: "Walk-in, impact, and a comic reaction beat.",
    aspect: "16:9",
  },
  {
    id: "vertical",
    name: "9:16 Vertical Short",
    blurb: "Portrait stage sized for phone-first shorts.",
    aspect: "9:16",
  },
];

function beat(id, duration, name) {
  return { id, duration, name, actions: [] };
}

function scene(id, name, beats, extra = {}) {
  return {
    id,
    name,
    background: extra.background || { layers: [] },
    actors: [],
    props: [],
    transitionIn: extra.transitionIn || { type: "cut", duration: 0 },
    beats,
  };
}

export function templateById(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function buildTemplate(id, opts = {}) {
  const spec = templateById(id);
  const aspect = opts.aspect && ASPECTS[opts.aspect] ? opts.aspect : spec.aspect;
  const size = ASPECTS[aspect];
  const title = opts.title || spec.name;
  const background = aspect === "9:16" ? "#10141f" : "#121826";

  let scenes;
  if (spec.id === "dialogue") {
    scenes = [scene("s_dialogue", "Conversation", [
      beat("b_setup", 2.4, "Setup"),
      beat("b_line", 3.2, "Line"),
      beat("b_reply", 3.2, "Reply"),
      beat("b_button", 2.4, "Button"),
    ])];
  } else if (spec.id === "monologue") {
    scenes = [scene("s_solo", "Monologue", [
      beat("b_open", 2.6, "Open"),
      beat("b_turn", 3.4, "Turn"),
      beat("b_close", 2.6, "Close"),
    ])];
  } else if (spec.id === "action") {
    scenes = [scene("s_action", "Action", [
      beat("b_enter", 2.8, "Enter"),
      beat("b_hit", 2.2, "Impact"),
      beat("b_react", 2.6, "Reaction"),
    ], { transitionIn: { type: "fade_from_black", duration: 0.5 } })];
  } else if (spec.id === "vertical") {
    scenes = [scene("s_vertical", "Vertical open", [
      beat("b_v1", 2.5, "Hook"),
      beat("b_v2", 3, "Payoff"),
    ])];
  } else {
    scenes = [scene("s_blank", "Scene 1", [beat("b_blank", 2.5, "Beat 1")])];
  }

  const raw = emptyProject({
    id: opts.id || "proj_untitled",
    title,
    stage: { aspect, width: size.width, height: size.height, fps: 30, background, letterbox: false },
    scenes,
  });
  return repairProject(raw).project;
}

export function listTemplates() {
  return TEMPLATES.map((t) => ({ ...t }));
}
