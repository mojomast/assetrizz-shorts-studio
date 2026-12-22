# Story universe

On `/control.html#universe`, select a cast name to edit its baseline profile or enter a new name. The compatibility key is the trimmed, case-sensitive `episode.cast` name across all episodes, regardless of seat or stage actor ID. Identical names share a profile; renaming a cast credit does not migrate it. Saving a relationship updates one direction only: May can trust Jo while Jo doubts May.

Choose an episode, describe a proposed event and check each witness. An empty list means nobody knows. A cast credit or a relationship never grants knowledge. After a poll closes, **Refresh** shows the winning episode’s events under Published canon. Losing proposals stay pending for a possible later win. Select a character under **Who knows what?** to inspect only the published events they witnessed.

## Continuity workflow

The [ScreenSkills script supervisor checklist](https://www.screenskills.com/skills-checklists/scripted-film-and-tv/script-supervisor-department/script-supervisor-skills) recommends tracking physical and emotional continuity together, including costume, action and delivery. Record the usual look, disposition, personal history and direction in the profile. These editable notes and relationships are author guidance; they never establish witnessed facts.

For a story change, choose a **published** cause if relevant, then optionally record one checked witness's new emotion, goals or appearance. For example, when May finds the torn sail, her new goal is to reach port and her coat is soaked. Keep the event summary limited to what all checked witnesses learn. A witness who missed the cause won't see its link or another witness's private reaction in their knowledge or performance view. Free text is not automatically redacted.

The character view applies changes in poll publication order, then proposal order within each win. A later value replaces only that field; blanks leave previous changes intact. To return to a dry coat, publish a new change. A flashback's placement in story time isn't inferred. Pick a character under **Who knows what?** to check their current direction and click the motion JSON to select it for copying.

## Integration

Include `<section id="universe"></section>` and `<script type="module" src="/universe.mjs"></script>` on the control page. The module mounts itself. The server router requires the `continuity` scope for operator and agent calls before invoking `handle(req, res, url, body)` with a URL and parsed JSON. The handler returns false outside this prefix.

| Method and route | Input / result |
| --- | --- |
| GET `/api/universe/state` | Full operator view: `episodes`, `characters`, `relationships`, `events`, including proposals |
| GET `/api/universe/knowledge?name=May` | `{name, events}` filtered by publication and witness |
| GET `/api/universe/performance?name=May` | `{name, current, sources, events, suggestion}` with the same filtered history as knowledge |
| POST `/api/universe/characters` | `{name, bio?, emotion?, personality?, goals?, appearance?, history?, direction?, gesture?}` patches a profile |
| POST `/api/universe/relationships` | `{from, to, label}` saves a directed link |
| POST `/api/universe/events` | `{episodeId, summary, witnesses: ["May"], causeId?, reaction?}` always creates a proposal |

Profile strings: name and emotion up to 128 characters; bio and history 2,000; personality, goals, appearance and direction 500. Omit to preserve or send `""` to clear optional fields. Gesture accepts `wave`, `point`, `bow`, `shrug`, `celebrate`, `step`, `nod` or empty for inference. Use a published event ID from `state` as `causeId`; links point backward only. Example `reaction`: `{"name":"May","goals":"Reach port","appearance":"Soaked coat"}`. Supply at least one nonempty change; the same limits apply as on profiles.

For agents, `current` overlays published reactions on the baseline, and `sources` maps each overridden field to its event ID. Use `events` for in-character knowledge. `suggestion` contains a gesture, intensity and normalized `motion` suitable for a motion library item's `data`. Signature gesture wins over simple English emotion keywords (fallback nod); reserved personality cues reduce intensity. Suggestions are advisory and never modify episodes, rigs or the library.

Instantiate `createUniverse(dataDir, getNetwork)` once per server. `getNetwork()` supplies `{episodes: [{id, title, cast: [name, ...]}]}`. The cast populates the roster; profiles referenced by relationships or events persist even if the episode leaves the network. The poll resolver calls `publish(winnerEpisodeId, pollId)` synchronously with unique string poll IDs. It returns the count of newly published events. No HTTP endpoint publishes events. A receipt prevents any second publication for that poll, including a replay after a restart or a win with no proposals. Interactive [branch decisions](branching.md) publish only the effective winning branch episode's proposals with the decision poll ID as the receipt.

## Storage

The server supports Node 20, which lacks built-in SQLite. For a single local writer and a small story database, `DATA_DIR/universe.json` follows the studio’s same-directory temporary file and rename pattern. A single snapshot includes profiles, relationships, events and poll receipts. Each mutation replaces the whole file before updating memory. Do not run concurrent writers against the same directory. Back up the file with the network data. Unreadable or unsupported snapshots fail at startup rather than being silently overwritten.

Run `node --test tests/universe.test.mjs` for persistence, publication, replay and knowledge checks.


## Rich persistent character bible and revision safety

Profiles now carry long-term serial data in addition to biography, emotion, goals, appearance and direction: motivations, ambitions, quirks, habits, employment, skills, family, secrets, reputation, possessions, performance/look preferences, conflicts and unresolved arcs. All are bounded editable strings and remain baseline direction until a published reaction changes them. Reactions may update emotion, goals, appearance, motivations, reputation, employment, possessions, skills, conflicts and arcs for an explicit witness. The performance suggestion adds pace and posture hints while keeping the existing normalized motion clip.

Every mutation increments a monotonic universe revision. POST bodies may include `revision` or `expectedRevision`; a stale value returns HTTP 409 without writing. Mutations push the previous snapshot to `universe-history.json` (last 20 revisions). `POST /api/universe/undo` with `{revision, steps}` restores an earlier snapshot as a new revision and removes those entries from the undo stack; replay after restart remains safe. Back up both `universe.json` and `universe-history.json` together.

New read routes:

- `GET /api/universe/history` ? `{revision, history:[{revision, at, action}]}`.
- `GET /api/universe/analysis` ? counts, unresolved arcs/conflicts/ambitions/secrets, pending proposals, published events without a later consequence, contradictions and suggested follow-ups.
- `GET /api/universe/context?names=May,Jo&limit=50` ? compact showrunner/agent context with each named character's baseline+published overlay, relationships touching them, witnessed events and recent published/proposed events.

The control-room Universe panel adds an advanced character-bible section, extra reaction fields, a clickable directed relationship graph, continuity analysis, revision label, undo button and revision-history list. Published canon and witness isolation rules are unchanged.

## Multiple worlds

Character profiles, relationships and events may carry an optional lower-case `world` slug (for example `lantern-bay` or `moose-crossing`). State/history/analysis/context/knowledge/performance reads accept `?world=<slug>` to filter to one fictional universe; omitting it returns the combined store for backward compatibility. `GET /api/universe/state` also returns the list of `worlds` present. POST bodies include `world` to tag new records. Publishing a winning episode still uses the unique episode ID as the scope and relationships update inside the event's world; witness knowledge and reactions stay isolated by witness and, when requested, by world. Distinct universes can use distinct character names or separate `DATA_DIR`s; same-name duplicate profiles across worlds are not keyed separately yet, so use unique names for independent worlds in one store.
