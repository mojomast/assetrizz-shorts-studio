// Automatic camera director: blocking/geometry analysis, composition scoring,
// per-line shot planning, motivated camera keyframes and a reusable coverage
// library. Pure, synchronous and deterministic: no I/O, clock or randomness.
import { position, toStage } from './stage.mjs';
import { cameraAt } from '../public/core/tv-camera.mjs';
import { cameraMoveAmount, isPushMove } from './camera.mjs';
import { clampAutomatedZoom, clampCameraKeyframes } from './camera-safety.mjs';

// Explicit shot vocabulary. 'split-screen' is catalogued but not emitted: the
// single-viewport line schema cannot compose two live views at once.
export const shotTypes = Object.freeze([
  'establishing', 'wide', 'medium', 'two-shot', 'group', 'over-the-shoulder',
  'speaker-close-up', 'reaction-close-up', 'insert', 'reaction-cutaway', 'split-screen',
]);
export const unsupportedShotTypes = Object.freeze(['split-screen']);

export const formats = Object.freeze([
  'sitcom', 'news', 'documentary', 'interview', 'debate', 'late-night',
  'educational', 'reality', 'action', 'drama', 'mystery', 'comedy', 'game-show', 'product-demo',
]);

const W = (establishing, wide, medium, two, group, ots, close, reactionClose, insert, cutaway) => ({
  establishing, wide, medium, 'two-shot': two, group, 'over-the-shoulder': ots,
  'speaker-close-up': close, 'reaction-close-up': reactionClose, insert, 'reaction-cutaway': cutaway,
});

