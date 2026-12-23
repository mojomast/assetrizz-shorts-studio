// Fifteen editable genre creative recipes. Guidance is structural and
// inspectable; recipes never ship interchangeable prewritten dialogue.
// Dramatic shape stays genre-specific: a news bulletin, a documentary, a
// silent visual comedy and a sitcom do not share one formula.

export const GENRE_RECIPE_IDS = Object.freeze([
  'sitcom',
  'workplace_comedy',
  'sketch_comedy',
  'character_drama',
  'mystery',
  'science_fiction',
  'mockumentary',
  'historical_documentary',
  'educational_explainer',
  'news_report',
  'panel_discussion',
  'interview',
  'late_night_talk_show',
  'childrens_adventure',
  'silent_visual_comedy',
]);

export const FACTUALITY_TAGS = Object.freeze([
  'verified_fact',
  'attributed_quote',
  'dramatization',
  'fiction',
]);

export const FACTUAL_GENRES = Object.freeze([
  'news_report',
  'historical_documentary',
  'educational_explainer',
]);

const GUIDANCE_KEYS = Object.freeze([
  'storyDevelopment',
  'characterDynamics',
  'dialogue',
  'pacing',
  'camera',
  'performance',
  'sceneStructure',
  'visualLanguage',
  'editorialReview',
]);

const ALIASES = Object.freeze({
  sitcom: 'sitcom',
  comedy: 'sitcom',
  workplace: 'workplace_comedy',
  workplace_comedy: 'workplace_comedy',
  sketch: 'sketch_comedy',
  sketch_comedy: 'sketch_comedy',
  drama: 'character_drama',
  character_drama: 'character_drama',
  mystery: 'mystery',
  sci_fi: 'science_fiction',
  scifi: 'science_fiction',
  'sci-fi': 'science_fiction',
  science_fiction: 'science_fiction',
  mockumentary: 'mockumentary',
  documentary: 'historical_documentary',
  historical_documentary: 'historical_documentary',
  educational: 'educational_explainer',
  explainer: 'educational_explainer',
  educational_explainer: 'educational_explainer',
  news: 'news_report',
  news_report: 'news_report',
  panel: 'panel_discussion',
  panel_discussion: 'panel_discussion',
  debate: 'panel_discussion',
  interview: 'interview',
  talk: 'late_night_talk_show',
  late_night: 'late_night_talk_show',
  late_night_talk_show: 'late_night_talk_show',
  children: 'childrens_adventure',
  kids: 'childrens_adventure',
  childrens_adventure: 'childrens_adventure',
  silent: 'silent_visual_comedy',
  silent_visual_comedy: 'silent_visual_comedy',
});

function freezeDeep(value) {
  if (Array.isArray(value)) {
    value.forEach(freezeDeep);
    return Object.freeze(value);
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freezeDeep);
    return Object.freeze(value);
  }
  return value;
}

function clone(value) {
  return structuredClone(value);
}

function isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function guidance(summary, principles, extras = {}) {
  return { summary, principles, ...extras };
}

function fictionPolicy(notes) {
  return {
    required: false,
    allowedTags: [...FACTUALITY_TAGS],
    requireSourceRefsFor: [],
    separateDramatization: false,
    notes,
  };
}

function factualPolicy(notes) {
  return {
    required: true,
    allowedTags: [...FACTUALITY_TAGS],
    requireSourceRefsFor: ['verified_fact', 'attributed_quote'],
    separateDramatization: true,
    notes,
  };
}

function recipe(def) {
  return freezeDeep({
    kind: 'GenreCreativeRecipe',
    allowsZeroSpokenDialogue: false,
    ...def,
  });
}

