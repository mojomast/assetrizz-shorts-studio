export const EASINGS = [
  "linear", "easeIn", "easeOut", "easeInOut",
  "easeInQuad", "easeOutQuad", "easeInOutQuad",
  "easeInCubic", "easeOutCubic", "easeInOutCubic",
  "easeInSine", "easeOutSine", "easeInOutSine",
  "backOut", "bounceOut", "elasticOut", "spring",
];

export function ease(name, t) {
  const x = Math.max(0, Math.min(1, t));
  switch (name) {
    case "easeIn":
    case "easeInQuad": return x * x;
    case "easeOut":
    case "easeOutQuad": return 1 - (1 - x) * (1 - x);
    case "easeInOut":
    case "easeInOutQuad": return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case "easeInCubic": return x * x * x;
    case "easeOutCubic": return 1 - Math.pow(1 - x, 3);
    case "easeInOutCubic": return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case "easeInSine": return 1 - Math.cos((x * Math.PI) / 2);
    case "easeOutSine": return Math.sin((x * Math.PI) / 2);
    case "easeInOutSine": return -(Math.cos(Math.PI * x) - 1) / 2;
    case "backOut": {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case "bounceOut": {
      const n1 = 7.5625, d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
      if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
      return n1 * (x -= 2.625 / d1) * x + 0.984375;
    }
    case "elasticOut": {
      if (x === 0 || x === 1) return x;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    }
    case "spring": {
      return 1 - Math.exp(-6 * x) * Math.cos(8 * x);
    }
    default: return x;
  }
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
