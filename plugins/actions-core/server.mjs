const ACTIONS = [
  ["new_project", "Create a blank project.", { title: "string", aspect: "16:9|9:16|1:1|4:5" }],
  ["set_stage", "Change aspect, fps, background, or letterbox.", { aspect: "string", fps: "number", letterbox: "boolean" }],
  ["set_title", "Rename the short.", { title: "string" }],
  ["add_cast", "Add a rig or sprite to the cast.", { id: "string", kind: "rig|sprite", base: "character id", slug: "sprite slug", label: "string" }],
  ["update_cast", "Patch a cast member, including kitbash parts, accessories, clothing.", { id: "string" }],
  ["remove_cast", "Remove a cast member.", { id: "string" }],
  ["random_cast", "Add a cast member from a known character id.", { base: "string", label: "string" }],
  ["add_scene", "Append or insert a scene.", { name: "string", background: "object" }],
  ["update_scene", "Update scene name or background layers.", { id: "string" }],
  ["remove_scene", "Delete a scene.", { id: "string" }],
  ["reorder_scenes", "Reorder scenes by id list.", { order: "string[]" }],
  ["set_transition", "Set a scene's incoming transition.", { scene: "string", transition: "string", duration: "number" }],
  ["add_beat", "Add a beat to a scene.", { scene: "string", duration: "number" }],
  ["update_beat", "Change beat duration.", { id: "string", duration: "number" }],
  ["remove_beat", "Delete a beat.", { id: "string" }],
  ["reorder_beats", "Reorder beats in a scene.", { scene: "string", order: "string[]" }],
  ["split_beat", "Split a beat at a local time.", { id: "string", at: "number" }],
  ["place_actor", "Place a cast member on a scene.", { scene: "string", cast: "string", x: "number", y: "number", scale: "number" }],
  ["move_actor", "Move an actor, optionally as a tween inside a beat.", { target: "string", beat: "string", to: "[x,y]" }],
  ["actor_motion", "Play a clip or procedural motion on an actor.", { beat: "string", target: "string", clip: "string" }],
  ["set_expression", "Override viseme/expression for a window.", { beat: "string", target: "string", viseme: "string" }],
  ["flip_actor", "Flip an actor horizontally.", { target: "string" }],
  ["attach_prop", "Equip an accessory on a cast member.", { cast: "string", slot: "string", accessory: "string" }],
  ["add_sprite", "Place a static sprite prop.", { scene: "string", slug: "string", x: "number", y: "number" }],
  ["add_dialogue", "Add a dialogue line to a beat.", { beat: "string", speaker: "actor id", text: "string", bubble: "string" }],
  ["set_dialogue", "Edit an existing dialogue line.", { id: "string", text: "string" }],
  ["remove_dialogue", "Remove a dialogue line.", { id: "string" }],
  ["camera_shot", "Frame wide/medium/close on an actor.", { beat: "string", shot: "string", target: "string" }],
  ["camera_move", "Pan, zoom, dolly, push-in, or Dutch tilt.", { beat: "string", move: "string", to: "object" }],
  ["camera_follow", "Follow an actor with damped camera.", { beat: "string", target: "string" }],
  ["camera_shake", "Impact shake.", { beat: "string", trauma: "number" }],
  ["letterbox", "Toggle letterbox bars.", { on: "boolean" }],
  ["add_fx", "Add a screen FX to a beat.", { beat: "string", fx: "string" }],
  ["remove_fx", "Remove an FX action.", { id: "string" }],
  ["add_audio", "Add an audio cue.", { ref: "object", start: "number" }],
  ["set_voice", "Assign a voice id to a cast member.", { cast: "string", voice: "string" }],
  ["duplicate_scene", "Duplicate a scene with fresh ids.", { id: "string" }],
  ["duplicate_beat", "Duplicate a beat.", { id: "string" }],
  ["update_actor", "Patch actor pose, scale, z, or facing.", { id: "string", x: "number", y: "number", scale: "number", flip: "boolean" }],
  ["remove_actor", "Remove a placed actor or prop.", { id: "string" }],
  ["equip_clothing", "Equip clothing on a cast member.", { cast: "string", slot: "string", clothing: "string" }],
  ["set_background", "Set scene backdrop color or sprite.", { scene: "string", color: "string", slug: "string" }],
  ["update_action", "Retime, trim, or patch a timeline action.", { id: "string", start: "number", duration: "number" }],
  ["remove_action", "Delete a timeline action.", { id: "string" }],
  ["duplicate_action", "Duplicate a timeline action.", { id: "string" }],
];

export default function registerPlugin(api) {
  for (const [name, description, schema] of ACTIONS) {
    api.registerAgentAction({
      name,
      description,
      schema,
      examples: [{ op: name }],
    });
  }
  api.registerAgentAction({
    name: "search_assets",
    description: "Read-only asset search. Prefer a <stage_query> block so the server can return results.",
    schema: { q: "string", category: "string" },
  });
  api.registerAgentAction({
    name: "search_characters",
    description: "Read-only character search.",
    schema: { q: "string", group: "string" },
  });
  api.registerAgentAction({
    name: "get_project_summary",
    description: "Return the compact project summary.",
    schema: {},
  });
}
