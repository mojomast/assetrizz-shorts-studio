# Story universe

On `/control.html`, select a cast name to edit its biography or enter a new name. Names are case-sensitive after trimming. Saving a relationship updates one direction only: May can trust Jo while Jo doubts May.

Choose an episode, describe a proposed event and check each witness. An empty list means nobody knows. A cast credit or a relationship never grants knowledge. After a poll closes, **Refresh** shows the winning episode’s events under Published canon. Losing proposals stay pending for a possible later win. Select a character under **Who knows what?** to inspect only the published events they witnessed.

## Integration

Include `<section id="universe"></section>` and `<script type="module" src="/universe.mjs"></script>` on the control page. The module mounts itself. The server router must restrict **all** `/api/universe/` routes to operators before invoking `handle(req, res, url, body)` with a URL and parsed JSON. The handler returns false outside this prefix.

| Method and route | Input / result |
| --- | --- |
| GET `/api/universe/state` | Full operator view: `episodes`, `characters`, `relationships`, `events`, including proposals |
| GET `/api/universe/knowledge?name=May` | `{name, events}` filtered by publication and witness |
| POST `/api/universe/characters` | `{name, bio}` saves a profile |
| POST `/api/universe/relationships` | `{from, to, label}` saves a directed link |
| POST `/api/universe/events` | `{episodeId, summary, witnesses: ["May"]}` always creates a proposal |

Instantiate `createUniverse(dataDir, getNetwork)` once per server. `getNetwork()` supplies `{episodes: [{id, title, cast: [name, ...]}]}`. The cast populates the roster; profiles referenced by relationships or events persist even if the episode leaves the network. The poll resolver calls `publish(winnerEpisodeId, pollId)` synchronously with unique string poll IDs. It returns the count of newly published events. No HTTP endpoint publishes events. A receipt prevents any second publication for that poll, including a replay after a restart or a win with no proposals.

## Storage

The server supports Node 20, which lacks built-in SQLite. For a single local writer and a small story database, `DATA_DIR/universe.json` follows the studio’s same-directory temporary file and rename pattern. A single snapshot includes profiles, relationships, events and poll receipts. Each mutation replaces the whole file before updating memory. Do not run concurrent writers against the same directory. Back up the file with the network data. Unreadable or unsupported snapshots fail at startup rather than being silently overwritten.

Run `node --test tests/universe.test.mjs` for persistence, publication, replay and knowledge checks.
