// Execution profiles, concurrency gates, adaptive rate-limit handling and
// production budget enforcement. Sequential concurrency=1 is a first-class mode.

export const PROFILE_NAMES = Object.freeze(['economy', 'balanced', 'fast', 'quality', 'custom']);

export const PROFILES = Object.freeze({
  economy: Object.freeze({
    name: 'economy',
    maxConcurrentInference: 1,
    perProviderConcurrency: 1,
    perModelConcurrency: 1,
    maxConcurrentRender: 1,
    maxQueuedWork: 8,
    maxRetries: 1,
    maxRepairPasses: 1,
    tokenBudget: 40_000,
    costBudget: 0.25,
    deadlineMs: 900_000,
    review: 'minimal',
    reuse: 'strong',
    alternatives: 1,
  }),
  balanced: Object.freeze({
    name: 'balanced',
    maxConcurrentInference: 3,
    perProviderConcurrency: 3,
    perModelConcurrency: 2,
    maxConcurrentRender: 1,
    maxQueuedWork: 24,
    maxRetries: 2,
    maxRepairPasses: 2,
    tokenBudget: 120_000,
    costBudget: 1,
    deadlineMs: 900_000,
    review: 'standard',
    reuse: 'normal',
    alternatives: 1,
  }),
  fast: Object.freeze({
    name: 'fast',
    maxConcurrentInference: 6,
    perProviderConcurrency: 4,
    perModelConcurrency: 3,
    maxConcurrentRender: 2,
    maxQueuedWork: 48,
    maxRetries: 2,
    maxRepairPasses: 1,
    tokenBudget: 180_000,
    costBudget: 2,
    deadlineMs: 600_000,
    review: 'bounded',
    reuse: 'normal',
    alternatives: 1,
  }),
  quality: Object.freeze({
    name: 'quality',
    maxConcurrentInference: 4,
    perProviderConcurrency: 3,
    perModelConcurrency: 2,
    maxConcurrentRender: 1,
    maxQueuedWork: 32,
    maxRetries: 3,
    maxRepairPasses: 3,
    tokenBudget: 240_000,
    costBudget: 3,
    deadlineMs: 1_200_000,
    review: 'thorough',
    reuse: 'normal',
    alternatives: 2,
  }),
  custom: Object.freeze({
    name: 'custom',
    maxConcurrentInference: 2,
    perProviderConcurrency: 2,
    perModelConcurrency: 2,
    maxConcurrentRender: 1,
    maxQueuedWork: 16,
    maxRetries: 2,
    maxRepairPasses: 2,
    tokenBudget: 100_000,
    costBudget: 1,
    deadlineMs: 900_000,
    review: 'standard',
    reuse: 'normal',
    alternatives: 1,
  }),
});

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function resolveProfile(name = 'balanced', overrides = {}) {
  const baseName = PROFILE_NAMES.includes(name) ? name : 'balanced';
  const base = { ...PROFILES[baseName] };
  const merged = { ...base, ...overrides, name: overrides.name || baseName };

  if (overrides.concurrency === 1 || overrides.maxConcurrentInference === 1 || name === 'sequential') {
    merged.maxConcurrentInference = 1;
    merged.perProviderConcurrency = 1;
    merged.perModelConcurrency = 1;
    merged.maxConcurrentRender = Math.min(merged.maxConcurrentRender || 1, 1);
    merged.sequentialFallback = true;
  }

  merged.maxConcurrentInference = clampNumber(merged.maxConcurrentInference, 1, 16, 1);
  merged.perProviderConcurrency = clampNumber(merged.perProviderConcurrency, 1, 16, 1);
  merged.perModelConcurrency = clampNumber(merged.perModelConcurrency, 1, 16, 1);
  merged.maxConcurrentRender = clampNumber(merged.maxConcurrentRender, 1, 4, 1);
  merged.maxQueuedWork = clampNumber(merged.maxQueuedWork, 1, 256, 8);
  merged.maxRetries = clampNumber(merged.maxRetries, 0, 8, 2);
  merged.maxRepairPasses = clampNumber(merged.maxRepairPasses, 0, 8, 2);
  merged.tokenBudget = clampNumber(merged.tokenBudget, 0, 10_000_000, 100_000);
  merged.costBudget = clampNumber(merged.costBudget, 0, 1000, 1);
  merged.deadlineMs = clampNumber(merged.deadlineMs, 100, 3_600_000, 900_000);
  merged.speechSynthesis = false;
  return merged;
}

