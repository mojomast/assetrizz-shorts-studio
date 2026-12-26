// Browser stand-in for @napi-rs/canvas createCanvas (offscreen layer for Prompt & Sons).
export function createCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
