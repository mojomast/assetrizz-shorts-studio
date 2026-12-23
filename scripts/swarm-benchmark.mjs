#!/usr/bin/env node
// Deterministic sequential vs parallel Production Swarm fixture benchmark.
// These numbers measure scheduler overlap under controlled mock latency.
// They are fixture benchmarks, not real-model measurements.
import { writeFileSync } from 'node:fs';
import { runSwarmBenchmark, validateBenchmarkReport } from '../lib/swarm/benchmark.mjs';

const report = await runSwarmBenchmark({
  modes: [1, 2, 4, 8, 'adaptive'],
  delayMs: 10,
  skipShowrunnerBaseline: false,
});
const check = validateBenchmarkReport(report);
if (!check.ok) {
  console.error(check.errors.join('\n'));
  process.exit(1);
}
const out = process.argv[2];
if (out) writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  live: report.live,
  disclaimer: report.disclaimer,
  claimRealModelSpeedup: report.claimRealModelSpeedup,
  runs: report.runs.map(run => ({
    mode: run.mode,
    wallTimeMs: run.metrics.wallTimeMs,
    generationTimeMs: run.metrics.generationTimeMs,
    encodeTimeMs: run.metrics.encodeTimeMs,
    maxConcurrent: run.metrics.maxConcurrent,
    playable: run.metrics.playable,
  })),
}, null, 2));