export function backoffMs(attempt, {
  baseMs = 200,
  capMs = 8000,
  jitter = 0.25,
  random = Math.random,
} = {}) {
  const n = Math.max(1, Number(attempt) || 1);
  const exp = Math.min(capMs, baseMs * (2 ** (n - 1)));
  const delta = exp * Math.min(1, Math.max(0, jitter));
  const wait = exp - delta + random() * (2 * delta);
  return Math.max(0, Math.round(wait));
}

export function createBudgetController(profileOrName = 'balanced', overrides = {}) {
  const limits = typeof profileOrName === 'string'
    ? resolveProfile(profileOrName, overrides)
    : resolveProfile(profileOrName?.name || 'custom', { ...profileOrName, ...overrides });

  const state = {
    limits: { ...limits },
    inflightInference: 0,
    inflightRender: 0,
    queued: 0,
    byProvider: {},
    byModel: {},
    usage: { inputTokens: 0, outputTokens: 0, costUsd: 0, calls: 0, retries: 0, rateLimits: 0 },
    overloadCount: 0,
    consecutiveOverload: 0,
    cooldownUntil: 0,
    startedAt: Date.now(),
    stopped: false,
    stopReason: null,
    history: [],
  };

  function snapshot() {
    return {
      limits: { ...state.limits },
      inflightInference: state.inflightInference,
      inflightRender: state.inflightRender,
      queued: state.queued,
      usage: { ...state.usage },
      overloadCount: state.overloadCount,
      cooldownUntil: state.cooldownUntil,
      stopped: state.stopped,
      stopReason: state.stopReason,
    };
  }

  function canStartInference({ provider = 'default', model = 'default' } = {}) {
    if (state.stopped) return { ok: false, reason: state.stopReason || 'stopped' };
    if (Date.now() < state.cooldownUntil) return { ok: false, reason: 'cooldown' };
    if (state.inflightInference >= state.limits.maxConcurrentInference) return { ok: false, reason: 'maxConcurrentInference' };
    if ((state.byProvider[provider] || 0) >= state.limits.perProviderConcurrency) return { ok: false, reason: 'perProviderConcurrency' };
    if ((state.byModel[model] || 0) >= state.limits.perModelConcurrency) return { ok: false, reason: 'perModelConcurrency' };
    if (state.queued > state.limits.maxQueuedWork) return { ok: false, reason: 'maxQueuedWork' };
    return { ok: true };
  }

  function acquireInference({ provider = 'default', model = 'default' } = {}) {
    const gate = canStartInference({ provider, model });
    if (!gate.ok) return gate;
    state.inflightInference += 1;
    state.byProvider[provider] = (state.byProvider[provider] || 0) + 1;
    state.byModel[model] = (state.byModel[model] || 0) + 1;
    state.usage.calls += 1;
    return { ok: true, ticket: { provider, model, at: Date.now() } };
  }

  function releaseInference(ticket = {}) {
    const provider = ticket.provider || 'default';
    const model = ticket.model || 'default';
    state.inflightInference = Math.max(0, state.inflightInference - 1);
    state.byProvider[provider] = Math.max(0, (state.byProvider[provider] || 1) - 1);
    state.byModel[model] = Math.max(0, (state.byModel[model] || 1) - 1);
  }

  function canStartRender() {
    if (state.stopped) return { ok: false, reason: state.stopReason || 'stopped' };
    if (state.inflightRender >= state.limits.maxConcurrentRender) return { ok: false, reason: 'maxConcurrentRender' };
    return { ok: true };
  }

  function acquireRender() {
    const gate = canStartRender();
    if (!gate.ok) return gate;
    state.inflightRender += 1;
    return { ok: true };
  }

  function releaseRender() {
    state.inflightRender = Math.max(0, state.inflightRender - 1);
  }

  function recordUsage({ inputTokens = 0, outputTokens = 0, costUsd = 0 } = {}) {
    state.usage.inputTokens += Number(inputTokens) || 0;
    state.usage.outputTokens += Number(outputTokens) || 0;
    state.usage.costUsd += Number(costUsd) || 0;
  }

  function onProviderSignal({ status, code, retryAfterMs } = {}) {
    const overloaded = status === 429 || status === 503 || code === 'rate_limited' || code === 'overloaded';
    if (!overloaded) return { reduced: false, retry: false, waitMs: 0 };
    state.overloadCount += 1;
    state.consecutiveOverload += 1;
    state.usage.rateLimits += 1;
    const previous = state.limits.maxConcurrentInference;
    state.limits.maxConcurrentInference = Math.max(1, previous - 1);
    state.limits.perProviderConcurrency = Math.max(1, Math.min(state.limits.perProviderConcurrency, state.limits.maxConcurrentInference));
    state.limits.perModelConcurrency = Math.max(1, Math.min(state.limits.perModelConcurrency, state.limits.maxConcurrentInference));
    const waitMs = Number.isFinite(retryAfterMs) ? Math.min(30_000, Math.max(0, retryAfterMs)) : backoffMs(state.consecutiveOverload);
    state.cooldownUntil = Date.now() + waitMs;
    const retry = state.consecutiveOverload <= state.limits.maxRetries + 2;
    state.history.push({
      at: new Date().toISOString(),
      status, code, previousConcurrency: previous,
      nextConcurrency: state.limits.maxConcurrentInference,
      waitMs, retry,
    });
    return {
      reduced: state.limits.maxConcurrentInference < previous || previous === 1,
      retry,
      waitMs,
      concurrency: state.limits.maxConcurrentInference,
      bounded: true,
    };
  }

  function noteSuccess() {
    state.consecutiveOverload = 0;
  }

  function shouldRetry(attempt) {
    return attempt <= state.limits.maxRetries;
  }

  return {
    limits: state.limits,
    state,
    snapshot,
    canStartInference,
    acquireInference,
    releaseInference,
    canStartRender,
    acquireRender,
    releaseRender,
    recordUsage,
    onProviderSignal,
    noteSuccess,
    shouldRetry,
    backoffMs,
    stop(reason) {
      state.stopped = true;
      state.stopReason = reason;
    },
  };
}

