import { framings, motions, easings, maxKeys } from '../public/core/tv-camera.mjs';

function check(valid, message) {
  if (!valid) throw new Error(`Invalid camera: ${message}`);
}

function fields(value, allowed) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => allowed.includes(key)), `expected fields ${allowed.join(', ')}`);
}

const within = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

export function normalizeCamera(value) {
  if (value === undefined) return undefined;
  if (value?.keyframes !== undefined) {
    fields(value, ['easing', 'keyframes']);
    const { easing = 'smooth', keyframes } = value;
    check(easings.includes(easing), 'unknown easing');
    check(Array.isArray(keyframes) && within(keyframes.length, 1, maxKeys), `expected 1–${maxKeys} keys`);
    let previous = -1;
    return { easing, keyframes: Array.from(keyframes, key => {
      fields(key, ['at', 'x', 'y', 'zoom']);
      const { at, x, y, zoom } = key;
      check(within(at, 0, 1) && at > previous, 'key times must increase within 0–1');
      check(within(x, 0, 1280) && within(y, 0, 720) && within(zoom, 1, 4), 'expected stage coordinates and zoom 1–4');
      previous = at;
      return { at, x, y, zoom };
    }) };
  }
  fields(value, ['framing', 'motion', 'easing']);
  const { framing = 'wide', motion = 'static', easing = 'smooth' } = value;
  check(framings.includes(framing) && motions.includes(motion) && easings.includes(easing), 'unknown preset or easing');
  return { framing, motion, easing };
}
