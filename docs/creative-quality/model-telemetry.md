# Model telemetry and token budgets

## Defaults

| Setting | Value |
| --- | --- |
| Default creative `maxTokens` | 32000 |
| Allowed range | 16–64000 |
| Previous live provider | `opencode-go:deepseek-v4.1-flash` |
| Wave 1 live sequential baseline | A 281.7s / $0.035; B 646.9s / $0.042; C 343.6s / $0.034 |
| Voice generation | disabled |

`lib/providers.mjs` now exports `maxTokensForTask(task, { model, settings, requested })`.

## Task budgets

| Task | Budget | Why |
| --- | --- | --- |
| `intent.extract`, `brief.interpret`, `assistant.reply` | 8000 | Classification / short replies |
| `qa.review`, `script.review` | 12000 | Structured review |
| `concept`, `cast`, `visual`, `outline`, `scene.breakdown`, `revision.plan` | 16000 | Medium structured creative |
| `scene.write`, `scene.revise`, `scene.direction`, `screenplay.write` | 32000 | Long authored output on reasoning models |

Overrides:

- `requested` wins when the caller passes an explicit cap.
- `settings.taskMaxTokens[task]` can raise or lower a task.
- Reasoning models never drop complex creative stages below 32000.
- `buildRequest` still defaults to 32000 when no task is supplied, so existing callers stay unchanged.

The conversation engine currently still calls `maxTokensForTask` from `server/conversation-engine.mjs`, which returns 32000 for every task. Team A added the library budget helper; engine adoption is a follow-up integration because that server file is outside this ownership set.

## Attempt record

`normalizeProviderAttempt` / `recordProviderAttempt` store:

- provider, model, task
- requested `maxTokens`
- input, output and reasoning tokens when reported
- `finishReason`
- duration ms
- retries, validation failures, repair attempts
- fallback reason, stage, lost creative information, review required
- `authoredBy`: `model` or `deterministic-fallback`

Never silently replace authored dialogue with generic deterministic filler. If a fallback is required, record what was lost and leave the result marked for review.

## DeepSeek-specific handling

- Treat `finish_reason: length` as truncation.
- Treat blank JSON-mode content as a failed parse even if finish is `stop`.
- Count reasoning tokens against the same completion budget.
- Do not lower screenplay or scene-direction caps just to save tokens.
