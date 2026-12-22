// Drop this folder into plugins/, add "example-neon" to plugins.enabled.json, restart.
// No core files need to change.
export default function registerPlugin(api) {
  api.registerBubbleStyle({
    id: "neon",
    label: "Neon",
    promptSnippet: "Hot-pink neon speech bubble for nightlife or cyber scenes.",
    draw() {},
  });
  api.registerTransition({
    id: "sparkle_flash",
    label: "Sparkle flash",
    durationDefault: 0.35,
    render() {},
  });
  api.registerAgentAction({
    name: "neon_line",
    description: "Add a dialogue line using the neon bubble style.",
    schema: { beat: "string", speaker: "string", text: "string" },
    examples: [{ op: "neon_line", beat: "b1", speaker: "a_mara", text: "Glow up." }],
    promptSnippet: "Shortcut for add_dialogue with bubble=neon.",
  });
}
