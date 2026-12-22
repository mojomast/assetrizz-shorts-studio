export default function registerPlugin(api) {
  api.registerAgentAction({
    name: "neon_line",
    description: "Add a dialogue line using the neon bubble style.",
    schema: { beat: "string", speaker: "string", text: "string" },
    examples: [{ op: "neon_line", beat: "b1", speaker: "a_mara", text: "Glow up." }],
    async apply(project, args, helpers) {
      const r = helpers.applyOp(project, {
        op: "add_dialogue",
        beat: args.beat,
        speaker: args.speaker,
        text: args.text,
        bubble: "neon",
        fx: ["typewriter"],
      });
      return r.project;
    },
  });
}
