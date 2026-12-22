const TRANS = [
  ["cut", "Hard cut", 0],
  ["crossfade", "Crossfade", 0.6],
  ["fade_from_black", "Fade from black", 0.8],
  ["fade_from_white", "Fade from white", 0.6],
  ["wipe", "Directional wipe", 0.5],
  ["iris", "Iris", 0.7],
  ["whip_pan", "Whip pan", 0.4],
  ["flash", "Flash", 0.25],
  ["comic_panel", "Comic panel split", 0.8],
];

export default function registerPlugin(api) {
  for (const [id, label, durationDefault] of TRANS) {
    api.registerTransition({ id, label, durationDefault, render() {} });
  }
}