export const formatProfiles = Object.freeze({
  sitcom: {
    id: 'sitcom', name: 'Sitcom', kind: 'comedy',
    description: 'Multi-camera comedy grammar: wide establish, two-shots and singles, held reaction beats after punchlines, minimal drift.',
    defaults: { minHold: 1.5, masterInterval: 20, zoom: 2.0 },
    weights: W(.8, .7, .8, 1.05, .35, .25, .8, .55, .12, .85),
    reactionBias: .8, insertBias: .15, otsBias: .25, groupBias: .35,
    staticBias: .8, pushBias: .22, motionBias: .15, inlineCutaway: false, beatHold: true, opening: 'establishing',
  },
  news: {
    id: 'news', name: 'News bulletin', kind: 'news',
    description: 'Formal broadcast coverage: locked singles, OTS interviews, reads to camera, inserts for evidence; restrained cutting.',
    defaults: { minHold: 2.2, masterInterval: 26, zoom: 1.95 },
    weights: W(.6, .5, .85, .45, .25, .55, 1.05, .2, .55, .2),
    reactionBias: .2, insertBias: .5, otsBias: .55, groupBias: .25,
    staticBias: .9, pushBias: .15, motionBias: .1, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  documentary: {
    id: 'documentary', name: 'Documentary', kind: 'documentary',
    description: 'Observational patience: long holds, establishing moves, OTS testimony, evidence inserts and gentle emotional push-ins.',
    defaults: { minHold: 3.6, masterInterval: 28, zoom: 1.72 },
    weights: W(1.05, .85, .8, .4, .45, .72, .7, .3, .78, .3),
    reactionBias: .25, insertBias: .7, otsBias: .72, groupBias: .45,
    staticBias: .68, pushBias: .42, motionBias: .35, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  interview: {
    id: 'interview', name: 'Interview', kind: 'talk',
    description: 'Seated two-person grammar: over-the-shoulder cross-shots, close singles, listener reactions and mid-answer cutaways.',
    defaults: { minHold: 2.8, masterInterval: 24, zoom: 2.0 },
    weights: W(.7, .4, .5, .65, .1, 1.15, 1.05, .65, .15, .55),
    reactionBias: .6, insertBias: .15, otsBias: 1.15, groupBias: .1,
    staticBias: .82, pushBias: .14, motionBias: .08, inlineCutaway: true, beatHold: false, opening: 'establishing',
  },
  debate: {
    id: 'debate', name: 'Debate', kind: 'talk',
    description: 'Fast multi-party exchange: cross-shots, two-shots for clashes, rapid reaction cutaways and periodic group re-establishing.',
    defaults: { minHold: 1.5, masterInterval: 16, zoom: 2.0 },
    weights: W(.7, .6, .75, .95, .45, .85, .85, .55, .05, .8),
    reactionBias: .7, insertBias: .05, otsBias: .85, groupBias: .45,
    staticBias: .6, pushBias: .2, motionBias: .2, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  'late-night': {
    id: 'late-night', name: 'Late night', kind: 'talk',
    description: 'Talk/variety rhythm: wide desk establish, two-shots for banter, OTS guest chats, audience-facing reactions.',
    defaults: { minHold: 1.9, masterInterval: 20, zoom: 2.0 },
    weights: W(.95, .85, .8, .95, .55, .6, .8, .68, .15, .82),
    reactionBias: .68, insertBias: .15, otsBias: .6, groupBias: .55,
    staticBias: .55, pushBias: .25, motionBias: .25, inlineCutaway: false, beatHold: true, opening: 'establishing',
  },
  educational: {
    id: 'educational', name: 'Educational', kind: 'documentary',
    description: 'Explainer clarity: medium presenter reads, wide diagrams, prop/demo inserts and steady, readable framing.',
    defaults: { minHold: 2.4, masterInterval: 24, zoom: 1.68 },
    weights: W(.85, .85, 1.1, .5, .55, .3, .5, .2, .85, .2),
    reactionBias: .22, insertBias: .85, otsBias: .3, groupBias: .55,
    staticBias: .74, pushBias: .3, motionBias: .25, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  reality: {
    id: 'reality', name: 'Reality', kind: 'talk',
    description: 'Unscripted energy: quick cuts, roaming reframes, frequent reaction close-ups and cutaways, group check-ins.',
    defaults: { minHold: 1.1, masterInterval: 14, zoom: 2.05 },
    weights: W(.7, .7, .8, .8, .65, .5, .9, 1.1, .2, 1.05),
    reactionBias: .95, insertBias: .18, otsBias: .5, groupBias: .65,
    staticBias: .35, pushBias: .35, motionBias: .55, inlineCutaway: true, beatHold: true, opening: 'establishing',
  },
  action: {
    id: 'action', name: 'Action', kind: 'comedy',
    description: 'Kinetic coverage: tracking singles, pushes, wide geography for movement, prop inserts and quick cuts.',
    defaults: { minHold: 1.0, masterInterval: 14, zoom: 1.85 },
    weights: W(.75, .85, 1.0, .5, .45, .7, .65, .25, .7, .3),
    reactionBias: .28, insertBias: .6, otsBias: .7, groupBias: .45,
    staticBias: .2, pushBias: .6, motionBias: .95, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  drama: {
    id: 'drama', name: 'Drama', kind: 'documentary',
    description: 'Prestige single-camera: deliberate pace, motivated push-ins on emotional lines, OTS confrontations, meaningful inserts.',
    defaults: { minHold: 2.8, masterInterval: 26, zoom: 1.9 },
    weights: W(1.0, .8, .9, .75, .3, .85, .85, .6, .52, .45),
    reactionBias: .45, insertBias: .42, otsBias: .85, groupBias: .3,
    staticBias: .52, pushBias: .62, motionBias: .45, inlineCutaway: true, beatHold: false, opening: 'establishing',
  },
  mystery: {
    id: 'mystery', name: 'Mystery', kind: 'documentary',
    description: 'Suspense grammar: slow pushes, OTS suspicion, clue inserts, held wides and watchful reaction singles.',
    defaults: { minHold: 2.5, masterInterval: 24, zoom: 1.95 },
    weights: W(1.0, .72, .72, .5, .3, .95, .82, .72, 1.15, .55),
    reactionBias: .5, insertBias: 1.0, otsBias: .95, groupBias: .3,
    staticBias: .58, pushBias: .72, motionBias: .35, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
  comedy: {
    id: 'comedy', name: 'Single-camera comedy', kind: 'comedy',
    description: 'Single-camera comedy: two-shots, reaction cutaways, visual gag inserts, held beats and restrained pushes.',
    defaults: { minHold: 1.4, masterInterval: 18, zoom: 2.05 },
    weights: W(.8, .7, .8, 1.0, .32, .42, .82, .8, .3, 1.0),
    reactionBias: .88, insertBias: .3, otsBias: .42, groupBias: .32,
    staticBias: .74, pushBias: .28, motionBias: .2, inlineCutaway: false, beatHold: true, opening: 'establishing',
  },
  'game-show': {
    id: 'game-show', name: 'Game show', kind: 'game',
    description: 'Bright fast game-show grammar: wide/group establishes, host-contestant two-shots, quick reactions and reveals.',
    defaults: { minHold: 1.1, masterInterval: 15, zoom: 1.88 },
    weights: W(.95, .95, .8, .8, .72, .3, .82, .7, .42, .72),
    reactionBias: .72, insertBias: .4, otsBias: .3, groupBias: .72,
    staticBias: .55, pushBias: .25, motionBias: .35, inlineCutaway: false, beatHold: true, opening: 'establishing',
  },
  'product-demo': {
    id: 'product-demo', name: 'Product demo', kind: 'talk',
    description: 'Clear demonstration: steady presenter mediums, hero prop inserts, product two-shots and slow detail pushes.',
    defaults: { minHold: 2.0, masterInterval: 20, zoom: 1.78 },
    weights: W(.8, .62, 1.0, .5, .2, .45, .88, .2, 1.25, .15),
    reactionBias: .2, insertBias: 1.05, otsBias: .45, groupBias: .2,
    staticBias: .68, pushBias: .42, motionBias: .25, inlineCutaway: false, beatHold: false, opening: 'establishing',
  },
});

// Reusable coverage library: named, professional shot templates. The director
// selects these by id; packs can be published to the creative library as
// 'other' records without server changes (the built-in 'camera' type only
// carries focus/shot/zoom, not keyframe rules).
export const coverageTemplates = Object.freeze([
  { id: 'establishing-push', name: 'Establishing push-in', shotType: 'establishing', family: 'master', tags: ['establishing', 'opening', 'push', 'wide', 'geography'],
    description: 'Open a scene on the whole stage and drift in slightly to invite the audience into the space.',
    rules: { subject: 'stage', framing: 'wide', zoom: [1, 1.08], focus: 'none', motion: 'slow push 0–6%', headroom: 'all heads below masthead', safeArea: 'faces above cue strip', pacing: 'opening line or return after master interval' },
    useWhen: 'First line of a scene, after a long run of singles, or after movement settles.', avoidWhen: 'Short interjections and dense action already covered by a master.' },
  { id: 'establishing-static', name: 'Locked establishing shot', shotType: 'establishing', family: 'master', tags: ['establishing', 'opening', 'static', 'wide', 'geography'],
    description: 'Hold the full stage locked for formal bulletins, game-show floors or action geography.',
    rules: { subject: 'stage', framing: 'wide', zoom: [1, 1], focus: 'none', motion: 'static', headroom: 'full stage', safeArea: 'full stage', pacing: 'scene opening or reset' },
    useWhen: 'News/game-show openers, entrances and exits, or when the format favors locked masters.', avoidWhen: 'Emotional beats that benefit from a motivated move.' },
  { id: 'master-wide', name: 'Master wide', shotType: 'wide', family: 'master', tags: ['wide', 'master', 'reset', 'blocking'],
    description: 'Full-stage reset that preserves geography, entrances, exits and crossings.',
    rules: { subject: 'stage', framing: 'wide', zoom: [1, 1.04], focus: 'none', motion: 'static', headroom: 'full stage', safeArea: 'full stage', pacing: 'after masterInterval or during movement' },
    useWhen: 'Blocking action, entrances/exits, dense crowds, or pacing resets.', avoidWhen: 'Intimate dialogue beats at a distance.' },
  { id: 'group-ensemble', name: 'Ensemble group frame', shotType: 'group', family: 'master', tags: ['group', 'ensemble', 'wide', 'cast', 'blocking'],
    description: 'Frame every visible cast member together, fitted to the safe action area.',
    rules: { subject: 'all visible actors', framing: 'group fit', zoom: [1, 2.1], focus: 'all visible actor ids', motion: 'static or gentle drift', headroom: 'group top below masthead', safeArea: 'heads inside action safe', pacing: 'ensemble beats, game-show, openings' },
    useWhen: 'Three or more characters share the beat, or after rapid singles.', avoidWhen: 'Two-person intimacy and single reactions.' },
  { id: 'two-shot-dialogue', name: 'Dialogue two-shot', shotType: 'two-shot', family: 'pair', tags: ['two-shot', 'dialogue', 'pair', 'static'],
    description: 'Hold speaker and partner together with level framing and matched weight.',
    rules: { subject: 'speaker + listener', framing: 'two-shot', zoom: [1.05, 2.5], focus: 'speaker and listener', motion: 'static', headroom: 'both heads in the clean zone', safeArea: 'no head in caption or masthead', pacing: 'banter, sitcom, relationship beats' },
    useWhen: 'Two characters exchange short lines or share a reaction.', avoidWhen: 'Three or more active speakers or a strong single reaction.' },
  { id: 'two-shot-drift', name: 'Drifting two-shot', shotType: 'two-shot', family: 'pair', tags: ['two-shot', 'pair', 'push', 'drama'],
    description: 'A patient two-shot with a barely perceptible push that builds intimacy.',
    rules: { subject: 'speaker + listener', framing: 'two-shot', zoom: [1.05, 2.4], focus: 'speaker and listener', motion: 'slow push 5%', headroom: 'both heads in the clean zone', safeArea: 'no head in caption or masthead', pacing: 'longer dramatic or documentary beats' },
    useWhen: 'A two-hander moment lasts several seconds.', avoidWhen: 'Punchlines and rapid exchanges.' },
  { id: 'medium-speaker', name: 'Speaker medium', shotType: 'medium', family: 'single', tags: ['medium', 'single', 'speaker', 'static', 'news', 'educational'],
    description: 'Waist-up speaker single with rule-of-thirds look room, held steady.',
    rules: { subject: 'speaker', framing: 'medium single', zoom: [1.1, 3.0], focus: 'speaker id', motion: 'static', headroom: 'generous headroom below masthead', safeArea: 'face clear of cue strip and lower third', pacing: 'exposition, news reads, teaching' },
    useWhen: 'A speaker delivers information or needs context from the body.', avoidWhen: 'High-emotion close-up moments or when another actor occludes the speaker.' },
  { id: 'medium-speaker-push', name: 'Motivated speaker push-in', shotType: 'medium', family: 'single', tags: ['medium', 'single', 'push', 'motivated', 'drama', 'action'],
    description: 'A medium single that pushes in to tighten the frame as the character commits to a thought.',
    rules: { subject: 'speaker', framing: 'medium single', zoom: [1.1, 3.2], focus: 'speaker id', motion: 'push 8% toward face', headroom: 'face stays in clean zone through the move', safeArea: 'no drift into cue strip or masthead', pacing: 'emotional or decisive lines' },
    useWhen: 'Emphasis is moderate-to-high and the format favors motivated moves.', avoidWhen: 'Comedy beats that should stay deadpan and still.' },
  { id: 'medium-track', name: 'Tracking speaker medium', shotType: 'medium', family: 'single', tags: ['medium', 'tracking', 'pan', 'movement', 'action'],
    description: 'Reframe across the stage with a walking or gesturing speaker so they stay on their mark.',
    rules: { subject: 'moving speaker', framing: 'medium single', zoom: [1.1, 2.8], focus: 'speaker id', motion: 'track start→end positions', headroom: 'consistent head height through move', safeArea: 'keeps face above cue strip', pacing: 'blocked travel under ~350 units' },
    useWhen: 'The speaker crosses the stage and the format encourages movement.', avoidWhen: 'Entrances, exits or large crossings that need a master.' },
  { id: 'close-speaker', name: 'Speaker close-up', shotType: 'speaker-close-up', family: 'single', tags: ['close-up', 'single', 'speaker', 'static', 'drama', 'sitcom'],
    description: 'Tight head-and-shoulders single with the face in the upper third and lead room in the look direction.',
    rules: { subject: 'speaker', framing: 'close-up', zoom: [1.4, 3.8], focus: 'speaker id', motion: 'static', headroom: 'head top 6–90 px below masthead', safeArea: 'face clear of cue strip and captions', pacing: 'punchlines, emotional statements, direct address' },
    useWhen: 'A speaker carries the beat and no foreground actor occludes their face.', avoidWhen: 'Occluded faces or action lines.' },
  { id: 'close-speaker-push', name: 'Emotional speaker push-in', shotType: 'speaker-close-up', family: 'single', tags: ['close-up', 'single', 'push', 'motivated', 'emotion', 'drama'],
    description: 'Close-up that eases in 8–10% on an emotional peak, motivated by the line.',
    rules: { subject: 'speaker', framing: 'close-up', zoom: [1.4, 3.8], focus: 'speaker id', motion: 'push 8–10%', headroom: 'head top never enters masthead', safeArea: 'face stays in clean zone', pacing: 'high emotional emphasis, long enough to play' },
    useWhen: 'Emphasis is high and the shot lasts at least two seconds.', avoidWhen: 'Punchlines, short interjections, or comedy beat holds.' },
  { id: 'close-listener-reaction', name: 'Listener reaction close-up', shotType: 'reaction-close-up', family: 'reaction', tags: ['reaction', 'close-up', 'listener', 'cutaway', 'sitcom', 'reality'],
    description: 'Cut to the listener for a tight, still reaction while the speaker continues or just after a line.',
    rules: { subject: 'listener', framing: 'close-up', zoom: [1.4, 3.8], focus: 'listener id', motion: 'static', headroom: 'listener face upper third', safeArea: 'face clear of cue strip', pacing: 'speaker changes, after punchlines, explicit reactions' },
    useWhen: 'A listener is present, visible and has a readable reaction moment.', avoidWhen: 'The listener is occluded, off-stage, or is about to speak immediately.' },
  { id: 'cutaway-reaction-medium', name: 'Reaction cutaway (medium)', shotType: 'reaction-cutaway', family: 'reaction', tags: ['reaction', 'cutaway', 'medium', 'listener', 'comedy'],
    description: 'Medium cutaway on a reacting listener or silent performer, leaving room for gesture.',
    rules: { subject: 'reactor / listener', framing: 'medium single', zoom: [1.1, 3.0], focus: 'reactor id', motion: 'static', headroom: 'room for raised hands below masthead', safeArea: 'face and hands clear of cue strip', pacing: 'silent beats, interjections, reaction shots' },
    useWhen: 'A non-speaker performs a visible action or a listener reaction needs body language.', avoidWhen: 'No visible reactor or the reactor is the current speaker.' },
  { id: 'cutaway-inline-reaction', name: 'Inline reaction cutaway', shotType: 'reaction-cutaway', family: 'reaction', tags: ['reaction', 'cutaway', 'inline', 'long line', 'interview', 'drama'],
    description: 'Inside one long line, cut from the speaker to the listener for the final beat with a hard held-key jump.',
    rules: { subject: 'speaker → listener', framing: 'two held singles', zoom: [1.3, 3.2], focus: 'speaker id (metadata)', motion: 'hold-eased internal cut at 55%', headroom: 'both faces in clean zone', safeArea: 'both faces clear of cue strip', pacing: 'lines ≥ 5 s with an attentive listener' },
    useWhen: 'A long answer or monologue needs a reaction without breaking the line.', avoidWhen: 'Short lines, heavy blocking or formats without inline cutaways.' },
  { id: 'ots-speaker', name: 'Over-the-shoulder to speaker', shotType: 'over-the-shoulder', family: 'pair', tags: ['ots', 'over-the-shoulder', 'speaker', 'interview', 'drama'],
    description: 'Frame the speaker past the listener’s foreground shoulder and head, cropped at the frame edge.',
    rules: { subject: 'speaker over listener foreground', framing: 'OTS', zoom: [1.2, 3.4], focus: 'speaker id', motion: 'static or slight push', headroom: 'subject face upper third, foreground cropped at edge', safeArea: 'subject face clear of graphics; foreground never covers subject', pacing: 'interviews, confrontations, testimony' },
    useWhen: 'Two actors face each other and are separated enough on stage to avoid stacking.', avoidWhen: 'Actors overlap horizontally or the foreground actor is off-stage.' },
  { id: 'ots-reaction', name: 'Over-the-shoulder reaction', shotType: 'over-the-shoulder', family: 'pair', tags: ['ots', 'over-the-shoulder', 'listener', 'reaction', 'interview'],
    description: 'Reverse OTS that keeps the speaker’s shoulder in frame while watching the listener react.',
    rules: { subject: 'listener over speaker foreground', framing: 'reverse OTS', zoom: [1.2, 3.4], focus: 'listener id', motion: 'static or slight push', headroom: 'listener face upper third', safeArea: 'subject face clear of graphics', pacing: 'interview reactions, drama reversals' },
    useWhen: 'Reaction matters but the pair relationship should remain on screen.', avoidWhen: 'Actors stacked in depth or obscured.' },
  { id: 'insert-prop', name: 'Prop insert', shotType: 'insert', family: 'detail', tags: ['insert', 'prop', 'detail', 'push', 'mystery', 'product-demo'],
    description: 'Isolate a prop or clue named in the dialogue and push in gently to feature it.',
    rules: { subject: 'matched prop', framing: 'detail', zoom: [1.1, 3.6], focus: 'prop id', motion: 'slow push 8%', headroom: 'prop centred in clean zone', safeArea: 'prop clear of cue strip and captions', pacing: 'named props, reveals, demonstrations' },
    useWhen: 'A prop label or kind is mentioned or a silent action centers on it.', avoidWhen: 'No visible prop or the line is pure dialogue.' },
  { id: 'insert-prop-static', name: 'Locked prop detail', shotType: 'insert', family: 'detail', tags: ['insert', 'prop', 'detail', 'static', 'news', 'educational'],
    description: 'Hold a clean, steady detail frame on a prop for evidence or product demonstration.',
    rules: { subject: 'matched prop', framing: 'detail', zoom: [1.1, 3.6], focus: 'prop id', motion: 'static', headroom: 'prop centred in clean zone', safeArea: 'prop clear of cue strip and captions', pacing: 'evidence, product features, classroom objects' },
    useWhen: 'The format values stability over movement.', avoidWhen: 'No prop matches the dialogue.' },
  { id: 'split-pip', name: 'Split / picture-in-picture', family: 'composite', shotType: 'split-screen', tags: ['split', 'pip', 'composite', 'unsupported'], feasible: false,
    description: 'Would composite two synchronous views; requires a second viewport that the single-camera line schema does not carry.',
    rules: { subject: 'two simultaneous views', framing: 'split or PIP', zoom: [1, 4], focus: 'both subjects', motion: 'n/a', headroom: 'n/a', safeArea: 'both panes inside action safe', pacing: 'n/a' },
    useWhen: 'Not emitted by the director in this version; documented for a future multi-viewport schema.', avoidWhen: 'Always, under the current single-camera line schema.' },
]);

export const coverageTemplateMap = new Map(coverageTemplates.map(t => [t.id, t]));

// ---------------------------------------------------------------------------
// Small deterministic helpers
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;

// Approximate silhouette sizes shared with the stage camera (public/core/tv-stage.mjs).
const PROP_SIZES = new Map(Object.entries({
  cup: [80, 90], mic: [86, 142], chair: [185, 242], bench: [414, 209], counter: [482, 178],
  box: [156, 154], table: [340, 176], sign: [248, 242], plant: [240, 255], lamp: [180, 332],
}));
const ACTOR_HEAD_W = 194, ACTOR_HEAD_H = 195, ACTOR_TOP = 390;
const HEAD_FACE_OFFSET = ACTOR_TOP - ACTOR_HEAD_H / 2; // 292.5 above the feet anchor
const DEG = Math.PI / 180;

const PROP_WORDS = {
  carton: ['milk', 'carton'], dishwasher: ['dishwasher', 'marguerite', 'machine', 'rinse'],
  cake: ['cake', 'topper', 'slice', 'wedding'], cup: ['cup', 'coffee', 'tea', 'chowder'],
  tray: ['tray'], bouquet: ['bouquet', 'flowers', 'flower'], clipboard: ['clipboard', 'licence', 'license', 'sign-off', 'sign'],
  phone: ['phone', 'call'], mic: ['mic', 'microphone'], ladle: ['ladle', 'spoon', 'spoonful'],
  pot: ['pot', 'chowder', 'soup', 'bessie'], bowl: ['bowl', 'soup', 'chowder'], fridge: ['fridge', 'milk'],
  counter: ['counter', 'pass'], podium: ['podium'], sign: ['sign', 'label', 'closed'], bench: ['bench'],
  chair: ['chair', 'sit', 'seat'], plant: ['plant'], box: ['box', 'package', 'parcel'],
  balloons: ['balloon', 'balloons'], table: ['table'], lamp: ['lamp'], mic: ['mic', 'microphone'],
};

const STRONG_WORDS = /\b(love|hate|never|stop|wait|please|amazing|terrible|shock|gasp|wow|incredible|impossible|help|fire|run|everything|nothing|always|promise|sorry|danger|secret|murder|clue|finally|win|won|lost|afraid|scared|angry|furious|happy|celebrate|cheers|toast|no|yes|what|hey|oh|look|listen)\b/gi;
const STRONG_GESTURES = new Set(['surprised', 'laugh', 'cheer', 'concerned', 'point', 'skeptical']);
const REACTION_CLIP = /gasp|surpris|shock|cheer|celebrat|laugh|shout|yell|cry|argue|g-celebrate|startle|not-me|skeptic/i;

function emotionOf(line) {
  const text = line.silent ? '' : String(line.text ?? '');
  const reasons = [];
  let e = 0;
  const bangs = (text.match(/!/g) ?? []).length;
  if (bangs) { e += Math.min(0.36, bangs * 0.18); reasons.push('exclamation'); }
  const caps = text.split(/\s+/).filter(w => /^[A-Z]{3,}[!?.,]*$/.test(w)).length;
  if (caps) { e += Math.min(0.3, caps * 0.12); reasons.push('all-caps'); }
  const strong = text.match(STRONG_WORDS) ?? [];
  if (strong.length) { e += Math.min(0.42, strong.length * 0.14); reasons.push('emotive words'); }
  if (/\?/.test(text)) { e += 0.06; reasons.push('question'); }
  if (/\.\.\.|…/.test(text)) { e += 0.05; reasons.push('hesitation'); }
  const acting = line.acting ?? {};
  if (typeof acting.intensity === 'number') { e += clamp(acting.intensity - 0.5, 0, 0.5) * 0.4; if (acting.intensity >= 0.75) reasons.push('acting intensity'); }
  if (STRONG_GESTURES.has(acting.action) || STRONG_GESTURES.has(acting.reaction)) { e += 0.14; reasons.push('gesture'); }
  for (const clip of Object.values(line.performances ?? {})) {
    if (typeof clip === 'string' && REACTION_CLIP.test(clip)) { e += 0.12; reasons.push('reaction clip'); break; }
  }
  e = clamp(e, 0, 1);
  const tone = text.includes('!') ? 'exclaim' : text.includes('?') ? 'question' : e < 0.15 ? 'quiet' : 'statement';
  const punchline = !line.silent && (text.includes('!') || /\b(joke|funny|laugh|hilarious|punchline|seriously|really)\b/i.test(text) ||
    ['laugh', 'cheer', 'deadpan', 'surprised'].includes(acting.action) || (REACTION_CLIP.test(acting.action ?? '') ));
  return { emphasis: r3(e), tone, punchline, reasons };
}

function lookDirection(actor, partner) {
  if (partner && Math.abs(partner.x - actor.x) > 12) return Math.sign(partner.x - actor.x);
  return actor.x < 640 ? 1 : -1;
}

// Raw stage items visible at time t (actors and props, props include owner transforms).
function itemsAt(scene, actorMap, t) {
  const actors = [], props = [];
  const placed = new Map();
  for (const p of scene.placements) {
    const actor = actorMap.get(p.actorId);
    if (!actor || actor.hidden) continue;
    const at = position(p, t);
    if (!at) continue;
    const scale = (at.scale ?? 1) * (actor.rig?.scale ?? 1);
    const item = {
      id: actor.id, actor: true, name: actor.name, x: at.x, y: at.y, z: at.z ?? at.y,
      rotation: at.rotation ?? 0, flip: at.flip ?? actor.rig?.flip ?? false, scale,
      top: at.y - ACTOR_TOP * scale, faceY: at.y - HEAD_FACE_OFFSET * scale,
    };
    placed.set(actor.id, item);
    actors.push(item);
  }
  for (const p of scene.props ?? []) {
    const at = position(p, t);
    if (!at) continue;
    let x = at.x, y = at.y, scale = at.scale ?? 1;
    if (p.ownerId) {
      const owner = placed.get(p.ownerId);
      if (!owner) continue;
      const a = owner.rotation * DEG;
      const lx = owner.flip ? -at.x : at.x;
      x = owner.x + owner.scale * (lx * Math.cos(a) - at.y * Math.sin(a));
      y = owner.y + owner.scale * (lx * Math.sin(a) + at.y * Math.cos(a));
      scale *= owner.scale;
    }
    const [bw, bh] = PROP_SIZES.get(p.kind) ?? [180, 180];
    const w = bw * scale, h = bh * scale;
    props.push({ id: p.id, prop: true, kind: p.kind, label: p.label ?? '', x, y, z: at.z ?? y, cx: x, cy: y - h / 2, w, h, scale });
  }
  actors.sort((a, b) => a.x - b.x);
  return { actors, props, placed };
}

// Blocking classification for a line: entrances, exits, out-of-frame anchors,
// crossings and travel (including interior path keys).
function blockingInfo(scene, actorMap, start, end) {
  let action = false, reasons = [];
  const moving = new Map();
  for (const p of scene.placements) {
    const actor = actorMap.get(p.actorId);
    if (!actor || actor.hidden || p.start >= end || p.end <= start) continue;
    if (p.start > start || p.end < end) { action = true; reasons.push('entrance/exit'); continue; }
    const a = position(p, start), b = position(p, end - 1e-6);
    if (!a || !b) continue;
    const off = q => q.x < 0 || q.x > 1280 || q.y < 0 || q.y > 720;
    const moved = q => Math.hypot(q.x - a.x, q.y - a.y);
    let maxMove = moved(b), crossing = false;
    for (const k of p.path ?? []) {
      if (k.at > start && k.at < end) {
        const at = position(p, k.at);
        if (at) { maxMove = Math.max(maxMove, moved(at)); if ((at.x - a.x) * (b.x - a.x) < -100) crossing = true; }
      }
    }
    if (Math.abs(a.x - b.x) > 30 || maxMove > 40) moving.set(actor.id, { dx: r1(b.x - a.x), dy: r1(b.y - a.y), distance: r1(maxMove), crossing });
    if (off(a) || off(b)) { action = true; reasons.push('off-stage anchor'); }
    else if (maxMove > 115) { action = true; reasons.push(crossing ? 'crossing' : 'travel'); }
  }
  return { action, actionReasons: [...new Set(reasons)], moving };
}

// ---------------------------------------------------------------------------
// Camera views and composition scoring
function clampView(view) {
  const zoom = clamp(r2(view.zoom), 1, 4);
  return { x: r1(clamp(view.x, 640 / zoom, 1280 - 640 / zoom)), y: r1(clamp(view.y, 360 / zoom, 720 - 360 / zoom)), zoom };
}

function singleView(actor, headSize, partner) {
  const zoom = clamp(headSize / (ACTOR_HEAD_H * actor.scale), 1.04, 3.75);
  const topLimit = 128, chinLimit = 434;
  let targetY = 288;
  if (targetY - headSize / 2 < topLimit) targetY += topLimit - (targetY - headSize / 2);
  if (targetY + headSize / 2 > chinLimit) targetY -= targetY + headSize / 2 - chinLimit;
  targetY = clamp(targetY, 128 + headSize / 2, 434 - headSize / 2);
  const dir = lookDirection(actor, partner);
  const screenFaceX = 640 - dir * 118;
  return clampView({
    zoom,
    x: actor.x - (screenFaceX - 640) / zoom,
    y: actor.faceY - (targetY - 360) / zoom,
  });
}

function pairView(actors, { maxWidthFrac = .8, top = 132, bottom = 530, zoomMax = 1.9, zoomMin = 1.02, faceBand = 304 } = {}) {
  if (!actors.length) return null;
  let left = Infinity, right = -Infinity, topY = Infinity, bottomY = -Infinity;
  for (const a of actors) {
    left = Math.min(left, a.x - (ACTOR_HEAD_W / 2 + 12) * a.scale);
    right = Math.max(right, a.x + (ACTOR_HEAD_W / 2 + 12) * a.scale);
    topY = Math.min(topY, a.top);
    bottomY = Math.max(bottomY, a.faceY + 55 * a.scale);
  }
  const bw = Math.max(1, right - left), bh = Math.max(1, bottomY - topY);
  const zoom = clamp(Math.min(maxWidthFrac * 1280 / bw, (bottom - top) / bh), zoomMin, zoomMax);
  const cx = (left + right) / 2;
  const cy = (topY + bottomY) / 2 - (faceBand - 360) / zoom;
  return clampView({ zoom, x: cx, y: cy });
}

function groupView(actors) {
  return pairView(actors, { maxWidthFrac: .86, top: 130, bottom: 532, zoomMax: 1.6, zoomMin: 1, faceBand: 300 });
}

function otsView(fg, subject) {
  const leftToRight = fg.x < subject.x;
  const dx = leftToRight ? subject.x - fg.x : fg.x - subject.x;
  if (dx < 70 * Math.min(fg.scale, subject.scale)) return null; // stacked in depth, cannot read OTS
  const span = 742; // edge 96 → subject 838 (or mirrored)
  let zoom = clamp(span / dx, 1.18, 3.4);
  zoom = Math.min(zoom, Math.max(1.18, 360 / (ACTOR_HEAD_H * subject.scale)));
  const subjX = leftToRight ? 838 : 442;
  const targetFaceY = 284;
  const view = clampView({
    zoom,
    x: subject.x - (subjX - 640) / zoom,
    y: subject.faceY - (targetFaceY - 360) / zoom,
  });
  return view;
}

function insertView(prop) {
  const h = Math.max(40, prop.h), w = Math.max(40, prop.w);
  const zoom = clamp(Math.min(880 / w, 310 / h), 1.05, 3.5);
  let cy = prop.cy - (296 - 360) / zoom;
  const bottomScreen = 360 + (prop.y - cy) * zoom;
  if (bottomScreen > 524) cy += (bottomScreen - 524) / zoom;
  return clampView({ zoom, x: prop.cx, y: cy });
}

function headBox(actor, view) {
  const z = view.zoom;
  const cx = (actor.x - view.x) * z + 640;
  const top = (actor.top - view.y) * z + 360;
  const w = ACTOR_HEAD_W * actor.scale * z, h = ACTOR_HEAD_H * actor.scale * z;
  const faceY = (actor.faceY - view.y) * z + 360;
  return { cx, cy: faceY, faceY, left: cx - w / 2, right: cx + w / 2, top, bottom: top + h, w, h };
}

function boxOverlap(a, b) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

function occlusionOf(actor, actors, view) {
  const box = headBox(actor, view);
  let covered = 0;
  for (const other of actors) {
    if (other.id === actor.id || other.z <= actor.z + 1e-9) continue;
    covered += boxOverlap(box, headBox(other, view));
  }
  return clamp(covered / (box.w * box.h), 0, 1);
}

function actorMetrics(actor, view, actors, lookDir = 0) {
  const b = headBox(actor, view);
  const visW = clamp((Math.min(b.right, 1280) - Math.max(b.left, 0)) / b.w, 0, 1);
  const visH = clamp((Math.min(b.bottom, 720) - Math.max(b.top, 0)) / b.h, 0, 1);
  // Edge-anchored actors can overhang the stage by a few pixels at any zoom;
  // allow a 4% horizontal tolerance before calling the head clipped.
  const mx = 0.04 * b.w, my = 0.02 * b.h;
  const full = b.left >= -mx && b.right <= 1280 + mx && b.top >= -my && b.bottom <= 720 + my;
  const clip = {
    left: Math.max(0, Math.round(-b.left)), right: Math.max(0, Math.round(b.right - 1280)),
    top: Math.max(0, Math.round(-b.top)), bottom: Math.max(0, Math.round(b.bottom - 720)),
  };
  const masthead = b.top < 122;
  const cueStrip = b.faceY > 438 && b.top < 540;
  const caption = b.bottom > 546;
  const lead = lookDir > 0 ? 1280 - b.cx : lookDir < 0 ? b.cx : 640;
  const behind = lookDir > 0 ? b.cx : lookDir < 0 ? 1280 - b.cx : 640;
  return {
    id: actor.id, face: [r1(b.cx), r1(b.faceY)], headTop: r1(b.top), headHeight: r1(b.h),
    visible: r3(visW * visH), inFrame: full, clip, masthead, cueStrip, caption,
    occlusion: r3(occlusionOf(actor, actors, view)),
    lookRoom: lookDir ? r2(clamp((lead - behind) / 1280 * 2.4, -1, 1)) : 0,
  };
}

// Composition subscores share a comparable range (roughly -4..+2.4) so that
// format weights and context decide between shot families rather than scale.
function scoreSingle(view, actor, sizePx, actors, lookDir, kind) {
  const b = headBox(actor, view);
  const m = actorMetrics(actor, view, actors, lookDir);
  let s = 0;
  if (m.visible < 0.94) s -= (1 - m.visible) * 5.5;
  if (m.masthead) s -= 1.7;
  if (b.faceY < 128) s -= 2.4;
  if (m.cueStrip) s -= 1.4;
  if (m.caption) s -= 2.2;
  const gap = b.top - 122;
  const idealGap = kind === 'medium' || kind === 'cutaway' ? 58 : 24;
  s += 0.75 * Math.exp(-(((gap - idealGap) / 70) ** 2));
  s += 0.55 * Math.exp(-(((b.h - sizePx) / (0.35 * sizePx)) ** 2));
  s += b.faceY >= 150 && b.faceY <= 420 ? 0.45 : -1.2;
  s += 0.6 * m.lookRoom;
  s -= 4.2 * m.occlusion;
  return { score: s, metric: m };
}

function scorePair(view, a, b, actors, kind) {
  const dirA = Math.sign(b.x - a.x) || 1;
  const ma = actorMetrics(a, view, actors, dirA);
  const mb = actorMetrics(b, view, actors, -dirA);
  let s = 0.3;
  for (const m of [ma, mb]) {
    if (m.inFrame) s += 0.42;
    else s -= (1 - m.visible) * 4 + 0.5;
    if (m.masthead) s -= 0.8;
    if (m.cueStrip) s -= 0.9;
    if (m.caption) s -= 0.9;
    s -= 2.2 * m.occlusion;
    s -= 0.04 * Math.abs(m.face[1] - 300);
    s += 0.28 * m.lookRoom;
  }
  const ba = headBox(a, view), bb = headBox(b, view);
  const overlap = boxOverlap(ba, bb) / Math.min(ba.w * ba.h, bb.w * bb.h);
  if (overlap > 0.06) s -= 3.2 * overlap;
  const sep = Math.abs(bb.cx - ba.cx) / 1280;
  s += 0.5 * Math.exp(-(((sep - 0.34) / 0.22) ** 2));
  const ratio = Math.max(ba.h, bb.h) / Math.max(1, Math.min(ba.h, bb.h));
  if (ratio > 1.55) s -= (ratio - 1.55) * 0.8;
  return { score: s, metrics: [ma, mb], overlap: r3(clamp(overlap, 0, 1)) };
}

function scoreGroup(view, actors) {
  let s = 0, pairs = 0, full = 0, underMasthead = 0, underCaption = 0, occluded = 0;
  const metrics = [];
  const boxes = actors.map(a => headBox(a, view));
  for (let i = 0; i < actors.length; i++) {
    const m = actorMetrics(actors[i], view, actors, 0);
    metrics.push(m);
    if (m.inFrame) full++;
    if (m.masthead) underMasthead++;
    if (m.caption) underCaption++;
    if (m.occlusion > 0.3) occluded++;
    if (m.visible < 0.9) s -= (0.9 - m.visible) * 1.6;
    s -= 0.5 * m.occlusion;
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const ov = boxOverlap(boxes[i], boxes[j]) / Math.min(boxes[i].w * boxes[i].h, boxes[j].w * boxes[j].h);
    if (ov > 0.2) pairs++;
  }
  s += 1.1 * (full / Math.max(1, actors.length));
  s -= 0.35 * underMasthead + 0.3 * underCaption;
  s -= 0.5 * (pairs / Math.max(1, actors.length));
  s -= 0.25 * occluded;
  const xs = actors.map(a => headBox(a, view).cx);
  const spread = (Math.max(...xs) - Math.min(...xs)) / 1280;
  s += 0.7 * clamp(spread / 0.55, 0, 1);
  return { score: s, metrics, overlapPairs: pairs, full };
}

function scoreWide(view, actors) {
  let s = 0.25;
  if (view.zoom > 1.08) s -= (view.zoom - 1.08) * 3;
  s -= Math.hypot(view.x - 640, view.y - 360) * 0.008;
  const metrics = actors.map(a => actorMetrics(a, view, actors, 0));
  for (const m of metrics) {
    if (m.visible < 0.9) s -= (0.9 - m.visible) * 1.2;
    if (m.face[1] < 150 && m.headHeight > 60) s -= 0.2;
  }
  return { score: s, metrics };
}

function scoreInsert(view, prop) {
  const z = view.zoom;
  const left = (prop.cx - prop.w / 2 - view.x) * z + 640, right = (prop.cx + prop.w / 2 - view.x) * z + 640;
  const top = (prop.cy - prop.h / 2 - view.y) * z + 360, bottom = (prop.cy + prop.h / 2 - view.y) * z + 360;
  const visW = clamp((Math.min(right, 1280) - Math.max(left, 0)) / Math.max(1, right - left), 0, 1);
  const visH = clamp((Math.min(bottom, 524) - Math.max(top, 122)) / Math.max(1, bottom - top), 0, 1);
  let s = 0.35 + 1.05 * visW + 1.05 * visH;
  const fracH = Math.max(0, bottom - top) / 720;
  s += 0.45 * Math.exp(-(((fracH - 0.42) / 0.18) ** 2));
  const centreY = (top + bottom) / 2;
  s += 0.3 * Math.exp(-(((centreY - 300) / 90) ** 2));
  if (bottom > 524) s -= 1.2;
  if (top < 122) s -= 1.0;
  if (Math.abs((left + right) / 2 - 640) > 260) s -= 0.5;
  const metrics = [{
    id: prop.id, face: [r1((left + right) / 2), r1(centreY)], headHeight: r1(bottom - top),
    visible: r3(visW * visH), inFrame: left >= 64 && right <= 1216 && top >= 122 && bottom <= 524,
    masthead: top < 122, cueStrip: centreY > 438, caption: bottom > 546, occlusion: 0, lookRoom: 0,
  }];
  return { score: s, metrics };
}

function scoreOts(view, fg, subject, actors) {
  const lookDir = Math.sign(fg.x - subject.x) || 1; // subject looks toward the foreground actor
  const sm = actorMetrics(subject, view, actors, lookDir);
  const sb = headBox(subject, view), fb = headBox(fg, view);
  let s = 0.25;
  if (sm.visible < 0.94) s -= (1 - sm.visible) * 5;
  if (sm.masthead) s -= 1.8;
  if (sb.faceY < 128) s -= 2.2;
  if (sm.cueStrip) s -= 1.4;
  if (sm.caption) s -= 2.0;
  s += 0.55 * Math.exp(-(((fb.h - 330) / 120) ** 2));
  s += 0.45 * (sb.faceY >= 150 && sb.faceY <= 420 ? 1 : -1.4);
  s += 0.5 * sm.lookRoom;
  const fVisW = clamp((Math.min(fb.right, 1280) - Math.max(fb.left, 0)) / fb.w, 0, 1);
  const fEdge = Math.min(fb.cx, 1280 - fb.cx);
  s += 0.9 * Math.exp(-(((fEdge - 150) / 180) ** 2));
  s += 0.6 * (fVisW >= 0.3 && fVisW <= 0.95 ? 1 : -1.6);
  s += 0.4 * clamp((fb.h / 720 - 0.3) * 3, 0, 1);
  const overlap = boxOverlap(fb, sb) / Math.max(1, sb.w * sb.h);
  s -= 6 * clamp(overlap, 0, 1);
  s -= 4 * sm.occlusion;
  return { score: s, metrics: [sm], foreground: { id: fg.id, face: [r1(fb.cx), r1(fb.faceY)], visible: r3(fVisW), headHeight: r1(fb.h) }, overlap: r3(clamp(overlap, 0, 1)) };
}

const staticCamera = view => ({ easing: 'smooth', keyframes: [{ at: 0, ...view }, { at: 1, ...view }] });
const moveCamera = (v0, v1, easing = 'smooth') => ({ easing, keyframes: [{ at: 0, ...v0 }, { at: 1, ...v1 }] });
const trackCamera = (v0, v1, v2) => ({ easing: 'smooth', keyframes: [{ at: 0, ...v0 }, { at: 0.5, ...v1 }, { at: 1, ...v2 }] });
const cutCamera = (v0, v1, at = 0.55) => ({
  easing: 'hold',
  keyframes: [{ at: 0, ...v0 }, { at: Math.round((at - 0.001) * 1000) / 1000, ...v0 }, { at, ...v1 }, { at: 1, ...v1 }],
});

function pushToward(view, amount) {
  // Pull the start frame out slightly and land on the composed view at the end.
  const start = clampView({ ...view, zoom: Math.max(1, view.zoom * (1 - amount)) });
  return start;
}

// ---------------------------------------------------------------------------
// Prop / insert matching, candidate generation and contextual scoring
function matchInsert(line, props) {
  const text = line.silent ? '' : String(line.text ?? '').toLowerCase();
  let best = null;
  for (const prop of props) {
    const words = new Set([prop.kind, ...(PROP_WORDS[prop.kind] ?? [])]);
    const label = String(prop.label ?? '').trim().toLowerCase();
    if (label.length >= 3) {
      words.add(label);
      for (const w of label.split(/\s+/)) if (w.length >= 4) words.add(w);
    }
    const matched = [];
    for (const w of words) {
      if (w.length < 3) continue;
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(text)) matched.push(w);
    }
    const labelHit = label.length >= 3 && text.includes(label);
    let motivation = labelHit ? 1 : clamp(matched.length * 0.42, 0, 0.9);
    if (motivation > 0 && prop.ownerId && prop.ownerId === line.actorId) motivation = clamp(motivation + 0.15, 0, 1);
    const rank = motivation + (labelHit ? 0.25 : 0) - (prop.w * prop.h) / 4e6;
    if (motivation > 0 && (!best || rank > best.rank)) best = { prop, motivation: r2(motivation), matched, rank, labelHit };
  }
  return best;
}

function orderIds(ids, order) {
  return [...new Set(ids)].sort((a, b) => (order.get(a) ?? 1e6) - (order.get(b) ?? 1e6) || String(a).localeCompare(String(b)));
}

function buildCandidates(ctx) {
  const { format, line, actorsMid, actorsStart, actorsEnd, speaker, listener, reactionActor, insert, blocking, emphasis } = ctx;
  const actors = actorsMid;
  const atMid = id => actors.find(a => a.id === id) ?? null;
  const atStart = id => actorsStart.find(a => a.id === id) ?? null;
  const atEnd = id => actorsEnd.find(a => a.id === id) ?? null;
  const closeSize = clamp(150 * ctx.zoom, 175, 560);
  const mediumSize = clamp(108 * ctx.zoom, 130, 400);
  const list = [];
  const add = (shotType, template, fields) => {
    const info = coverageTemplateMap.get(template);
    if (!info) throw new Error(`Unknown coverage template: ${template}`);
    const cand = {
      shotType, template, motion: 'static', focus: [], actorIds: [], propId: null,
      base: 2.2 * (format.weights[shotType] ?? 0.2), ...fields,
    };
    cand.compScore = cand.composition?.score ?? 0;
    list.push(cand);
    return cand;
  };
  const master = { x: 640, y: 360, zoom: 1 };

  // Establishing and locked masters exist for every line.
  {
    const comp = scoreWide(master, actors);
    if (format.pushBias >= 0.3 && line.duration >= 2.5 && actors.length > 1) {
      const end = clampView({ x: 640, y: 358, zoom: 1.055 });
      add('establishing', 'establishing-push', { motion: 'push', view: master, camera: moveCamera(master, end), focus: [], zoom: 1, shot: 'wide', composition: comp });
    } else {
      add('establishing', 'establishing-static', { motion: 'static', view: master, camera: null, focus: [], zoom: 1, shot: 'wide', composition: comp });
    }
  }
  add('wide', 'master-wide', { motion: 'static', view: master, camera: null, focus: [], zoom: 1, shot: 'wide', composition: scoreWide(master, actors) });

  // Ensemble group frame.
  if (actors.length >= 3) {
    const view = groupView(actors);
    const comp = scoreGroup(view, actors);
    const actorIds = actors.map(a => a.id);
    const drift = format.pushBias >= 0.5 && line.duration >= 3 && view.zoom > 1.04;
    const end = drift ? clampView({ ...view, zoom: view.zoom * 1.045 }) : view;
    add('group', 'group-ensemble', {
      motion: drift ? 'push' : 'static', view, camera: drift ? moveCamera(view, end) : staticCamera(view),
      actorIds, focus: orderIds(actorIds, ctx.actorOrder), zoom: r2(view.zoom), shot: 'auto', composition: comp,
    });
  }

  // Two-shot and over-the-shoulder pair coverage.
  if (speaker && listener) {
    const a = atMid(speaker.id), b = atMid(listener.id);
    if (a && b) {
      const view = pairView([a, b], { zoomMax: 1.9, maxWidthFrac: .8 });
      if (view) {
        const comp = scorePair(view, a, b, actors, 'two-shot');
        const drift = format.pushBias >= 0.5 && line.duration >= 3;
        const end = drift ? clampView({ ...view, zoom: view.zoom * 1.05 }) : view;
        const focus = orderIds([speaker.id, listener.id], ctx.actorOrder);
        add('two-shot', drift ? 'two-shot-drift' : 'two-shot-dialogue', {
          motion: drift ? 'push' : 'static', view, camera: drift ? moveCamera(view, end) : staticCamera(view),
          actorIds: focus, focus, zoom: r2(view.zoom), shot: 'auto', composition: comp,
        });
      }
      const otsSpeaker = otsView(b, a); // listener foreground, speaker subject
      if (otsSpeaker) {
        const comp = scoreOts(otsSpeaker, b, a, actors);
        const push = format.pushBias >= 0.5 && line.duration >= 3;
        const startView = push ? pushToward(otsSpeaker, 0.055) : otsSpeaker;
        add('over-the-shoulder', 'ots-speaker', {
          motion: push ? 'push' : 'static', view: otsSpeaker, camera: push ? moveCamera(startView, otsSpeaker) : staticCamera(otsSpeaker),
          actorIds: [speaker.id], focus: [speaker.id], zoom: r2(otsSpeaker.zoom), shot: 'auto', composition: comp,
          subject: speaker.id, foreground: listener.id,
        });
      }
      const otsReaction = otsView(a, b); // speaker foreground, listener subject
      if (otsReaction) {
        const comp = scoreOts(otsReaction, a, b, actors);
        add('over-the-shoulder', 'ots-reaction', {
          motion: 'static', view: otsReaction, camera: staticCamera(otsReaction),
          actorIds: [listener.id], focus: [listener.id], zoom: r2(otsReaction.zoom), shot: 'auto', composition: comp,
          subject: listener.id, foreground: speaker.id, reaction: true,
        });
      }
    }
  }

  // Speaker singles: medium, motivated push, tracking and close-up variants.
  if (speaker) {
    const a = atMid(speaker.id);
    if (a) {
      const partner = listener ? atMid(listener.id) : null;
      const dir = lookDirection(a, partner);
      const mediumView = singleView(a, mediumSize, partner);
      const mcomp = scoreSingle(mediumView, a, mediumSize, actors, dir, 'medium');
      add('medium', 'medium-speaker', {
        motion: 'static', view: mediumView, camera: staticCamera(mediumView),
        actorIds: [a.id], focus: [a.id], zoom: r2(mediumView.zoom), shot: 'auto', composition: mcomp,
      });
      if (format.pushBias >= 0.28 && line.duration >= 2 && emphasis >= 0.3) {
        const startView = pushToward(mediumView, 0.085);
        add('medium', 'medium-speaker-push', {
          motion: 'push', view: mediumView, camera: moveCamera(startView, mediumView),
          actorIds: [a.id], focus: [a.id], zoom: r2(mediumView.zoom), shot: 'auto', composition: mcomp,
        });
      }
      const mv = blocking.moving.get(speaker.id);
      if (mv && Math.abs(mv.dx) > 40 && format.motionBias >= 0.4 && !blocking.action) {
        const a0 = atStart(speaker.id), a1 = atEnd(speaker.id);
        if (a0 && a1) {
          const p0 = listener ? atStart(listener.id) : null, p1 = listener ? atEnd(listener.id) : null;
          const v0 = singleView(a0, mediumSize, p0 ?? partner), v2 = singleView(a1, mediumSize, p1 ?? partner);
          const cam = trackCamera(v0, mediumView, v2);
          const midCam = cameraAt({ camera: cam }, 0.5);
          const tcomp = scoreSingle(midCam, a, mediumSize, actors, dir, 'medium');
          add('medium', 'medium-track', {
            motion: 'track', view: midCam, camera: cam, actorIds: [a.id], focus: [a.id],
            zoom: r2(midCam.zoom), shot: 'auto', composition: tcomp, tracking: mv,
          });
        }
      }
      const closeView = singleView(a, closeSize, partner);
      const ccomp = scoreSingle(closeView, a, closeSize, actors, dir, 'close');
      add('speaker-close-up', 'close-speaker', {
        motion: 'static', view: closeView, camera: staticCamera(closeView),
        actorIds: [a.id], focus: [a.id], zoom: r2(closeView.zoom), shot: 'auto', composition: ccomp,
      });
      if (format.pushBias >= 0.3 && line.duration >= 2 && emphasis >= 0.42) {
        const startView = pushToward(closeView, 0.09);
        add('speaker-close-up', 'close-speaker-push', {
          motion: 'push', view: closeView, camera: moveCamera(startView, closeView),
          actorIds: [a.id], focus: [a.id], zoom: r2(closeView.zoom), shot: 'auto', composition: ccomp,
        });
      }
    }
  }

  // Listener / reactor coverage.
  if (reactionActor) {
    const a = atMid(reactionActor.id);
    if (a) {
      const partner = speaker ? atMid(speaker.id) : null;
      const dir = lookDirection(a, partner);
      const reactionSize = closeSize * 0.97;
      const rv = singleView(a, reactionSize, partner);
      const rcomp = scoreSingle(rv, a, reactionSize, actors, dir, 'close');
      add('reaction-close-up', 'close-listener-reaction', {
        motion: 'static', view: rv, camera: staticCamera(rv),
        actorIds: [a.id], focus: [a.id], zoom: r2(rv.zoom), shot: 'auto', composition: rcomp, reaction: true,
      });
      const mv = singleView(a, mediumSize, partner);
      const mcomp = scoreSingle(mv, a, mediumSize, actors, dir, 'cutaway');
      add('reaction-cutaway', 'cutaway-reaction-medium', {
        motion: 'static', view: mv, camera: staticCamera(mv),
        actorIds: [a.id], focus: [a.id], zoom: r2(mv.zoom), shot: 'auto', composition: mcomp, reaction: true,
      });
    }
  }

  // Inline reaction cutaway inside a single long line (hard jump at 55%).
  if (format.inlineCutaway && line.duration >= 5 && speaker && listener) {
    const sa = atMid(speaker.id), la = atMid(listener.id);
    if (sa && la) {
      const vA = singleView(sa, mediumSize * 1.15, la);
      const vB = singleView(la, closeSize * 0.95, sa);
      if (Math.abs(vA.x - vB.x) + Math.abs(vA.zoom - vB.zoom) > 14) {
        const cam = cutCamera(vA, vB, 0.55);
        const compA = scoreSingle(vA, sa, mediumSize * 1.15, actors, lookDirection(sa, la), 'medium');
        const compB = scoreSingle(vB, la, closeSize * 0.95, actors, lookDirection(la, sa), 'close');
        const cut = { at: 0.55, from: speaker.id, to: listener.id, view: vB };
        add('reaction-cutaway', 'cutaway-inline-reaction', {
          motion: 'hold-cut', view: vA, camera: cam, actorIds: [speaker.id, listener.id], focus: [speaker.id],
          zoom: r2(vA.zoom), shot: 'auto', reaction: true, internalCut: cut,
          composition: { score: (compA.score + compB.score) / 2, metrics: [compA.metric, compB.metric] },
        });
      }
    }
  }

  // Prop insert when dialogue motivates it or a silent beat centers on an object.
  if (insert) {
    const prop = insert.prop;
    const view = insertView(prop);
    const comp = scoreInsert(view, prop);
    const push = format.insertBias >= 0.6 && line.duration >= 2;
    const startView = push ? pushToward(view, 0.08) : view;
    add('insert', push ? 'insert-prop' : 'insert-prop-static', {
      motion: push ? 'push' : 'static', view, camera: push ? moveCamera(startView, view) : staticCamera(view),
      actorIds: [], propId: prop.id, focus: [prop.id], zoom: r2(view.zoom), shot: 'auto', composition: comp,
      insertMotivation: insert.motivation, insertMatched: insert.matched,
    });
  }
  return list;
}

function contextBonus(cand, ctx) {
  const { format, line, emphasis } = ctx;
  const st = cand.shotType, tpl = cand.template;
  let b = 0;
  const why = [];
  const bump = (value, reason) => { if (value) { b += value; why.push(reason); } };
  const multi = ctx.actorsMid.length > 1;

  if (ctx.opening) {
    if (st === 'establishing') bump(2.2, 'scene opening');
    else if (st === 'wide') bump(0.9, 'scene opening');
    else if (st === 'group') bump(0.7 * (format.groupBias + 0.3), 'scene opening');
    else if (multi) bump(-0.65, 'scene opening favors master');
  }
  if (!ctx.opening && ctx.away >= ctx.masterInterval) {
    if (st === 'establishing') bump(1.55, 'master interval elapsed');
    else if (st === 'wide') bump(1.65, 'master interval elapsed');
    else if (st === 'group') bump(0.95, 'master interval elapsed');
    else bump(-0.9, 'master interval elapsed');
  }
  if (ctx.blocking.action) {
    if (st === 'establishing') bump(1.5, 'blocking action (' + ctx.blocking.actionReasons.join('/') + ')');
    else if (st === 'wide') bump(1.8, 'blocking action (' + ctx.blocking.actionReasons.join('/') + ')');
    else if (st === 'group') bump(0.7, 'blocking action');
    else if (tpl !== 'medium-track') bump(-1.35, 'blocking action favors master');
  }
  if (ctx.actorsMid.length >= 6 && ['group', 'wide', 'establishing'].includes(st)) bump(0.32, 'dense ensemble');

  if (cand.reaction) {
    if (!ctx.speaker) {
      bump(1.15 * format.reactionBias + (tpl === 'cutaway-reaction-medium' ? 0.55 : 0.3), 'silent reaction beat');
    } else if (tpl === 'close-listener-reaction') {
      bump(format.reactionBias * (ctx.participantChange ? 0.62 : 0.18) + (ctx.listenerReactive ? 0.6 : 0), ctx.participantChange ? 'speaker change: listener reaction' : 'continued speaker: listener');
      if (ctx.recentPunchline && format.beatHold) bump(0.6, 'beat hold after punchline');
      if (line.duration <= 2.2 && ctx.participantChange) bump(0.15, 'short reaction beat');
    } else if (tpl === 'cutaway-reaction-medium') {
      bump(format.reactionBias * (ctx.listenerReactive ? 0.7 : ctx.participantChange ? 0.18 : 0.05) + (ctx.listenerReactive ? 0.35 : 0), ctx.listenerReactive ? 'listener performance' : 'reaction cutaway');
      if (ctx.recentPunchline && format.beatHold) bump(0.35, 'beat hold after punchline');
    } else if (tpl === 'cutaway-inline-reaction') {
      bump(format.inlineCutaway ? 0.42 + 0.25 * format.reactionBias + (ctx.listenerReactive ? 0.3 : 0) + (!ctx.participantChange && line.duration >= 6 ? 0.35 : 0) : -2, 'inline reaction cutaway');
    } else if (tpl === 'ots-reaction') {
      bump(format.otsBias * (ctx.participantChange ? 0.55 : 0.25) + (ctx.listenerReactive ? 0.3 : 0), 'OTS reaction');
    }
  }
  if (tpl === 'ots-speaker') bump(format.otsBias * 0.6, 'OTS speaker cross-shot');
  if (tpl === 'two-shot-dialogue' || tpl === 'two-shot-drift') bump(0.35, 'two-shot pairing');
  if (ctx.speaker && (st === 'speaker-close-up' || st === 'medium')) bump(0.28, 'speaker focus');
  if (tpl === 'group-ensemble') bump(format.groupBias * 0.35, 'ensemble framing');
  if (tpl === 'insert-prop' || tpl === 'insert-prop-static') {
    bump(format.insertBias * (0.15 + 1.85 * (cand.insertMotivation ?? 0)), 'prop insert' + ((cand.insertMatched ?? []).length ? ' (' + cand.insertMatched.join(', ') + ')' : ''));
  }
  if (st === 'speaker-close-up') bump(0.35 * emphasis, 'emotional emphasis');
  if (st === 'medium') bump(-0.12 * emphasis, 'emotional emphasis favors close-up');
  if (cand.motion === 'push') {
    bump(format.pushBias * (emphasis * 1.7 - 0.22), 'motivated push');
    if (format.beatHold && ctx.punchline) bump(-0.5, 'beat hold: static on punchline');
  } else if (format.beatHold && ctx.punchline && tpl !== 'ots-reaction') {
    bump(0.15, 'beat hold');
  }
  if (cand.motion === 'track') bump(format.motionBias * 0.75, 'tracking with moving speaker');
  if (!multi && ctx.speaker && ['establishing', 'wide', 'group'].includes(st)) bump(-0.7, 'single-actor speaker');
  return { bonus: b, reasons: why };
}

function pacingAdjust(cand, ctx) {
  const prev = ctx.prev, prev2 = ctx.prev2;
  let b = 0;
  const why = [];
  const sameSet = (cand.actorIds ?? []).join('|') === (prev?.actorIds ?? []).join('|') && (cand.propId ?? '') === (prev?.propId ?? '');
  if (prev) {
    if (prev.template === cand.template && sameSet) { b -= 1.55; why.push('repeat shot penalty'); }
    else if (prev.template === cand.template) { b -= 0.85; why.push('repeat template penalty'); }
    else if (prev.shotType === cand.shotType) { b -= 0.45; why.push('repeat shot type penalty'); }
  }
  if (prev2 && prev2.template === cand.template && (cand.actorIds ?? []).join('|') === (prev2.actorIds ?? []).join('|')) { b -= 0.55; why.push('same template two cuts ago'); }
  if (prev && prev2 && prev.shotType === cand.shotType && prev2.shotType === cand.shotType) { b -= 0.3; why.push('same shot type run'); }
  if (prev && !prev.preserved && !prev.overridden && ctx.held < ctx.minHold) {
    const strength = 1 - ctx.held / ctx.minHold;
    if (prev.template === cand.template && sameSet) { b += 1.25 * strength; why.push('hold within minimum hold'); }
    else { b -= 0.55 * strength; why.push('cut before minimum hold'); }
  }
  return { bonus: b, reasons: why };
}

// ---------------------------------------------------------------------------
// Option validation, composition diagnostics and the planning loop
const INDEX_KEY = /^(0|[1-9]\d*)$/;

function overrideValue(value, scene, actors) {
  const { shot = 'auto', focus = [], zoom } = value ?? {};
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(k => !['shot', 'focus', 'zoom'].includes(k)) ||
      !['auto', 'wide', 'left', 'right'].includes(shot) ||
      !Array.isArray(focus) || focus.length > 4096 ||
      !focus.every(id => actors.has(id) || scene.props.some(p => p.id === id)) ||
      (zoom !== undefined && !(Number.isFinite(zoom) && zoom >= .5 && zoom <= 5))) {
    throw Error('Invalid coverage override');
  }
  return { shot, focus: [...focus], zoom };
}

function summarizeComposition(view, ctx, best, line) {
  const { actorsMid, speaker, listener, propsMid } = ctx;
  const byId = new Map(actorsMid.map(a => [a.id, a]));
  const partnerOf = id => speaker && listener ? (id === speaker.id ? listener : id === listener.id ? speaker : null) : null;
  const targets = [];
  for (const id of line.focus ?? []) {
    const a = byId.get(id);
    if (a) {
      const partner = partnerOf(id);
      const dir = lookDirection(a, partner);
      const b = headBox(a, view);
      const m = actorMetrics(a, view, actorsMid, dir);
      targets.push({ id, kind: 'actor', ...m, headroom: r1(b.top - 122) });
    } else {
      const prop = propsMid.find(p => p.id === id);
      if (prop) {
        const z = view.zoom;
        const left = (prop.cx - prop.w / 2 - view.x) * z + 640, right = (prop.cx + prop.w / 2 - view.x) * z + 640;
        const top = (prop.cy - prop.h / 2 - view.y) * z + 360, bottom = (prop.cy + prop.h / 2 - view.y) * z + 360;
        const visW = clamp((Math.min(right, 1280) - Math.max(left, 0)) / Math.max(1, right - left), 0, 1);
        const visH = clamp((Math.min(bottom, 720) - Math.max(top, 0)) / Math.max(1, bottom - top), 0, 1);
        const cy = (top + bottom) / 2;
        targets.push({
          id, kind: 'prop', face: [r1((left + right) / 2), r1(cy)], headTop: r1(top), headHeight: r1(bottom - top),
          visible: r3(visW * visH), inFrame: left >= 64 && right <= 1216 && top >= 122 && bottom <= 524,
          masthead: top < 122, cueStrip: cy > 438, caption: bottom > 546, occlusion: 0, lookRoom: 0, headroom: r1(top - 122),
        });
      }
    }
  }
  const all = actorsMid.map(a => actorMetrics(a, view, actorsMid, 0));
  const primary = targets.length ? targets : all;
  const safeArea = {
    inFrame: primary.every(m => m.inFrame),
    mastheadClear: primary.every(m => !m.masthead),
    cueStripClear: primary.every(m => !m.cueStrip),
    captionClear: primary.every(m => !m.caption),
  };
  const actorTargets = targets.filter(t => t.kind === 'actor');
  const headrooms = actorTargets.map(t => t.headroom);
  const overlaps = [];
  for (let i = 0; i < actorsMid.length; i++) for (let j = i + 1; j < actorsMid.length; j++) {
    const a = actorsMid[i], b = actorsMid[j];
    const wa = { left: a.x - ACTOR_HEAD_W / 2 * a.scale, right: a.x + ACTOR_HEAD_W / 2 * a.scale, top: a.top, bottom: a.top + ACTOR_HEAD_H * a.scale };
    const wb = { left: b.x - ACTOR_HEAD_W / 2 * b.scale, right: b.x + ACTOR_HEAD_W / 2 * b.scale, top: b.top, bottom: b.top + ACTOR_HEAD_H * b.scale };
    const ov = boxOverlap(wa, wb) / Math.min((wa.right - wa.left) * (wa.bottom - wa.top), (wb.right - wb.left) * (wb.bottom - wb.top));
    if (ov > 0.15) overlaps.push({ a: a.id, b: b.id, overlap: r2(ov), front: a.z >= b.z ? a.id : b.id });
  }
  return {
    view: { x: r1(view.x), y: r1(view.y), zoom: r2(view.zoom) },
    targets, safeArea,
    headroom: headrooms.length ? r1(Math.min(...headrooms)) : null,
    eyeline: actorTargets.length ? r2(actorTargets.reduce((s, t) => s + t.lookRoom, 0) / actorTargets.length) : 0,
    occlusion: {
      max: actorTargets.length ? Math.max(...actorTargets.map(t => t.occlusion)) : 0,
      mean: actorTargets.length ? r3(actorTargets.reduce((s, t) => s + t.occlusion, 0) / actorTargets.length) : 0,
      castMax: all.length ? Math.max(...all.map(m => m.occlusion)) : 0,
    },
    cast: {
      visible: all.length,
      facesUnderMasthead: all.filter(m => m.masthead).length,
      facesInCaption: all.filter(m => m.caption).length,
      facesInCueStrip: all.filter(m => m.cueStrip).length,
      occluded: all.filter(m => m.occlusion > 0.3).map(m => m.id),
    },
    denseOverlap: overlaps,
    foreground: best.foreground ?? null, subject: best.subject ?? null,
    internalCut: best.internalCut ? {
      at: best.internalCut.at, from: best.internalCut.from, to: best.internalCut.to,
      view: { x: r1(best.internalCut.view.x), y: r1(best.internalCut.view.y), zoom: r2(best.internalCut.view.zoom) },
    } : null,
  };
}

export function directEpisode(input, options = {}) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.lines) || !input.lines.length ||
      !options || typeof options !== 'object' || Array.isArray(options)) {
    throw Error('Invalid coverage input');
  }
  const formatId = options.strategy ?? options.format;
  const format = typeof formatId === 'string' ? formatProfiles[formatId] : null;
  if (!format) throw Error('Invalid coverage options');
  let result;
  try { result = toStage(input); } catch { throw Error('Invalid coverage input'); }
  if (!result?.stage?.actors || !result.stage.scenes?.length || !result.lines.every(l => Number.isFinite(l?.duration) && l.duration > 0)) {
    throw Error('Invalid coverage input');
  }
  const { overrides = {}, preserve = false } = options;
  const { minHold = format.defaults.minHold, masterInterval = format.defaults.masterInterval, zoom = format.defaults.zoom } = options;
  if (typeof preserve !== 'boolean' ||
      ![minHold, masterInterval, zoom].every(v => typeof v === 'number' && Number.isFinite(v)) ||
      minHold < 0 || minHold > 30 || masterInterval < 1 || masterInterval > 120 || zoom < 1 || zoom > 4 ||
      !overrides || typeof overrides !== 'object' || Array.isArray(overrides) ||
      Object.keys(overrides).some(k => !INDEX_KEY.test(k) || +k >= result.lines.length)) {
    throw Error('Invalid coverage options');
  }

  const actorsMap = new Map(result.stage.actors.map(a => [a.id, a]));
  const actorOrder = new Map(result.stage.actors.map((a, i) => [a.id, i]));
  const scenes = new Map(result.stage.scenes.map(s => [s.id, s]));
  const originalLines = result.lines.map(l => structuredClone(l));
  let start = 0, held = 0, away = 0, lastVoice = null, prevScene = null, prev = null, prev2 = null;
  let recentPunchline = false;
  const plan = [], timeline = [];

  for (const [i, line] of result.lines.entries()) {
    const scene = scenes.get(line.sceneId) ?? result.stage.scenes[0];
    const end = start + line.duration;
    const opening = prevScene !== scene.id;
    if (opening) { lastVoice = null; away = 0; held = 0; prev = null; prev2 = null; recentPunchline = false; }
    prevScene = scene.id;
    timeline.push({ start, end });
    const mid = (start + end) / 2, eps = Math.min(1e-3, line.duration / 4);
    const midItems = itemsAt(scene, actorsMap, mid);
    const startItems = itemsAt(scene, actorsMap, start + eps);
    const endItems = itemsAt(scene, actorsMap, end - eps);
    const blocking = blockingInfo(scene, actorsMap, start, end);

    const silent = !!line.silent;
    const speakerActor = !silent && line.actorId != null ? midItems.actors.find(a => a.id === line.actorId) ?? null : null;
    const reactive = midItems.actors.filter(a => {
      if (a.id === speakerActor?.id) return false;
      const clip = line.performances?.[a.id];
      return typeof clip === 'string' && clip !== 'auto' && clip !== 'idle';
    });
    const reactiveIds = new Set(reactive.map(a => a.id));
    let listener = null, reactionActor = null;
    if (speakerActor) {
      let candidate = lastVoice && lastVoice !== speakerActor.id ? midItems.actors.find(a => a.id === lastVoice) ?? null : null;
      if (!candidate) candidate = reactive[0] ?? null;
      if (!candidate) {
        candidate = midItems.actors
          .filter(a => a.id !== speakerActor.id)
          .sort((a, b) => Math.abs(a.x - speakerActor.x) - Math.abs(b.x - speakerActor.x) || actorOrder.get(a.id) - actorOrder.get(b.id))[0] ?? null;
      }
      listener = candidate;
      reactionActor = candidate;
    } else {
      reactionActor = reactive[0] ?? null;
    }
    const listenerReactive = !!(listener && reactiveIds.has(listener.id));
    const participantChange = !!(speakerActor && lastVoice && lastVoice !== speakerActor.id && listener && listener.id === lastVoice);
    const emotion = emotionOf(line);
    const punchline = emotion.punchline;
    const insertMatch = matchInsert(line, midItems.props);
    const insert = insertMatch && (insertMatch.motivation >= 0.3 || (silent && !reactionActor)) ? insertMatch : null;
    const override = Object.hasOwn(overrides, i) ? overrideValue(overrides[i], scene, actorsMap) : null;
    const authored = !override && (line.camera || (preserve && (line.focus?.length || line.zoom != null || (line.shot && line.shot !== 'auto'))));
    const baseEntry = {
      line: i, start: r3(start), end: r3(end), duration: line.duration, sceneId: scene.id,
      speaker: speakerActor?.id ?? null, listener: listener?.id ?? null, reactor: reactionActor?.id ?? null,
      emphasis: emotion.emphasis, tone: emotion.tone, toneReasons: emotion.reasons, punchline,
      recentPunchline, heldBefore: r3(held), awayBefore: r3(away),
    };

    if (override) {
      delete line.camera;
      line.shot = override.shot;
      line.focus = [...override.focus];
      if (override.zoom == null) delete line.zoom; else line.zoom = override.zoom;
      held = 0; away = override.shot === 'wide' && !override.focus.length ? 0 : away + line.duration;
      prev = null; prev2 = null;
      if (speakerActor) lastVoice = speakerActor.id;
      plan.push({
        ...baseEntry, shotType: 'manual-override', template: 'manual-override', templateName: 'Manual pin', motion: 'manual',
        focus: [...line.focus], zoom: line.zoom ?? null, framing: line.shot, camera: null, overridden: true, preserved: false,
        view: null, composition: null, score: null, base: null, compositionScore: null, contextBonus: null, pacingBonus: null,
        reasons: ['manual pin override'], insertMotivation: null, internalCut: null, alternatives: [],
        held: 0, awayAfter: r3(away),
      });
      recentPunchline = punchline && format.beatHold;
      start = end;
      continue;
    }
    if (authored) {
      const cam = line.camera ?? null;
      const focus = [...(line.focus ?? [])];
      const masterShot = !cam && line.shot === 'wide' && !focus.length;
      held = 0; away = masterShot ? 0 : away + line.duration;
      prev = null; prev2 = null;
      if (speakerActor) lastVoice = speakerActor.id;
      plan.push({
        ...baseEntry, shotType: 'preserved', template: cam ? 'authored-camera' : 'authored-framing',
        templateName: cam ? 'Authored camera' : 'Authored framing',
        motion: cam ? (cam.keyframes ? 'keyframes' : cam.motion ?? 'preset') : 'authored',
        focus, zoom: line.zoom ?? null, framing: line.shot ?? 'auto', camera: cam ? structuredClone(cam) : null,
        overridden: false, preserved: true, view: null, composition: null, score: null, base: null,
        compositionScore: null, contextBonus: null, pacingBonus: null,
        reasons: ['authored framing preserved' + (preserve ? ' (preserve:true)' : '')], insertMotivation: null, internalCut: null, alternatives: [],
        held: 0, awayAfter: r3(away),
      });
      recentPunchline = punchline && format.beatHold;
      start = end;
      continue;
    }

    const ctx = {
      format, line, index: i, start, end, scene, actorsMid: midItems.actors, actorsStart: startItems.actors,
      actorsEnd: endItems.actors, propsMid: midItems.props, speaker: speakerActor, listener, reactionActor,
      listenerReactive, participantChange, recentPunchline, blocking, insert, emphasis: emotion.emphasis,
      punchline, opening, held, away, minHold, masterInterval, zoom, prev, prev2, actorOrder, options, silent,
    };
    const candidates = buildCandidates(ctx);
    let best = null;
    for (const cand of candidates) {
      const c = contextBonus(cand, ctx);
      const p = pacingAdjust(cand, ctx);
      cand.contextBonus = c.bonus;
      cand.pacingBonus = p.bonus;
      cand.total = cand.base + cand.compScore + c.bonus + p.bonus;
      cand.motivation = [...p.reasons, ...c.reasons];
      if (!best || cand.total > best.total + 1e-9) best = cand;
    }
    if (!best) throw Error('Invalid coverage input');

    const holdsPrevious = !!(prev && prev.template === best.template &&
      (prev.actorIds ?? []).join('|') === (best.actorIds ?? []).join('|') && (prev.propId ?? '') === (best.propId ?? '') &&
      prev.camera && best.camera && !best.internalCut);
    delete line.camera;
    if (holdsPrevious) {
      // Holding a shot reuses the exact previous frame, so no jump cut occurs.
      line.shot = prev.framing; line.focus = [...prev.focus]; line.zoom = prev.zoom; line.camera = structuredClone(prev.camera);
    } else {
      line.shot = best.shot ?? 'auto';
      line.focus = [...best.focus];
      line.zoom = clampAutomatedZoom(best.zoom);
      if (best.camera) line.camera = clampCameraKeyframes(best.camera);
    }

    const sameAsPrev = !!(prev && prev.template === best.template && (prev.actorIds ?? []).join('|') === (best.actorIds ?? []).join('|') && (prev.propId ?? '') === (best.propId ?? ''));
    held = sameAsPrev ? held + line.duration : line.duration;
    const isMaster = ['wide', 'establishing', 'group'].includes(best.shotType);
    away = isMaster ? 0 : away + line.duration;
    if (speakerActor) lastVoice = speakerActor.id;

    const view = line.camera ? cameraAt({ camera: line.camera }, 0.5) : (best.shot === 'wide' ? { x: 640, y: 360, zoom: line.zoom ?? 1 } : best.view);
    const comp = summarizeComposition(view, ctx, best, line);
    const reasons = [...best.motivation];
    if (holdsPrevious) reasons.unshift('held previous framing');
    else if (!reasons.length) reasons.push('best composition score');
    const entry = {
      ...baseEntry,
      shotType: best.shotType, template: best.template, templateName: coverageTemplateMap.get(best.template)?.name ?? best.template,
      motion: holdsPrevious ? prev.motion : best.motion, focus: [...line.focus], zoom: line.zoom, framing: line.shot,
      camera: line.camera ? structuredClone(line.camera) : null, overridden: false, preserved: false,
      heldFrom: holdsPrevious ? prev.line : null,
      view: comp.view, composition: comp, score: r3(best.total), base: r3(best.base),
      compositionScore: r3(best.compScore), contextBonus: r3(best.contextBonus), pacingBonus: r3(best.pacingBonus),
      reasons,
      insertMotivation: best.insertMotivation ?? null,
      internalCut: best.internalCut ? { at: best.internalCut.at, from: best.internalCut.from, to: best.internalCut.to } : null,
      alternatives: candidates.filter(c => c !== best).sort((a, b) => b.total - a.total).slice(0, 3)
        .map(c => ({ template: c.template, shotType: c.shotType, score: r3(c.total) })),
      ...(options.explain ? {
        candidates: [...candidates].sort((a, b) => b.total - a.total).map(c => ({
          template: c.template, shotType: c.shotType, total: r3(c.total), base: r3(c.base),
          composition: r3(c.compScore), context: r3(c.contextBonus), pacing: r3(c.pacingBonus),
          reasons: c.motivation,
        })),
      } : {}),
      held: r3(held), awayAfter: r3(away),
      _pacing: { template: best.template, shotType: best.shotType, actorIds: best.actorIds, propId: best.propId },
    };
    plan.push(entry);
    prev2 = prev;
    prev = {
      template: best.template, shotType: best.shotType, actorIds: best.actorIds, propId: best.propId, preserved: false, overridden: false,
      camera: line.camera ? structuredClone(line.camera) : null, framing: line.shot, focus: [...line.focus], zoom: line.zoom,
      motion: entry.motion, line: i,
    };
    recentPunchline = punchline && format.beatHold;
    start = end;
  }

  // Diagnostics & storyboards.
  const total = start;
  const planned = plan.filter(p => !p.preserved && !p.overridden);
  const shots = Object.fromEntries(shotTypes.map(t => [t, planned.filter(p => p.shotType === t).length]));
  const templates = {};
  for (const p of plan) templates[p.template] = (templates[p.template] ?? 0) + 1;
  const signature = line => line.camera ? 'cam:' + JSON.stringify(line.camera) : `f:${line.shot ?? 'auto'}|${JSON.stringify(line.focus ?? [])}|${line.zoom ?? ''}`;
  let cuts = 0;
  for (let i = 1; i < result.lines.length; i++) if (signature(result.lines[i - 1]) !== signature(result.lines[i])) cuts++;
  let heldLines = 0, jumpCuts = 0, adjacentSameTemplate = 0, maxTemplateRun = 1, templateRun = 1;
  for (let i = 1; i < planned.length; i++) {
    const a = planned[i - 1], b = planned[i];
    const sameFraming = a.template === b.template && JSON.stringify(a.focus) === JSON.stringify(b.focus) &&
      JSON.stringify(a.camera) === JSON.stringify(b.camera) && a.framing === b.framing && a.zoom === b.zoom;
    if (sameFraming) heldLines++;
    else if (a.template === b.template && JSON.stringify(a.focus) === JSON.stringify(b.focus)) jumpCuts++;
    if (a.template === b.template) { adjacentSameTemplate++; templateRun++; maxTemplateRun = Math.max(maxTemplateRun, templateRun); }
    else templateRun = 1;
  }
  const uniqueTemplates = Object.keys(templates).filter(t => !['manual-override', 'authored-camera', 'authored-framing'].includes(t)).length;
  const plannedCount = Math.max(1, planned.length);
  const issues = [];
  let safePass = 0, occSum = 0, occMax = 0, denseLines = 0, facesCaption = 0, facesMasthead = 0, facesCue = 0;
  for (const p of planned) {
    const c = p.composition;
    if (!c) continue;
    const safe = c.safeArea.inFrame && c.safeArea.mastheadClear && c.safeArea.cueStripClear && c.safeArea.captionClear;
    if (safe) safePass++;
    occSum += c.occlusion.max; occMax = Math.max(occMax, c.occlusion.max);
    if (c.denseOverlap.length) denseLines++;
    if (c.cast.facesInCaption) facesCaption++;
    if (c.cast.facesUnderMasthead) facesMasthead++;
    if (c.cast.facesInCueStrip) facesCue++;
    const masterShot = ['wide', 'establishing', 'group'].includes(p.shotType);
    if (!safe && !masterShot) {
      const what = [!c.safeArea.inFrame && 'target clipped', !c.safeArea.mastheadClear && 'target under masthead', !c.safeArea.cueStripClear && 'target in cue strip', !c.safeArea.captionClear && 'target in caption zone'].filter(Boolean).join(', ');
      issues.push({ line: p.line + 1, template: p.template, issue: what });
    }
    if (c.occlusion.max > 0.25) issues.push({ line: p.line + 1, template: p.template, issue: `target ${Math.round(c.occlusion.max * 100)}% occluded` });
    if (p.internalCut) issues.push({ line: p.line + 1, template: p.template, issue: `inline cut at ${Math.round(p.internalCut.at * 100)}% (${p.internalCut.from} → ${p.internalCut.to})` });
  }
  const warnings = [
    '2D stage approximation: over-the-shoulder framing places the foreground actor at the frame edge; there is no depth blur or true camera axis.',
    'split-screen/PIP is catalogued but not emitted by the director: the single-camera line schema carries one viewport.',
  ];
  if (facesCaption) warnings.push(`${facesCaption} planned line(s) have cast heads in the caption zone (dense blocking).`);
  if (facesMasthead) warnings.push(`${facesMasthead} planned line(s) have cast heads under the masthead band.`);
  if (denseLines) warnings.push(`${denseLines} planned line(s) have overlapping heads in the 2D blocking; review those wides.`);
  if (jumpCuts) warnings.push(`${jumpCuts} planned line(s) restart the same template/focus with a different view (check pacing).`);

  const before = originalLines.map((l, i) => ({
    line: i + 1, start: r3(timeline[i].start), end: r3(timeline[i].end), shot: l.shot ?? 'auto',
    focus: [...(l.focus ?? [])], zoom: l.zoom ?? null, camera: l.camera ? structuredClone(l.camera) : null,
    framing: l.camera ? (l.camera.keyframes ? 'camera-keyframes' : `camera:${l.camera.framing ?? 'wide'}+${l.camera.motion ?? 'static'}`) : (l.focus?.length ? `focus:${l.focus.join('+')}` : l.shot ?? 'auto'),
  }));
  const after = plan.map((p, i) => ({
    line: i + 1, start: p.start, end: p.end, shotType: p.shotType, template: p.template, templateName: p.templateName,
    motion: p.motion, framing: p.framing, focus: [...p.focus], zoom: p.zoom,
    keyframes: p.camera?.keyframes?.length ?? 0, speaker: p.speaker, listener: p.listener,
  }));
  const cleanPlan = plan.map(({ _pacing, ...rest }) => rest);
  const resultLines = cleanPlan.length;
  return {
    episode: result,
    plan: cleanPlan,
    diagnostics: {
      format: format.id, formatName: format.name, kind: result.kind,
      lines: resultLines, duration: r2(total),
      options: { minHold, masterInterval, zoom, preserve },
      shots, templates,
      cuts, averageShotLength: r2(total / Math.max(1, cuts + 1)),
      plannedLines: planned.length, preservedLines: plan.filter(p => p.preserved).length, overriddenLines: plan.filter(p => p.overridden).length,
      heldLines, jumpCuts,
      repetition: {
        adjacentSameTemplate, maxTemplateRun, uniqueTemplates, heldLines, jumpCuts,
        repeatRate: r3(adjacentSameTemplate / Math.max(1, planned.length - 1)),
        diversity: r3(uniqueTemplates / plannedCount),
      },
      coverage: {
        establishing: shots.establishing, wide: shots.wide, group: shots.group, twoShot: shots['two-shot'],
        overTheShoulder: shots['over-the-shoulder'], medium: shots.medium,
        closeUps: shots['speaker-close-up'], reactionCloseUps: shots['reaction-close-up'],
        cutaways: shots['reaction-cutaway'], inserts: shots.insert,
        inlineCutaways: cleanPlan.filter(p => p.internalCut).length,
        masterShots: shots.establishing + shots.wide + shots.group,
        unsupported: [...unsupportedShotTypes],
      },
      composition: {
        avgTargetOcclusion: r3(occSum / plannedCount), maxTargetOcclusion: r3(occMax),
        safeAreaPass: safePass, safeAreaPassRate: r3(safePass / plannedCount), denseOverlapLines: denseLines,
        facesInCaption: facesCaption, facesUnderMasthead: facesMasthead, facesInCueStrip: facesCue,
      },
      issues, warnings,
    },
    storyboard: { before, after },
  };
}

export const previewDirection = directEpisode;
export const applyDirection = (episode, options = {}) => directEpisode(episode, options).episode;
export const directCoverage = directEpisode;

export const extendedShotTypes = Object.freeze([
  ...shotTypes, 'character-reveal', 'tracking', 'comedy-hold', 'dramatic-push-in',
  'motivated-reframe', 'map', 'talking-head', 'audience-reaction',
]);

const clampCam = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roundCam = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

function lineSignature(line) {
  return line.camera ? `cam:${JSON.stringify(line.camera)}` : `f:${line.shot ?? 'auto'}|${JSON.stringify(line.focus ?? [])}|${line.zoom ?? ''}`;
}

function staticHold(view) {
  const zoom = clampCam(view.zoom ?? 1, 1, 4);
  const x = clampCam(view.x ?? 640, 640 / zoom, 1280 - 640 / zoom);
  const y = clampCam(view.y ?? 360, 360 / zoom, 720 - 360 / zoom);
  return { easing: 'smooth', keyframes: [{ at: 0, x, y, zoom }, { at: 1, x, y, zoom }] };
}

function pushInCamera(target, amount = 0.18) {
  const endZoom = clampCam((target.zoom ?? 1.4) * (1 + amount), 1.05, 3.6);
  const startZoom = clampCam(Math.max(1, endZoom / (1 + amount)), 1, 4);
  const x = clampCam(target.x ?? 640, 640 / endZoom, 1280 - 640 / endZoom);
  const y = clampCam(target.y ?? 320, 360 / endZoom, 720 - 360 / endZoom);
  return {
    easing: 'smooth',
    keyframes: [
      { at: 0, x: clampCam(x, 640 / startZoom, 1280 - 640 / startZoom), y: clampCam(y, 360 / startZoom, 720 - 360 / startZoom), zoom: startZoom },
      { at: 1, x, y, zoom: endZoom },
    ],
  };
}

function actorFocusTarget(episode, line) {
  const scene = episode.stage?.scenes?.find(s => s.id === line.sceneId) ?? episode.stage?.scenes?.[0];
  const actorId = (line.focus ?? []).find(id => episode.stage?.actors?.some(a => a.id === id)) ?? line.actorId;
  const place = scene?.placements?.find(p => p.actorId === actorId) ?? scene?.placements?.[0];
  return {
    actorId: actorId ?? null,
    x: Number.isFinite(place?.x) ? place.x : 640,
    y: Number.isFinite(place?.y) ? Math.max(220, place.y - 180) : 320,
    zoom: 1.7,
  };
}

function requestedCameraText(options = {}) {
  return [options.request, options.brief, options.prompt, options.cameraRequest].filter(v => typeof v === 'string').join(' ');
}

export function wantsDramaticEndingPush(text) {
  return /\b(dramatic (?:zoom|push[- ]?in)|zoom in on|push[- ]?in on|ending zoom|crash zoom)\b/i.test(String(text ?? ''));
}

export function preserveRequestedCamera(episode, previous) {
  if (!episode?.lines || !previous?.lines) return episode;
  const next = structuredClone(episode);
  const count = Math.min(next.lines.length, previous.lines.length);
  for (let i = 0; i < count; i++) {
    const prior = previous.lines[i];
    if (!prior?.camera) continue;
    next.lines[i].camera = structuredClone(prior.camera);
    if (prior.zoom != null) next.lines[i].zoom = prior.zoom;
    if (prior.focus) next.lines[i].focus = [...prior.focus];
    if (prior.shot) next.lines[i].shot = prior.shot;
  }
  return next;
}

function classifyExtendedShot(entry, line, ctx) {
  if (entry?.preserved && line.camera && isPushMove(line.camera) && ctx.last) return 'dramatic-push-in';
  if (entry?.template === 'medium-track' || entry?.motion === 'track') return 'tracking';
  if (ctx.opening && (entry?.shotType === 'establishing' || entry?.shotType === 'wide')) return entry.shotType;
  if (ctx.reveal) return 'character-reveal';
  if (ctx.comedyHold) return 'comedy-hold';
  if (ctx.documentaryMap) return 'map';
  if (ctx.talkingHead) return 'talking-head';
  if (ctx.audience) return 'audience-reaction';
  if (entry?.motion === 'push' && (entry?.shotType === 'speaker-close-up' || entry?.shotType === 'medium')) return 'dramatic-push-in';
  return entry?.shotType ?? 'wide';
}

function grammarPass(directed, options = {}) {
  const episode = directed.episode;
  const plan = directed.plan;
  const request = requestedCameraText(options);
  const debate = options.format === 'debate' || options.strategy === 'debate' || /\b(debate|panel|town hall)\b/i.test(request);
  const documentary = options.format === 'documentary' || options.strategy === 'documentary' || /\b(documentary|interview|archive)\b/i.test(request);
  let consecutiveCuts = 0, consecutivePushes = 0, lastSig = null, axis = 0, lastSceneId = null, lastSpeakerId = null;
  const notes = [];

  for (let i = 0; i < episode.lines.length; i++) {
    const line = episode.lines[i];
    const entry = plan[i];
    const scene = episode.stage.scenes.find(s => s.id === line.sceneId) ?? episode.stage.scenes[0];
    if (line.sceneId !== lastSceneId) {
      axis = 0;
      consecutiveCuts = 0;
      lastSig = null;
      lastSpeakerId = null;
      lastSceneId = line.sceneId;
    }
    const speaker = !line.silent && line.actorId ? scene.placements.find(p => p.actorId === line.actorId) : null;
    const partnerId = lastSpeakerId && lastSpeakerId !== line.actorId ? lastSpeakerId : null;
    const partner = partnerId ? scene.placements.find(p => p.actorId === partnerId) : null;
    const insertShot = entry?.shotType === 'insert' || (line.focus ?? []).some(id => scene.props.some(p => p.id === id));
    if (speaker && partner && Math.abs(partner.x - speaker.x) > 24) {
      const nextAxis = Math.sign(partner.x - speaker.x);
      if (axis && nextAxis && nextAxis !== axis && entry && !entry.preserved && !insertShot && !['wide', 'establishing', 'group'].includes(entry.shotType)) {
        line.shot = 'wide';
        line.focus = [];
        line.zoom = 1.04;
        delete line.camera;
        if (entry) {
          entry.shotType = 'wide';
          entry.template = 'master-wide';
          entry.reasons = [...(entry.reasons ?? []), '180-degree axis reset'];
        }
        notes.push({ line: i, issue: '180-degree continuity reset to master' });
      }
      axis = nextAxis || axis;
    }
    if (speaker) lastSpeakerId = line.actorId;

    const sig = lineSignature(line);
    if (lastSig && sig !== lastSig) consecutiveCuts++;
    else consecutiveCuts = 0;
    lastSig = sig;

    if (consecutiveCuts >= 4 && entry && !entry.preserved && !entry.overridden && !insertShot && line.duration >= 1.2) {
      const prev = episode.lines[i - 1];
      if (prev && prev.shot !== 'wide') {
        line.shot = prev.shot;
        line.focus = [...(prev.focus ?? [])];
        if (prev.zoom != null) line.zoom = prev.zoom;
        if (prev.camera) line.camera = structuredClone(prev.camera); else delete line.camera;
        if (entry) entry.reasons = [...(entry.reasons ?? []), 'held to avoid cut-every-line monotony'];
        consecutiveCuts = 0;
        notes.push({ line: i, issue: 'held previous shot instead of mechanical cut' });
      }
    }

    const pushing = isPushMove(line.camera);
    consecutivePushes = pushing ? consecutivePushes + 1 : 0;
    if (consecutivePushes >= 2 && entry && !entry.preserved) {
      const view = line.camera?.keyframes?.at(-1) ?? { x: 640, y: 360, zoom: line.zoom ?? 1.4 };
      line.camera = staticHold(view);
      consecutivePushes = 0;
      if (entry) {
        entry.motion = 'static';
        entry.reasons = [...(entry.reasons ?? []), 'stopped meaningless continuous zoom'];
      }
      notes.push({ line: i, issue: 'converted repeated push into a held frame' });
    }

    const opening = i === 0 || episode.lines[i - 1]?.sceneId !== line.sceneId;
    const entered = opening ? [] : scene.placements.filter(p => (p.start ?? 0) > 0 && (p.path?.length || p.x < 0 || p.x > 1280));
    const reveal = entered.length > 0 && opening === false && i > 0 && episode.lines[i - 1]?.sceneId === line.sceneId && scene.placements.some(p => Array.isArray(p.path) && p.path.length);
    const comedyHold = !!(entry?.punchline && formatProfiles[directed.diagnostics?.format]?.beatHold);
    const documentaryMap = documentary && /\b(map|atlas|chart|region|town)\b/i.test(`${line.text ?? ''} ${line.action ?? ''}`);
    const talkingHead = documentary && !line.silent && (line.focus?.length === 1);
    const audience = debate && line.silent && /\b(audience|applause|crowd|reaction)\b/i.test(`${line.action ?? ''} ${line.text ?? ''}`);

    if (reveal && entry && !entry.preserved && !['establishing', 'wide', 'group'].includes(entry.shotType)) {
      line.shot = 'wide';
      line.focus = [];
      line.zoom = 1.05;
      delete line.camera;
      entry.shotType = 'character-reveal';
      entry.reasons = [...(entry.reasons ?? []), 'character reveal held on geography'];
    }

    if (audience && entry && !entry.preserved) {
      line.shot = 'wide';
      line.focus = [];
      line.zoom = 1.08;
      delete line.camera;
      entry.shotType = 'audience-reaction';
      entry.reasons = [...(entry.reasons ?? []), 'audience reaction wide'];
    }

    if (documentaryMap && scene.props.length && entry && !entry.preserved) {
      const mapProp = scene.props.find(p => /map|atlas|chart/i.test(`${p.kind} ${p.label ?? ''}`)) ?? scene.props[0];
      line.shot = 'auto';
      line.focus = [mapProp.id];
      line.zoom = 2.1;
      delete line.camera;
      entry.shotType = 'map';
      entry.reasons = [...(entry.reasons ?? []), 'documentary map insert'];
    }

    if (entry) {
      entry.extendedShotType = classifyExtendedShot(entry, line, {
        last: i === episode.lines.length - 1, reveal, comedyHold, documentaryMap, talkingHead, audience, opening,
      });
      entry.editable = true;
      entry.grammar = {
        axis, consecutiveCuts, lookRoom: entry.composition?.eyeline ?? 0,
        headroom: entry.composition?.headroom ?? null,
        moveAmount: roundCam(cameraMoveAmount(line.camera), 3),
      };
    }
  }

  if (wantsDramaticEndingPush(request) || options.endingPush) {
    const last = episode.lines.at(-1);
    const target = actorFocusTarget(episode, last);
    last.camera = pushInCamera(target, options.dramatic === false ? 0.14 : 0.22);
    last.zoom = last.camera.keyframes.at(-1).zoom;
    if (target.actorId) last.focus = [target.actorId];
    last.shot = 'auto';
    const entry = plan.at(-1);
    if (entry) {
      entry.camera = structuredClone(last.camera);
      entry.extendedShotType = 'dramatic-push-in';
      entry.preserved = true;
      entry.reasons = [...(entry.reasons ?? []), 'preserved requested ending push-in'];
    }
    notes.push({ line: episode.lines.length - 1, issue: 'applied requested ending dramatic push-in' });
  }

  if (options.preserveCamerasFrom) {
    const restored = preserveRequestedCamera(episode, options.preserveCamerasFrom);
    episode.lines = restored.lines;
  } else {
    for (const line of episode.lines) {
      if (Number.isFinite(line.zoom)) line.zoom = clampAutomatedZoom(line.zoom);
      if (line.camera) line.camera = clampCameraKeyframes(line.camera);
    }
  }

  directed.grammar = {
    notes,
    debateCoverage: debate,
    documentaryCoverage: documentary,
    endingPush: wantsDramaticEndingPush(request) || !!options.endingPush,
  };
  return directed;
}

export function applyCinematography(episode, options = {}) {
  const directed = directEpisode(episode, options);
  return grammarPass(directed, options);
}

export function buildShotPlan(episode, options = {}) {
  const directed = applyCinematography(episode, options);
  return {
    format: directed.diagnostics.format,
    shots: directed.plan.map((entry, i) => ({
      line: i,
      shotType: entry.extendedShotType ?? entry.shotType,
      template: entry.template,
      framing: directed.episode.lines[i].shot,
      focus: [...(directed.episode.lines[i].focus ?? [])],
      zoom: directed.episode.lines[i].zoom ?? null,
      camera: directed.episode.lines[i].camera ? structuredClone(directed.episode.lines[i].camera) : null,
      editable: true,
      reasons: [...(entry.reasons ?? [])],
    })),
    diagnostics: directed.diagnostics,
    grammar: directed.grammar,
    storyboard: directed.storyboard,
    episode: directed.episode,
  };
}

export function planDebateCoverage(episode, options = {}) {
  return buildShotPlan(episode, { ...options, format: 'debate', strategy: 'debate' });
}

export function planDocumentaryCoverage(episode, options = {}) {
  return buildShotPlan(episode, { ...options, format: 'documentary', strategy: 'documentary' });
}

export function formatsForKind(kind) {
  return formats.filter(id => formatProfiles[id].kind === kind);
}

// Publishable look-up pack (searchable library records as type 'other';
// server/library.mjs accepts these unchanged).
export function coveragePack() {
  return {
    version: '1.0.0', kind: 'coverage-library-pack', formats, shotTypes: [...shotTypes],
    templates: coverageTemplates.length,
    items: coverageTemplates.map(t => ({
      id: `coverage.${t.id}`, version: '1.0.0', type: 'other', name: t.name,
      description: `${t.description} Use when: ${t.useWhen} Avoid when: ${t.avoidWhen} Rules: ${JSON.stringify(t.rules)}`.slice(0, 3900),
      tags: ['coverage', 'camera', 'shot-template', ...(t.tags ?? [])].slice(0, 30),
      data: { kind: 'coverage-template', ...structuredClone(t), feasible: t.feasible !== false },
      provenance: { source: 'lib/camera-director.mjs', version: '1.0.0' },
    })),
  };
}

export function searchCoverageLibrary(query = '', { shotType, format } = {}) {
  const tokens = String(query).toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean);
  const scored = [];
  for (const t of coverageTemplates) {
    if (shotType && t.shotType !== shotType) continue;
    const hay = [t.id, t.name, t.description, t.shotType, ...(t.tags ?? []), t.useWhen ?? '', t.avoidWhen ?? ''].join(' ').toLowerCase();
    let score = tokens.length ? 0 : 1;
    for (const tok of tokens) {
      if (t.id.toLowerCase() === tok) score += 6;
      else if (t.id.toLowerCase().includes(tok)) score += 3;
      else if (hay.includes(tok)) score += 1;
      if (format && formatProfiles[format]) score += (formatProfiles[format].weights[t.shotType] ?? 0);
    }
    if (tokens.length && score === 0) continue;
    scored.push({ score, template: t });
  }
  scored.sort((a, b) => b.score - a.score || a.template.id.localeCompare(b.template.id));
  return scored.map(x => x.template);
}

