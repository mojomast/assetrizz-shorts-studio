// Automated camera head-clearance bounds. Close-ups may still be requested,
// but default coverage keeps actor heads inside the frame with headroom.

export const SAFE_AUTO_ZOOM = 2.2;
export const HEAD_CROP_ZOOM = 2.35;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function clampAutomatedZoom(zoom, { preserved = false } = {}) {
  if (!Number.isFinite(zoom)) return zoom;
  if (preserved) return clamp(zoom, 0.5, 5);
  return clamp(zoom, 0.5, SAFE_AUTO_ZOOM);
}

export function clampCameraKeyframes(camera, options = {}) {
  if (!camera || !Array.isArray(camera.keyframes)) return camera;
  return {
    ...camera,
    keyframes: camera.keyframes.map(kf => ({
      ...kf,
      zoom: Number.isFinite(kf.zoom) ? clampAutomatedZoom(kf.zoom, options) : kf.zoom,
    })),
  };
}

export function clampEpisodeCamera(episode, options = {}) {
  if (!episode || !Array.isArray(episode.lines)) return episode;
  for (const line of episode.lines) {
    if (!line || typeof line !== 'object') continue;
    if (Number.isFinite(line.zoom)) line.zoom = clampAutomatedZoom(line.zoom, options);
    if (line.camera) line.camera = clampCameraKeyframes(line.camera, options);
  }
  return episode;
}

export function reframeSpeakerLine(line, actorId) {
  if (!line) return line;
  line.shot = 'auto';
  if (actorId) line.focus = [actorId];
  line.zoom = clampAutomatedZoom(Math.min(Number.isFinite(line.zoom) ? line.zoom : 1.85, 1.9));
  if (line.camera) line.camera = clampCameraKeyframes(line.camera);
  return line;
}

export function snapPropToSurface(prop, floorY = 600) {
  if (!prop) return prop;
  prop.y = floorY;
  if (Array.isArray(prop.path)) {
    for (const key of prop.path) key.y = floorY;
  }
  return prop;
}
