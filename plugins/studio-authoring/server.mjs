const ACTIONS = [
  ["duplicate_scene", "Duplicate a scene, including cast placement, props, and beats.", { id: "scene id" }],
  ["duplicate_beat", "Duplicate a beat inside its scene.", { id: "beat id" }],
  ["update_actor", "Patch an actor or prop pose: x, y, scale, z, flip.", { id: "actor id", x: "number", y: "number", scale: "number" }],
  ["scale_actor", "Change an actor or prop scale.", { id: "actor id", scale: "number" }],
  ["set_actor_z", "Change draw order for an actor or prop.", { id: "actor id", z: "number" }],
  ["remove_actor", "Remove a placed actor or prop from its scene.", { id: "actor id" }],
  ["equip_clothing", "Equip a clothing pack on a cast member.", { cast: "cast id", slot: "top|bottom|shoes|outfit", clothing: "clothing id" }],
  ["set_background", "Set stage color, gradient, or a 2D backdrop slug on a scene.", { scene: "scene id", color: "string", slug: "string" }],
  ["update_action", "Retime, trim, or patch a timeline clip.", { id: "action id", start: "number", duration: "number" }],
  ["remove_action", "Delete a timeline clip.", { id: "action id" }],
  ["duplicate_action", "Duplicate a timeline clip.", { id: "action id" }],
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
  api.on("onPromptBuild", (sections, extra) => {
    sections.push([
      "## Live stage awareness",
      "The current project summary already includes a JSON snapshot of the active scene, beat, placed cast (ids, names, positions, facing, animation), props, and the selected object.",
      "Use those ids. If the user says \"the robot\" or \"the character I selected\", resolve against the snapshot.",
      "Prefer surgical <stage_action> edits for moves, dialogue, camera, and FX. Use <stage_script mode=\"replace\"> only when asked to write a whole short from scratch.",
      "When writing a new short around characters already on stage, keep their cast ids and actor ids.",
    ].join("\n"));
    if (extra?.snapshot) {
      sections.push("## Director turn snapshot\n" + JSON.stringify(extra.snapshot));
    }
  });
}
