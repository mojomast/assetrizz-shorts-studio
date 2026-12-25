// Adaptive concurrency. A rate limit halves the working limit and pauses new
// calls briefly; steady success raises it one step at a time. The level that
// last worked is remembered: getting back to it is quick, going past it is a
// slow probe that costs one step, not half, when the provider says no again.
export function createLimiter({ limit = 1, max = limit, now = Date.now } = {}) {
  let ceiling = Math.max(1, max);
  let current = Math.max(1, Math.min(limit, ceiling));
  let successes = 0;
  let cooldownUntil = 0;
  let lastCut = 0;
  let known = null;
  return {
    get limit() { return current; },
    get max() { return ceiling; },
    get cooldownMs() { return Math.max(0, cooldownUntil - now()); },
    set(n) {
      ceiling = Math.max(1, n);
      current = ceiling;
      successes = 0;
      known = null;
    },
    success() {
      if (current >= ceiling || cooldownUntil > now()) return;
      successes += 1;
      const probing = known !== null && current >= known;
      if (successes < (probing ? current * 6 : current)) return;
      current += 1;
      successes = 0;
      if (probing && current > known + 1) known = current - 1;
    },
    /** One burst of 429s counts once, however many calls were in the air. */
    throttled({ retryAfterMs, baseMs = 500 } = {}) {
      const at = now();
      const wait = Number.isFinite(retryAfterMs) ? Math.max(0, Math.min(60000, retryAfterMs)) : baseMs;
      cooldownUntil = Math.max(cooldownUntil, at + wait);
      if (at - lastCut < baseMs && lastCut) return wait;
      lastCut = at;
      successes = 0;
      current = Math.max(1, known !== null && current === known + 1 ? known : Math.floor(current / 2));
      known = current;
      return wait;
    },
  };
}

export function retryDelay(attempt, { baseMs, capMs, random = Math.random }) {
  const full = Math.min(capMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.round(full * (0.6 + random() * 0.4));
}
