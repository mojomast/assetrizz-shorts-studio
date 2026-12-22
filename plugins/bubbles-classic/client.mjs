const STYLES = [
  ["speech", "Speech"],
  ["thought", "Thought"],
  ["shout", "Shout"],
  ["whisper", "Whisper"],
  ["narration", "Narration"],
  ["caption", "Comic caption"],
  ["jrpg", "JRPG box"],
  ["offscreen", "Off-screen"],
];

export default function registerPlugin(api) {
  for (const [id, label] of STYLES) {
    api.registerBubbleStyle({
      id,
      label,
      promptSnippet: label + " bubble",
      draw() {},
    });
  }
}