// ---------------------------------------------------------------------------
// Story-motivated shot intentions. These sit beside the legacy format director
// and never replace directEpisode / planCoverage. Held static frames are the
// default; the camera does not cut just because the speaker changed.

export const shotIntentions = Object.freeze([
  'establish_geography',
  'reveal_information',
  'emphasize_reaction',
  'conceal_information',
  'establish_relationship',
  'show_prop_interaction',
  'isolate_character',
  'deliver_visual_joke',
  'increase_tension',
  'provide_breathing_room',
]);

export const cinematicShotTypes = Object.freeze([
  'wide', 'medium', 'close_up', 'two_shot', 'group_shot',
  'over_the_shoulder', 'insert', 'reaction_shot',
]);

export const cinematicMovements = Object.freeze([
  'static_hold', 'slow_push', 'tracking', 'reveal_pan',
]);

const INTENTION_SET = new Set(shotIntentions);
const CINEMATIC_SHOT_SET = new Set(cinematicShotTypes);
const CINEMATIC_MOVE_SET = new Set(cinematicMovements);

const PROP_INTERACT = /\b(pick(?:s|ed)? up|holds?|hand(?:s|ed)?|look at the|puts? down|opens?|closes?|shows?|interact(?:s|ion)?)\b/i;
const VISUAL_JOKE = /\b(joke|funny|laugh|hilarious|punchline|gag|deadpan|on fire|seriously|really\?)\b/i;
const REVEAL = /\b(reveal|look|see|discover|found|notice|there it is|behind)\b/i;
const CONCEAL = /\b(hide|secret|don't look|do not look|conceal|cover|behind (?:his|her|their) back)\b/i;
const TENSION = /\b(never|stop|wait|danger|afraid|scared|angry|furious|help|fire|run)\b/i;
const REACTION_TEXT = /\b(gasp|stare|react|shock|surpris|silent|beat)\b/i;

function cineRound(v, d = 3) {
  const p = 10 ** d;
  return Math.round(v * p) / p;
}

function cineClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function markToX(mark, index, count) {
  const key = String(mark ?? '').toLowerCase();
  if (key === 'left' || key === 'stage-left') return 340;
  if (key === 'right' || key === 'stage-right') return 940;
  if (key === 'center' || key === 'centre') return 640;
  if (count <= 1) return 640;
  return 280 + (index * 720) / Math.max(1, count - 1);
}

function normalizeActors(scene, blocking) {
  const fromBlocking = asList(blocking?.actors ?? blocking?.cast ?? blocking?.positions ?? blocking?.placements);
  const fromScene = asList(scene?.placements ?? scene?.actors ?? scene?.characters);
  const source = fromBlocking.length ? fromBlocking : fromScene;
  const actors = source.map((row, i) => {
    const id = row.id ?? row.actorId ?? row.characterId ?? row.name ?? `actor-${i + 1}`;
    let x = Number(row.x);
    if (!Number.isFinite(x) && Number.isFinite(row.position)) x = row.position;
    if (!Number.isFinite(x) && Number.isFinite(row.xNorm)) x = row.xNorm * 1280;
    if (!Number.isFinite(x)) x = markToX(row.mark ?? row.side, i, source.length);
    if (x > 0 && x <= 1) x *= 1280;
    const y = Number.isFinite(row.y) ? row.y : 590;
    const scale = Number.isFinite(row.scale) ? row.scale : 1;
    return { id: String(id), name: row.name ?? String(id), x, y, scale };
  });
  actors.sort((a, b) => a.x - b.x || a.id.localeCompare(b.id));
  return actors;
}

function normalizeProps(scene, blocking) {
  const rows = asList(scene?.props).concat(asList(blocking?.props));
  const seen = new Set();
  const props = [];
  for (const row of rows) {
    const id = String(row.id ?? row.propId ?? row.label ?? row.kind ?? '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    props.push({
      id,
      kind: row.kind ?? '',
      label: row.label ?? '',
      x: Number.isFinite(row.x) ? row.x : 640,
      y: Number.isFinite(row.y) ? row.y : 500,
    });
  }
  return props;
}

