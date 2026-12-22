// Interactive special: three audience decisions. The entry episode is the default
// (hold) cut and stays a fully valid standard episode. Every branch, ending and
// stinger episode is also a complete standard episode, aligned on one 0:00–3:00 timeline.
import {normalizeMotion} from './motions.mjs';

export const interactiveId = 'flagships-interactive';
export const BRANCH_EPISODE_IDS = Object.freeze({
  entry: 'flagships-interactive',
  open: 'flagships-interactive-open',
  nana: 'flagships-interactive-nana',
  endingGideon: 'flagships-interactive-ending-gideon',
  stingerNana: 'flagships-interactive-stinger-nana'
});

const DECISIONS = [
  {
    id: 'topper', key: true, prompt: 'The cake has no topper. What should Marnie do?',
    start: 48, end: 60, resolveAt: 60, defaultOption: 'hold',
    marker: 'Your call • The missing topper (vote 0:48–1:00)',
    cue: {type: 'countdown', title: 'YOUR CALL: THE MISSING TOPPER', detail: 'Hold the doors • Open the kitchen • Ask Nana'},
    options: [
      {id: 'hold', label: 'Hold the doors', default: true, effect: 'continue', episodeId: 'flagships-interactive', resumeAt: 60,
        summary: 'Marnie holds the doors. Milo finds the gilded spoon hidden in the bouquet.'},
      {id: 'open', label: 'Open the kitchen', default: false, effect: 'replace', episodeId: 'flagships-interactive-open', resumeAt: 60,
        summary: 'Theo and Milo crown the cake with a silver ladle and a lemon.'},
      {id: 'nana', label: 'Ask Nana', default: false, effect: 'replace', episodeId: 'flagships-interactive-nana', resumeAt: 60,
        summary: 'Nana admits she tucked the topper into the bouquet so everyone would slow down.'}
    ],
    branches: [
      {id: 'open', optionId: 'open', episodeId: 'flagships-interactive-open', divergesAt: 60, reconvergesAt: 120},
      {id: 'nana', optionId: 'nana', episodeId: 'flagships-interactive-nana', divergesAt: 60, reconvergesAt: 120}
    ]
  },
  {
    id: 'toast', key: false, prompt: 'Who gives the toast?',
    start: 108, end: 120, resolveAt: 120, defaultOption: 'priya',
    marker: 'Your call • The toast (vote 1:48–2:00)',
    cue: {type: 'countdown', title: 'YOUR CALL: THE TOAST', detail: 'Priya, the planner • Gideon, second in line'},
    options: [
      {id: 'priya', label: 'Priya, the planner', default: true, effect: 'continue', episodeId: 'flagships-interactive', resumeAt: 120,
        summary: 'Every entry and branch episode continues into Priya’s toast.'},
      {id: 'gideon', label: 'Gideon, second in line', default: false, effect: 'replace', episodeId: 'flagships-interactive-ending-gideon', resumeAt: 0,
        summary: 'Switch at 2:00 to Gideon’s toast from its 0:00; it rejoins the last-slice vote and Crumb’s stinger.'}
    ],
    branches: [
      {id: 'gideon', optionId: 'gideon', episodeId: 'flagships-interactive-ending-gideon', resumeAt: 0, divergesAt: 120, reconvergesAt: 160}
    ]
  },
  {
    id: 'last-slice', key: false, prompt: 'One slice left. Who gets it?',
    start: 142, end: 152, resolveAt: 160, defaultOption: 'crumb',
    marker: 'Your call • The last slice (vote 2:22–2:32)',
    cue: {type: 'countdown', title: 'YOUR CALL: THE LAST SLICE', detail: 'Lachlan Crumb, inspector • Nana Saffron'},
    options: [
      {id: 'crumb', label: 'Lachlan Crumb, inspector', default: true, effect: 'continue', episodeId: 'flagships-interactive', resumeAt: 160,
        summary: 'Every ending continues into Crumb’s slice and credits.'},
      {id: 'nana', label: 'Nana Saffron', default: false, effect: 'replace', episodeId: 'flagships-interactive-stinger-nana', resumeAt: 0,
        summary: 'Switch at 2:40 to Nana’s slice and credits from its 0:00.'}
    ],
    branches: [
      {id: 'nana', optionId: 'nana', episodeId: 'flagships-interactive-stinger-nana', resumeAt: 0, divergesAt: 160}
    ]
  }
];

