export const framings = ['wide', 'two-shot', 'left', 'right', 'speaker', 'listener', 'close-up'];
export const motions = ['static', 'push', 'pull', 'pan-left', 'pan-right', 'rise', 'pulse', 'track'];
export const easings = ['smooth', 'linear', 'hold'];
export const maxKeys = 32;

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

// Presets and hand-authored paths use the same sampler, including on conversion in the editor.
export function cameraKeys(line) {
  const { keyframes, framing = 'wide', motion = 'static' } = line.camera;
  if (keyframes) return keyframes;
  const speaker = line.speaker ? 1 : -1;
  const side = { left: -1, right: 1, speaker, listener: -speaker, 'close-up': speaker }[framing] || 0;
  const zoom = side ? (framing === 'close-up' ? 2.65 : 2) : framing === 'wide' ? 1 : 1.36;
  const x = 640 + side * 210, y = side ? 310 : framing === 'wide' ? 360 : 325;
  const start = { at: 0, x, y, zoom };
  const end = { ...start, at: 1 };
  switch (motion) {
    case 'push': return [start, { ...end, zoom: zoom * 1.24 }];
    case 'pull': return [{ ...start, zoom: zoom * 1.24 }, end];
    case 'pan-left': case 'pan-right': {
      const delta = motion === 'pan-left' ? -80 : 80;
      const z = Math.max(1.2, zoom);
      return [{ ...start, x: x - delta, zoom: z }, { ...end, x: x + delta, zoom: z }];
    }
    case 'rise': {
      const z = Math.max(1.2, zoom);
      return [{ ...start, y: y + 42, zoom: z }, { ...end, y: y - 42, zoom: z }];
    }
    case 'pulse': return [start, { ...start, at: .5, zoom: zoom * 1.18 }, end];
    case 'track': {
      const z = Math.max(1.15, zoom);
      const travel = side >= 0 ? 96 : -96;
      return [
        { ...start, x: x - travel, zoom: z },
        { ...start, at: .5, x, y: y - 8, zoom: z },
        { ...end, x: x + travel, zoom: z },
      ];
    }
    default: return [start, end];
  }
}

export function cameraAt(line, progress) {
  const keys = cameraKeys(line);
  const p = clamp(progress, 0, 1);
  const next = keys.findIndex(k => k.at > p);
  const a = keys[next < 0 ? keys.length - 1 : Math.max(0, next - 1)];
  const b = next > 0 ? keys[next] : a;
  const t = a === b ? 0 : (p - a.at) / (b.at - a.at);
  const { easing } = line.camera;
  const u = easing === 'hold' ? 0 : easing === 'linear' ? t : t * t * (3 - 2 * t);
  const mix = field => a[field] + (b[field] - a[field]) * u;
  const zoom = mix('zoom');
  // Keep the entire viewport inside the artwork, even while zooming out.
  const x = clamp(mix('x'), 640 / zoom, 1280 - 640 / zoom);
  const y = clamp(mix('y'), 360 / zoom, 720 - 360 / zoom);
  return { x, y, zoom };
}

export function applyCamera(ctx, line, progress) {
  if (!line?.camera) return false;
  const { x, y, zoom } = cameraAt(line, progress);
  ctx.translate(640, 360);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  return true;
}