const DEFAULT_RECIPES = freezeDeep({
  sitcom: recipe({
    id: 'sitcom',
    title: 'Sitcom',
    storyDevelopment: guidance(
      'Build a comic game from a specific social promise that characters keep trying to protect.',
      [
        'Name the comic game in one sentence: who wants the room to stay normal, and what keeps making that impossible.',
        'Let each scene change the status of the game rather than restating the joke.',
        'End on a restored-but-altered status, not a lecture about the theme.',
      ],
    ),
    characterDynamics: guidance(
      'Status, blind spots and loyalty drive the laughs more than isolated punchlines.',
      [
        'Give each regular a distinct tactic for protecting the comic game.',
        'Let allies accidentally sabotage the lead without becoming villains.',
        'Keep relationships specific: who covers for whom, and who cannot resist telling the truth.',
      ],
    ),
    dialogue: guidance(
      'Voices should be distinguishable by tactic and rhythm, never by stock catchphrases.',
      [
        'Write original lines from each character objective in the current scene.',
        'Prefer interruption, understatement and failed cover stories over explained jokes.',
        'Do not reuse interchangeable banter that could belong to any sitcom cast.',
      ],
    ),
    pacing: guidance(
      'Play the comic game in escalating attempts, then land a button that changes the room.',
      [
        'Open close to the disruption.',
        'Escalate by making the cover story more expensive, not by adding unrelated bits.',
        'Leave a short visual or verbal button after the last spoken turn.',
      ],
    ),
    camera: guidance(
      'Favor readable group geography so reactions land.',
      [
        'Establish who is watching whom before cutting to a reaction.',
        'Hold on the person losing status rather than cutting away from the embarrassment.',
        'Use a wider frame when the comic game is physical or ensemble-based.',
      ],
    ),
    performance: guidance(
      'Play commitment to a failing plan.',
      [
        'Keep bodies busy with the task the characters are pretending is normal.',
        'Let listeners react before they speak.',
        'Save the biggest physical break for the turn, not the setup.',
      ],
    ),
    sceneStructure: guidance(
      'Sitcom scenes run as a comic game: setup of the normal, pressure, failed save, status change.',
      [
        'Open inside the already-wrong situation when possible.',
        'Each beat should make the original tactic less available.',
        'Close on a changed status or a callback image, not a moral.',
      ],
      { movements: ['comic premise in play', 'pressure on the cover story', 'failed save', 'status button'] },
    ),
    visualLanguage: guidance(
      'Domestic or familiar spaces, readable props, warm but slightly heightened staging.',
      [
        'Give the comic game one hero prop or spatial problem the audience can track.',
        'Keep costumes and sets consistent enough that a callback can land visually.',
      ],
    ),
    editorialReview: guidance(
      'Review for original comic logic, distinct voices and a payoff that belongs to this premise.',
      [
        'Reject interchangeable jokes and explained punchlines.',
        'Check that the ending changes the comic game rather than resetting with a shrug.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Sitcom claims are fictional unless the brief explicitly supplies verified facts.'),
  }),

  workplace_comedy: recipe({
    id: 'workplace_comedy',
    title: 'Workplace comedy',
    storyDevelopment: guidance(
      'Comedy grows from a job that must still get done while status, procedure and personality collide.',
      [
        'Anchor the episode in one concrete work task with a deadline or witness.',
        'Make the workplace rule specific enough that breaking it has a visible cost.',
        'Resolve the task in a way that changes how the team will work next time.',
      ],
    ),
    characterDynamics: guidance(
      'Roles, competence gaps and informal alliances matter more than generic banter.',
      [
        'Separate official authority from actual competence.',
        'Give the newest or lowest-status person a useful observation others miss.',
        'Let professional courtesy crack without turning the workplace into chaos for its own sake.',
      ],
    ),
    dialogue: guidance(
      'Speech should sound like people doing a job, with jargon only when it reveals character.',
      [
        'Write task language that belongs to this workplace and this shift.',
        'Use procedure as pressure, not as exposition.',
        'Avoid canned office jokes that could drop into any workplace.',
      ],
    ),
    pacing: guidance(
      'Keep the work clock visible. Interruptions should threaten the task.',
      [
        'Show the task starting before the comic failure.',
        'Let one delay force a public choice.',
        'Finish on the completed, failed or redefined task.',
      ],
    ),
    camera: guidance(
      'Cover the work surface, the chain of command and the witness.',
      [
        'Show hands, tools and screens when the task is the joke.',
        'Cut to the supervisor or client only when their knowledge changes the stakes.',
      ],
    ),
    performance: guidance(
      'Busy competence versus visible improvisation.',
      [
        'Keep workers handling the actual tools of the job.',
        'Let panic read in tempo and posture before it becomes a speech.',
      ],
    ),
    sceneStructure: guidance(
      'Workplace scenes track a task: assignment, complication, workaround, inspection.',
      [
        'Start with the job already underway or the deadline already named.',
        'The turn is a failed workaround that someone in authority can see.',
        'The close is the inspection, delivery or shift handoff.',
      ],
      { movements: ['task underway', 'procedural complication', 'visible workaround', 'inspection or handoff'] },
    ),
    visualLanguage: guidance(
      'Readable workstations, uniforms or role markers, and props that prove the job is real.',
      [
        'The set should make the task obvious without a caption.',
        'A changed workstation at the end should show what the episode cost.',
      ],
    ),
    editorialReview: guidance(
      'Check that the comedy comes from this job and these roles.',
      [
        'Flag generic office gags that ignore the assigned task.',
        'Confirm the ending changes the work, not just the mood.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Workplace comedy is fictional unless a brief supplies verified institutional facts.'),
  }),

  sketch_comedy: recipe({
    id: 'sketch_comedy',
    title: 'Sketch comedy',
    storyDevelopment: guidance(
      'A sketch is one comic premise played until it breaks, not a serialized plot.',
      [
        'State the unusual rule of the sketch immediately.',
        'Heighten the same rule rather than introducing a second premise.',
        'End when the rule has been pushed to its comic limit.',
      ],
    ),
    characterDynamics: guidance(
      'Usually one straight perspective against an absurd rule, or two people trapped in it.',
      [
        'Keep the cast small enough that the premise stays readable.',
        'The straight character should try practical solutions that the rule defeats.',
      ],
    ),
    dialogue: guidance(
      'Lines serve the sketch rule. Original wording still matters; do not paste stock sketch chatter.',
      [
        'Repeat the rule only when the repetition itself escalates.',
        'Avoid explaining why the sketch is funny.',
      ],
    ),
    pacing: guidance(
      'Get to the unusual rule fast, then escalate in clear steps.',
      [
        'No long preamble before the premise is visible.',
        'Each escalation should be a new application of the same rule.',
        'Stop before the premise becomes a lecture.',
      ],
    ),
    camera: guidance(
      'Keep the sketch geography simple so the rule stays visible.',
      [
        'Favor a stable master unless a reveal needs a closer frame.',
        'Show the object or behavior that embodies the rule.',
      ],
    ),
    performance: guidance(
      'Commit to the sketch reality without winking unless the premise itself is a wink.',
      [
        'Play the absurd rule as ordinary for the people inside it.',
        'Let the straight character’s patience visibly thin.',
      ],
    ),
    sceneStructure: guidance(
      'Sketch shape: announce the unusual rule, play variations, break or button the rule.',
      [
        'The first movement makes the rule undeniable.',
        'Middle movements apply the rule to a harder case.',
        'The last movement either breaks the rule or freezes on its purest form.',
      ],
      { movements: ['unusual rule appears', 'variations of the same rule', 'comic limit or button'] },
    ),
    visualLanguage: guidance(
      'One heightened visual idea, uncluttered staging, instant readability.',
      [
        'The premise should be visible even with sound off.',
        'Avoid extra locations unless the rule itself travels.',
      ],
    ),
    editorialReview: guidance(
      'Reject sketches that wander into a second premise or explain the joke.',
      [
        'Confirm the ending belongs to this rule.',
        'Check that dialogue is original to the sketch.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Sketch comedy is fictional play, not a factual report.'),
  }),

  character_drama: recipe({
    id: 'character_drama',
    title: 'Character drama',
    storyDevelopment: guidance(
      'Drama follows a specific person under pressure whose choice changes a relationship or self-understanding.',
      [
        'Center one costly choice rather than a chain of incidents.',
        'Make the opposing pressure personal and concrete.',
        'Let the ending show what the choice changed, including what it cost.',
      ],
    ),
    characterDynamics: guidance(
      'History between people should constrain what can be said and done.',
      [
        'Use existing loyalties and debts as obstacles.',
        'Let silence and withheld information carry as much weight as confession.',
        'Avoid sudden personality reversals without a witnessed cause.',
      ],
    ),
    dialogue: guidance(
      'Speech is strategic: people protect themselves, test others, or finally risk the truth.',
      [
        'Write subtext from the relationship history in the StoryBible.',
        'Do not have characters announce the theme.',
        'Keep each voice tied to what that person is willing to lose.',
      ],
    ),
    pacing: guidance(
      'Allow pressure to accumulate. Do not rush the choice that the episode is about.',
      [
        'Give the audience time to see what the character wants before the obstacle hardens.',
        'Place the irreversible choice late enough that its cost is clear.',
      ],
    ),
    camera: guidance(
      'Stay with faces, distance and the space between people.',
      [
        'Use closer frames when a relationship shifts.',
        'Hold after a difficult line so the reaction can register.',
      ],
    ),
    performance: guidance(
      'Interior change should be visible in posture, gaze and withheld action.',
      [
        'Play objectives, not moods.',
        'Let a character almost speak, then choose not to, when that is the truth of the scene.',
      ],
    ),
    sceneStructure: guidance(
      'Dramatic scenes track a negotiation of truth: want, resistance, pressure, irreversible choice.',
      [
        'Enter with the relationship already in motion.',
        'The turn is a revelation or refusal that changes what can happen next.',
        'The close leaves the new emotional fact in the room.',
      ],
      { movements: ['want in a specific relationship', 'resistance and history', 'pressure that forces a choice', 'changed emotional fact'] },
    ),
    visualLanguage: guidance(
      'Naturalistic spaces, motivated light, props that carry memory.',
      [
        'A personal object can hold history without being explained.',
        'Keep the palette quieter than comedy unless the brief asks otherwise.',
      ],
    ),
    editorialReview: guidance(
      'Review for earned change, specific relationships and unforced emotion.',
      [
        'Flag speeches that explain feelings the scene already showed.',
        'Confirm the ending is a consequence, not a slogan.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Character drama is fictional unless the brief identifies a factual source.'),
  }),

  mystery: recipe({
    id: 'mystery',
    title: 'Mystery',
    storyDevelopment: guidance(
      'A mystery is an information problem: a question, clues the audience can track, and a discovery that reorders those clues.',
      [
        'Pose a concrete question the audience wants answered.',
        'Plant clues in action and objects, not only in speeches.',
        'The discovery should use evidence already shown.',
      ],
    ),
    characterDynamics: guidance(
      'Witnesses, suspects and investigators know different pieces of the truth.',
      [
        'Track who saw what; never let a character use an unwitnessed secret.',
        'Give each person a reason to hide, help or misread the evidence.',
      ],
    ),
    dialogue: guidance(
      'Questions, evasions and partial answers move the investigation.',
      [
        'Let characters answer a different question than the one asked when they are hiding something.',
        'Do not dump the solution in a single explanatory monologue unless the brief requires a formal reveal.',
      ],
    ),
    pacing: guidance(
      'Alternate discovery with reinterpretation. Each new fact should change the question.',
      [
        'Show the disturbance before the theory.',
        'Hold the final reordering until the audience has the necessary clues.',
      ],
    ),
    camera: guidance(
      'Make clues visible. Conceal only what the story is honestly withholding.',
      [
        'Insert the clue before a character names it.',
        'Use eyelines to show who notices what.',
      ],
    ),
    performance: guidance(
      'Attention, concealment and recognition should read on the body.',
      [
        'Investigators look, compare and hesitate.',
        'A suspect’s stillness can be as informative as a denial.',
      ],
    ),
    sceneStructure: guidance(
      'Mystery scenes move information: disturbance, inquiry, contradiction, reordered understanding.',
      [
        'Open on the unanswered question or the trace it left.',
        'Each scene should add, challenge or recombine evidence.',
        'The close is a discovery or a sharper question, not a random cliff.',
      ],
      { movements: ['disturbance or question', 'inquiry and partial answers', 'contradiction', 'discovery that reorders clues'] },
    ),
    visualLanguage: guidance(
      'Controlled visibility, motivated shadows, clue objects staged in the clear.',
      [
        'If a clue matters, it must be readable on screen.',
        'Avoid decorative clutter that hides evidence by accident.',
      ],
    ),
    editorialReview: guidance(
      'Check fair play: the solution must be supported by shown evidence.',
      [
        'Flag solutions that depend on unseen facts.',
        'Confirm character knowledge matches what they witnessed.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Mystery plots are fictional unless the brief is a factual investigation.'),
  }),

  science_fiction: recipe({
    id: 'science_fiction',
    title: 'Science fiction',
    storyDevelopment: guidance(
      'A speculative rule changes what people can do, owe or become. The story tests that rule through a human or civic choice.',
      [
        'Define one speculative condition clearly enough to dramatize.',
        'Show the rule through consequence, not a lecture.',
        'End on what the rule cost or revealed about the characters.',
      ],
    ),
    characterDynamics: guidance(
      'People disagree about how to live with the speculative condition.',
      [
        'Give characters different stakes in the same technology, law or discovery.',
        'Keep expertise and fear in tension without making either cartoonish.',
      ],
    ),
    dialogue: guidance(
      'Use plain speech for extraordinary conditions. Invented terms need dramatic jobs.',
      [
        'Explain a speculative rule only when a character needs another character to act.',
        'Avoid technobabble that could be swapped into any science-fiction short.',
      ],
    ),
    pacing: guidance(
      'Establish the rule, then force a choice under that rule.',
      [
        'Show the ordinary world meeting the speculative condition early.',
        'Escalate by narrowing options, not by adding unrelated wonders.',
      ],
    ),
    camera: guidance(
      'Make the speculative condition spatially clear.',
      [
        'Show scale, interface or environmental change when it affects a decision.',
        'Keep human reactions in frame with the wonder or threat.',
      ],
    ),
    performance: guidance(
      'Play the speculative condition as a practical problem with emotional weight.',
      [
        'Curiosity, caution and grief should be specific to this rule.',
        'Avoid generic awe poses that ignore the scene objective.',
      ],
    ),
    sceneStructure: guidance(
      'Science-fiction scenes test a rule: encounter, operational consequence, ethical or practical choice, aftermath.',
      [
        'The first movement makes the speculative condition undeniable.',
        'Later movements show who benefits, who pays, and what choice remains.',
      ],
      { movements: ['speculative condition appears', 'operational consequence', 'choice under the rule', 'aftermath'] },
    ),
    visualLanguage: guidance(
      'A coherent speculative design: one future, one set of materials, one logic of light and tools.',
      [
        'Design should serve the rule of the story.',
        'Keep interfaces readable if they carry plot information.',
      ],
    ),
    editorialReview: guidance(
      'Review for a clear speculative rule, dramatized consequence and original world detail.',
      [
        'Flag exposition that replaces action.',
        'Confirm the ending follows from the rule the episode established.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Science fiction is speculative fiction unless a brief supplies verified scientific claims.'),
  }),

  mockumentary: recipe({
    id: 'mockumentary',
    title: 'Mockumentary',
    storyDevelopment: guidance(
      'A fictional subject is observed as if documented. Comedy or drama comes from the gap between self-presentation and witnessed behavior.',
      [
        'Choose a subject who wants to be seen a certain way.',
        'Let observed action contradict the interview account.',
        'The ending should leave the gap visible rather than neatly resolving it for the camera.',
      ],
    ),
    characterDynamics: guidance(
      'Subjects perform for the lens; colleagues leak the unofficial version.',
      [
        'Give at least one person a reason to talk to camera and one reason to avoid it.',
        'Crew presence can change behavior; use that pressure.',
      ],
    ),
    dialogue: guidance(
      'Interview speech and lived speech should not sound the same.',
      [
        'Write original talking-head language from each subject’s self-image.',
        'Do not paste generic confessional jokes that ignore this workplace or family.',
      ],
    ),
    pacing: guidance(
      'Cut between observed action and after-the-fact commentary.',
      [
        'Show the incident, then the spin, or the spin, then the incident.',
        'Let a silent reaction to camera do work that a speech would flatten.',
      ],
    ),
    camera: guidance(
      'Handheld or observational grammar, plus locked talking-head frames.',
      [
        'The camera can arrive late, reframe, or catch a glance at the lens.',
        'Keep interview eyelines consistent.',
      ],
    ),
    performance: guidance(
      'Subjects manage their image. The body often tells on the interview.',
      [
        'Play the difference between how someone sits for an interview and how they move in the room.',
        'A look to camera can be a plea, a boast or a panic.',
      ],
    ),
    sceneStructure: guidance(
      'Mockumentary scenes alternate claim and evidence: self-presentation, observed behavior, contradiction, unresolved image.',
      [
        'Start with a claim the subject wants believed.',
        'Cut to behavior that complicates the claim.',
        'Return to camera only after the audience has seen the gap.',
      ],
      { movements: ['self-presentation', 'observed behavior', 'contradiction', 'unresolved image'] },
    ),
    visualLanguage: guidance(
      'Available-light workplaces or homes, lower-third identities, documentary framing with comic or dramatic irony.',
      [
        'The world should look recorded, not staged for a sitcom master, unless the brief asks for hybrid style.',
        'Keep interview frames visually distinct from observed action.',
      ],
    ),
    editorialReview: guidance(
      'Review for a clear gap between claim and evidence, and for original interview voices.',
      [
        'Flag mockumentary beats that ignore the camera’s presence.',
        'Confirm fictional status is clear if the piece could be mistaken for reportage.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Mockumentary is fictional observation. Do not present invented claims as verified fact.'),
  }),

  historical_documentary: recipe({
    id: 'historical_documentary',
    title: 'Historical documentary',
    storyDevelopment: guidance(
      'A documentary investigates a historical question with evidence, context and clearly marked reconstruction.',
      [
        'State the historical question and why it matters now.',
        'Move from evidence to interpretation without hiding uncertainty.',
        'End on what the record supports, including what remains unknown.',
      ],
    ),
    characterDynamics: guidance(
      'Historians, witnesses, narrators and dramatized figures have different authorities.',
      [
        'Separate a narrator’s synthesis from a quoted source.',
        'Dramatized figures must not invent motives presented as fact.',
      ],
    ),
    dialogue: guidance(
      'Prefer attributed quotation, narration grounded in sources, and clearly labeled reconstruction.',
      [
        'Never invent a historical quotation.',
        'If a scene is dramatized, the language and staging must be marked as such.',
      ],
    ),
    pacing: guidance(
      'Build context, present evidence, test an interpretation, then state the limit of the record.',
      [
        'Do not rush from a striking image to an unsupported conclusion.',
        'Give the audience time to see the source of a claim.',
      ],
    ),
    camera: guidance(
      'Treat archives, locations and reconstructions as different visual registers.',
      [
        'Hold on documents, places or objects long enough to read them as evidence.',
        'Change grammar when moving from archive to dramatization.',
      ],
    ),
    performance: guidance(
      'Narration is precise. Dramatized performance stays inside labeled reconstruction.',
      [
        'Avoid melodramatic invention in factual passages.',
        'Witness or expert delivery should sound accountable, not theatrical.',
      ],
    ),
    sceneStructure: guidance(
      'Documentary movements: question, context, evidence, interpretation, remaining uncertainty.',
      [
        'Open with the historical question, not a fictional cold open unless it is labeled.',
        'Each movement should add sourced context or a clearly marked reconstruction.',
        'Close on the state of the evidence.',
      ],
      { movements: ['historical question', 'context', 'evidence', 'interpretation', 'remaining uncertainty'] },
    ),
    visualLanguage: guidance(
      'Archival texture, maps, dates, locations and reconstruction palettes that cannot be confused with one another.',
      [
        'On-screen labels should distinguish archive, interview and dramatization.',
        'Do not let reconstruction lighting impersonate archival footage.',
      ],
    ),
    editorialReview: guidance(
      'Human editorial review is required for factual historical claims.',
      [
        'Every factual claim needs a factuality tag and source references.',
        'Dramatization and fiction must be separated from verified fact.',
      ],
    ),
    factualGroundingPolicy: factualPolicy('Historical documentary claims require factualityTag and sourceRefs. Dramatization must never be labeled verified_fact.'),
  }),

  educational_explainer: recipe({
    id: 'educational_explainer',
    title: 'Educational explainer',
    storyDevelopment: guidance(
      'An explainer answers a learner’s question by building understanding in inspectable steps.',
      [
        'Name the question a learner actually has.',
        'Introduce only the concepts needed for the next step.',
        'End with a check that the original question can now be answered.',
      ],
    ),
    characterDynamics: guidance(
      'A guide, a learner stand-in, or a demonstration can carry the teaching relationship.',
      [
        'The guide should anticipate confusion without talking down.',
        'If multiple voices appear, they should have distinct teaching jobs.',
      ],
    ),
    dialogue: guidance(
      'Clear, original explanation. Examples must belong to this topic, not recycled classroom filler.',
      [
        'Define a term when it first becomes necessary.',
        'Do not hide a missing explanation behind a joke or a slogan.',
      ],
    ),
    pacing: guidance(
      'One new idea at a time, with a visible demonstration or restatement.',
      [
        'Pause after a definition so the demonstration can land.',
        'Do not stack unexplained terms.',
      ],
    ),
    camera: guidance(
      'Show the thing being explained. Diagrams, processes and cause-effect need to be readable.',
      [
        'Cut to the demonstration, not away from it.',
        'Keep labels legible.',
      ],
    ),
    performance: guidance(
      'Teaching energy is attentive and specific.',
      [
        'Point, trace or assemble when the concept is spatial or procedural.',
        'A learner reaction can mark the moment understanding changes.',
      ],
    ),
    sceneStructure: guidance(
      'Explainer movements: learner question, necessary concept, demonstration, check, application.',
      [
        'Open with the question, not a biography of the topic.',
        'Each movement should make the next one possible.',
        'Close by answering the opening question in the learner’s terms.',
      ],
      { movements: ['learner question', 'necessary concept', 'demonstration', 'check', 'application'] },
    ),
    visualLanguage: guidance(
      'High clarity: diagrams, sequential steps, consistent color for recurring concepts.',
      [
        'Visual metaphors must not contradict the factual claim.',
        'Repeat a concept color or shape when the same idea returns.',
      ],
    ),
    editorialReview: guidance(
      'Factual teaching claims need sources and a clear line between analogy and fact.',
      [
        'Tag verified facts and attributed quotations.',
        'Mark analogies and dramatized examples so they are not mistaken for evidence.',
      ],
    ),
    factualGroundingPolicy: factualPolicy('Educational claims require factualityTag and sourceRefs. Analogies and dramatized examples must be tagged separately from verified facts.'),
  }),

  news_report: recipe({
    id: 'news_report',
    title: 'News report',
    storyDevelopment: guidance(
      'A news report answers what happened, where, when, who is affected, and what is still unknown.',
      [
        'Lead with the verified news, not a fictional tease.',
        'Separate confirmed facts, attributed statements and remaining uncertainty.',
        'Close with the next update or the limit of current reporting.',
      ],
    ),
    characterDynamics: guidance(
      'Anchor, reporter, witness and official have different rights to speak.',
      [
        'An anchor synthesizes; a reporter gathers; a witness speaks only to what they saw.',
        'Do not let a presenter invent a source.',
      ],
    ),
    dialogue: guidance(
      'News language is precise, attributed and free of fictional flourish presented as fact.',
      [
        'Quote only with attribution.',
        'Avoid dramatic narration that outruns the evidence.',
      ],
    ),
    pacing: guidance(
      'Headline, confirmation, context, response, remaining questions.',
      [
        'Put the news first.',
        'Do not bury a correction or uncertainty after a dramatic sting.',
      ],
    ),
    camera: guidance(
      'News grammar: desk, field, graphic, and clearly labeled file footage.',
      [
        'Lower thirds identify speakers and roles.',
        'Do not use unlabeled dramatization as if it were footage of the event.',
      ],
    ),
    performance: guidance(
      'Presenters are accountable and calm. Urgency comes from the facts, not from acting panic.',
      [
        'Field reporters show the location and the source of their information.',
        'Anchors stay accountable to the copy and the sourced figures.',
      ],
    ),
    sceneStructure: guidance(
      'News movements: headline, verified facts, attributed voices, context, remaining uncertainty, sign-off.',
      [
        'The first movement states what is known.',
        'Later movements add attribution and context.',
        'The close names what is not yet known or when the next update comes.',
      ],
      { movements: ['headline', 'verified facts', 'attributed voices', 'context', 'remaining uncertainty', 'sign-off'] },
    ),
    visualLanguage: guidance(
      'Broadcast graphics, readable maps or figures, location identity, conservative motion.',
      [
        'Numbers on screen must match sourced figures.',
        'File footage and live field images need distinct labels.',
      ],
    ),
    editorialReview: guidance(
      'Factual news requires human editorial review before publication.',
      [
        'Every claim needs a factuality tag.',
        'verified_fact and attributed_quote require sourceRefs.',
        'Dramatization and fiction cannot air as news fact.',
      ],
    ),
    factualGroundingPolicy: factualPolicy('News claims require factualityTag and sourceRefs. Verified facts must be separated from dramatization and fiction.'),
  }),

  panel_discussion: recipe({
    id: 'panel_discussion',
    title: 'Panel discussion',
    storyDevelopment: guidance(
      'A panel stages a disagreement or inquiry among several informed positions. The episode tracks how positions move, not a single hero plot.',
      [
        'Name the question the panel is actually there to contest.',
        'Give each panelist a distinct stake or expertise.',
        'End on the state of the disagreement, including any genuine shift.',
      ],
    ),
    characterDynamics: guidance(
      'Moderator, panelists and optional audience have different powers.',
      [
        'The moderator protects the question and the clock.',
        'Panelists should answer each other, not only the host.',
        'Alliances can form and break around evidence or values.',
      ],
    ),
    dialogue: guidance(
      'Turn-taking, challenge and clarification. Original arguments only; no stock debate catchphrases.',
      [
        'A panelist should respond to the previous claim, not deliver a disconnected speech.',
        'The moderator intervenes when the question is dropped.',
      ],
    ),
    pacing: guidance(
      'Open the question, hear distinct positions, allow clash, then take stock.',
      [
        'Do not let one voice occupy the whole short unless the brief is a lecture.',
        'Leave room for a late clarification that changes the map of the argument.',
      ],
    ),
    camera: guidance(
      'Show who is speaking and who is reacting. Geography of the panel must stay clear.',
      [
        'Use a wide enough frame for cross-talk.',
        'Cut to a listener when a claim lands.',
      ],
    ),
    performance: guidance(
      'Listening is part of the performance. Disagreement should be specific.',
      [
        'Panelists lean in, take notes, or withhold assent.',
        'Avoid identical nodding from every seat.',
      ],
    ),
    sceneStructure: guidance(
      'Panel movements: question posed, positions stated, clash and clarification, stock-taking.',
      [
        'Start with the question and the people empowered to answer it.',
        'The middle is exchange, not sequential monologues.',
        'The close maps where the panel now stands.',
      ],
      { movements: ['question posed', 'positions stated', 'clash and clarification', 'stock-taking'] },
    ),
    visualLanguage: guidance(
      'Table or arc seating, name straps, a visible moderator, optional audience.',
      [
        'Graphics may track the question, never fake a consensus.',
        'Keep every panelist identifiable when the camera leaves the speaker.',
      ],
    ),
    editorialReview: guidance(
      'Review for distinct positions, fair turn-taking and no invented expertise.',
      [
        'If the panel discusses factual matters, claims still need grounding.',
        'Reject a false consensus that the exchange did not earn.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Panel discussion may be fictional or factual. Factual claims still need tags and sources when the brief is factual.'),
  }),

  interview: recipe({
    id: 'interview',
    title: 'Interview',
    storyDevelopment: guidance(
      'An interview pursues a guest’s knowledge, experience or contradiction through questions that earn answers.',
      [
        'Know what the host needs to learn and what the guest wants to protect or share.',
        'Follow up when an answer is incomplete.',
        'End when the interview has produced a clearer account, not when the clock is merely filled.',
      ],
    ),
    characterDynamics: guidance(
      'Host and guest have different agendas. Courtesy and pressure can coexist.',
      [
        'The host listens and redirects.',
        'The guest may teach, evade, confess or reframe.',
      ],
    ),
    dialogue: guidance(
      'Questions should be specific to this guest. Answers should sound like this person, not a generic interviewee.',
      [
        'Avoid canned interview prompts that ignore the brief.',
        'A follow-up should quote or paraphrase what was just said.',
      ],
    ),
    pacing: guidance(
      'Establish the guest, pursue the central question, allow a revealing answer, then close.',
      [
        'Do not spend the opening on host biography.',
        'Give a difficult answer room to finish.',
      ],
    ),
    camera: guidance(
      'Shot / reverse shot or a two-shot that keeps both faces readable.',
      [
        'Stay on the guest through the important answer.',
        'Show the host listening.',
      ],
    ),
    performance: guidance(
      'Listening, thinking and deciding how much to say.',
      [
        'The guest’s pauses are information.',
        'The host should not perform surprise on every line.',
      ],
    ),
    sceneStructure: guidance(
      'Interview movements: arrival and frame, pursuit of the question, revealing answer, close.',
      [
        'Open by locating who is speaking and why this conversation is happening.',
        'The turn is an answer that changes what the host can ask next.',
        'The close returns to the opening question with more knowledge.',
      ],
      { movements: ['arrival and frame', 'pursuit of the question', 'revealing answer', 'close'] },
    ),
    visualLanguage: guidance(
      'Simple interview space, name straps, uncluttered background.',
      [
        'The set should not compete with faces.',
        'Name straps must identify host and guest without covering mouths.',
      ],
    ),
    editorialReview: guidance(
      'Review for earned questions, guest-specific answers and accurate attribution if factual.',
      [
        'If the interview is factual, quotations need attributed_quote tags and sources.',
        'Do not invent a guest answer that the conversation never produced.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Interviews may be fictional or factual. Factual quotations require attribution and sources.'),
  }),

  late_night_talk_show: recipe({
    id: 'late_night_talk_show',
    title: 'Late-night talk show',
    storyDevelopment: guidance(
      'A hosted hour-in-miniature: a point of view on the day or topic, then a guest or desk segment that develops it.',
      [
        'The host has a comic or civic point of view, not a generic greeting.',
        'A guest or desk bit should change the host’s opening stance.',
        'The close returns to the host with a button that belongs to this episode.',
      ],
    ),
    characterDynamics: guidance(
      'Host, sidekick or bandleader, guest, and sometimes a remote or audience.',
      [
        'The host steers; the guest brings a world the host does not fully control.',
        'A sidekick can puncture the host without stealing the show.',
      ],
    ),
    dialogue: guidance(
      'Host voice is original and specific. Guest talk should not sound like the monologue.',
      [
        'Write topical jokes from this brief, never from a reusable joke bank.',
        'Interview questions should follow the guest’s actual answers.',
      ],
    ),
    pacing: guidance(
      'Open with the host’s take, move to the guest or desk, then button.',
      [
        'Do not linger on introductions after the premise is clear.',
        'Leave a short closer after the guest beat.',
      ],
    ),
    camera: guidance(
      'Desk master, host close-up, guest coverage, occasional audience or monitor.',
      [
        'The desk is home base.',
        'Guest coverage should match interview grammar once the conversation starts.',
      ],
    ),
    performance: guidance(
      'Host ease, guest specificity, live-room timing.',
      [
        'The host can break, recover and hand off.',
        'Guests should not all perform as comedians unless the brief says so.',
      ],
    ),
    sceneStructure: guidance(
      'Late-night movements: host opening, desk or topical beat, guest exchange, closer.',
      [
        'The opening states the host’s angle.',
        'The guest segment develops or challenges that angle.',
        'The closer belongs to the host and this episode.',
      ],
      { movements: ['host opening', 'desk or topical beat', 'guest exchange', 'closer'] },
    ),
    visualLanguage: guidance(
      'Desk, skyline or house set, warm key light, show identity graphics.',
      [
        'Keep the host brand consistent while the guest world can differ.',
        'Desk graphics should support the host angle without becoming the segment.',
      ],
    ),
    editorialReview: guidance(
      'Review for original host voice, a guest beat that changes the opening, and no recycled monologue jokes.',
      [
        'Topical factual claims still need grounding if presented as news.',
        'Satire must not be packaged as a verified bulletin.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Late-night material is usually comic fiction or satire. Factual topical claims still need sources.'),
  }),

  childrens_adventure: recipe({
    id: 'childrens_adventure',
    title: "Children's adventure",
    storyDevelopment: guidance(
      'A young protagonist or ensemble pursues a concrete goal through obstacles that can be understood and survived.',
      [
        'Make the goal visible: find, help, return, repair or discover.',
        'Obstacles should be solvable by courage, kindness, observation or cooperation.',
        'The ending should be emotionally safe and show what the adventure taught without a lecture.',
      ],
    ),
    characterDynamics: guidance(
      'Friends, guides and mild antagonists. Fear is allowed; cruelty is not the point.',
      [
        'Give the child agency. Adults may help but should not steal the solution.',
        'Companions contribute different strengths.',
      ],
    ),
    dialogue: guidance(
      'Clear, warm, specific speech. No baby-talk unless a character truly speaks that way.',
      [
        'Explain only what a young viewer needs in order to follow the goal.',
        'Avoid sarcasm that depends on adult cynicism.',
      ],
    ),
    pacing: guidance(
      'A clear start, a few readable obstacles, a success that feels earned.',
      [
        'Show the goal early.',
        'Each obstacle should be visually understandable.',
        'Leave a gentle landing after the success.',
      ],
    ),
    camera: guidance(
      'Readable geography, friendly scale, faces easy to find.',
      [
        'Keep danger visible but not overwhelming.',
        'Show the goal object or place clearly.',
      ],
    ),
    performance: guidance(
      'Big readable emotion, brave attempts, supportive reactions.',
      [
        'Fear, effort and relief should be easy to read.',
        'Celebrate cooperation physically.',
      ],
    ),
    sceneStructure: guidance(
      'Adventure movements: goal appears, path and companion, obstacle, cooperative solution, safe return or discovery.',
      [
        'Open with the wish or the missing thing.',
        'Each obstacle teaches something useful for the next step.',
        'Close with the goal met and the friends still intact.',
      ],
      { movements: ['goal appears', 'path and companion', 'obstacle', 'cooperative solution', 'safe landing'] },
    ),
    visualLanguage: guidance(
      'Bright readable shapes, clear paths, friendly color, no confusing clutter around the goal.',
      [
        'Important objects should be large enough to track.',
        'Danger stays readable without hiding the path to safety.',
      ],
    ),
    editorialReview: guidance(
      'Review for age-appropriate stakes, child agency and a safe emotional landing.',
      [
        'Flag peril that overwhelms the adventure.',
        'Confirm the solution belongs to the young protagonists.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy("Children's adventure is fictional unless the brief is an educational factual piece."),
  }),

  silent_visual_comedy: recipe({
    id: 'silent_visual_comedy',
    title: 'Silent visual comedy',
    allowsZeroSpokenDialogue: true,
    storyDevelopment: guidance(
      'The story is told in physical cause and effect. Spoken dialogue is optional and may be absent entirely.',
      [
        'Define a visual want and a visible obstacle.',
        'Each beat should change the physical situation.',
        'The payoff is an image, not a spoken explanation.',
      ],
    ),
    characterDynamics: guidance(
      'Bodies, status and objects carry the relationship.',
      [
        'Characters can misunderstand each other through action alone.',
        'A helper, rival or innocent bystander should be readable in silhouette and timing.',
      ],
    ),
    dialogue: guidance(
      'Zero spoken dialogue is allowed. If any text appears, it is a rare title card, not a substitute for the gag.',
      [
        'Do not write spoken banter to explain a visual joke.',
        'Action lines and staging carry the scene.',
      ],
    ),
    pacing: guidance(
      'Setup the physical rule, repeat with variation, then reverse or escalate the image.',
      [
        'Give the audience time to see the object and the intention.',
        'Hold the button image after the gag lands.',
      ],
    ),
    camera: guidance(
      'Wide enough to read the body and the prop. Close-ups only when a detail causes the gag.',
      [
        'Do not cut away before the physical consequence is visible.',
        'Keep screen direction clear during chases or handoffs.',
      ],
    ),
    performance: guidance(
      'Clear intention, anticipation, exaggerated but motivated action, readable reaction.',
      [
        'The audience must see what the character is trying to do.',
        'Reactions are part of the joke and need time.',
      ],
    ),
    sceneStructure: guidance(
      'Silent comedy movements: visual want, physical rule, variation, reversal, held image.',
      [
        'Open on the body and the object, not on a speech.',
        'Each movement changes the physical problem.',
        'End on a readable image.',
      ],
      { movements: ['visual want', 'physical rule', 'variation', 'reversal', 'held image'] },
    ),
    visualLanguage: guidance(
      'High-contrast staging, hero props, clear silhouettes, minimal dependence on captions.',
      [
        'If the gag cannot be understood with sound off, it is not finished.',
        'Keep silhouettes and prop scale consistent so the physical rule stays clear.',
      ],
    ),
    editorialReview: guidance(
      'Review with sound off. Spoken lines are not required.',
      [
        'Reject visual comedy that only works as illustrated dialogue.',
        'Confirm the ending image pays off the physical setup.',
      ],
    ),
    factualGroundingPolicy: fictionPolicy('Silent visual comedy is fictional physical play.'),
  }),
});

function deepMerge(base, patch) {
  if (!isObj(patch)) return clone(base);
  const out = clone(base);
  for (const [key, value] of Object.entries(patch)) {
    if (isObj(value) && isObj(out[key])) out[key] = deepMerge(out[key], value);
    else out[key] = clone(value);
  }
  return out;
}

function collectStrings(value, path, out) {
  if (typeof value === 'string') {
    out.push({ path, value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => collectStrings(entry, `${path}[${index}]`, out));
    return;
  }
  if (isObj(value)) {
    for (const [key, entry] of Object.entries(value)) collectStrings(entry, path ? `${path}.${key}` : key, out);
  }
}

const CANNED_DIALOGUE_PATTERNS = [
  /["“][^"”]{12,}["”]/,
  /\b(?:sample(?:Line|Dialogue)?|cannedDialogue|stockLine|jokeBank)\b/i,
  /^[A-Z][A-Z0-9 .'-]{1,30}:\s+\S+/,
];

export function resolveGenreRecipeId(idOrAlias) {
  const key = text(idOrAlias).toLowerCase().replace(/[\s-]+/g, '_');
  return ALIASES[key] || ALIASES[text(idOrAlias).toLowerCase()] || null;
}

export function listGenreRecipes() {
  return GENRE_RECIPE_IDS.map(id => cloneGenreRecipe(id));
}

export function getGenreRecipe(idOrAlias) {
  const id = resolveGenreRecipeId(idOrAlias);
  return id ? DEFAULT_RECIPES[id] : null;
}

export function cloneGenreRecipe(idOrAlias) {
  const recipeValue = getGenreRecipe(idOrAlias);
  return recipeValue ? clone(recipeValue) : null;
}

export function overrideGenreRecipe(idOrAlias, patch = {}) {
  const base = cloneGenreRecipe(idOrAlias);
  if (!base) return null;
  const next = deepMerge(base, patch);
  next.id = base.id;
  next.kind = 'GenreCreativeRecipe';
  return next;
}

export function validateGenreRecipe(recipeValue) {
  const issues = [];
  if (!isObj(recipeValue)) return { ok: false, issues: [{ code: 'invalid_recipe', message: 'Recipe must be an object' }] };
  if (!GENRE_RECIPE_IDS.includes(recipeValue.id) && !resolveGenreRecipeId(recipeValue.id)) {
    issues.push({ code: 'unknown_genre', message: `Unknown genre recipe ${recipeValue.id}` });
  }
  for (const key of GUIDANCE_KEYS) {
    if (!isObj(recipeValue[key]) || !text(recipeValue[key].summary) || !Array.isArray(recipeValue[key].principles)) {
      issues.push({ code: 'missing_guidance', message: `${key} needs summary and principles` });
    }
  }
  if (typeof recipeValue.allowsZeroSpokenDialogue !== 'boolean') {
    issues.push({ code: 'missing_zero_dialogue_flag', message: 'allowsZeroSpokenDialogue must be boolean' });
  }
  if (!isObj(recipeValue.factualGroundingPolicy)) {
    issues.push({ code: 'missing_factual_policy', message: 'factualGroundingPolicy is required' });
  }
  const canned = findCannedDialogue(recipeValue);
  if (canned.length) {
    issues.push({ code: 'canned_dialogue', message: 'Recipe contains prewritten interchangeable dialogue', hits: canned });
  }
  return { ok: issues.length === 0, issues };
}

export function findCannedDialogue(recipeValue) {
  const strings = [];
  collectStrings(recipeValue, '', strings);
  const hits = [];
  for (const entry of strings) {
    if (entry.path.endsWith('.id') || entry.path === 'id' || entry.path === 'kind' || entry.path === 'title') continue;
    for (const pattern of CANNED_DIALOGUE_PATTERNS) {
      if (pattern.test(entry.value)) hits.push(entry);
    }
    if (/\b(sample|example line|punchline)\s*:/i.test(entry.value)) hits.push(entry);
  }
  const bannedKeys = ['sample', 'sampleLine', 'sampleDialogue', 'cannedDialogue', 'stockLines', 'jokeBank', 'lines'];
  function walk(value, path) {
    if (!value || typeof value !== 'object') return;
    for (const key of Object.keys(value)) {
      if (bannedKeys.includes(key)) hits.push({ path: path ? `${path}.${key}` : key, value: key });
      walk(value[key], path ? `${path}.${key}` : key);
    }
  }
  walk(recipeValue, '');
  return hits;
}

export function validateFactualGrounding({ genre, claims } = {}) {
  const recipeValue = getGenreRecipe(genre);
  const issues = [];
  if (!recipeValue) {
    return { ok: false, issues: [{ code: 'unknown_genre', message: `Unknown genre ${genre}` }] };
  }
  const policy = recipeValue.factualGroundingPolicy;
  const list = Array.isArray(claims) ? claims : [];
  if (!policy.required) return { ok: true, issues, genre: recipeValue.id, required: false };

  if (!list.length) {
    issues.push({ code: 'missing_claims', message: `${recipeValue.id} requires factual claims with tags and sources` });
  }

  list.forEach((claim, index) => {
    const tag = text(claim?.factualityTag);
    const sources = Array.isArray(claim?.sourceRefs) ? claim.sourceRefs.map(text).filter(Boolean) : [];
    if (!FACTUALITY_TAGS.includes(tag)) {
      issues.push({
        code: 'missing_factuality_tag',
        message: `claims[${index}] needs factualityTag (${FACTUALITY_TAGS.join(', ')})`,
        index,
      });
    }
    if (policy.requireSourceRefsFor.includes(tag) && sources.length === 0) {
      issues.push({
        code: 'missing_source_refs',
        message: `claims[${index}] tagged ${tag} needs sourceRefs`,
        index,
      });
    }
    if (policy.separateDramatization && (tag === 'verified_fact' || tag === 'attributed_quote') && claim?.dramatized === true) {
      issues.push({
        code: 'dramatization_as_fact',
        message: `claims[${index}] is dramatized and cannot be tagged ${tag}`,
        index,
      });
    }
    if (!text(claim?.text) && !text(claim?.claim)) {
      issues.push({ code: 'empty_claim', message: `claims[${index}] needs text`, index });
    }
  });

  return { ok: issues.length === 0, issues, genre: recipeValue.id, required: true };
}

export function genreRecipesDifferInStructure(leftId, rightId) {
  const left = getGenreRecipe(leftId);
  const right = getGenreRecipe(rightId);
  if (!left || !right) return false;
  return JSON.stringify(left.sceneStructure.movements) !== JSON.stringify(right.sceneStructure.movements);
}

export { DEFAULT_RECIPES as GENRE_CREATIVE_RECIPES };
