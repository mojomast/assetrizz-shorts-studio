# Show formats and script writing (`lib/shows.mjs`)

`lib/shows.mjs` exports one named binding, `export const recipes`: 30 original, machine-readable
format recipes ordered from **News bulletin (1)** through **Experimental variety show (30)** in the
product specification. Every recipe doubles as a ready-to-broadcast episode with a complete,
witty short script set in one interconnected fictional restaurant universe: **The Dizzy Clam on
Pier 9 in Lantern Bay**.

Everything here runs offline. Recipes are plain JSON-serializable data with no provider calls,
no credentials, no imported assets and no runtime code execution. All named people, restaurants,
products, channels' in-world events and town institutions in these scripts are original fiction.

## 1. Recipe contract and exact shape

Each item in `recipes` has **exactly** these seven fields (and each line has exactly four):

| Field | Type | Constraint and purpose |
| --- | --- | --- |
| `id` | string | Stable slug matching `/^[a-zA-Z0-9_-]{1,96}$/`; all 30 are unique kebab-case IDs. |
| `title` | string | Episode title, 1–120 characters after trim (all 30 here are ≤ 48 characters and unique). |
| `kind` | string | One of `news`, `talk`, `comedy`, `game`, `documentary`. Selects studio set and channel genre. |
| `guidance` | string | Substantive authoring specification (~1,450–1,900 characters) covering purpose, structure, dialogue, performance, coverage/graphics, continuity/ending and quality bar. Shown in the recipe dialog and usable as an LLM prompt block. |
| `beats` | string[] | 5–6 ordered structural beats naming the role of each movement, rendered as `<ol>` items in the editor. |
| `cast` | `[name, name]` | Exactly two performer names, each 1–48 characters after trim. `cast[0]` is `speaker: 0`, `cast[1]` is `speaker: 1`. |
| `lines` | object[] | Complete short script (14–17 lines per recipe here; contract allows 1–500). Every line is `{speaker, text, duration, shot}`. |
| `lines[i].speaker` | number | `0` (left performer, `cast[0]`) or `1` (right performer, `cast[1]`). |
| `lines[i].text` | string | Spoken dialogue only, **1–90 characters**, single line, no surrounding whitespace, no stage-direction brackets. |
| `lines[i].duration` | number | Seconds on screen, **3–8** in these recipes (network contract allows 1–30), tuned to reading speed. |
| `lines[i].shot` | string | `'auto'` on every line so the camera director resolves coverage deterministically. |

### How the rest of RizzTV consumes `recipes`

- **Seeding (`lib/network.mjs`, `server/network.mjs`).** On startup `server/network.mjs` imports
  `recipes`, runs `episode()` validation on each item, and combines `[...pilots, ...recipes]` for a
  fresh `seed()`. `seed()` groups episodes by `kind` into the ten branded stations: Harbor One (01, `talk`),
  Signal News (02, `news`), Field Notes (03, `documentary`), Punchline (04, `comedy`), Playhouse
  (05, `game`), Day School (06, `documentary`), Orbit (07, `comedy`), Quickfire (08, `game`),
  After Hours (09, `talk`) and Test Pattern (10, `news`). Our recipe kinds (`news` 5, `talk` 7,
  `comedy` 6, `game` 6, `documentary` 6) ensure every one of the ten stations receives a full playlist.
- **Starter pilots (`lib/pilots.mjs`).** Five standalone `pier-*` pilots in Lantern Bay are also
  seeded and served. They never collide with our 30 IDs, and our scripts acknowledge Lantern Bay's
  ferry ticket seller Pip Vale and the fog-bell/seal legend so the whole seeded network feels like
  one town. `/api/recipes` returns `5 + 30 = 35` items; `/control.html#season` or batch tools may
  filter by `kind` or ID prefix as needed.
- **Producer editor (`public/produce.mjs`).** `GET /api/recipes` populates the recipe selector with
  `${r.kind} · ${r.title}`, renders `r.guidance` into `#guidance` and `r.beats` into `<li>` items in
  `#beats`, and clicking **Create from recipe** copies `{title, kind, cast, lines}` into a new
  episode with a fresh `uid('ep')` ID (so recipes never overwrite each other). `guidance` and `beats`
  are authoring-only metadata: `episode()` in `lib/network.mjs` strips them on save.
- **Camera and graphics (`public/core/tv-frame.mjs`).** `shotPlan(episode)` resolves every `'auto'`
  into `'wide'`, `'left'` (speaker 0) or `'right'` (speaker 1) based on `kind` timing holds, and cuts
  to `'wide'` after long single runs. `drawFrame` draws `drawSet(ctx, kind, t)`, `drawCast` with
  `episode.cast[speaker]`, a nameplate reading `episode.cast[speaker]`, and lower-third caption rows
  wrapped directly from `line.text` at up to bold 37/33/29px Arial across a 1104px-wide box (2 rows
  per page, paged if long). This is why `text` must be pure spoken dialogue with no parenthetical
  directions: anything inside `text` is displayed verbatim on screen.
- **Editorial and synthetic-media labels (`lib/editorial.mjs`, `docs/editorial.md`).** Episodes
  saved without `editorial` default to fiction, and the renderer draws `FICTION · SYNTHETIC` in the
  masthead (verified visually in review renders). Keep news and documentary recipes marked as
  fiction: Lantern Bay news describes fictional characters and events. Never flip a recipe
  to `editorial.mode: "factual"` without line-by-line reviewed public citations — `transact` blocks
  unreviewed factual drafts from enabled station playlists.
- **Persistent universe (`server/universe.mjs`).** `roster()` collects character records by exact
  `cast` name strings. Using the same ten character names across all 30 recipes automatically builds
  a ten-person universe roster instead of dozens of near-duplicate aliases. Only characters present
  in `cast` (plus named witnesses entered in proposals) should be recorded as witnesses to events.
- **Audience polls (`server/audience.mjs`).** Interactive recipes mention `!vote` in dialogue to tell
  viewers what to type. Poll closes choose an **already prepared episode** via `station.take`; they
  never execute viewer text as code. `universe.publish(episodeId, pollId)` then publishes only
  proposed continuity events linked to the winning episode and `pollId`, idempotently. Unselected
  branches must never write to canonical history.

---

## 2. Story-structure research program (retrieved 2026-12-22)

All web sources below were retrieved and read on **2026-12-22** (UTC). Research targets concepts and
production principles, not text to copy. We also inspected local contracts in `lib/network.mjs`,
`public/core/tv-frame.mjs`, `lib/pilots.mjs` and `docs/{qa,editorial,season,program}.md`.

### Licensing and attribution notes