function sceneLines(scene, timeline) {
  if (Array.isArray(scene?.lines) && scene.lines.length) return scene.lines;
  if (Array.isArray(timeline?.lines) && timeline.lines.length) return timeline.lines;
  if (Array.isArray(timeline?.beats) && timeline.beats.length) return timeline.beats;
  if (Array.isArray(timeline) && timeline.length && (timeline[0].text != null || timeline[0].actorId || timeline[0].speaker)) {
    return timeline;
  }
  return [{ actorId: null, text: '', duration: 3, silent: true }];
}

function lineDuration(line, index, timeline) {
  if (Number.isFinite(line?.duration) && line.duration > 0) return line.duration;
  const slot = Array.isArray(timeline) ? timeline[index] : timeline?.slots?.[index] ?? timeline?.lines?.[index];
  if (slot && Number.isFinite(slot.end) && Number.isFinite(slot.start) && slot.end > slot.start) return slot.end - slot.start;
  if (slot && Number.isFinite(slot.duration) && slot.duration > 0) return slot.duration;
  return 2.4;
}

function lineStart(index, lines, timeline) {
  const slot = Array.isArray(timeline) ? timeline[index] : timeline?.slots?.[index];
  if (slot && Number.isFinite(slot.start)) return slot.start;
  let t = 0;
  for (let i = 0; i < index; i++) t += lineDuration(lines[i], i, timeline);
  return t;
}

