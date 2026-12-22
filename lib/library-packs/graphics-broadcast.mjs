import { normalizeCues } from '../graphics.mjs';
import { packItem } from './shared.mjs';

function graphics(id, name, description, tags, cues) {
  return packItem('graphics', id, name, description, `graphics package broadcast ${tags}`,
    { cues: normalizeCues(cues) });
}

// 12 broadcast packages with distinct use cases. Together with the four starter
// packages they exercise all 13 cue templates, including scoreboard, standby,
// clock, chart, location and countdown which the starter set never used.
export const broadcastGraphics = [
  graphics('breaking-live-desk', 'Live breaking desk package',
    'Rolling breaking ticker, live location strap and an on-air elapsed clock for a continuous desk special.',
    'breaking news live ticker location clock', [
      { type: 'ticker', start: 0.5, duration: 10, title: 'BREAKING', detail: 'Fictional developing story • Pier 9 reopens • Harbor weather, tides and the 7 PM council vote.' },
      { type: 'location', start: 2, duration: 6, title: 'PIER 9', detail: 'Lantern Bay • Live desk' },
      { type: 'clock', start: 8, duration: 12, title: 'ON AIR', detail: 'Continuous coverage' }
    ]),
  graphics('election-night-board', 'Election night board',
    'Race board with a called-seats chart, live yes/no scoreboard and a poll-close countdown.',
    'election results chart scoreboard countdown lower-third', [
      { type: 'lower-third', start: 0, duration: 5, title: 'DECISION DESK', detail: 'Harbor Council election special • Fictional results' },
      { type: 'scoreboard', start: 5, duration: 14, title: 'STAY', detail: 'SELL', scoreA: 412, scoreB: 388 },
      { type: 'chart', start: 5, duration: 8, title: 'SEATS CALLED', detail: 'Harbor Council • 4 of 7', percent: 57 },
      { type: 'countdown', start: 19, duration: 10, title: 'POLLS CLOSE', detail: 'Fictional council deadline' }
    ]),
  graphics('weather-travel-watch', 'Weather travel watch',
    'Current conditions, a location advisory, a scrolling tide-and-wind ticker and a high-tide countdown.',
    'weather travel location ticker countdown', [
      { type: 'weather', start: 0, duration: 6, title: 'NOR-EASTER NIGEL', detail: 'Fog then rain', celsius: 8 },
      { type: 'location', start: 6, duration: 5, title: 'PIER 9', detail: 'Harbor advisory' },
      { type: 'ticker', start: 11, duration: 9, title: 'TIDES', detail: 'Low tide 18:42 • High tide 00:51 • Winds 30 knots NW • Gusts near 45 • Four-foot swells offshore.' },
      { type: 'countdown', start: 20, duration: 8, title: 'HIGH TIDE IN', detail: 'Harbor advisory' }
    ]),
  graphics('game-show-scoreboard-kit', 'Game-show scoreboard kit',
    'Title bumper, two live scoreboard states and a final-answer countdown for a quiz or prize round.',
    'game show scoreboard bumper countdown scores', [
      { type: 'bumper', start: 0, duration: 4, title: 'CASH OR CHOWDER', detail: 'Fictional game show' },
      { type: 'scoreboard', start: 4, duration: 6, title: 'TOBY', detail: 'CHAD', scoreA: 0, scoreB: 100 },
      { type: 'scoreboard', start: 10, duration: 6, title: 'TOBY', detail: 'CHAD', scoreA: 300, scoreB: 100 },
      { type: 'countdown', start: 16, duration: 6, title: 'FINAL ANSWER', detail: 'Lock it in' }
    ]),
  graphics('cooking-step-cards', 'Cooking step cards',
    'Chef lower third, numbered method card, a long simmer timer and a gentle heat-level chart.',
    'cooking food explainer countdown chart lower-third', [
      { type: 'lower-third', start: 0, duration: 4, title: 'NANA SAFFRON', detail: 'Master saucier • Fictional kitchen' },
      { type: 'explainer', start: 4, duration: 6, title: 'STEP 1: BLOOM SPICES', detail: 'Warm gently until fragrant, not brown' },
      { type: 'countdown', start: 10, duration: 25, title: 'SIMMER', detail: 'Low heat • stir clockwise' },
      { type: 'chart', start: 35, duration: 7, title: 'HEAT LEVEL', detail: 'Gentle simmer', percent: 35 }
    ]),
  graphics('documentary-chapter-cards', 'Documentary chapter cards',
    'Place card, date lower third, archive explainer and narrator credits for a slow chaptered film.',
    'documentary chapter location explainer credits lower-third', [
      { type: 'location', start: 0, duration: 5, title: 'THE DIZZY CLAM', detail: 'Pier 9 • Est. 1962' },
      { type: 'lower-third', start: 5, duration: 6, title: 'OCTOBER 1996', detail: 'The Great Fog' },
      { type: 'explainer', start: 11, duration: 7, title: 'ARCHIVE NOTE', detail: 'Harbor Tide Office records' },
      { type: 'credits', start: 18, duration: 7, title: 'NARRATED BY', detail: 'Prudence Primm' }
    ]),
  graphics('late-night-monologue', 'Late-night monologue package',
    'Show bumper, monologue stopwatch, host lower third and tonight’s guest coming-up card.',
    'late-night talk monologue bumper clock lower-third coming-up', [
      { type: 'bumper', start: 0, duration: 4, title: 'AFTER HOURS', detail: 'With Bix Rourke' },
      { type: 'clock', start: 4, duration: 14, title: 'MONOLOGUE', detail: 'Elapsed time' },
      { type: 'lower-third', start: 6, duration: 6, title: 'BIX ROURKE', detail: 'Host • After Hours' },
      { type: 'coming-up', start: 18, duration: 6, title: 'TONIGHT', detail: 'Guest: Nana Saffron' }
    ]),
  graphics('retro-90s-vhs-block', 'Retro 90s VHS block',
    'Please-stand-by slate, tape bumper, retro high-school lower third and starring credits.',
    'retro 90s vhs standby bumper credits lower-third', [
      { type: 'standby', start: 0, duration: 5, title: 'PLEASE STAND BY', detail: 'Tracking • VHS 1994' },
      { type: 'bumper', start: 5, duration: 4, title: 'ORBIT 90S', detail: 'Coming up next on tape' },
      { type: 'lower-third', start: 9, duration: 6, title: 'HARBOR HIGH', detail: 'Season 2 • Episode 4' },
      { type: 'credits', start: 15, duration: 7, title: 'STARRING', detail: 'The Class of Pier 9' }
    ]),
  graphics('sponsor-billboard', 'Sponsor billboard package',
    'A three-card sponsored presentation billboard that clearly labels a fictional underwriter.',
    'sponsor billboard bumper lower-third explainer advertising', [
      { type: 'bumper', start: 0, duration: 5, title: 'SPONSORED BY', detail: 'BlandCo Chowder Barns' },
      { type: 'lower-third', start: 5, duration: 5, title: 'BROUGHT TO YOU BY', detail: 'BlandCo • Broth synergy in a can' },
      { type: 'explainer', start: 10, duration: 5, title: 'PAID PRESENTATION', detail: 'Fictional sponsor • Not a real product' }
    ]),
  graphics('audience-poll-live', 'Live audience poll package',
    'Call-to-action card, live vote-share chart and a hard-close countdown for an interactive branch.',
    'poll audience interactive chart explainer countdown lower-third', [
      { type: 'lower-third', start: 0, duration: 4, title: 'YOUR CALL', detail: 'Live audience decision' },
      { type: 'explainer', start: 4, duration: 5, title: 'VOTE NOW', detail: 'Type !vote YES or !vote NO in chat' },
      { type: 'chart', start: 9, duration: 7, title: 'AUDIENCE VOTE', detail: 'Should Pier 9 stay open?', percent: 62 },
      { type: 'countdown', start: 16, duration: 10, title: 'POLL CLOSES', detail: 'Votes are final at zero' }
    ]),
  graphics('trivia-quiz-pack', 'Trivia quiz pack',
    'Team scoreboard, category rules card, buzz-in timer and quizmaster lower third for a rapid round.',
    'trivia quiz scoreboard explainer countdown lower-third', [
      { type: 'scoreboard', start: 0, duration: 8, title: 'TEAM A', detail: 'TEAM B', scoreA: 4, scoreB: 5 },
      { type: 'explainer', start: 0, duration: 6, title: 'CATEGORY: SOUPS', detail: 'Correct answers score two points' },
      { type: 'countdown', start: 8, duration: 6, title: 'BUZZ IN', detail: 'Question 6 of 10' },
      { type: 'lower-third', start: 14, duration: 5, title: 'QUIZMASTER', detail: 'Prudence Primm' }
    ]),
  graphics('maintenance-test-card', 'Maintenance test card',
    'Off-air standby slate, downtime clock, transmitter location card and a returning-programs bumper.',
    'maintenance standby clock location bumper test-card', [
      { type: 'standby', start: 0, duration: 8, title: 'TECHNICAL DIFFICULTIES', detail: 'We will return shortly' },
      { type: 'clock', start: 8, duration: 8, title: 'OFF AIR', detail: 'Elapsed downtime' },
      { type: 'location', start: 16, duration: 6, title: 'LANTERN BAY', detail: 'Transmitter status' },
      { type: 'bumper', start: 22, duration: 5, title: 'LANTERN BAY', detail: 'Regular programs resume shortly' }
    ])
];