const EPISODES = {
  'flagships-interactive': {role: 'entry', optionId: 'hold', offset: 0, duration: 180, replaces: null,
    summary: 'Shared Act 1, hold branch, live bridge, Priya’s toast, Crumb’s slice. Default playback path.'},
  'flagships-interactive-open': {role: 'branch', optionId: 'open', parentId: 'flagships-interactive', offset: 0, duration: 180,
    replaces: {from: 60, to: 120}, summary: 'Kitchen branch. Replaces 1:00–2:00; otherwise aligned with the entry episode.'},
  'flagships-interactive-nana': {role: 'branch', optionId: 'nana', parentId: 'flagships-interactive', offset: 0, duration: 180,
    replaces: {from: 60, to: 120}, summary: 'Bouquet confession branch. Replaces 1:00–2:00.'},
  'flagships-interactive-ending-gideon': {role: 'ending', optionId: 'gideon', parentId: 'flagships-interactive', offset: 120, duration: 60,
    replaces: {from: 120, to: 180}, summary: 'Gideon’s toast (0:00–0:40) plus the default Crumb stinger (0:40–1:00). Local time = entry time − 120.'},
  'flagships-interactive-stinger-nana': {role: 'stinger', optionId: 'nana', parentId: 'flagships-interactive', offset: 160, duration: 20,
    replaces: {from: 160, to: 180}, summary: 'Nana’s slice and credits. Local time = entry time − 160.'}
};

const round3 = n => Math.round(n * 1000) / 1000;

// Pure resolver a branching server can run on the manifest. Returns the ordered
// segments to play. Options with effect:'continue' leave the current episode running.
export function resolveInteractive(manifest = interactive, winners = {}) {
  const episodes = manifest.episodes;
  const decisions = [...manifest.decisions].sort((a, b) => a.resolveAt - b.resolveAt);
  let current = manifest.entryEpisodeId, offset = 0, localPos = 0;
  const segments = [], choices = {};
  const push = (episodeId, from, to, off) => {
    if (to <= from + 1e-9) return;
    const last = segments.at(-1);
    if (last && last.episodeId === episodeId && Math.abs(last.to - from) < 1e-9) {
      last.to = round3(to);
      last.entryTo = round3(to + off);
    } else segments.push({episodeId, from: round3(from), to: round3(to), entryFrom: round3(from + off), entryTo: round3(to + off)});
  };
  for (const d of decisions) {
    const optionId = winners[d.id] ?? d.defaultOption;
    const option = d.options.find(o => o.id === optionId);
    if (!option) throw new Error(`Unknown option "${optionId}" for decision "${d.id}"`);
    choices[d.id] = option.id;
    const localEnd = d.resolveAt - offset;
    if (localEnd < localPos - 1e-9) throw new Error(`Decision ${d.id} resolves before the current segment ends`);
    push(current, localPos, localEnd, offset);
    localPos = localEnd;
    if (option.effect === 'replace') {
      const target = episodes[option.episodeId];
      if (!target) throw new Error(`Unknown branch episode "${option.episodeId}"`);
      if (Math.abs(target.offset - (d.resolveAt - option.resumeAt)) > 1e-9) throw new Error(`Branch ${option.episodeId} is not aligned at ${d.resolveAt}`);
      current = option.episodeId; offset = target.offset; localPos = option.resumeAt;
    }
  }
  push(current, localPos, manifest.totalDuration - offset, offset);
  return {choices, segments, duration: round3(segments.reduce((sum, s) => sum + s.to - s.from, 0))};
}

export const interactive = {
  version: 1,
  id: interactiveId,
  entryEpisodeId: interactiveId,
  title: 'The Gilded Spoon: The Missing Topper',
  kind: 'comedy',
  editorial: 'fiction',
  totalDuration: 180,
  defaultBranch: 'hold',
  defaultOptions: Object.fromEntries(DECISIONS.map(d => [d.id, d.defaultOption])),
  timing: {
    units: 'seconds on the entry episode timeline (0:00–3:00)',
    episodes: Object.fromEntries(Object.entries(EPISODES).map(([id, e]) => [id, {offset: e.offset, duration: e.duration, entryRange: [e.offset, e.offset + e.duration]}])),
    rule: 'While playing an episode, localTime = entryTime − offset. Open the decision poll at winWindow.start, close at winWindow.end and apply the winning option at resolveAt. Option effect "replace" switches to option.episodeId at local time option.resumeAt; "continue" keeps playing.'
  },
  decisions: DECISIONS.map(d => ({
    ...d,
    winWindow: {start: d.start, end: d.end},
    cue: {...d.cue, start: d.start, duration: d.end - d.start},
    markerAt: d.start,
    branchEpisodeIds: d.branches.map(b => b.episodeId)
  })),
  episodes: EPISODES,
  examples: [
    {id: 'default', label: 'Default: hold, Priya, Crumb', winners: {}},
    {id: 'open-gideon-nana', label: 'Open kitchen, Gideon’s toast, Nana’s slice', winners: {topper: 'open', toast: 'gideon', 'last-slice': 'nana'}},
    {id: 'nana-priya-crumb', label: 'Ask Nana, Priya’s toast, Crumb’s slice', winners: {topper: 'nana'}}
  ]
};
interactive.examples = interactive.examples.map(example => ({...example, playback: resolveInteractive(interactive, example.winners)}));