function speakerId(line, actors) {
  if (line?.silent) return null;
  const raw = line?.actorId ?? line?.speakerId ?? line?.characterId ?? line?.speaker;
  if (raw == null) return actors[0]?.id ?? null;
  if (typeof raw === 'number' && actors[raw]) return actors[raw].id;
  const key = String(raw).toLowerCase();
  return actors.find(a => a.id.toLowerCase() === key || String(a.name).toLowerCase() === key)?.id ?? String(raw);
}

function mentionedProp(line, props) {
  const blob = `${line?.text ?? ''} ${line?.action ?? ''} ${line?.propId ?? ''}`.toLowerCase();
  if (line?.propId && props.some(p => p.id === line.propId)) return props.find(p => p.id === line.propId);
  for (const prop of props) {
    const tokens = [prop.id, prop.kind, prop.label].map(v => String(v ?? '').toLowerCase()).filter(v => v.length >= 3);
    if (tokens.some(tok => blob.includes(tok))) return prop;
  }
  if (PROP_INTERACT.test(blob) && props[0]) return props[0];
  return null;
}

function isReactionBeat(line) {
  if (!line) return false;
  if (line.reaction || line.intention === 'emphasize_reaction') return true;
  const acting = line.acting ?? {};
  if (STRONG_GESTURES.has(acting.reaction) || REACTION_CLIP.test(acting.reaction ?? '')) return true;
  for (const clip of Object.values(line.performances ?? {})) {
    if (typeof clip === 'string' && REACTION_CLIP.test(clip)) return true;
  }
  if (line.silent && REACTION_TEXT.test(`${line.action ?? ''} ${line.text ?? ''}`)) return true;
  return false;
}

