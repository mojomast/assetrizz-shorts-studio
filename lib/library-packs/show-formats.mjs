// Twelve reusable show-format records. They complement the 30 screenplay
// recipes in lib/shows.mjs with structural, pacing, graphics, cast, continuity
// and fallback contracts; compileShowFormat() in lib/creative-pack.mjs turns
// each record into a validated storyboard episode.
export const showFormats = [
  {
    id: 'sitcom-cold-open', title: 'Cold-open sitcom', genre: 'comedy',
    logline: 'A ninety-second multi-cam scene that opens mid-disaster, escalates one comic game and nails a callback tag.',
    stage: { location: 'apartment', lighting: 'day' },
    structure: [
      { name: 'Cold open', share: 0.15, speaker: 0, purpose: 'Drop the audience into an already-wrong situation before any setup.', sample: 'Why is the smoke alarm wearing a chef hat?' },
      { name: 'Title button', share: 0.10, speaker: 1, purpose: 'Land one sharp button line, then let the visual gag hold for a beat.', sample: 'Because nobody else in this kitchen would take the job.' },
      { name: 'A-plot escalation', share: 0.25, speaker: 0, purpose: 'The lead doubles down on a fix that makes the original problem worse.', sample: 'We simply serve dinner before anyone notices the kitchen is closed.' },
      { name: 'B-plot collision', share: 0.25, speaker: 1, purpose: 'The secondary want crashes into the A-plot and raises the stakes.', sample: 'The guests already noticed. They are outside holding a scorecard.' },
      { name: 'Tag & callback', share: 0.25, speaker: 2, purpose: 'Resolve enough to reset the room, then call back the cold-open prop.', sample: 'Next time, let the smoke alarm keep the hat.' }
    ],
    pacing: { targetSeconds: 96, avgLineSeconds: 4.2, cutEverySeconds: 2.4, energy: 0.78 },
    graphics: { cueTypes: ['bumper', 'lower-third', 'credits'], note: 'Minimal overlays: title bumper, one character strap and closing credits.' },
    cast: { size: 3, roles: ['lead', 'foil', 'wildcard'], chemistry: 'Long-suffering lead against an immovable foil, with a wildcard who states the obvious.' },
    continuity: { serialized: false, carries: ['running-gag', 'apartment-set'], payoff: 'The cold-open prop returns in the tag and becomes the next episode’s running gag.' },
    fallback: { trigger: 'Cold open tests flat with the audience', plan: 'Open directly on the inciting incident and move the button line into the tag.' }
  },
  {
    id: 'mockumentary-confessional', title: 'Mockumentary confessional', genre: 'comedy',
    logline: 'Talking-head confessions interrupt a workplace crisis so characters can incriminate themselves with a straight face.',
    stage: { location: 'cafe', lighting: 'day' },
    structure: [
      { name: 'Confessional hook', share: 0.12, speaker: 0, purpose: 'A character explains the crisis directly to camera, already wrong about it.', sample: 'We run a calm cafe. The goat in the display case is a temporary hire.' },
      { name: 'Workplace action', share: 0.24, speaker: 1, purpose: 'Show the same claim failing in action while the ensemble scrambles.', sample: 'Nobody move. The health inspector is still two blocks away.' },
      { name: 'Talking-head aside', share: 0.18, speaker: 2, purpose: 'A second character contradicts the first confession in a hushed interview.', sample: 'The goat was my idea. I stand by the goat.' },
      { name: 'Escalating mishap', share: 0.26, speaker: 0, purpose: 'The cover story compounds with a second visitor and a louder complication.', sample: 'That is not a health inspector. That is the health inspector’s mother.' },
      { name: 'Group confessional button', share: 0.20, speaker: 1, purpose: 'All three confess the same tiny lie, then freeze in awkward silence.', sample: 'We all knew about the goat. The goat knew about us.' }
    ],
    pacing: { targetSeconds: 84, avgLineSeconds: 4.6, cutEverySeconds: 3.2, energy: 0.55 },
    graphics: { cueTypes: ['lower-third', 'location', 'credits'], note: 'Lower thirds carry name and job title; location card sets the workplace.' },
    cast: { size: 3, roles: ['deadpan-lead', 'camera-confidant', 'chaos-agent'], chemistry: 'The deadpan lead thinks they are in charge; the confidant knows better; the chaos agent is unbothered.' },
    continuity: { serialized: true, carries: ['workplace-canon', 'interview-chair'], payoff: 'Every confessional becomes a witness statement that future episodes can contradict.' },
    fallback: { trigger: 'A confessional runs long or the ensemble cannot assemble', plan: 'Cut to a narrator-read memo over the empty set, then resume action.' }
  },
  {
    id: 'live-breaking-desk', title: 'Live breaking desk', genre: 'news',
    logline: 'A rolling sixty-second bulletin that stacks the lead, a live cross, one number and a kicker while staying inside confirmed facts.',
    stage: { location: 'studio', lighting: 'night' },
    structure: [
      { name: 'Urgent lead', share: 0.12, speaker: 0, purpose: 'Answer who, what, when and where in two declarative sentences.', sample: 'Officials confirm the pier reopened at nine tonight after a full safety check.' },
      { name: 'Live location cross', share: 0.22, speaker: 1, purpose: 'The field correspondent reports only what the camera can see.', sample: 'Crews have stacked the last barrier on the left while the queue keeps growing.' },
      { name: 'One confirmed number', share: 0.20, speaker: 0, purpose: 'Put a single sourced number on screen and attribute it aloud.', sample: 'Harbor ledgers show thirty-two stalls open, up from twelve this morning.' },
      { name: 'Expert or official hit', share: 0.24, speaker: 1, purpose: 'A short attributed explanation of what happens next, not speculation.', sample: 'The tide office says the next high-water window begins just after midnight.' },
      { name: 'Kicker and toss', share: 0.22, speaker: 0, purpose: 'Close on a human detail, reset the ticker and toss to continuing coverage.', sample: 'The first customer ordered chowder before the ribbon was fully cut. Back to you.' }
    ],
    pacing: { targetSeconds: 60, avgLineSeconds: 3.8, cutEverySeconds: 1.8, energy: 0.9 },
    graphics: { cueTypes: ['ticker', 'location', 'chart', 'clock', 'coming-up'], note: 'Ticker runs throughout; location, chart, clock and coming-up cards rotate on the strap layer.' },
    cast: { size: 2, roles: ['anchor', 'field-correspondent'], chemistry: 'Anchor keeps the spine and attribution; correspondent supplies scene detail without editorializing.' },
    continuity: { serialized: true, carries: ['developing-story', 'verified-sourcing'], payoff: 'Each confirmed fact becomes the baseline the next bulletin must re-verify.' },
    fallback: { trigger: 'Live cross drops or a fact is unconfirmed', plan: 'Read the wire script from the desk over a standby card; never speculate beyond confirmed copy.' }
  },
  {
    id: 'election-night-special', title: 'Election night special', genre: 'news',
    logline: 'A two-minute results special that explains the stakes, tracks the count, argues the meaning and declares only what the numbers support.',
    stage: { location: 'studio', lighting: 'night' },
    structure: [
      { name: 'Explainer setup', share: 0.12, speaker: 0, purpose: 'State the question voters decided and the threshold for winning.', sample: 'One harbor council seat, four of seven districts reporting so far.' },
      { name: 'Poll-close countdown', share: 0.14, speaker: 1, purpose: 'Mark the remaining window for last ballots with a hard countdown.', sample: 'Two remote boxes still close at ten. Nothing is final until both are sealed.' },
      { name: 'Race-board calls', share: 0.28, speaker: 0, purpose: 'Read called races and margins with explicit sourcing and caveats.', sample: 'District three is called for the incumbent by four hundred and twelve votes.' },
      { name: 'Panel clash', share: 0.26, speaker: 2, purpose: 'Analyst and correspondent test what the margin means without calling uncalled races.', sample: 'The dock wards swung late, so the council coalition may still shift.' },
      { name: 'Declaration and what next', share: 0.20, speaker: 0, purpose: 'Summarize the standings, name the next update time and close cleanly.', sample: 'We have called four of seven districts. Our next update is at eleven.' }
    ],
    pacing: { targetSeconds: 120, avgLineSeconds: 4.4, cutEverySeconds: 2.2, energy: 0.82 },
    graphics: { cueTypes: ['lower-third', 'scoreboard', 'chart', 'countdown'], note: 'Scoreboard carries stay/sell totals while chart and countdown share the strap layer.' },
    cast: { size: 3, roles: ['anchor', 'analyst', 'correspondent'], chemistry: 'Anchor controls the board; analyst reads meaning; correspondent reports from the counting room.' },
    continuity: { serialized: true, carries: ['call-status', 'caveat-language'], payoff: 'Called and uncalled districts remain on record for the next special.' },
    fallback: { trigger: 'A race is too close to call', plan: 'Hold the undecided board, say “too close to call”, and hand to the analyst for outstanding districts.' }
  },
  {
    id: 'panel-debate-moderated', title: 'Moderated panel debate', genre: 'news',
    logline: 'A structured debate that gives two advocates equal ground, forces cross-examination and resolves with an audience vote.',
    stage: { location: 'studio', lighting: 'day' },
    structure: [
      { name: 'Motion stated', share: 0.12, speaker: 0, purpose: 'Moderator reads the motion and the speaking order without editorializing.', sample: 'The motion before the panel: Pier 9 should remain a public market.' },
      { name: 'Opening statements', share: 0.22, speaker: 1, purpose: 'Advocate A frames the strongest case in one uninterrupted statement.', sample: 'Public stalls kept thirty families in business through the slow winter.' },
      { name: 'Cross-examination', share: 0.28, speaker: 2, purpose: 'Advocate B tests one claim and offers the counter-case with a receipt.', sample: 'Then why did the market miss two lease payments in the same winter?' },
      { name: 'Fact-check card', share: 0.16, speaker: 0, purpose: 'Moderator reads the verified figure on screen and corrects any overreach.', sample: 'The ledger confirms both claims: thirty stallholders and two late payments.' },
      { name: 'Audience vote and closing', share: 0.22, speaker: 1, purpose: 'Each advocate gets one closing sentence before the vote prompt appears.', sample: 'Whatever you vote tonight, make the market publish its books.' }
    ],
    pacing: { targetSeconds: 110, avgLineSeconds: 4.8, cutEverySeconds: 2.8, energy: 0.72 },
    graphics: { cueTypes: ['lower-third', 'chart', 'clock', 'credits'], note: 'Chart shows the verified split; clock tracks answer time; lower thirds name each advocate.' },
    cast: { size: 3, roles: ['moderator', 'advocate-a', 'advocate-b'], chemistry: 'Moderator is calm and procedural; both advocates are prepared, specific and never personally cruel.' },
    continuity: { serialized: false, carries: ['prior-vote-result'], payoff: 'The closing vote becomes the mandate cited in the next debate.' },
    fallback: { trigger: 'Advocates talk over each other', plan: 'Moderator summarizes both positions in fifteen seconds and moves straight to closing statements.' }
  },
  {
    id: 'mystery-evidence-board', title: 'Evidence-board mystery', genre: 'documentary',
    logline: 'A clue-forward mystery that lays out three pieces of evidence, tests a witness and reveals the one detail that changes the story.',
    stage: { location: 'library', lighting: 'night' },
    structure: [
      { name: 'Cold question', share: 0.14, speaker: 0, purpose: 'Pose one answerable question and one unexplained physical fact.', sample: 'The back door was bolted from inside, yet the ledger shows a visitor at nine.' },
      { name: 'Three clue cards', share: 0.24, speaker: 0, purpose: 'Walk through three clues in order, giving each a visible card.', sample: 'Clue one: salt on the sill. Clue two: a torn ferry stub. Clue three: wet ink.' },
      { name: 'Witness interview', share: 0.24, speaker: 1, purpose: 'The witness gives a partial account that conflicts with one clue card.', sample: 'I never went past the kitchen. The tide chart on the wall was already marked.' },
      { name: 'Reconstruction', share: 0.22, speaker: 0, purpose: 'Re-enact the timeline aloud, showing where the witness account breaks.', sample: 'If the chart was marked before six, the visitor arrived while the stove was cold.' },
      { name: 'Reveal and motive', share: 0.16, speaker: 1, purpose: 'One reveal reframes the clues; state the motive without a forced confession.', sample: 'I moved the ledger to protect the recipe, not the money. I am sorry.' }
    ],
    pacing: { targetSeconds: 100, avgLineSeconds: 4.5, cutEverySeconds: 3.4, energy: 0.5 },
    graphics: { cueTypes: ['location', 'explainer', 'lower-third', 'chart'], note: 'Location cards date each chapter; explainer cards carry the numbered clue text.' },
    cast: { size: 2, roles: ['investigator', 'witness'], chemistry: 'Investigator is patient and literal; witness is defensive, specific and hiding one embarrassingly small motive.' },
    continuity: { serialized: true, carries: ['clue-of-the-week', 'withheld-evidence'], payoff: 'One clue card is left pinned for the next case to pick up.' },
    fallback: { trigger: 'A witness interview cannot be recorded', plan: 'The investigator walks the evidence board solo while a narrator re-enactment card fills the gap.' }
  },
  {
    id: 'quiz-show-buzzer', title: 'Quiz show buzzer round', genre: 'game',
    logline: 'A rapid-fire quiz round with clear rules, visible scores, a bonus category and one decisive final question.',
    stage: { location: 'studio', lighting: 'day' },
    structure: [
      { name: 'Rules and banter', share: 0.12, speaker: 0, purpose: 'Host states the round format, point values and buzzing rule in plain words.', sample: 'Five questions, ten points each, and the buzzer beats a long story.' },
      { name: 'Rapid-fire round', share: 0.30, speaker: 1, purpose: 'Quick alternating questions with immediate right or wrong rulings.', sample: 'Which emulsifier holds a stable broth? Lecithin. Correct, ten points!' },
      { name: 'Scoreboard update', share: 0.14, speaker: 0, purpose: 'Host reads both scores and sets the next threshold.', sample: 'Team A leads thirty to twenty. The bonus round is worth double.' },
      { name: 'Bonus category', share: 0.24, speaker: 2, purpose: 'A contestant picks a category and answers a longer two-part question.', sample: 'I will take Harbor History for forty points, and the answer is 1962.' },
      { name: 'Final question and winner', share: 0.20, speaker: 0, purpose: 'One last question, a countdown, and a clean verified winner.', sample: 'Final answer locks in. Team A wins seventy to twenty. Well played!' }
    ],
    pacing: { targetSeconds: 78, avgLineSeconds: 3.4, cutEverySeconds: 1.6, energy: 0.92 },
    graphics: { cueTypes: ['bumper', 'scoreboard', 'countdown', 'explainer', 'lower-third'], note: 'Scoreboard stays live while countdown and explainer cards handle questions and rulings.' },
    cast: { size: 3, roles: ['host', 'contestant-a', 'contestant-b'], chemistry: 'Host keeps the rules crisp and kind; contestants are competitive but generous losers.' },
    continuity: { serialized: true, carries: ['returning-champion', 'running-score'], payoff: 'The winner returns next episode with the score carried forward.' },
    fallback: { trigger: 'Contestants tie after the final question', plan: 'Run one sudden-death buzz-in question with the same scoreboard and no new rules.' }
  },
  {
    id: 'classroom-lab-demo', title: 'Classroom lab demo', genre: 'documentary',
    logline: 'A deliberate demonstration lesson that hooks with a question, predicts, shows each step and explains why it works.',
    stage: { location: 'classroom', lighting: 'day' },
    structure: [
      { name: 'Question hook', share: 0.14, speaker: 0, purpose: 'Ask one concrete question about something visible in the room.', sample: 'If steam trapped in a pot has nowhere to go, what finally gives way?' },
      { name: 'Materials and prediction', share: 0.18, speaker: 1, purpose: 'Name the materials and ask viewers to commit to a prediction.', sample: 'We have a sealed flask, warm water and a balloon. Will the balloon inflate?' },
      { name: 'Step-by-step demo', share: 0.28, speaker: 0, purpose: 'Demonstrate one variable at a time with a clear action per sentence.', sample: 'First we warm the flask gently, then stretch the balloon over the neck.' },
      { name: 'Why it works', share: 0.22, speaker: 0, purpose: 'Connect the visible change to one named principle and a simple diagram.', sample: 'Warm air expands and pushes outward. The balloon shows air pressure doing work.' },
      { name: 'Recap and try-at-home', share: 0.18, speaker: 1, purpose: 'Restate the takeaway, safety rule and one safe follow-up observation.', sample: 'Warm air expands. Never heat a sealed container. Try a balloon on a cool bottle next.' }
    ],
    pacing: { targetSeconds: 88, avgLineSeconds: 4.8, cutEverySeconds: 3.8, energy: 0.46 },
    graphics: { cueTypes: ['explainer', 'chart', 'countdown', 'lower-third'], note: 'Explainer cards carry steps and vocabulary; chart shows pressure or time; countdown paces waits.' },
    cast: { size: 2, roles: ['teacher', 'student-helper'], chemistry: 'Teacher explains without condescending; student helper asks the question a viewer is thinking.' },
    continuity: { serialized: true, carries: ['previous-lesson', 'safety-rule'], payoff: 'Each lesson opens by recalling one word from the previous demonstration.' },
    fallback: { trigger: 'The live experiment fails or is unsafe', plan: 'Switch to the prepared diagram card and explain what should have happened and why.' }
  },
  {
    id: 'action-heist-caper', title: 'Action heist caper', genre: 'comedy',
    logline: 'A fast four-hander that opens in motion, states the plan once, breaks it immediately and escapes through a quiet button.',
    stage: { location: 'street', lighting: 'night' },
    structure: [
      { name: 'Cold open in motion', share: 0.14, speaker: 0, purpose: 'Start mid-escape with the crew already arguing about the plan.', sample: 'Keep running and explain later why the alarm has a countdown.' },
      { name: 'Plan in one breath', share: 0.16, speaker: 1, purpose: 'The safecracker states all three steps before anything goes wrong.', sample: 'Lookout spots the guard, I crack the case, we walk out calmly.' },
      { name: 'Complication', share: 0.24, speaker: 2, purpose: 'The lookout reports an obstacle that invalidates exactly one step of the plan.', sample: 'Small update: the guard brought a friend and the friend has a clipboard.' },
      { name: 'Escape set piece', share: 0.30, speaker: 3, purpose: 'Fast physical sequence where each crew member solves one piece of the escape.', sample: 'Wildcard takes the stairs, I take the ledger, nobody takes the chandelier!' },
      { name: 'Quiet button', share: 0.16, speaker: 0, purpose: 'The crew lands somewhere calm and one tiny detail proves they missed something.', sample: 'We got the ledger and the ledger says the case was empty. Good team.' }
    ],
    pacing: { targetSeconds: 72, avgLineSeconds: 3.2, cutEverySeconds: 1.4, energy: 0.96 },
    graphics: { cueTypes: ['countdown', 'clock', 'location', 'credits'], note: 'Countdown runs on the escape clock; location cards jump between heist stations; credits tag the crew roles.' },
    cast: { size: 4, roles: ['mastermind', 'safecracker', 'lookout', 'wildcard'], chemistry: 'Mastermind over-explains, safecracker is precise, lookout is anxious, wildcard is gleeful chaos.' },
    continuity: { serialized: false, carries: ['crew-roles', 'mission-prop'], payoff: 'The mission prop returns in the button as the seed of the next caper.' },
    fallback: { trigger: 'A set piece exceeds budget or staging space', plan: 'Cut to a narrated storyboard card with the same countdown clock and keep the original escape button.' }
  },
  {
    id: 'cooking-competition', title: 'Cooking competition', genre: 'game',
    logline: 'A timed cook-off where the basket is revealed, plans collide with the clock, judges taste blind and the scores add up on screen.',
    stage: { location: 'kitchen', lighting: 'day' },
    structure: [
      { name: 'Basket reveal', share: 0.14, speaker: 0, purpose: 'Host unveils the required ingredients and any twist in plain view.', sample: 'Your basket holds smoked cod, green apples, oat crackers and one mystery jar.' },
      { name: 'Sixty-second plan', share: 0.16, speaker: 1, purpose: 'Each chef states a dish and the first concrete step before the clock starts.', sample: 'I am doing a warm apple and cod chowder with crisp cracker crumbs.' },
      { name: 'Cook-timer montage', share: 0.28, speaker: 2, purpose: 'Jump between the chefs at two key technique moments while the timer runs.', sample: 'My roux is turning too fast. Lower the heat and keep whisking.' },
      { name: 'Tasting and scores', share: 0.24, speaker: 0, purpose: 'Judges name one strength and one flaw, then post exact scores aloud.', sample: 'Taste is four and a half, creativity two, basket use two. Eight and a half.' },
      { name: 'Winner and prize', share: 0.18, speaker: 1, purpose: 'Read the totals, confirm they add up, and award the specific prize.', sample: 'Eight and a half beats six. You win the golden ladle and bragging rights.' }
    ],
    pacing: { targetSeconds: 90, avgLineSeconds: 4.2, cutEverySeconds: 2.0, energy: 0.8 },
    graphics: { cueTypes: ['lower-third', 'countdown', 'chart', 'scoreboard'], note: 'Countdown owns the cook timer; chart shows heat or basket use; scoreboard posts running totals.' },
    cast: { size: 3, roles: ['host', 'chef-a', 'chef-b'], chemistry: 'Host keeps the clock honest; the chefs are respectful rivals with opposite cooking instincts.' },
    continuity: { serialized: true, carries: ['tournament-bracket', 'mystery-basket'], payoff: 'The winner advances in the bracket and one basket ingredient returns in the next round.' },
    fallback: { trigger: 'Judges tie or a dish is inedible', plan: 'Host calls a thirty-second tie-break plating and judges score technique only.' }
  },
  {
    id: 'late-night-desk', title: 'Late-night desk and couch', genre: 'talk',
    logline: 'A warm host monologue flows into a desk bit, a generous guest entrance and a couch conversation that lands one sincere note.',
    stage: { location: 'studio', lighting: 'night' },
    structure: [
      { name: 'Monologue', share: 0.22, speaker: 0, purpose: 'Three topical jokes built as setup, turn and tag with room to breathe.', sample: 'The harbor installed a second fog bell. Experts say it is louder and equally lost.' },
      { name: 'Desk bit', share: 0.18, speaker: 0, purpose: 'A visual or prop bit that lets the host react without rushing to the guest.', sample: 'Our weather map is a bowl of chowder. As you can see, conditions are thick.' },
      { name: 'Guest entrance', share: 0.12, speaker: 1, purpose: 'Warm, specific welcome that gives the guest an immediate reason to relax.', sample: 'Please welcome the only person who salts soup by feel and gets it right.' },
      { name: 'Couch interview', share: 0.34, speaker: 0, purpose: 'One anecdote, one follow-up and one sincere answer about craft or fear.', sample: 'What did your first failed batch teach you that a perfect one never could?' },
      { name: 'Segment or musical button', share: 0.14, speaker: 1, purpose: 'Close on a playful segment or song, thanks and an upcoming tease.', sample: 'That is our show. Stay for the band, and taste twice before you salt.' }
    ],
    pacing: { targetSeconds: 105, avgLineSeconds: 4.6, cutEverySeconds: 3.0, energy: 0.68 },
    graphics: { cueTypes: ['bumper', 'lower-third', 'coming-up', 'clock'], note: 'Monologue clock runs early; host and guest straps book the couch; coming-up teases the next act.' },
    cast: { size: 2, roles: ['host', 'guest'], chemistry: 'Host is quick and generous; guest is wary of soundbites but warms to specific questions.' },
    continuity: { serialized: false, carries: ['topical-callbacks'], payoff: 'One callbacks to last night’s monologue and sets up the guest’s next appearance.' },
    fallback: { trigger: 'Guest cancels or a bit dies', plan: 'Extend the monologue with a second news tag and close on the desk bit.' }
  },
  {
    id: 'children-storytime', title: 'Children’s storytime', genre: 'documentary',
    logline: 'A gentle story circle with a hello ritual, voiced story, one vocabulary word, a direct question and a kindness badge goodbye.',
    stage: { location: 'classroom', lighting: 'day' },
    structure: [
      { name: 'Hello ritual', share: 0.12, speaker: 0, purpose: 'Welcome viewers by name, wave with the puppet and set the listening rule.', sample: 'Hello, story friends! Tuck your ears up because today’s tale has a bell.' },
      { name: 'Story with voices', share: 0.38, speaker: 0, purpose: 'Tell a small complete story with one clear problem and a kind solution.', sample: 'A little ferry lost its horn, so every passenger helped make a new sound.' },
      { name: 'Vocabulary spotlight', share: 0.18, speaker: 1, purpose: 'Puppet asks what one word means; storyteller defines it with a gesture.', sample: 'What does “echo” mean? It means a sound that bounces back to say hello again.' },
      { name: 'Interactive question', share: 0.18, speaker: 0, purpose: 'Ask viewers one answerable question and leave a visible pause.', sample: 'When the fog got thick, what did the ferry use to find the pier? Say it with me.' },
      { name: 'Goodbye and badge', share: 0.14, speaker: 1, purpose: 'Award a named kindness badge and close with a repeatable goodbye line.', sample: 'Today you earned the Listening Bell badge. Wave goodbye until next storytime!' }
    ],
    pacing: { targetSeconds: 80, avgLineSeconds: 4.0, cutEverySeconds: 3.6, energy: 0.64 },
    graphics: { cueTypes: ['bumper', 'explainer', 'lower-third', 'credits'], note: 'Explainer cards show the spotlight word and the kind question; simple lower thirds name the storyteller.' },
    cast: { size: 2, roles: ['storyteller', 'puppet-sidekick'], chemistry: 'Storyteller is unhurried and warm; the puppet sidekick asks the question viewers are too shy to ask.' },
    continuity: { serialized: true, carries: ['kindness-badge', 'storybook-shelf'], payoff: 'Each episode adds a badge to the shelf and recalls last episode’s badge once.' },
    fallback: { trigger: 'A young viewer interaction stalls', plan: 'The storyteller answers on the puppet’s behalf and moves straight to the goodbye song.' }
  }
];
