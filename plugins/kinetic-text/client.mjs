export default function registerPlugin(api) {
  for (const id of ["typewriter", "word_pop", "wave", "shake", "emphasis"]) {
    api.registerTextAnimator({ id, apply(glyphs) { return glyphs; } });
  }
}