function gaspClip(S) {
  return S.motion(normalizeMotion({id: 'gasp', name: 'Flagship • gasp', duration: 1.7, loop: false,
    keys: [
      [0, 0, [0, 0], [0, 0]],
      [.18, -8, [-180, -320], [180, -320]],
      [.4, -6, [-200, -350], [200, -350]],
      [.65, -4, [-190, -330], [190, -330]],
      [.85, 0, [-80, -140], [80, -140]],
      [1, 0, [0, 0], [0, 0]]
    ].map(([at, head_angle, right_wrist, left_wrist]) => ({at, head_angle, right_wrist, left_wrist}))}));
}

function banquetLayout(S) {
  S.place('marnie', 250, {y: 558});
  S.place('priya', 440, {y: 558});
  S.place('theo', 880, {y: 558});
  S.place('verity', 1090, {y: 558});
  S.place('nana', 165, {y: 702, scale: 0.82});
  S.place('milo', 390, {y: 702, scale: 0.82});
  S.place('gull', 1010, {y: 702, scale: 0.82});
  S.place('crumb', 1175, {y: 702, scale: 0.82, flip: true});
  S.starterProp('table', 'round-table', 640, {y: 606, scale: 0.82, z: 640});
  S.prop('cake', 'cake', 640, {y: 479, scale: 0.95, z: 660, color: '#fff1dc', label: '1 YEAR'});
  S.starterProp('bouquet', 'flower-bouquet', 478, {y: 600, scale: 0.82, z: 612});
  S.starterProp('balloons', 'balloon-bundle', 1235, {y: 590, scale: 0.82, z: 520});
  S.starterProp('tray', 'serving-tray', 8, {y: -205, scale: 0.8, ownerId: 'milo'});
  S.starterProp('clip', 'inspection-clipboard', 84, {y: -205, scale: 0.78, ownerId: 'crumb'});
}

// Register and pin starter motions only in the scenes that actually perform them.
const use = (S, clipIds) => S.starterMotions(clipIds);
function sharedMotions(S) {
  gaspClip(S);
}