function isVisualJoke(line) {
  if (!line) return false;
  if (line.punchline || line.visualJoke || line.intention === 'deliver_visual_joke') return true;
  const acting = line.acting ?? {};
  if (['laugh', 'cheer', 'deadpan', 'surprised'].includes(acting.action)) return true;
  return VISUAL_JOKE.test(`${line.text ?? ''} ${line.action ?? ''}`) || /!/.test(String(line.text ?? ''));
}

function classifyIntention(line, ctx) {
  if (line?.intention && INTENTION_SET.has(line.intention)) return line.intention;
  if (ctx.opening) return 'establish_geography';
  if (isReactionBeat(line)) return 'emphasize_reaction';
  if (mentionedProp(line, ctx.props) && (PROP_INTERACT.test(`${line?.text ?? ''} ${line?.action ?? ''}`) || line?.propId || line?.propInteraction)) {
    return 'show_prop_interaction';
  }
  if (isVisualJoke(line)) return 'deliver_visual_joke';
  if (CONCEAL.test(`${line?.text ?? ''} ${line?.action ?? ''}`)) return 'conceal_information';
  if (REVEAL.test(`${line?.text ?? ''} ${line?.action ?? ''}`) && ctx.props.length) return 'reveal_information';
  if (TENSION.test(`${line?.text ?? ''}`) && /!/.test(String(line?.text ?? ''))) return 'increase_tension';
  if (ctx.actors.length <= 1) return 'isolate_character';
  if (ctx.afterJoke) return 'provide_breathing_room';
  if (ctx.actors.length >= 3 && ctx.ensemble) return 'establish_relationship';
  return 'establish_relationship';
}

