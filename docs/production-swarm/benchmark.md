# Benchmark: before and after the live swarm

**These numbers are simulated.** No model was called. Each call sleeps for a time set by its role: 1.2 s to the first token, output at 70 tokens/s, input at 2,500 tokens/s, plus or minus 20%. Both versions get the same rules, seeds and concurrency. They show what the plan and scheduler do with that latency, not what any provider will do.

Before is commit `63b8b03`. Averages of 3 seeds. Run it again with `node scripts/swarm-benchmark.mjs out.json --seeds 3 --speed 25`.


## Batched plan, 4 at once

| | Before | After |
|---|---:|---:|
| Finished runs | 3/3 | 3/3 |
| Wall time | 134.2 s | 104.37 s |
| Critical path | 116.87 s | 70.47 s |
| Utilization | 0.44 | 0.75 |
| First playable scene | 129.4 s | 30.5 s |
| First approved scene | 94.4 s | 55.8 s |
| Model calls | 32 | 22 |
| Input tokens | 46965 | 33014 |
| Output tokens | 14880 | 17840 |

## Batched plan, 8 at once

| | Before | After |
|---|---:|---:|
| Finished runs | 3/3 | 3/3 |
| Wall time | 119.6 s | 74.07 s |
| Critical path | 118.1 s | 73.2 s |
| Utilization | 0.25 | 0.53 |
| First playable scene | 114.7 s | 29.6 s |
| First approved scene | 95.1 s | 55.83 s |
| Model calls | 32 | 22 |
| Input tokens | 46965 | 32555.7 |
| Output tokens | 14880 | 17840 |

## Batched plan, 8 at once, provider allows 4

| | Before | After |
|---|---:|---:|
| Finished runs | 0/3 | 3/3 |
| Wall time | 76.17 s | 97.93 s |
| Critical path | 75.83 s | 71.47 s |
| Utilization | 0.18 | 0.39 |
| First playable scene | none | 30.4 s |
| First approved scene | none | 56.97 s |
| Model calls | 11.33 | 22 |
| Input tokens | 11306 | 32930.3 |
| Output tokens | 7950 | 17840 |

## Detailed plan, 6 at once

| | Before | After |
|---|---:|---:|
| Finished runs | 3/3 | 3/3 |
| Wall time | 157.67 s | 92.8 s |
| Critical path | 128.67 s | 84 s |
| Utilization | 0.44 | 0.77 |
| First playable scene | 152.7 s | 32.27 s |
| First approved scene | 110.6 s | 83.27 s |
| Model calls | 57 | 44 |
| Input tokens | 92328 | 53589 |
| Output tokens | 20530 | 17610 |

## Detailed plan, 8 at once, provider allows 4

| | Before | After |
|---|---:|---:|
| Finished runs | 0/3 | 3/3 |
| Wall time | 70.37 s | 111.3 s |
| Critical path | 69.53 s | 71.87 s |
| Utilization | 0.19 | 0.43 |
| First playable scene | none | 30.7 s |
| First approved scene | none | 70.67 s |
| Model calls | 8 | 44 |
| Input tokens | 7005 | 53753.7 |
| Output tokens | 6450 | 17610 |

## One edit on a finished episode (batched plan, 8 at once)

| Edit | Before | After |
|---|---:|---:|
| Exact words in one line | not possible | 35.7 ms real time, 0 calls |
| Rewrite one line | not possible | 4.73 s, 1 call |
| Redo one camera layer | not possible | 8.57 s, 1 call |
| Redo blocking and what sits on it | not possible | 17.57 s, 3 calls |
| Make a whole scene again | 21.1 s, 3 calls | 17.37 s, 5 calls |

## Reading them

- Before, a live-style run failed outright on the first 429, because every live error was marked as final. Its wall time in the rate-limited cases is the time to that failure, not a faster run.
- Before, the batched plan never made camera or sound for a scene. After, it makes every craft in one call per scene, so output tokens go up while calls and input tokens go down. Making a scene again takes more calls for the same reason.
- First playable means some scene has lines and default staging. Before, nothing played until the end.
- Utilization is measured against the requested concurrency, so it is capped near 0.5 when 8 are asked for and the provider allows 4.
- The simulation runs 25 times faster than its clock, so real local work (assembly, artwork lookup) counts 25-fold inside the simulated seconds. That mostly inflates the short edits.
- Every simulated review passes. A real review that finds problems adds revision calls in both versions.
