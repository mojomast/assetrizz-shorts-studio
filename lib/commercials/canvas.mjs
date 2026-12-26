// Isomorphic offscreen canvas for commercial drawing.
// Browsers use a DOM canvas; Node registers @napi-rs/canvas from produce/test scripts.
export function createCanvas(width, height) {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  const factory = globalThis.__rizztvCreateCanvas;
  if (typeof factory === "function") return factory(width, height);
  throw new Error("Canvas factory is not available");
}

export function setCanvasFactory(factory) {
  globalThis.__rizztvCreateCanvas = factory;
}