- Wikipedia article text is licensed **CC BY-SA 4.0**. Nothing in `lib/shows.mjs` or this document
  reproduces article prose verbatim; we summarize uncopyrightable storytelling *principles* and
  cite URLs and original underlying authors for provenance. If a future editor pastes article
  sentences directly into an episode, they must comply with CC BY-SA 4.0 attribution/share-alike —
  our authoring rule is to write original lines from scratch.
- Underlying canonical craft works cited by these sources remain under their own copyright:
  Syd Field, *Screenplay: The Foundations of Screenwriting* (1979); David Trottier, *The
  Screenwriter's Bible* (1998); Bill Nichols, *Introduction to Documentary* (2001). Referencing
  their structural models (three acts, inciting incident, documentary modes) is use of ideas, not
  expression; no scripts, characters, dialogue or fictional settings from existing TV shows,
  films, plays or restaurant chains are copied. All 30 scripts, all ten recurring characters,
  Barnaby Bell, The Dizzy Clam, Old Bessie and BlandCo are original creations written for RizzTV.
- Station names and numbers referenced in `station-promo` come from RizzTV's own `brands` array in
  `lib/network.mjs`. News broadcasts are explicitly fictional and labeled synthetic (see §1).

### Findings and how each one changed the recipes

1. **Three-act dramatic structure and dramatic question**
   - URL: <https://en.wikipedia.org/wiki/Three-act_structure> (retrieved 2026-12-22; citing Field
     1979 and Trottier 1998, pp. 5–7).
   - Findings: Setup → Confrontation → Resolution organized around a major dramatic question posed
     by an **inciting incident**; a **first plot point** ends Act I and makes prior status quo
     impossible; Act II escalation forces character change; Act III climax answers the question.
     Alternatives noted: kishōtenketsu (non-conflict-centered four-part form) and purely procedural
     daily formats (news/weather/talk) which should *not* be forced into three-act fight scenes.
   - Implemented in: `sitcom` (cold open → Crumb's 50-bowl 4 PM deadline → padlocked pot, 1994 clams,
     BlandCo basket → refusal to serve corporate cans → Nana's salt tin reversal → passed inspection
     → key-in-pot tag), `serialized-drama`, `sci-fi-anthology`, and `mystery` (dramatic question:
     where is Barnaby's Half-Broth note?).

2. **Five Ws and the inverted pyramid in journalism**
   - URLs: <https://en.wikipedia.org/wiki/Five_Ws> and
     <https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)> (both retrieved 2026-12-22; the
     latter cites Guardian Newswise Lesson 11, Purdue OWL and Poynter's Chip Scanlan essay).
   - Findings: Lead answers Who/What/When/Where/Why (and How) in the opening sentences; information
     follows in descending importance so editors can cut from the bottom; the optional **kicker**
     is a light closing detail after the pyramid, never before facts. Alternative leads (anecdotal
     or narrative) fit features and documentaries, not urgent bulletins.
   - Implemented in: `news-bulletin` ("Chowder erupted at The Dizzy Clam on Pier 9 at 9:12" → eight
     gallons and official count → cause questions → BlandCo offer → seagull kicker and handoff),
     `extended-news` (headline stack → dated-letter investigation → live cross-examination →
     seven-o'clock council time), and `daily-recap` (five distinct headlines with status updates
     rather than one pyramid). Editorial integrity rule: in-world attribution uses "Officials
     confirm", "Harbor ledgers say", "Tide Office records" — never ungrounded omniscience.

3. **Sitcom conventions and comic timing**
   - URLs: <https://en.wikipedia.org/wiki/Sitcom> and <https://en.wikipedia.org/wiki/Comic_timing>
     (both retrieved 2026-12-22; sitcom cites *The Sitcom Reader* and NYFA on multi-camera vs
     single-camera formats; timing covers cadence, tempo, pause and physical comedy).
   - Findings: Sitcoms rely on a recurring workplace/community setting and characters with durable
     traits whose desires collide with a situation; single-camera/mocking styles blend with classic
     cold open / tag structures. Timing is controlled through cadence and pause — delivery before
     the punchline sets rhythm, and pausing after a joke (instead of explaining it) preserves effect.
   - Implemented in: `sitcom` explicitly covers cold open, inciting incident, character objectives,
     escalation, complications, reversal, payoff and tag scene, with a planted detail (Nana's salt
     tin) paying off and a running euphemism gag ("voluntary reduction") turned back on Marnie.
     Comedy scripts put punchlines at the end of sentences with shorter 3–5s durations and zero
     after-the-joke explanation (`stand-up-comedy`, `sketch-comedy`, `vertical-short`).

4. **Talk-show subgenres and "fresh talk"**
   - URL: <https://en.wikipedia.org/wiki/Talk_show> (retrieved 2026-12-22).
   - Findings: Talk shows are structured around host-shaped spontaneous-feeling conversation ("fresh
     talk"); host personality sets tone. Late-night combines monologue, guest interview, segments
     and audience play; serious profile interviews, roundtables and podcast chats differ sharply in
     rhythm and agenda.
   - Implemented in: deliberately separating `late-night-talk` (3-joke monologue angles → guest
     intro → busting PR euphemism → "Ladle or Label" segment → `!vote` audience prompt → cook-off
     challenge), `interview` (Verity + Nana's biography/memory/craft profile with zero cheap laughs),
     `roundtable-debate` (motion → positions → cross-examination → steelman → `!vote` and closing
     statements), and `podcast-discussion` (no-cue-card lo-fi warmth, tangential digressions and
     read-aloud listener voicemail).

5. **Bill Nichols' six documentary modes**
   - URL: <https://en.wikipedia.org/wiki/Documentary_mode> (retrieved 2026-12-22; Nichols 2001:
     poetic, expository, observational, participatory, reflexive and performative modes).
   - Findings: Expository documentaries persuade through narration and rhetoric; observational
     works watch without heavy interference; participatory films include the filmmaker/subject
     exchange; reflexive works draw attention to how the film itself is made. Alternatives: pure
     observational slices vs narrator-led history.
   - Implemented in: `documentary` mixes expository narration (Prudence Primm citing harbor ledgers
     and police records) with participatory Q&A of an eyewitness and explicit uncertainty ("That
     is suggestive. It is not proof."). `mini-documentary` is a tight observational/participatory
     object portrait ("The Hat That Became a Bowl") with no sweeping history. `behind-the-scenes`
     uses the **reflexive** mode to reveal steam wands, baking-sheet sound cues, caption timing and
     `shotPlan` coverage.

6. **Improvisational theatre and game-of-the-scene heightening**
   - URL: <https://en.wikipedia.org/wiki/Improvisational_theatre> (retrieved 2026-12-22; from
     Atellan farce and commedia dell'arte outlines to modern applied improvisation).
   - Findings: Improv builds collaboratively by accepting and adding to offers ("yes, and") on a
     structural outline rather than pre-deciding every twist; scenes heighten one comic game.
   - Implemented in: `sketch-comedy` keeps one absurd premise (corporate focus group banning emotion
     words) and escalates the same game three times (beverage → concept cube → buying memories),
     with a role-reversal button where Chad finally tastes the cube. `viewer-adventure` accepts chat
     vote outcomes as playable offers that lead to new story offers.

7. **Kishōtenketsu four-part structure**
   - URL: <https://en.wikipedia.org/wiki/Kish%C5%8Dtenketsu> (retrieved 2026-12-22).
   - Findings: Four-part narrative (introduction `ki`, development `shō`, twist `ten`, conclusion
     `ketsu`) holds back a major story element until the third part, which **reframes** the preceding
     story rather than merely escalating conflict. Unlike three-act models it need not center on
     conflict (though it can contain it).
   - Implemented in: `experimental-variety` uses Parts 1–2 (serious ladle free verse, then noir /
     western / mime genre switching) to set up a genuine `ten` turn when Nana drops the act and
     explains that people come to a kitchen so somebody watches them eat — and `ketsu` collages the
     poem, noir line and sincerity into one warm chorus.

8. **Serials vs episodic drama, recaps and cliffhangers**
   - URL: <https://en.wikipedia.org/wiki/Serial_(radio_and_television)> (retrieved 2026-12-22).
   - Findings: Serials reveal a continuing plot progressively to reward repeat viewing and commonly
     use opening recaps and end cliffhangers; syndication/rerun economics favor episodic stand-alones.
     A multi-channel network benefits from *both*: serialized tentpoles plus self-contained
     stand-alones that can air in any order.
   - Implemented in: `serialized-drama` opens with a natural micro-recap of Gideon's documentary
     testimony and ends on a hard cliffhanger ("It's postmarked yesterday. And the signature at the
     bottom is Barnaby's."). Meanwhile `documentary`, `mini-documentary`, `stand-up-comedy`,
     `product-review`, `public-access` and `kids-educational` stand alone cleanly for reruns. Our
     30 recipes are *both* array-indexed in the required spec order and cross-referenced by story
     time (§4) so schedulers can run them chronologically, by station block, or as mixed strips.

9. **Game-show rules, prizes and in-episode objective outcomes**
   - URL: <https://en.wikipedia.org/wiki/Game_show> (retrieved 2026-12-22).
   - Findings: Traditional game shows have a host who explains rules and narrates play, and
     contestants win prizes within a single episode through objective task completion rather than
     fan votes. Distinction: fan-vote choice belongs to interactive/adventure formats, not a rigged
     quiz.
   - Implemented in: `game-show` states exact rules ($100 question → gamble $100 on Mystery Crock),
     uses a real emulsifier question with correct answer (lecithin), keeps score consistent and
     gives Toby a rulebook inspection move. `trivia-show` states point values and computes 4 + 5 =
     9 points accurately. `competition-show` totals category scores to 8.5 vs 6.0 accurately. Fan
     `!vote` decisions are reserved for `viewer-adventure`, `roundtable-debate` closing polls and
     `late-night-talk` audience segments.

10. **Repetition avoidance and procedural variety**
    - URLs: cross-checked against <https://en.wikipedia.org/wiki/Dramatic_structure> and
      <https://en.wikipedia.org/wiki/Story_structure> concepts (retrieved 2026-12-22) plus local
      repetition warnings in `docs/qa.md` and `docs/season.md`.
    - Findings: Story structures are recognizable sequences, so sameness enters through *surface*
      text and identical openings rather than shared skeletons. Local QA flags exact repeated lines
      (`repeat`), too-fast/too-slow delivery (`pace`) and caption overflow (`caption`).
    - Implemented in: no two lines across all 469 lines normalize to the same string (zero exact
      duplicates anywhere, including within an episode — callbacks are reworded so they never trip
      `repeat`). Character pairs are mostly unique (28 distinct pairings; only two pairs appear twice:
      Gideon+Primm and Marnie+Toby, each in radically different formats). Each `guidance` block ends
      with a genre-specific `QUALITY BAR` naming clichés and failure modes to reject.

---

## 3. Universe bible: Lantern Bay and The Dizzy Clam

All 30 scripts live in **Lantern Bay**, a fictional fishing-and-tourism harbor town. Setting them in
the same town as `lib/pilots.mjs` means the seeded channel lineup tells one continuous story world:
- **Pip Vale** (from `pilots.mjs`: sells ferry tickets on the pier) appears by name in
  `podcast-discussion` and `daily-recap` and is mentioned as running the ferry booth. He is *not* to
  be confused with our sous-chef **Milo Calloway** (different first names on purpose).
- **The harbor fog bell and the bell-ringing seal** from `pilots.mjs` (`pier-launch`, `pier-guest`,
  `pier-tide`, `pier-quiz`) are referenced in `podcast-discussion` ("Last week's fog bell rang at
  midnight") and `daily-recap` (tourists packing ferries hoping to spot the seal). These nods never
  retcon pilot events.
- RizzTV's ten station names and channel numbers (`01 Harbor One` … `10 Test Pattern`) are real
  in-world network stations and are cross-promoted accurately in `station-promo`.

### Locations and MacGuffins

- **The Dizzy Clam** — chowder house on Pier 9, founded in **1962** by **Barnaby "Barnacle" Bell**.
  Famous for a chowder called the **First Broth**.
- **Old Bessie** — forty-gallon copper stockpot in The Dizzy Clam's kitchen; temperamental,
  older than its current owner, with a temperamental pressure relief valve.
- **The Great Chowder Geyser (Tuesday, 9:12 AM)** — on opening day, a ladle blocked the relief valve
  of thick chowder at high heat; trapped steam blew eight gallons of chowder through the skylight
  into the harbor fountain. Inspector Lachlan Crumb's white inspection hat caught a serving; a
  seagull nicknamed **Admiral Beak** acquired a cream mustache. Nobody was injured. Crumb cited
  fourteen code violations and padlocked Old Bessie pending re-inspection; Marnie passed re-inspection
  by 4 PM with pantry chowder (1994 tinned clams, oat milk, potato flakes and Nana Saffron's salt
  blend) and was told to send the recipe and a thermos, "not hat."
- **Barnaby's disappearance (October 14–15, 1996)** — thirty years earlier, founder Barnaby Bell
  vanished from The Dizzy Clam on the night of the **Great Fog of '96**. The stove was cold, the door
  bolted inside, forty gallons of First Broth were left under a crust, and Old Bessie reportedly
  whistled twice at midnight. Nana tasted the pot next morning and judged from its heavy salt that
  Barnaby intended to come home. Gideon saw a stranger in a beige suit and white gloves at the back
  gate (BlandCo's 1996 corporate colors — suggestive, never proven). Harbor Tide Office records show
  the tide turned at 9:12 — the exact minute Old Bessie blew on Tuesday.
- **The Half-Broth note** — one stained index card of Barnaby's handwriting found under the prep
  table during Tuesday's clean-up; stolen from Marnie's office drawer overnight (unlocked, no broken
  glass) and returned unharmed after being borrowed by Toby Fizz for an iron-gall-ink / lemon-juice
  science-fair experiment. Toby made a photocopy for the inspector and hid the original behind brown
  sugar in Nana's sugar tin.
- **Locker B-14 and the brass key** — Gideon found a brass key stamped `Dizzy Clam, 1996` (taped inside
  his crab-pot float) opening a harbor locker by Pier 9, which Barnaby gave him along with a sealed
  envelope to open "when Old Bessie boils over by her own hand, with no fire lit." Because Tuesday's
  stove was off, Gideon treated the geyser as the condition being met and handed Marnie the envelope
  (serialized-drama). Separately, Toby won a **brass locker tag stamped B-14** on the game show
  `Cash or Chowder!` (from BlandCo's Pier 9 estate-sale prop lot), identifying *which* door Gideon's
  key fits — a tag, not a duplicate key.
- **The envelope's contents** — a ferry ticket to North Point Lighthouse for passenger `Marnie Bell`
  postmarked *yesterday* and signed by Barnaby, plus a note about bruising thyme and an invisible-ink
  back side revealed by steam that reads "Find the rice at low tide." (Science callback: iron-gall
  ink and acid/heat reveals, already established in `mystery`.)
- **BlandCo Chowder Barns** — corporate chain run by VP **Chad Brine**. Made a $1 acquisition offer
  for Pier 9 with an offer letter **dated six days before the geyser** and a pressure-valve-failure
  clause (surfaced in `extended-news` and `roundtable-debate`). Lost the `Harbor Clash` cook-off to
  Marnie **8.5 to 6.0** (taste 4.5–2.5, creativity 2–2, basket use 2–1.5) and responded with a
  **water-rights legal filing** at dusk Wednesday.
- **Nor'easter Nigel** — storm system with 30-knot NW winds (gusts near 45), four-foot swells, fog
  rolling in Wednesday night after 6 PM rain and thick fog after midnight, bringing 42°F lows
  (Nana predicts 12-degree drop and corroborates). Forced Harbor Council to postpone its Tuesday/Wednesday
  7 PM Pier 9 vote to **Thursday at 9 AM**. (Debate/extended-news lines saying "votes at seven" air
  *before* the postponement announced in `daily-recap`, so both are canonically true in sequence.)

### The ten recurring characters

Exact `cast` strings below are the keys used by `universe.mjs` for character identity and witness
matching. Across 30 recipes each character appears 5–7 times (Bix, Primm and Crumb anchor specific
formats so they never feel like interchangeable talking heads).

| Exact `cast` name | Role & age | Speech signature | Want & flaw | Secret / private knowledge | Key relationships |
| --- | --- | --- | --- | --- | --- |
| `Marnie Bell` | Chef-owner of The Dizzy Clam, late 20s | Brisk culinary metaphors, euphemisms for disasters ("voluntary reduction", "soup non grata"), stubborn pride | Prove she deserves her great-uncle's restaurant; refuses help until it hurts | Privately fears the recipe died with Barnaby; keeps Crumb's passed-inspection note as treasure | Protégé of Nana Saffron; best friend & boss of Milo Calloway; niece of Barnaby Bell; rival of Chad Brine; fond exasperation with Bix Rourke |
| `Milo Calloway` | Line cook / sous-chef and deadpan comic | Hyper-literal deadpan, dry catastrophe arithmetic, short punchy reversals | Keep the kitchen sane and his eyebrows intact; hates chaos but always stays for Marnie | Knew a ladle was near the relief valve and admitted it to Verity on live news | Best friend and sous-chef to Marnie; exasperated respect for Inspector Crumb; pantry history nerd |
| `Verity Vane` | Signal News anchor and profile interviewer (ch 02 / 10) | Crisp declaratives, explicit sourcing, surgical follow-ups, dry factual kickers | Deliver accurate local reporting with authority; addicted to being first with documents | Keeps producer-verified documents (the pre-dated BlandCo letter) and uses them precisely | Interviewer of Marnie, Nana and Chad; foil to Bix in cross-promos |
| `Bix Rourke` | Host of *After Hours* on Harbor One (ch 01 / 09) and off-air podcaster | Topical joke ladders, tags and callbacks, showbiz warmth masking neediness | Land a viral moment and keep guests likable; secretly craves sincere connection | Knows his corporate banter is thin; genuinely moved off-mic by Nana and Gideon | Friendly sparring partner of Marnie, Verity and Primm; mentor-ish hype man to Milo and Toby |
| `Nana Saffron` | Retired master saucier, 82 (born 1944; joined Barnaby at 19 in 1963) | Plain muscular imperatives, salt/tide proverbs, unimpressed deadpan ("Taste twice: hunger, then truth") | Pass on real craft and protect Marnie from shortcuts; impatient with vanity | Taught Barnaby to salt in 1968; tasted 1996's pot and knew he meant to return; hid nothing from love, only from fools | Mentor/grandmother figure to Marnie; respected elder to Milo, Toby and Bix; tolerates Crumb's literalism |
| `Gideon Gull` | Fisherman and Pier 9 old salt (runs skiff off the third piling) | Nautical units and superstition, salt-cured similes, long deflections when hiding an oath | Protect Barnaby's memory and keep BlandCo off the water; hoards secrets out of loyalty | Kept Barnaby's tide log and brass locker key for 30 years; saw the beige-suited man in 1996; gave Marnie the sealed envelope | Supplier of clams to The Dizzy Clam; married to Ruth since the hairpin incident of 1988; friends with Nana and Crumb | 
| `Prudence Primm` | Restaurant critic and food-law pedant / quizmaster | Pompous precision, legalistic vocabulary, cutting parallel insults ("library paste") | Hold taste and standards above commerce; terrified of being seen liking anything popular | Secretly delighted by Nana's cooking; carries a laminated respect for written municipal code | Adversary-debater of Chad Brine; grudging admirer of Milo's pantry nerve and Crumb's recall; co-hosts Cable 13 with Gideon |
| `Chad Brine` | VP of BlandCo Chowder Barns | Corporate euphemism ("broth synergy", "letter of ambient intent"), eager recovery after slips | Acquire Pier 9 cheaply and standardize its soup; allergic to unscripted authenticity | Knows BlandCo's $1 offer letter predated the geyser and estate-sale props came from Pier 9 | Corporate foil to Marnie and Primm; interview nemesis of Verity; game-show host rival to Toby |
| `Toby Fizz` | 12-year-old science-club president, kid documentarian and poll wrangler | Earnest curiosity, concrete science terms explained simply, cheerful rule-reading | Fund the Pier 9 Science Fund and prove kids' logic beats adult bluster; occasionally bends borrowing rules | Borrowed the Half-Broth note for iron-gall ink experiments and hid the original in Nana's sugar tin; found B-14 tag | Protégé of Nana Saffron (math-club helper); interviews Crumb and Bix; science sparring partner to Chad |
| `Lachlan Crumb` | Municipal health and safety inspector | Flat procedural citations of code 14-C, exact measurements, accidental tenderness | Enforce public health cleanly without exceptions; deeply sentimental about Tuesday family soup | Tasted the fountain soup off his hat brim and kept the washed hat; wrote himself an improper-garnish citation | Nemesis-with-respect of Marnie and Milo; admirer of Nana; befriended on camera by Toby Fizz |

### Canon timeline and cross-show causal web

Suggested in-universe order (different from spec-list array order — schedulers may interleave or
shuffle stand-alones around these anchor dates):

**Backstory (1962–1996)**
- 1962: Barnaby Bell opens The Dizzy Clam on Pier 9 and drops a copper ladle off the third piling
  "for the tide" (`podcast-discussion`). 1963: 19-year-old Nana joins the stove after trading soup
  insults with him (`interview`). 1968: Nana teaches him to salt (`interview`).
- 1988: Gideon drops his spare house keys off the third piling, hooks Ruth's brass hairpin (`podcast-discussion`).
- October 14–15, 1996: Great Fog; beige-suited stranger at back gate (`documentary`); Barnaby salts
  the last pot heavily and vanishes from a bolted kitchen (`interview`, `documentary`); Gideon keeps
  the locker key, sealed envelope and tide log (`serialized-drama`, `documentary`).

**Tuesday — Opening Day and the Geyser**
1. Morning: Nana and Marnie have history over the stove (evergreen `cooking-show` can air here or
   Thursday); `late-night-talk` references earlier prep — main morning anchor is **news-bulletin**
   (live 9:12 eruption reported on ch 02; eight gallons, Crumb's hat, ladle near valve, BlandCo's $1
   offer and beige mop).
2. Late morning: **sitcom** — Crumb's note gives until 4 PM for fifty bowls; pantry chowder with
   Nana's salt tin passes re-inspection. **mini-documentary** — Toby films Crumb's hat and confession.
   **educational-explainer** — Milo and Toby explain steam pressure and emulsions using the geyser.
   **trivia-show** — Crumb cites code 14-C "airborne garnish" he drafted at 9:40 AM with steaming trousers.
3. Evening (Tuesday ~6 PM): **weather-report** — current offshore winds 30 knots with gusts near 45
   and four-foot swells; Nor'easter Nigel named and tracking to park off Pier 9 **tomorrow (Wednesday)
   by seven**, rain Wednesday near 6 PM and thick fog by midnight (which is why Wednesday night's
   `serialized-drama` rolls through fog and Wednesday's `daily-recap` announces tonight's fog and
   gusts, matching Nana's folk barometer).
   **vertical-short**, **sketch-comedy** (BlandCo street focus group), **fictional-ad** (fog-in-a-jar
   spot funding Marnie's repair bills), **game-show** (Toby wins B-14 tag from BlandCo props),
   **product-review** (gadgets tested to equip Marnie's battered kitchen), **stand-up-comedy** (club
   night with Milo riffing on opening day).
4. 11 PM: **late-night-talk** — Marnie admits on live TV that a ladle sat by the valve (canon change:
   public admission beyond Verity's "witnesses mention"), runs audience `!vote` on tomorrow's
   special (A classic, B smoked cod, C oatmeal), and challenges Chad Brine to a cook-off at Pier 9.

**Wednesday — Fallout, Cook-off, Theft and Fog**
1. Morning: **extended-news** (pre-dated offer letter revealed) and **roundtable-debate** (motion to
   sell Pier 9 for $1; Council still expected to vote at seven; viewers `!vote YES/NO`). **interview**
   (Nana tells Verity about 1963, the 1996 salt clue and the third-piling tide-brick tin box — this
   location clue remains separate from Gideon's locker key and drives future stories). **documentary**
   on ch 03 (Barnaby history, Gideon's beige-suit account and tide-log quote "The broth is not a recipe.
   It is a clock").
2. Overnight Tuesday→Wednesday (reported Wednesday afternoon): Half-Broth note vanishes from Marnie's
   unlocked drawer → **mystery** solves it Wednesday afternoon (Toby, iron-gall ink, lemon, photocopy,
   Nana's sugar tin; zero arrests, stern ethics talk + extra credit).
3. Afternoon: **competition-show** (`Harbor Clash`) — Marnie wins 8.5–6 using low-heat roux control she
   learned after Tuesday's flare-ups; Chad's water-rights filing follows at dusk.
4. Late afternoon / dusk: **daily-recap** — Council postpones Pier 9 sale vote to Thursday 9 AM over
   fog safety; Crumb reports cook-off result, water-rights claim, recovered note and hat on his desk;
   Pip Vale's ferries full of seal-watchers; fog advisory tonight. **podcast-discussion** (Bix's quiet
   off-air talk with Gideon on the week's bell and Barnaby's ladle — can air late afternoon or
   syndicated evening). **public-access** (Cable 13 community notices for Thursday bingo, Saturday
   clean-up, Sunday bake sale — references no unresolved spoilers). **kids-educational** on Day School
   and **behind-the-scenes** on Harbor One fit as early-evening educational/entertainment strips.
5. Wednesday night (fog rolling in): **serialized-drama** — Marnie confronts Gideon after seeing his
   `documentary` testimony; he surrenders the key's secret and envelope; she finds the ferry ticket
   postmarked *yesterday* signed by Barnaby. **viewer-controlled-adventure** — same Wednesday night
   framing as Pier 9's eve-of-council special; chat votes on tomorrow's special (A Midnight Tide 62%
   beats B Nana's Classic); Branch A payoff ends with the single grain of rice and "Find the rice at
   low tide" message, teeing up the next viewer poll (A row to lighthouse vs B dig at piling three).

**Interactive branch discipline for producers**
- For a real broadcast run of `viewer-controlled-adventure`, author **two prepared episodes** sharing
  the opening/pitch lines and diverging at the poll result (Branch A as scripted above; Branch B
  playing Nana's Classic and its own honest consequence). Keep one shared `pollId` and separate
  `episodeId`s, register only each episode's proposed canon events in `universe.mjs`, and let
  `createAudience`'s winner callback (`station.take` + `universe.publish`) commit only the winner.
  The example `lines` in `recipes` are a complete, self-contained Branch-A-winning short episode so
  it also plays and renders perfectly on its own offline.

---

## 4. Authoring rules for new scripts and rewrites

These rules apply whether a human types in `produce.html`, a rule-based worker fills a template, or
an LLM writes a fresh episode from one of these recipes.

### 4.1 The `guidance` micro-format

Every `guidance` string in `lib/shows.mjs` uses seven labeled clauses in the same order so humans
can skim and machines can slice:

- `PURPOSE:` audience, tone and the promise of the format on a specific channel.
- `STRUCTURE:` the ordered architecture and how `beats` map to dialogue (and which part is allowed
  to be nonlinear or non-conflict-based, e.g. kishōtenketsu or pure sketch heightening).
- `DIALOGUE:` what `speaker: 0` (`cast[0]`) and `speaker: 1` (`cast[1]`) each sound like, who leads,
  and how follow-ups/interruptions/corrections work.
- `PERFORMANCE:` delivery tempo, pauses, reaction beats and duration intent.
- `COVERAGE & GRAPHICS:` what `shot: 'auto'` + `shotPlan` does with this format's line lengths and
  which phrases support lower thirds, scoreboards, fact cards or poll bars.
- `CONTINUITY & ENDING:` canon facts used or changed, cross-recipe handoffs by `id`, and ending rule
  (kicker, sign-off, button, cliffhanger, loop or tag).
- `QUALITY BAR:` format-specific anti-cliché and truthfulness tests.

When prompting a writer model to produce a new episode for one of these formats, pass:
1. The full `guidance` string and `beats` array.
2. The universe bible slice for the selected `cast` characters (speech signature, current goal and
   only the facts those characters plausibly know — witness filtering!).
3. Relevant canon events from `universe.mjs` marked as `published` vs `proposed` (never let characters
   cite an unpublished draft or an unselected branch as having happened).
4. The hard output schema in §1 and the deterministic checks in §5.

### 4.2 Line text and character limits (what actually renders)

- **Pure spoken words only.** Never put `[laughs]`, `(beat)`, `*slams pot*` or camera directions in
  `text`. `tv-frame.mjs` draws `line.text` verbatim into captions and pages long strings across
  multiple screens — parentheticals read as nonsense out loud and crowd captions.
- **Maximum 90 characters per line.** Our pack sits at 4–90 characters (aim for 45–85 in new writing).
  Short interjections (`"Why?"`, `"Western!"`) are powerful rhythm changers when surrounded by longer
  lines, provided durations stay 3–4s.
- **Three clauses maximum — better two.** Long 90-character packing tends to put the funniest word
  in the middle instead of at the end. Land punchlines on their last 2–4 words.

### 4.3 Choosing `duration` (3–8s) so QA never flags pace or captions

`scripts/review.mjs` (documented in `docs/qa.md`) checks each line:

- `pace` warning when `wpm = words * 60 / duration` is **> 210**, or **< 60 while `duration >= 5`**.
- `caption` warning when `Array.from(text).length / duration > 20` characters/s, or measured text
  exceeds **two 1104px rows at bold 29px Arial**.
- `repeat` warning when a normalized line (case/spacing/punctuation stripped) appeared earlier in
  the same episode. Reword callbacks instead of pasting the exact same sentence twice.
- `hold` / `reaction` / `camera` checks run on resolved `shotPlan` results. With `shot: 'auto'` on
  every line and no more than two consecutive lines by the same speaker (each ≤ 8s), `shotPlan`
  naturally cuts between singles and wides and never holds one shot beyond 20 seconds.

A deterministic duration helper that satisfies both `wpm` and `cps` for normal English dialogue:

```js
function durationFor(text) {
  const len = Array.from(text).length;
  const words = text.trim().split(/\s+/).length;
  let d = Math.max(3, Math.min(8, Math.round(len / 13.5)));
  while (d < 8 && len / d > 17) d++;                 // keep <= 17 code points/s
  while (d < 8 && (words * 60) / d > 195) d++;       // keep <= 195 wpm
  if (d >= 5 && (words * 60) / d < 65) {             // stay >= 65 wpm on lines of 5s+
    d = Math.max(3, Math.floor((words * 60) / 65));
    while (d < 8 && len / d > 17) d++;
  }
  return Math.max(3, Math.min(8, d));
}
```

When real or imported audio is attached later, the audio pipeline may adjust line durations to match
recorded speech; our durations are the deterministic speech-free default required by the mission.

### 4.4 Speaker discipline (`cast`, `speaker`, `shot`)

- `cast` has two names. `cast[0]` is speaker `0` and sits left; `cast[1]` is speaker `1` and sits right.
- Never assign a third character's line to `speaker: 2` — there is no seat 2. If Inspector Crumb speaks
  in a scene between Marnie and Milo, write his line as reported speech or a note read aloud by one
  of the two cast members (as `sitcom` does: Crumb's note is read by Milo).
- Keep both characters on-mic: each speaks at least 5 times in our scripts, and consecutive runs by
  one speaker never exceed 2 lines. Even `stand-up-comedy` is written as a two-comic double-bill with
  host/guest exchanges so `shotPlan` has natural visual variety.
- Give each character lines only that character would know at that point in the timeline (see the
  knowledge rules in §3 — e.g. before `late-night-talk`, Marnie has not publicly admitted the ladle;
  before `serialized-drama`, only Gideon knows the envelope's oath condition).

### 4.5 Interactive scripts and canon safety

- Treat `!vote A`, `!vote B`, `!next`, etc. in dialogue strictly as viewer-facing instructions spoken
  by characters or hosts. Never parse dialogue as commands.
- For branching adventures, prepare one complete episode per branch ahead of time. Do not put
  multiple mutually exclusive outcomes sequentially inside one linear `lines` array (that would
  show characters living two contradictory outcomes back-to-back). Our example script presents
  the poll and then plays **one** winning branch (Branch A, 62%) to a complete ending.
- Only published winners commit events. Proposed events in `universe.mjs` stay `proposed` until
  `publish(episodeId, pollId)` commits the matching `pollId` — and that operation is idempotent.

### 4.6 Procedural batch production and repetition avoidance

When expanding a recipe into a season (for example with `expandSeason` in `lib/season.mjs`, documented
in `docs/season.md`):

- **Do not** produce a season by changing only `{{topic}}` inside otherwise identical lines. Our QA
  flags half-reused dialogue, and audiences bounce off interchangeable scripts.
- Use recipes as *structure*, not as strings to find-and-replace: keep `guidance` and `beats`, then
  generate fresh per-episode premises with distinct (a) inciting objects, (b) character pairings from
  the ten-person ensemble, (c) cold-open modes (statistic, contradiction, mid-argument, sensory image,
  direct viewer question), (d) reversals (goal achieved wrongly, goal failed rightly, third party
  changes stakes, reveal that recontextualizes Act I), and (e) ending types (tag punchline, warm
  resolve, hard cliffhanger, ironic reversal, poll handoff).
- Keep a rolling window of the last 20 episode titles and line corpora. Reject new lines sharing
  4-gram phrases with more than two prior lines, repeated `title` patterns (`X: The Y Z` more than
  twice in a row) and reused opening clauses. Re-check `kind` balance if scheduling by genre block.
- Respect character arcs: small canonical changes should accumulate (e.g. Marnie publicly admitting
  the ladle on `late-night-talk` makes her less defensive in `interview` and better on low heat in
  `cooking-show` and `competition-show`). Serialize *earned* change, not random amnesia.

### 4.7 Why formats map to five `kind` values

RizzTV has five studio backdrops and five station genres (`news`, `talk`, `comedy`, `game`,
`documentary`). Twenty-five of the 30 specification formats are straightforward; five are mapped
deliberately to fit station branding in `lib/network.mjs`:

| Spec format | Chosen `kind` | Why |
| --- | --- | --- |
| 9. Roundtable debate | `news` | Public-affairs debate belongs on Signal News (02) and Test Pattern (10). |
| 11. Serialized drama | `talk` | Moonlit skyline set suits nocturnal prestige drama on After Hours / Harbor One. |
| 17. Product review & 16. Cooking show | `talk` | Two presenters demonstrating and comparing at studio counter/desks. |
| 19. Children's educational show | `documentary` | Lands on Day School (06) and Field Notes (03), which are `documentary` channels. |
| 20. Science fiction anthology | `comedy` | Orbit (07), the speculative-fiction station, is typed `comedy` in network brands. |
| 21. Mystery | `documentary` | Investigative true-crime-style reconstruction with evidence cards fits Field Notes. |
| 27. Station promo & 30. Experimental variety | `game` | High-energy marquee staging on Playhouse (05) and Quickfire (08) suits bright variety/promo spectacle. |

---

## 5. Verification performed and reproducible commands

All verification ran locally with Node ESM and no network providers, credentials or downloads.
Scratch outputs and renders were written under gitignored `data/tmp/` (`TMPDIR=$PWD/data/tmp`).

### Structural and contract checks (all passed)

- `recipes.length === 30`, unique IDs matching `/^[a-zA-Z0-9_-]{1,96}$/`, unique titles.
- Every recipe has exactly the keys `id,title,kind,guidance,beats,cast,lines`; every line has exactly `speaker,text,duration,shot`.
- `kind` in `news|talk|comedy|game|documentary`; distribution: `news` 5, `talk` 7, `comedy` 6, `game` 6, `documentary` 6.
- Every `cast` has exactly two names ≤ 48 chars from the ten-character ensemble; every `guidance` is a string (1,445–1,903 chars); every `beats` is a non-empty string array (5–6 items).
- Every line: `speaker` is 0 or 1; `text` is trimmed, single-line and 4–90 characters; `duration` is 3–7s (within required 3–8s); `shot` is exactly `'auto'`.
- Every recipe passes `episode()` from `lib/network.mjs` (the exact validator `server/network.mjs` runs on `recipes` at startup).
- `seed([...pilots, ...recipes], 0)` produces 35 episodes and 10 enabled stations with non-empty playlists (6–8 items per station).
- Max consecutive speaker run is ≤ 2 on all 30 recipes; every character speaks at least 5 lines per episode.
- Zero duplicate normalized lines within an episode and zero across the entire 469-line pack.
- Direct-address audit: no character addresses themselves by name except explicit broadcast self-introductions/sign-offs.
- Scorecard math verified in dialogue: `trivia-show` 4 + 5 = 9; `competition-show` 4.5+2+2 = 8.5 vs 2.5+2+1.5 = 6.0.

### Live server and visual/camera QA

1. Instantiated `createNetwork(tempDir, ...)` from `server/network.mjs` and called its handler with a mock
   `GET /api/recipes`: returned HTTP 200 with 35 recipes (5 pilots + 30 recipes), confirming the startup
   `await import('../lib/shows.mjs')` + `forEach(validateEpisode)` path succeeds and does not fall back to pilots-only.
2. Ran the project's official visual/camera/caption reviewer against `lib/shows.mjs`:

```sh
TMPDIR=$PWD/data/tmp node scripts/review.mjs --out data/tmp/review-shows --strict
# Output: 30 episodes; 0 errors, 0 warnings.
```

   Zero `pace`, `repeat`, `hold`, `reaction`, `caption` or `camera` warnings across all 30 scripts.
   We also rendered full 1280×720 frames with `@napi-rs/canvas` and visually inspected contact sheets
   (`news-bulletin`, `sitcom`, plus a full-resolution single frame): captions fit two rows above the
   lower-third bar, nameplates match `cast[speaker]`, `FICTION · SYNTHETIC` and station branding render
   cleanly, and shots alternate between `wide`, `left` and `right`.

To re-run checks yourself from the repository root:

```sh
node --input-type=module -e '
import { recipes } from "./lib/shows.mjs";
import { episode, seed } from "./lib/network.mjs";
const kinds = new Set(["news","talk","comedy","game","documentary"]);
if (recipes.length !== 30) throw new Error("want 30");
const ids = new Set();
for (const r of recipes) {
  episode(r); // full network contract validation
  if (!kinds.has(r.kind)) throw new Error("kind: " + r.id);
  if (ids.has(r.id)) throw new Error("dup id: " + r.id);
  ids.add(r.id);
  if (typeof r.guidance !== "string" || !r.guidance.trim()) throw new Error("guidance: " + r.id);
  if (!Array.isArray(r.beats) || !r.beats.every(b => typeof b === "string" && b.trim())) throw new Error("beats: " + r.id);
  for (const l of r.lines) {
    if (![0,1].includes(l.speaker)) throw new Error("speaker: " + r.id);
    if (typeof l.text !== "string" || !l.text.trim() || l.text.length > 90) throw new Error("text: " + l.text);
    if (l.duration < 3 || l.duration > 8) throw new Error("duration: " + r.id);
    if (l.shot !== "auto") throw new Error("shot: " + l.shot);
  }
}
const net = seed(recipes, 0);
if (net.stations.some(s => !s.playlist.length)) throw new Error("empty station playlist");
const secs = recipes.reduce((a, r) => a + r.lines.reduce((x, l) => x + l.duration, 0), 0);
console.log("All recipe checks passed:", recipes.length, "recipes; runtime:", secs, "s");
'
TMPDIR=$PWD/data/tmp node scripts/review.mjs --out data/tmp/review-shows --strict
```

---

## 6. Complete index of the 30 recipes

Ordered exactly by the specification list (News bulletin through Experimental variety show).

| # | Specification format | Recipe `id` | Episode `title` | `kind` | `cast` (speaker 0 / speaker 1) | Lines | Runtime |
| ---: | --- | --- | --- | --- | --- | ---: | ---: |
| 1 | News bulletin | `news-bulletin` | Chowder Geyser Erupts on Lantern Bay Pier | `news` | Verity Vane / Milo Calloway | 15 | 90s |
| 2 | Extended news program | `extended-news` | Special Report: One Dollar for the Pier | `news` | Verity Vane / Chad Brine | 15 | 83s |
| 3 | Weather report | `weather-report` | Nor'easter Nigel and the Chowder Barometer | `news` | Gideon Gull / Nana Saffron | 14 | 76s |
| 4 | Documentary | `documentary` | Old Bessie: Thirty Years of Steam and Silence | `documentary` | Prudence Primm / Gideon Gull | 15 | 83s |
| 5 | Mini-documentary | `mini-documentary` | The Hat That Became a Bowl | `documentary` | Toby Fizz / Lachlan Crumb | 15 | 70s |
| 6 | Educational explainer | `educational-explainer` | Why Soup Explodes: Pressure, Starch, and Steam | `documentary` | Milo Calloway / Toby Fizz | 15 | 84s |
| 7 | Late-night talk show | `late-night-talk` | After Hours: The Bisque Strikes Back | `talk` | Bix Rourke / Marnie Bell | 15 | 74s |
| 8 | Interview | `interview` | The Woman Who Salted 1996 | `talk` | Verity Vane / Nana Saffron | 17 | 82s |
| 9 | Roundtable debate | `roundtable-debate` | Resolved: Sell the Pier for One Dollar | `news` | Prudence Primm / Chad Brine | 15 | 78s |
| 10 | Sitcom | `sitcom` | The Soup Also Rises | `comedy` | Marnie Bell / Milo Calloway | 16 | 86s |
| 11 | Serialized drama | `serialized-drama` | The Envelope Postmarked Yesterday | `talk` | Marnie Bell / Gideon Gull | 16 | 84s |
| 12 | Sketch comedy | `sketch-comedy` | The Beige Beverage Focus Group | `comedy` | Chad Brine / Gideon Gull | 16 | 73s |
| 13 | Stand-up comedy | `stand-up-comedy` | Two Comics, One Ladle | `comedy` | Bix Rourke / Milo Calloway | 15 | 78s |
| 14 | Game show | `game-show` | Cash or Chowder! | `game` | Chad Brine / Toby Fizz | 16 | 83s |
| 15 | Trivia show | `trivia-show` | The Big Brine Quiz | `game` | Prudence Primm / Lachlan Crumb | 16 | 86s |
| 16 | Cooking show | `cooking-show` | Clam Chowder Without Felony Charges | `talk` | Nana Saffron / Marnie Bell | 17 | 100s |
| 17 | Product review | `product-review` | Three Gadgets, One Wooden Spoon | `talk` | Prudence Primm / Milo Calloway | 17 | 79s |
| 18 | Fictional advertisement | `fictional-ad` | Barnaby's Fog-in-a-Jar! | `comedy` | Marnie Bell / Toby Fizz | 16 | 79s |
| 19 | Children's educational show | `kids-educational` | Counting Clams with Nana | `documentary` | Nana Saffron / Toby Fizz | 16 | 87s |
| 20 | Science fiction anthology | `sci-fi-anthology` | The Stockpot at the End of Tomorrow | `comedy` | Gideon Gull / Milo Calloway | 15 | 85s |
| 21 | Mystery | `mystery` | Who Swiped the Half-Broth Note? | `documentary` | Lachlan Crumb / Nana Saffron | 17 | 89s |
| 22 | Viewer-controlled adventure | `viewer-controlled-adventure` | You Choose the Last Bowl | `game` | Marnie Bell / Toby Fizz | 16 | 78s |
| 23 | Competition show | `competition-show` | Harbor Clash: Mystery Basket Showdown | `game` | Marnie Bell / Chad Brine | 16 | 75s |
| 24 | Podcast-style discussion | `podcast-discussion` | Two Mics and a Tide Chart | `talk` | Bix Rourke / Gideon Gull | 16 | 75s |
| 25 | Daily recap | `daily-recap` | Lantern Bay Tonight: What You Missed | `news` | Verity Vane / Lachlan Crumb | 15 | 72s |
| 26 | Behind-the-scenes program | `behind-the-scenes` | How We Faked the Geyser (We Didn't) | `documentary` | Bix Rourke / Chad Brine | 16 | 80s |
| 27 | Station promo | `station-promo` | Ten Channels, One Pier | `game` | Verity Vane / Bix Rourke | 15 | 71s |
| 28 | Short-form vertical video | `vertical-short` | Rating Soup While the Inspector Watches | `comedy` | Milo Calloway / Lachlan Crumb | 15 | 69s |
| 29 | Public-access television | `public-access` | Cable Access 13: Soup and Tides | `talk` | Gideon Gull / Prudence Primm | 15 | 74s |
| 30 | Experimental variety show | `experimental-variety` | Overture for Ladle, Foghorn and Time | `game` | Bix Rourke / Nana Saffron | 16 | 72s |

Total across the 30 example scripts: **469 lines** and **2395 seconds** (39m 55s) of ready-to-render, offline dialogue.

### Suggested daypart strips using the seeded stations

Because `seed()` automatically fills every station's playlist by `kind`, all ten stations are
immediately playable offline. For a themed program block, schedule these chains back-to-back:

- **Harbor One / After Hours (talk, ch 01 & 09):** `late-night-talk` → `interview` → `serialized-drama` → `podcast-discussion` → `public-access` (plus `cooking-show` and `product-review` daytime strips).
- **Signal News / Test Pattern (news, ch 02 & 10):** `news-bulletin` → `extended-news` → `roundtable-debate` → `daily-recap`, with `weather-report` between news items.
- **Field Notes / Day School (documentary, ch 03 & 06):** `documentary` → `mini-documentary` → `educational-explainer` → `mystery` → `behind-the-scenes` (and `kids-educational` on Day School daytime).
- **Punchline / Orbit (comedy, ch 04 & 07):** `sitcom` → `sketch-comedy` → `stand-up-comedy` → `fictional-ad` → `vertical-short` (Orbit block highlights `sci-fi-anthology`).
- **Playhouse / Quickfire (game, ch 05 & 08):** `game-show` → `trivia-show` → `competition-show` → `viewer-adventure` (pair each interactive vote with a second prepared branch episode via `/control.html` audience controls).
