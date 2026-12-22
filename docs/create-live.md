# Owner acceptance: conversational Create with a hosted writer

This is a **billable, manual, one-project run**. Use a dedicated, spend-limited key for the chosen provider on a trusted machine. A single brief and revision require multiple calls; the engine can retry and repair. The timeouts are not a spending cap. The writer receives the original kite-makers brief, generated production context and revision. Review the provider's pricing and data terms first.

From the repository root, use Bash, Node 20+, the project's optional canvas dependency, FFmpeg on PATH and a working Playwright Chromium installation. If `playwright-core` isn't resolvable locally, export `PLAYWRIGHT_MODULE` as the absolute path to its trusted `index.mjs`; for a separate Chromium binary export `CHROMIUM_PATH` as its absolute path.

1. List the built-in hosted choices offline. Confirm the selected model is available to your account. Catalog membership alone doesn't prove access.

   ```bash
   node --input-type=module -e 'import {BUILTIN_PROVIDERS as ps} from "./lib/providers.mjs"; for (const p of ps.filter(p=>p.keyRequired)) for (const m of p.models) console.log(`${p.id}:${m.id}`, m.base || p.defaultBaseUrl)'
   ```

2. Only to authorize real inference, run this block. Enter the exact `provider:model` from column one, then paste the matching provider key at the hidden prompt. The subshell discards the variables. The key is passed to the server under the provider's catalog environment variable, never entered into the browser or saved through Settings. Ambient provider keys and base URL overrides aren't forwarded.

   ```bash
   (
     set +x
     umask 077
     unset DEBUG NODE_DEBUG NODE_OPTIONS
     read -r -p 'Hosted provider:model: ' CREATE_OWNER_MODEL || exit 2
     read -r -s -p 'Dedicated key: ' CREATE_OWNER_KEY || exit 2
     printf '\n'
     export CREATE_OWNER_MODEL CREATE_OWNER_KEY
     CREATE_OWNER_CONFIRM=ONE_LIVE_RUN node scripts/accept-create-live.mjs --allow-paid-inference
   )
   ```

3. Save the stdout JSON as the run record. Exit 2 means refused before launch, 1 means failed (check `failedPhase`, `failure`, latest job snapshot), 0 means passed. Do not rerun automatically. Check the provider dashboard for actual charges, including failures.

The script starts its own loopback server with disposable data. Settings selects the model; Chromium opens `/create.html`, sends the brief in Quick mode, plays and samples the preview, sends the rewrite in the same composer, requires more model calls, a new version and changed dialogue, then renders 720p/12 fps and checks the browser download's size and MP4 signature. Job limits are ten minutes each and export four minutes. The scratch project and download are discarded. This checks workflow and file delivery, not artistic quality or full video decoding.

`ms` gives elapsed wall time by phase. `produce` and `revise` are **cumulative project snapshots**; subtract call/token totals for the revision delta. Counts come from engine accounting, can be estimated or incomplete on failure, and are not billing records. Unknown price is null. Asset counts describe resource resolution (including reuse, warnings and failed items); procedural rendering can succeed without new library assets. Model repairs, writing repairs, QA cycles and stage retries are separate. Null indicates unavailable telemetry. Raw errors, generated dialogue, settings and server logs are excluded.
