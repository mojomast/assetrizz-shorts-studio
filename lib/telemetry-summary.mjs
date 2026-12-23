// Honest production telemetry. Counts each provider attempt once from
// modelTrace when present, otherwise from project.usage. Never sums both.

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function telemetrySummary(project = {}) {
  const usage = project.usage && typeof project.usage === 'object' ? project.usage : {};
  const trace = Array.isArray(project.modelTrace) ? project.modelTrace : [];
  const seen = new Set();
  let traceCalls = 0;
  let traceIn = 0;
  let traceOut = 0;
  for (const row of trace) {
    if (!row || typeof row !== 'object') continue;
    const key = row.id || row.traceId || `${row.stage || ''}|${row.task || ''}|${row.startedAt || row.at || ''}|${row.attempt || ''}|${traceCalls}`;
    if (seen.has(key) && (row.id || row.traceId)) continue;
    seen.add(key);
    traceCalls += 1;
    traceIn += num(row.inputTokens ?? row.usage?.inputTokens);
    traceOut += num(row.outputTokens ?? row.usage?.outputTokens);
  }
  const usageCalls = num(usage.calls);
  const usageIn = num(usage.inputTokens);
  const usageOut = num(usage.outputTokens);
  const calls = traceCalls > 0 ? traceCalls : usageCalls;
  const inputTokens = traceCalls > 0 && (traceIn > 0 || usageIn === 0) ? traceIn : usageIn;
  const outputTokens = traceCalls > 0 && (traceOut > 0 || usageOut === 0) ? traceOut : usageOut;
  return {
    calls,
    attempts: calls,
    inputTokens,
    outputTokens,
    tokens: inputTokens + outputTokens,
    costUsd: num(usage.costUsd),
    source: traceCalls > 0 ? 'modelTrace' : 'usage',
    usageCalls,
    traceCalls,
  };
}
