export default function registerPlugin(api) {
  for (const id of ["letterbox", "vignette", "tint", "spotlight", "speed_lines", "flash", "grain"]) {
    api.registerScreenFX({ id, phase: "overlay", render() {} });
  }
}