function lookToward(actor, partner) {
  if (!actor) return 'camera';
  if (partner && Math.abs(partner.x - actor.x) > 12) return partner.x > actor.x ? 'right' : 'left';
  return actor.x < 640 ? 'right' : 'left';
}

function pairAxis(actors) {
  if (actors.length < 2) return { leftId: actors[0]?.id ?? null, rightId: null, screenDirection: 'neutral' };
  return { leftId: actors[0].id, rightId: actors[actors.length - 1].id, screenDirection: 'left-to-right' };
}

function shotZoom(shotType, actors) {
  if (shotType === 'wide' || shotType === 'group_shot') return actors.length >= 4 ? 1.04 : 1;
  if (shotType === 'two_shot') {
    if (actors.length < 2) return 1.28;
    const span = Math.abs(actors[actors.length - 1].x - actors[0].x);
    return cineRound(cineClamp(1.18 + (720 - Math.min(span, 720)) / 1800, 1.18, 1.42), 2);
  }
  if (shotType === 'medium' || shotType === 'over_the_shoulder') return 1.52;
  if (shotType === 'insert') return 1.88;
  if (shotType === 'close_up' || shotType === 'reaction_shot') return 2.05;
  return 1.2;
}

function composeSubjects(shotType, focusIds, actors, props, intention) {
  const axis = pairAxis(actors);
  const byId = new Map(actors.map(a => [a.id, a]));
  const subjects = [];
  const ids = focusIds.length ? focusIds : actors.map(a => a.id);
  for (const id of ids) {
    const actor = byId.get(id);
    if (actor) {
      const partner = actors.find(a => a.id !== actor.id) ?? null;
      const look = shotType === 'wide' || shotType === 'group_shot' ? lookToward(actor, partner) : lookToward(actor, partner);
      const onLeft = axis.leftId === actor.id || actor.x < 640;
      const screenX = shotType === 'wide' || shotType === 'two_shot' || shotType === 'group_shot'
        ? cineRound(actor.x, 1)
        : cineRound(look === 'right' ? 520 : look === 'left' ? 760 : 640, 1);
      const headTop = shotType === 'close_up' || shotType === 'reaction_shot' ? 148 : shotType === 'wide' ? 168 : 156;
      const lookRoom = look === 'camera' ? 0.22 : 0.28;
      subjects.push({
        id: actor.id, kind: 'actor', x: actor.x, screenX, screenSide: onLeft ? 'left' : 'right',
        look, headTop, headHeight: shotType === 'wide' ? 92 : 168, headroom: 0.12, lookRoom,
        inFrame: true, clipped: false,
      });
      continue;
    }
    const prop = props.find(p => p.id === id);
    if (prop) {
      subjects.push({
        id: prop.id, kind: 'prop', x: prop.x, screenX: 640, screenSide: 'center',
        look: 'camera', headTop: 180, headHeight: 140, headroom: 0.16, lookRoom: 0.2,
        inFrame: true, clipped: false,
      });
    }
  }
  if (intention === 'conceal_information' && subjects[0]) subjects[0].lookRoom = 0.18;
  return subjects;
}

