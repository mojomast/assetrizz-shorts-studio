# Local production factory

Open **Control room → Automation** (`/control.html#factory`). Choose an enabled station and a saved episode outside its loop, then press **Render & append**. Repeat for more episodes. Use **Refresh inventory** after saving new material. The server works with the tab closed. No work starts until queued; it uses the local MP4 renderer (canvas, FFmpeg and FFprobe), with no external services or paid providers.

The station receives the episode ID at the end of its current playlist, preserving the clock and existing entries. Playback still uses the saved episode; the silent MP4 is a downloadable export. Completion order can differ from submission order. A failed render, missing or changed file, edited episode, disabled station or full loop stops publication. Correct the problem and queue again. **Cancel** blocks pending publication and asks the renderer to stop; it does not undo an existing playlist change or delete a finished export.

## Local API

Operators and agents with both `render` and `schedule` scopes can use these routes. POST bodies are JSON.

| Route | Request and response |
| --- | --- |
| `POST /api/factory/queue` | `{"stationId":"ch1","episodeId":"my-show"}` → 202 job; `id` is also the render ID. Duplicate entries and capacity conflicts return 409. |
| `GET /api/factory/status` | Newest submissions first. Each job includes `status`, append `attempts`, and the renderer summary under `render`. Check `error` and `retryAt` (epoch milliseconds) for retries. |
| `POST /api/factory/cancel` | `{"id":"<job id>"}` → cancelled job; 409 if no longer active. |

## Recovery

Run one server per data directory. `factory.json` is replaced atomically and retains up to 100 active jobs and the 100 most recently submitted terminal jobs. Keep it with the network and `renders/` when restarting. Render files have their own lifetime. The worker checks active jobs every second; `rendering` follows the renderer's three-attempt budget. `publishing` permits three append attempts, waiting one then two seconds after errors. Restart resumes these budgets and checks the current playlist before appending, so a network write that already succeeded is not repeated. Terminal states are `done`, `failed` and `cancelled`.

The renderer and factory use separate files. A crash between render submission and factory acceptance can leave an ordinary export with no publication request. Check factory status before resubmitting an unacknowledged request.