// Shared Act 1: 0:00–1:00, identical in the entry and both branch episodes.
function actOne(S) {
  use(S, ['hand-on-heart', 'take-floor', 'not-me', 'skeptic', 'double-take', 'face-palm']);
  S.cutStarter('act1', 'gilded-banquet', {lighting: 'dusk'});
  S.markers[S.markers.length - 1].label = 'Act 1 • The anniversary cake';
  banquetLayout(S);
  S.cue('bumper', 0.2, 3.7, 'THE MISSING TOPPER', 'The Gilded Spoon • An interactive fictional special');
  S.act(4.0, "The Gilded Spoon, one year later. The anniversary cake waits under a silver cover.", {focus: null, zoom: 1.02,
    perf: {priya: 'idle', theo: 'idle', milo: 'idle', crumb: 'idle', nana: 'idle', gull: 'idle', verity: 'idle', marnie: 'idle'}});
  S.talk('priya', "One year since the flood. One year since we said 'I do' on the pavement.", {motion: 'hand-on-heart', focus: null, zoom: 1.02, others: {theo: 'idle', marnie: 'idle'}});
  S.talk('theo', "Tonight we renew our vows with a cake that finally has a topper.", {motion: 'hand-on-heart', focus: ['theo'], zoom: 1.55, others: {priya: 'idle'}});
  S.act(2.0, "Priya lifts the silver cover. The top tier is bare.", {focus: ['priya', 'cake'], zoom: 1.42, perf: {priya: 'double-take', milo: 'skeptic'}});
  S.talk('priya', "Where is the gilded spoon?", {motion: 'gasp', focus: ['priya'], zoom: 1.6});
  S.talk('nana', "It was right here when I tidied the flowers.", {motion: 'not-me', focus: ['nana'], zoom: 1.32});
  S.talk('gull', "I saw nothing. I was looking at the cake.", {motion: 'hand-on-heart', focus: ['gull'], zoom: 1.32});
  S.talk('verity', "Signal News is live. A missing topper on Lantern Bay's most-watched cake.", {motion: 'g-point', focus: ['verity'], zoom: 1.45});
  S.talk('crumb', "Nobody touches the cake until the topper is found.", {motion: 'take-floor', focus: ['crumb'], zoom: 1.32});
  S.talk('milo', "Doors open in ten minutes and I have forty guests and no topper.", {motion: 'skeptic', focus: ['milo'], zoom: 1.55});
  S.talk('marnie', "All right. This is bigger than one spoon.", {motion: 'take-floor', focus: ['marnie'], zoom: 1.55});
  align(S, 48, "Marnie turns to the audience. Lantern Bay, it's your call.", {focus: null, zoom: 1.02,
    perf: {priya: 'skeptic', nana: 'hand-on-heart', theo: 'idle', crumb: 'idle', gull: 'idle', milo: 'idle', verity: 'idle', marnie: 'idle'}});
  S.mark(interactive.decisions[0].marker, 48);
  S.cue('countdown', 0, 12, interactive.decisions[0].cue.title, interactive.decisions[0].cue.detail);
  S.talk('marnie', "Hold the doors, open the kitchen, or ask Nana. Vote now.", {motion: 'g-point', focus: null, zoom: 1.02, others: {priya: 'idle', nana: 'idle'}});
  S.act(3.0, "The room holds its breath. Nana smiles at the flowers.", {focus: null, zoom: 1.02,
    perf: {priya: 'take-floor', nana: 'wave', theo: 'not-me', gull: 'skeptic', crumb: 'face-palm', milo: 'idle', verity: 'idle', marnie: 'g-shrug'}});
  S.talk('marnie', "Choose well, Lantern Bay.", {motion: 'g-nod', focus: ['marnie'], zoom: 1.5, others: {nana: 'wave'}});
  S.act(1.5, "Marnie waits. The clock ticks.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-nod', nana: 'wave', priya: 'idle', theo: 'idle', gull: 'idle', crumb: 'idle', milo: 'idle', verity: 'idle'}});
  if (Math.abs(S.total() - 60) > 1e-6) throw new Error(`Interactive Act 1 must end at 1:00, got ${S.total()}`);
}

function align(S, target, note, opts) {
  if (S.total() > target + 1e-6) throw new Error(`${S.id}: scene ${S.scene.id} overshoots ${target}s by ${(S.total() - target).toFixed(2)}s`);
  S.padTo(target, note, opts);
}

// Shared second decision, 1:48–2:00, in every Act 2 (entry and both branches).
function bridgeToast(S) {
  use(S, ['calm-room', 'take-floor']);
  align(S, 108, "The topper is settled. Marnie lifts the microphone.", {focus: null, zoom: 1.02,
    perf: {priya: 'idle', gull: 'idle', marnie: 'calm-room'}});
  S.mark(interactive.decisions[1].marker, 108);
  S.cue('countdown', 0, 12, interactive.decisions[1].cue.title, interactive.decisions[1].cue.detail);
  S.talk('marnie', "Now, who gives the toast? Priya or Gideon? Vote now.", {motion: 'g-point', focus: null, zoom: 1.02, dur: 4.5, others: {priya: 'idle', gull: 'idle'}});
  S.talk('priya', "I planned every word. Gideon planned a queue.", {motion: 'calm-room', focus: ['priya'], zoom: 1.55, dur: 4.0});
  S.talk('gull', "I have notes. They're alphabetical.", {motion: 'take-floor', focus: ['gull'], zoom: 1.32, dur: 3.5});
  if (Math.abs(S.total() - 120) > 1e-6) throw new Error(`${S.id}: Act 2 must end at 2:00, got ${S.total()}`);
}

// Act 2 default: hold the doors (1:00–2:00).
function holdAct(S) {
  use(S, ['penny-drops', 'tip-hat', 'shared-laugh', 'bow-flourish', 'slow-clap']);
  S.cut('act2', 'Act 2 • Hold the doors', 'banquet', {lighting: 'dusk'});
  banquetLayout(S);
  S.talk('marnie', "Hold the doors! Nobody leaves until that spoon turns up.", {motion: 'g-point', focus: ['marnie'], zoom: 1.55});
  S.talk('priya', "Marnie, the guests are outside.", {motion: 'skeptic', focus: ['priya'], zoom: 1.55});
  S.talk('marnie', "Then they can queue. Gideon loves a queue.", {motion: 'g-shrug', focus: ['marnie'], zoom: 1.5, others: {gull: 'hand-on-heart'}});
  S.talk('gull', "I've already started a queue.", {motion: 'g-celebrate', focus: ['gull'], zoom: 1.32});
  S.talk('nana', "May I say something about the flowers?", {motion: 'take-floor', focus: ['nana'], zoom: 1.32});
  S.talk('priya', "Not now, Nana.", {motion: 'skeptic', focus: ['priya'], zoom: 1.55});
  S.talk('nana', "The bouquet looks lovely. A little heavy on top.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32});
  S.talk('milo', "Heavy on top?", {motion: 'skeptic', focus: ['milo'], zoom: 1.55});
  S.act(3.0, "Milo tips the bouquet. A small golden spoon slides into his hand.", {focus: ['milo', 'bouquet'], zoom: 1.42, perf: {milo: 'penny-drops', nana: 'wave', priya: 'idle'}});
  S.talk('milo', "Found it. It was hiding in the flowers.", {motion: 'g-celebrate', focus: ['milo'], zoom: 1.55});
  S.talk('priya', "Nana! Did you hide the topper in the bouquet?", {motion: 'take-floor', focus: ['priya', 'nana'], zoom: 1.36});
  S.talk('nana', "I put it somewhere it would be admired.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32});
  S.talk('crumb', "The topper has been recovered. The cake is legal.", {motion: 'take-floor', focus: ['crumb'], zoom: 1.32});
  align(S, 108, "Marnie lifts the golden spoon. The room cheers.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-celebrate', priya: 'bow-flourish', nana: 'wave', gull: 'tip-hat', crumb: 'slow-clap', milo: 'g-celebrate', verity: 'wave', theo: 'shared-laugh'}});
  bridgeToast(S);
}

// Act 2 variant: open the kitchen (1:00–2:00).
function openAct(S) {
  use(S, ['heavy-parcel', 'frame-size', 'calm-room']);
  S.cutStarter('act2', 'gilded-kitchen', {lighting: 'night'});
  S.markers[S.markers.length - 1].label = 'Act 2 • Open the kitchen';
  S.place('marnie', 230, {y: 566});
  S.place('priya', 390, {y: 566});
  S.place('theo', 545, {y: 566});
  S.place('milo', 700, {y: 566});
  S.place('nana', 850, {y: 566});
  S.place('gull', 995, {y: 566});
  S.starterProp('passE', 'pickup-counter', 560, {y: 630, scale: 0.84, z: 640});
  S.prop('cakeE', 'cake', 455, {y: 487, scale: 0.84, z: 660, color: '#fff1dc', label: '1 YEAR'});
  S.starterProp('ladleE', 'silver-ladle', 665, {y: 486, scale: 0.7, z: 668});
  S.starterProp('margueriteE', 'dishwasher', 1150, {y: 616, scale: 1.05, label: 'UNPLUGGED'});
  S.talk('marnie', "Open the kitchen! We'll crown the cake with something better.", {motion: 'g-celebrate', focus: null, zoom: 1.02, others: {priya: 'idle', theo: 'idle', milo: 'idle', nana: 'idle', gull: 'idle'}});
  S.talk('priya', "Better than a gilded spoon?", {motion: 'skeptic', focus: ['priya'], zoom: 1.55});
  S.talk('theo', "Give me the silver ladle, a lemon, and thirty seconds.", {motion: 'take-floor', focus: ['theo'], zoom: 1.55});
  S.talk('milo', "We're building a topper out of soup tools?", {motion: 'frame-size', focus: ['milo'], zoom: 1.55});
  S.talk('nana', "It's called improvisation, dear. I do it with recipes.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.325});
  S.act(3.0, "Theo bends the ladle. Milo balances a lemon on top. It gleams.", {focus: ['theo', 'milo', 'ladleE'], zoom: 1.38, perf: {theo: 'g-point', milo: 'heavy-parcel', priya: 'skeptic'}});
  S.talk('priya', "It's ridiculous. It's beautiful. Put it on the cake.", {motion: 'hand-on-heart', focus: ['priya'], zoom: 1.55});
  S.talk('gull', "Does the new topper come with a queue?", {motion: 'g-celebrate', focus: ['gull'], zoom: 1.32});
  S.talk('theo', "Marguerite is unplugged. The ladle is spotless.", {motion: 'hand-on-heart', focus: ['theo'], zoom: 1.55});
  S.talk('marnie', "It comes with a story. Let's show it off.", {motion: 'g-point', focus: ['marnie'], zoom: 1.55});
  S.talk('nana', "Should we tell them it's a ladle?", {motion: 'not-me', focus: ['nana'], zoom: 1.325});
  S.talk('priya', "We tell them it's a Gilded Spoon original.", {motion: 'calm-room', focus: ['priya'], zoom: 1.55});
  align(S, 108, "The new topper gleams under the kitchen lights.", {focus: null, zoom: 1.02,
    perf: {theo: 'hand-on-heart', milo: 'g-celebrate', priya: 'wave', nana: 'wave', marnie: 'g-nod', gull: 'idle'}});
  bridgeToast(S);
}

// Act 2 variant: ask Nana (1:00–2:00).
function nanaAct(S) {
  use(S, ['penny-drops', 'pass-baton', 'tip-hat', 'shared-laugh', 'bow-flourish', 'slow-clap']);
  S.cut('act2', 'Act 2 • Ask Nana', 'banquet', {lighting: 'dusk'});
  banquetLayout(S);
  S.talk('marnie', "Ask Nana. She's been suspiciously quiet.", {motion: 'skeptic', focus: ['marnie', 'nana'], zoom: 1.3});
  S.talk('nana', "I was waiting for someone to ask.", {motion: 'take-floor', focus: ['nana'], zoom: 1.32});
  S.talk('priya', "Nana, do you know where the topper is?", {motion: 'skeptic', focus: ['priya', 'nana'], zoom: 1.4});
  S.talk('nana', "I moved it. I put it in the bouquet.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32});
  S.talk('gull', "Why would you hide a spoon in the flowers?", {motion: 'skeptic', focus: ['gull'], zoom: 1.32});
  S.talk('nana', "Because you all planned everything. Nobody looked at the flowers.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32});
  S.talk('priya', "You hid it so we'd slow down.", {motion: 'hand-on-heart', focus: ['priya'], zoom: 1.55});
  S.talk('nana', "I hid it so you'd look at each other.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32});
  S.talk('theo', "We looked at each other. We looked at the cake.", {motion: 'not-me', focus: ['theo'], zoom: 1.55});
  S.talk('nana', "Then look at the bouquet, dear.", {motion: 'pass-baton', focus: ['nana'], zoom: 1.32});
  S.act(3.0, "Priya reaches into the bouquet and lifts out the spoon.", {focus: ['priya', 'bouquet'], zoom: 1.42, perf: {priya: 'penny-drops', nana: 'wave', milo: 'idle'}});
  S.talk('priya', "It was here the whole time. And it smells like lilies.", {motion: 'hand-on-heart', focus: ['priya'], zoom: 1.55});
  S.talk('crumb', "Mystery solved. No invoice. I'm moved.", {motion: 'take-floor', focus: ['crumb'], zoom: 1.32});
  align(S, 108, "The gilded spoon returns to the light.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-celebrate', priya: 'bow-flourish', nana: 'wave', gull: 'tip-hat', crumb: 'slow-clap', milo: 'g-celebrate', verity: 'wave', theo: 'shared-laugh'}});
  bridgeToast(S);
}

// Shared third decision, 2:22–2:32 inside the ending, resolved at 2:40.
function lastSliceVote(S, t0) {
  S.mark(interactive.decisions[2].marker, t0 + 22);
  S.cue('countdown', 0, 10, interactive.decisions[2].cue.title, interactive.decisions[2].cue.detail);
  S.talk('marnie', "One slice left. Crumb or Nana? Vote now.", {motion: 'g-point', focus: null, zoom: 1.02, others: {priya: 'idle', crumb: 'idle', nana: 'idle'}});
  S.talk('crumb', "For the record, I inspected every crumb.", {motion: 'take-floor', focus: ['crumb'], zoom: 1.32});
  S.talk('nana', "I helped make the bubbles.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.32, hold: 0.4});
  if (Math.abs(S.total() - (t0 + 32)) > 1e-6) throw new Error(`${S.id}: last-slice vote must end at ${t0 + 32}, got ${S.total()}`);
}

function afterVote(S, t0) {
  S.act(3.0, "The cake knife hovers. The room waits, forks ready.", {focus: ['cake'], zoom: 1.45, perf: {marnie: 'g-shrug', crumb: 'skeptic', nana: 'wave'}});
  S.talk('marnie', "Lantern Bay has spoken.", {motion: 'calm-room', focus: null, zoom: 1.02, others: {priya: 'idle', crumb: 'idle', nana: 'idle'}});
  align(S, t0 + 40, "Marnie lifts the last slice onto a plate.", {focus: null, zoom: 1.02,
    perf: {marnie: 'offer-seat', priya: 'wave', crumb: 'idle', nana: 'idle', milo: 'idle', gull: 'idle', verity: 'idle', theo: 'idle'}});
}

// Ending A: Priya's toast (entry timeline 2:00–2:40; local 0:00–0:40 in entry/branches).
function endingPriya(S, t0) {
  use(S, ['pass-baton', 'bow-flourish', 'tip-hat', 'slow-clap', 'offer-seat']);
  S.cutStarter('ending', 'gilded-banquet', {lighting: 'dusk'});
  S.markers[S.markers.length - 1].label = 'Ending • Priya’s toast';
  banquetLayout(S);
  S.talk('marnie', "Priya, the cake is crowned. The floor is dry. Say something.", {motion: 'pass-baton', focus: ['marnie', 'priya'], zoom: 1.36});
  S.talk('priya', "I planned every plate, every flower, every minute of tonight.", {motion: 'hand-on-heart', focus: ['priya'], zoom: 1.55});
  S.talk('priya', "I did not plan for anyone in this room. You are all my favorite surprises.", {motion: 'calm-room', focus: ['priya'], zoom: 1.55, others: {nana: 'hand-on-heart', milo: 'idle'}});
  S.talk('theo', "She means that as a compliment.", {motion: 'not-me', focus: ['theo'], zoom: 1.55});
  S.act(3.0, "Glasses rise. The cake glows. Everyone cheers.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-celebrate', priya: 'bow-flourish', theo: 'g-celebrate', milo: 'g-celebrate', nana: 'wave', gull: 'tip-hat', verity: 'wave', crumb: 'slow-clap'}});
  if (Math.abs(S.total() - (t0 + 22)) > 1e-6) throw new Error(`${S.id}: Priya ending must reach the vote at ${t0 + 22}, got ${S.total()}`);
  lastSliceVote(S, t0);
  afterVote(S, t0);
}

// Ending B: Gideon's toast. Standalone episode starts at local 0:00 (entry 2:00).
function endingGideon(S) {
  use(S, ['pass-baton', 'bow-flourish', 'tip-hat', 'slow-clap', 'offer-seat', 'hand-on-heart', 'calm-room', 'take-floor', 'skeptic']);
  S.cutStarter('ending', 'gilded-banquet', {lighting: 'dusk'});
  S.markers[S.markers.length - 1].label = 'Ending • Gideon’s toast';
  banquetLayout(S);
  S.talk('marnie', "Gideon, the toast is yours. Keep it short.", {motion: 'pass-baton', focus: null, zoom: 1.02, others: {gull: 'wave', priya: 'idle'}});
  S.talk('gull', "I've queued for cake, for buses, and for this moment.", {motion: 'hand-on-heart', focus: ['gull'], zoom: 1.32, hold: 0.5});
  S.talk('gull', "To Priya and Theo. May your line always move.", {motion: 'g-celebrate', focus: ['gull'], zoom: 1.32});
  S.talk('nana', "That was almost lovely.", {motion: 'wave', focus: ['nana'], zoom: 1.32});
  S.talk('gull', "And may you always save me a slice.", {motion: 'hand-on-heart', focus: ['gull'], zoom: 1.32});
  align(S, 22, "Glasses rise around the cake.", {focus: null, zoom: 1.02,
    perf: {marnie: 'g-celebrate', priya: 'bow-flourish', theo: 'g-celebrate', milo: 'g-celebrate', nana: 'wave', gull: 'tip-hat', verity: 'wave', crumb: 'slow-clap'}});
  lastSliceVote(S, 0);
  afterVote(S, 0);
}

// Stingers: the last slice (8 s) then credits (12 s).
function stingerCrumb(S) {
  use(S, ['offer-seat', 'slow-clap', 'bow-flourish', 'hand-on-heart']);
  S.cutStarter('stinger', 'gilded-banquet', {lighting: 'dusk'});
  S.markers[S.markers.length - 1].label = 'Stinger • Crumb’s slice';
  S.place('marnie', 280, {y: 562});
  S.place('crumb', 520, {y: 562, flip: true});
  S.place('nana', 800, {y: 562});
  S.place('priya', 1030, {y: 562});
  S.starterProp('table', 'round-table', 665, {y: 606, scale: 0.82, z: 640});
  S.prop('cake', 'cake', 665, {y: 479, scale: 0.95, z: 660, color: '#fff1dc', label: '1 YEAR'});
  S.starterProp('balloons', 'balloon-bundle', 1225, {y: 590, scale: 0.8, z: 520});
  S.starterProp('clip', 'inspection-clipboard', 84, {y: -122, scale: 0.74, ownerId: 'crumb'});
  const start = S.total();
  S.talk('marnie', "The last slice goes to Inspector Crumb.", {motion: 'offer-seat', focus: ['marnie', 'crumb'], zoom: 1.36});
  S.talk('crumb', "For the record, it's perfect. I'll allow it.", {motion: 'hand-on-heart', focus: ['crumb'], zoom: 1.32, hold: 0.5});
  align(S, start + 8, "Crumb lifts the last slice.", {focus: ['crumb'], zoom: 1.5, perf: {crumb: 'g-nod', nana: 'wave', marnie: 'idle', priya: 'idle'}});
  S.cue('credits', 0.2, 11.5, 'THE MISSING TOPPER', 'Marnie Bell • Milo Calloway • Priya Nair • Theo Park • Nana Saffron');
  S.act(12.0, "The last slice. Credits roll.", {focus: null, zoom: 1.02, perf: {marnie: 'wave', crumb: 'slow-clap', nana: 'wave', priya: 'bow-flourish'}});
  if (Math.abs(S.total() - (start + 20)) > 1e-6) throw new Error(`${S.id}: stinger must last 20s, got ${S.total() - start}`);
}

function stingerNana(S) {
  use(S, ['offer-seat', 'calm-room', 'slow-clap', 'bow-flourish', 'hand-on-heart', 'skeptic']);
  S.cutStarter('stinger', 'gilded-banquet', {lighting: 'dusk'});
  S.markers[S.markers.length - 1].label = 'Stinger • Nana’s slice';
  S.place('marnie', 280, {y: 562});
  S.place('nana', 520, {y: 562});
  S.place('crumb', 790, {y: 562, flip: true});
  S.place('priya', 1030, {y: 562});
  S.starterProp('table', 'round-table', 650, {y: 606, scale: 0.82, z: 640});
  S.prop('cake', 'cake', 650, {y: 479, scale: 0.95, z: 660, color: '#fff1dc', label: '1 YEAR'});
  S.starterProp('balloons', 'balloon-bundle', 1225, {y: 590, scale: 0.8, z: 520});
  S.starterProp('clip', 'inspection-clipboard', 84, {y: -122, scale: 0.74, ownerId: 'crumb'});
  S.talk('marnie', "The last slice goes to Nana Saffron.", {motion: 'offer-seat', focus: ['marnie', 'nana'], zoom: 1.36});
  S.talk('nana', "I'll share it. That was the whole point.", {motion: 'hand-on-heart', focus: ['nana'], zoom: 1.325});
  align(S, 8, "Nana lifts the slice. Everyone leans in.", {focus: null, zoom: 1.02, perf: {marnie: 'calm-room', nana: 'g-celebrate', crumb: 'skeptic', priya: 'wave'}});
  S.cue('credits', 0.2, 11.5, 'THE MISSING TOPPER', 'Nana Saffron gets the last slice • A fictional Lantern Bay special');
  S.act(12.0, "Credits roll on Nana's slice.", {focus: null, zoom: 1.02, perf: {marnie: 'wave', nana: 'wave', crumb: 'slow-clap', priya: 'bow-flourish'}});
  if (Math.abs(S.total() - 20) > 1e-6) throw new Error(`${S.id}: Nana stinger must last 20s, got ${S.total()}`);
}

// Build the five interactive-special documents. `open` is a callback returning a
// fresh Show instance for a given {id, title, kind} descriptor.
export function buildInteractive(open) {
  const make = (id, title) => {
    const S = open({id, title, kind: 'comedy'});
    sharedMotions(S);
    return S;
  };
  // Entry / default path: hold + Priya + Crumb.
  const entry = make(BRANCH_EPISODE_IDS.entry, 'The Missing Topper');
  actOne(entry); holdAct(entry); endingPriya(entry, 120); stingerCrumb(entry);
  // Branch: open the kitchen.
  const openBranch = make(BRANCH_EPISODE_IDS.open, 'The Missing Topper: Open the Kitchen');
  actOne(openBranch); openAct(openBranch); endingPriya(openBranch, 120); stingerCrumb(openBranch);
  // Branch: ask Nana.
  const nanaBranch = make(BRANCH_EPISODE_IDS.nana, 'The Missing Topper: Ask Nana');
  actOne(nanaBranch); nanaAct(nanaBranch); endingPriya(nanaBranch, 120); stingerCrumb(nanaBranch);
  // Ending: Gideon's toast + default Crumb stinger (local 0:00–1:00).
  const gideon = make(BRANCH_EPISODE_IDS.endingGideon, 'The Missing Topper: Gideon’s Toast');
  endingGideon(gideon); stingerCrumb(gideon);
  // Stinger: Nana's slice + credits (local 0:00–0:20).
  const nana = make(BRANCH_EPISODE_IDS.stingerNana, 'The Missing Topper: Nana’s Slice');
  stingerNana(nana);
  for (const S of [entry, openBranch, nanaBranch]) if (Math.abs(S.total() - 180) > 1e-6) throw new Error(`${S.id}: interactive episode must run 3:00, got ${S.total()}`);
  if (Math.abs(gideon.total() - 60) > 1e-6) throw new Error(`ending-gideon must run 1:00, got ${gideon.total()}`);
  return [entry, openBranch, nanaBranch, gideon, nana].map(S => S.finish());
}