function expectedEyelineOf(shotType, subjects) {
  if (shotType === 'wide' || shotType === 'group_shot' || shotType === 'insert') return 'neutral';
  if (shotType === 'two_shot') return 'matched';
  const primary = subjects.find(s => s.kind === 'actor') ?? subjects[0];
  return primary?.look ?? 'neutral';
}

function cameraForShot(shotType, movement, zoom, actors, subjects) {
  const cx = shotType === 'wide' || shotType === 'group_shot' || shotType === 'two_shot'
    ? 640
    : (subjects[0]?.x ?? 640);
  const cy = shotType === 'insert' ? 340 : 360;
  const view = {
    x: cineRound(cineClamp(cx, 640 / zoom, 1280 - 640 / zoom), 1),
    y: cineRound(cineClamp(cy, 360 / zoom, 720 - 360 / zoom), 1),
    zoom: cineRound(zoom, 2),
  };
  if (movement === 'static_hold') {
    return { easing: 'smooth', keyframes: [{ at: 0, ...view }, { at: 1, ...view }] };
  }
  if (movement === 'slow_push') {
    const startZoom = cineRound(Math.max(1, zoom * 0.94), 2);
    const start = {
      x: cineRound(cineClamp(view.x, 640 / startZoom, 1280 - 640 / startZoom), 1),
      y: cineRound(cineClamp(view.y, 360 / startZoom, 720 - 360 / startZoom), 1),
      zoom: startZoom,
    };
    return { easing: 'smooth', keyframes: [{ at: 0, ...start }, { at: 1, ...view }] };
  }
  if (movement === 'tracking' && actors.length) {
    const a0 = actors[0], a1 = actors[actors.length - 1];
    const z = view.zoom;
    return {
      easing: 'smooth',
      keyframes: [
        { at: 0, x: cineRound(cineClamp(a0.x, 640 / z, 1280 - 640 / z), 1), y: view.y, zoom: z },
        { at: 1, x: cineRound(cineClamp(a1.x, 640 / z, 1280 - 640 / z), 1), y: view.y, zoom: z },
      ],
    };
  }
  if (movement === 'reveal_pan') {
    const z = Math.max(1, zoom * 0.96);
    return {
      easing: 'smooth',
      keyframes: [
        { at: 0, x: 560, y: 360, zoom: cineRound(z, 2) },
        { at: 1, x: 720, y: 360, zoom: cineRound(zoom, 2) },
      ],
    };
  }
  return { easing: 'smooth', keyframes: [{ at: 0, ...view }, { at: 1, ...view }] };
}

function chooseCoverage(intention, ctx) {
  const n = ctx.actors.length;
  const moving = ctx.moving;
  if (intention === 'establish_geography') {
    return { shotType: n >= 3 ? 'group_shot' : 'wide', movement: 'static_hold' };
  }
  if (intention === 'provide_breathing_room') {
    return { shotType: 'wide', movement: 'static_hold' };
  }
  if (intention === 'show_prop_interaction') {
    return { shotType: 'insert', movement: 'static_hold' };
  }
  if (intention === 'emphasize_reaction') {
    return { shotType: 'reaction_shot', movement: 'static_hold' };
  }
  if (intention === 'deliver_visual_joke') {
    return { shotType: n >= 2 ? 'two_shot' : 'medium', movement: 'static_hold' };
  }
  if (intention === 'establish_relationship') {
    if (n >= 3) return { shotType: 'group_shot', movement: 'static_hold' };
    if (n === 2) return { shotType: 'two_shot', movement: 'static_hold' };
    return { shotType: 'medium', movement: 'static_hold' };
  }
  if (intention === 'isolate_character') {
    return { shotType: 'close_up', movement: 'static_hold' };
  }
  if (intention === 'conceal_information') {
    return { shotType: n >= 2 ? 'over_the_shoulder' : 'medium', movement: 'static_hold' };
  }
  if (intention === 'reveal_information') {
    return { shotType: ctx.props.length ? 'insert' : 'medium', movement: moving ? 'reveal_pan' : 'slow_push' };
  }
  if (intention === 'increase_tension') {
    return { shotType: 'close_up', movement: 'slow_push' };
  }
  return { shotType: n >= 2 ? 'two_shot' : 'medium', movement: 'static_hold' };
}

function focusFor(shotType, intention, line, ctx) {
  const speaker = speakerId(line, ctx.actors);
  const others = ctx.actors.filter(a => a.id !== speaker);
  const listener = others[0]?.id ?? null;
  if (shotType === 'wide' || shotType === 'group_shot') return ctx.actors.map(a => a.id);
  if (shotType === 'two_shot') return ctx.actors.slice(0, 2).map(a => a.id);
  if (shotType === 'insert') {
    const prop = mentionedProp(line, ctx.props) ?? ctx.props[0];
    return prop ? [prop.id] : speaker ? [speaker] : [];
  }
  if (shotType === 'reaction_shot') {
    if (line?.silent) return [speakerId({ ...line, silent: false, actorId: line.actorId ?? line.reactor }, ctx.actors) ?? listener ?? ctx.actors[0]?.id].filter(Boolean);
    return [listener ?? speaker].filter(Boolean);
  }
  if (shotType === 'over_the_shoulder') return [speaker, listener].filter(Boolean);
  if (intention === 'isolate_character' || shotType === 'close_up' || shotType === 'medium') {
    return [speaker ?? ctx.actors[0]?.id].filter(Boolean);
  }
  return speaker ? [speaker] : ctx.actors.map(a => a.id);
}

function canHold(prev, next) {
  if (!prev) return false;
  if (prev.shotType !== next.shotType) return false;
  if (prev.intention !== next.intention && !(prev.intention === 'establish_relationship' && next.intention === 'establish_relationship')) return false;
  if (JSON.stringify(prev.focus) !== JSON.stringify(next.focus) && prev.shotType !== 'two_shot' && prev.shotType !== 'wide' && prev.shotType !== 'group_shot') return false;
  if (['insert', 'reaction_shot', 'close_up'].includes(next.shotType) && prev.shotType !== next.shotType) return false;
  // Hold conversation two-shots across speaker turns.
  if (prev.shotType === 'two_shot' && next.shotType === 'two_shot') return true;
  if (prev.shotType === 'wide' && next.shotType === 'wide') return true;
  if (prev.shotType === 'group_shot' && next.shotType === 'group_shot') return true;
  return prev.movement === 'static_hold' && next.movement === 'static_hold' && prev.shotType === next.shotType;
}

function serializable(value) {
  return JSON.parse(JSON.stringify(value));
}

export function planSceneCinematography(scene = {}, blocking = {}, timeline = null, recipe = {}) {
  if (scene == null || typeof scene !== 'object' || Array.isArray(scene)) {
    throw Error('Invalid cinematography input');
  }
  const recipeObj = typeof recipe === 'string' ? { format: recipe } : (recipe && typeof recipe === 'object' && !Array.isArray(recipe) ? recipe : {});
  const stageScene = scene.stage?.scenes?.[0] ?? scene;
  const actors = normalizeActors(
    { ...stageScene, actors: scene.stage?.actors ?? stageScene.actors, characters: stageScene.characters ?? scene.characters },
    blocking,
  );
  const props = normalizeProps(stageScene, blocking);
  const lines = sceneLines(scene.lines ? scene : stageScene, timeline);
  const moving = asList(blocking?.moving).length > 0
    || asList(stageScene.placements).some(p => Array.isArray(p.path) && p.path.length);
  const axis = pairAxis(actors);
  const beats = [];
  let afterJoke = false;
  for (const [i, line] of lines.entries()) {
    const startSec = cineRound(lineStart(i, lines, timeline), 3);
    const duration = lineDuration(line, i, timeline);
    const endSec = cineRound(startSec + duration, 3);
    const ctx = {
      actors, props, opening: i === 0, afterJoke, ensemble: actors.length >= 3, moving,
    };
    const intention = classifyIntention(line, ctx);
    const coverage = chooseCoverage(intention, ctx);
    let movement = coverage.movement;
    if (!CINEMATIC_MOVE_SET.has(movement)) movement = 'static_hold';
    if (movement !== 'static_hold' && !['reveal_information', 'increase_tension'].includes(intention) && !(intention === 'establish_geography' && moving)) {
      movement = 'static_hold';
    }
    if (moving && intention === 'establish_geography') movement = 'tracking';
    const shotType = CINEMATIC_SHOT_SET.has(coverage.shotType) ? coverage.shotType : 'medium';
    const focus = focusFor(shotType, intention, line, { actors, props });
    beats.push({
      line: i, startSec, endSec, duration, intention, shotType, movement, focus,
      speaker: speakerId(line, actors), text: line?.text ?? '', silent: !!line?.silent,
    });
    afterJoke = intention === 'deliver_visual_joke';
  }

  const shots = [];
  for (const beat of beats) {
    const prev = shots.at(-1);
    const draft = {
      intention: beat.intention, shotType: beat.shotType, movement: beat.movement, focus: beat.focus,
    };
    if (prev && canHold(prev, draft) && beat.intention !== 'emphasize_reaction' && beat.intention !== 'show_prop_interaction') {
      prev.endSec = beat.endSec;
      prev.duration = cineRound(prev.endSec - prev.startSec, 3);
      prev.lineIndices.push(beat.line);
      prev.reasons.push(beat.speaker && prev.speakers.at(-1) !== beat.speaker
        ? 'held two-shot across speaker turn'
        : 'held static coverage');
      if (beat.speaker) prev.speakers.push(beat.speaker);
      continue;
    }
    const zoom = shotZoom(beat.shotType, actors);
    const subjects = composeSubjects(beat.shotType, beat.focus, actors, props, beat.intention);
    const camera = cameraForShot(beat.shotType, beat.movement, zoom, actors, subjects);
    const expectedEyeline = expectedEyelineOf(beat.shotType, subjects);
    shots.push({
      shotIndex: shots.length,
      startSec: beat.startSec,
      endSec: beat.endSec,
      duration: cineRound(beat.endSec - beat.startSec, 3),
      intention: beat.intention,
      shotType: beat.shotType,
      movement: beat.movement,
      focus: [...beat.focus],
      zoom,
      camera,
      screenDirection: beat.shotType === 'wide' || beat.shotType === 'group_shot' ? 'neutral' : axis.screenDirection,
      screenLeft: axis.leftId,
      screenRight: axis.rightId,
      axisSide: beat.shotType === 'wide' || beat.shotType === 'group_shot' ? 'neutral' : 'camera-a',
      eyeline: Object.fromEntries(subjects.filter(s => s.kind === 'actor').map(s => [s.id, s.look])),
      expectedEyeline,
      subjects,
      lineIndices: [beat.line],
      speakers: beat.speaker ? [beat.speaker] : [],
      reasons: [
        beat.intention.replaceAll('_', ' '),
        beat.movement === 'static_hold' ? 'static hold unless the story motivates a move' : `motivated ${beat.movement}`,
      ],
    });
  }

  const keyframes = [];
  for (const shot of shots) {
    for (const key of shot.camera?.keyframes ?? []) {
      const span = Math.max(0.001, shot.endSec - shot.startSec);
      keyframes.push({
        t: cineRound(shot.startSec + key.at * span, 3),
        x: key.x, y: key.y, zoom: key.zoom, shotIndex: shot.shotIndex,
      });
    }
  }

  const plan = {
    version: 1,
    kind: 'cameraPlan',
    sceneId: stageScene.id ?? scene.id ?? scene.sceneId ?? 'scene',
    format: recipeObj.format ?? recipeObj.strategy ?? null,
    intentions: [...shotIntentions],
    shotTypes: [...cinematicShotTypes],
    movements: [...cinematicMovements],
    axis,
    shots,
    keyframes,
    coverage: [...new Set(shots.map(s => s.shotType))],
    pacing: {
      defaultMovement: 'static_hold',
      cutOnSpeakerChange: false,
      minHold: Number.isFinite(recipeObj.minHold) ? recipeObj.minHold : 1.6,
    },
  };
  return serializable(plan);
}