export function checkBudget(production, extras = {}) {
  const budgets = { ...resolveProfile(production.profile || 'balanced'), ...(production.budgets || {}), ...extras };
  const usage = production.modelUsage || {};
  const tokens = (usage.inputTokens || 0) + (usage.outputTokens || 0);
  const elapsed = extras.elapsedMs ?? (production.createdAt ? Date.now() - Date.parse(production.createdAt) : 0);
  const reasons = [];
  if (budgets.tokenBudget > 0 && tokens >= budgets.tokenBudget) reasons.push('tokenBudget');
  if (budgets.costBudget >= 0 && (usage.costUsd || 0) >= budgets.costBudget && (usage.costUsd || 0) > 0) reasons.push('costBudget');
  if (budgets.deadlineMs > 0 && elapsed >= budgets.deadlineMs) reasons.push('deadlineMs');
  if ((usage.calls || 0) > 0 && budgets.maxProviderCalls && usage.calls >= budgets.maxProviderCalls) reasons.push('maxProviderCalls');

  const exhausted = reasons.length > 0;
  if (exhausted) {
    production.status = production.status === 'cancelled' ? 'cancelled' : 'paused';
    production.recovery = {
      ...(production.recovery || {}),
      budgetExhausted: true,
      reasons,
      retainedApproved: (production.approvedArtifacts || []).length,
    };
  }
  return {
    exhausted,
    reasons,
    retainApproved: true,
    approvedCount: (production.approvedArtifacts || []).length,
    completedTasks: Object.values(production.tasks || {}).filter(task => task.status === 'completed').map(task => task.taskId),
    usage: { tokens, costUsd: usage.costUsd || 0, elapsedMs: elapsed },
    stop: exhausted,
  };
}

export function sequentialFallbackProfile(overrides = {}) {
  return resolveProfile('balanced', { ...overrides, concurrency: 1 });
}
