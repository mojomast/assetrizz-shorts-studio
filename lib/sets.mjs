export const sets = [
  { id: 'kitchen', title: 'Sunday Kitchen' },
  { id: 'classroom', title: 'Geometry Classroom' },
  { id: 'laboratory', title: 'Bubble Laboratory' },
  { id: 'park', title: 'Willow Park' },
  { id: 'library', title: 'Twilight Library' },
  { id: 'courtroom', title: 'Oak Courtroom' },
  { id: 'retro', title: 'Retro Highway' },
  { id: 'aquarium', title: 'Reef Aquarium' },
  { id: 'orbital', title: 'Orbital Lookout' },
  { id: 'beach', title: 'Palm Beach' },
  { id: 'canyon', title: 'Copper Canyon' },
  { id: 'music', title: 'Vinyl Lounge' },
  { id: 'dining-room', title: 'Opening Night Dining Room' },
  { id: 'railway', title: 'Eleven Forty-Seven Platform' },
  { id: 'mining-town', title: 'Abandoned Mining Town' },
  { id: 'archive', title: 'Historical Archive' },
  { id: 'town-hall', title: 'Town Hall Debate Stage' },
  { id: 'spacecraft', title: 'Spacecraft Bridge' },
  { id: 'orbit', title: 'Orbital Planet Exterior' },
  { id: 'detective-office', title: 'Detective Office' },
  { id: 'submarine', title: 'Submarine Interior' },
];

const mark = (id, extras) => Object.freeze({
  id,
  floor: { y: 520, horizon: 438, plane: 'stage-floor' },
  staging: extras.staging,
  entrances: extras.entrances,
  exits: extras.exits,
  layers: extras.layers,
  lighting: extras.lighting,
  cameraMarks: extras.cameraMarks,
  interactionTargets: extras.interactionTargets,
});

export const SET_DESIGNS = Object.freeze({
  kitchen: mark('kitchen', {
    staging: [{ id: 'pass', x: 420, y: 580 }, { id: 'stove', x: 860, y: 580 }],
    entrances: [{ side: 'left', x: -80, y: 590 }, { side: 'right', x: 1360, y: 590 }],
    exits: [{ side: 'left', x: -80, y: 590 }, { side: 'dining', x: 1180, y: 590 }],
    layers: { background: 'cabinets and window', midground: 'counters', foreground: 'pass shelf' },
    lighting: { key: 'window-day', practicals: ['hood', 'window'] },
    cameraMarks: [{ id: 'master', x: 640, y: 360, zoom: 1 }, { id: 'stove-insert', x: 860, y: 420, zoom: 1.8 }],
    interactionTargets: ['counter', 'pot', 'dishwasher'],
  }),
  restaurant: mark('restaurant', {
    staging: [{ id: 'table-left', x: 380, y: 575 }, { id: 'table-right', x: 900, y: 575 }],
    entrances: [{ side: 'door', x: 120, y: 590 }],
    exits: [{ side: 'kitchen', x: 1160, y: 590 }],
    layers: { background: 'dining wall', midground: 'tables', foreground: 'near chairs' },
    lighting: { key: 'warm-practical', practicals: ['lamps'] },
    cameraMarks: [{ id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['table', 'tray', 'cake'],
  }),
  'dining-room': mark('dining-room', {
    staging: [{ id: 'critic', x: 300, y: 575 }, { id: 'waiter', x: 640, y: 580 }, { id: 'chef', x: 980, y: 575 }],
    entrances: [{ side: 'door', x: 90, y: 590 }, { side: 'kitchen', x: 1200, y: 590 }],
    exits: [{ side: 'door', x: 90, y: 590 }],
    layers: { background: 'banquette wall', midground: 'tables', foreground: 'service rail' },
    lighting: { key: 'evening-practical', practicals: ['chandelier'] },
    cameraMarks: [{ id: 'master', x: 640, y: 360, zoom: 1 }, { id: 'cake', x: 640, y: 470, zoom: 1.9 }],
    interactionTargets: ['table', 'cake', 'tray'],
  }),
  railway: mark('railway', {
    staging: [{ id: 'platform-left', x: 340, y: 585 }, { id: 'clock', x: 640, y: 575 }, { id: 'platform-right', x: 960, y: 585 }],
    entrances: [{ side: 'stairs', x: 80, y: 590 }, { side: 'train', x: 1280, y: 590 }],
    exits: [{ side: 'stairs', x: 80, y: 590 }],
    layers: { background: 'tracks and sky', midground: 'platform furniture', foreground: 'platform edge' },
    lighting: { key: 'platform-day', practicals: ['clock-face', 'lamps'] },
    cameraMarks: [{ id: 'clock-insert', x: 640, y: 250, zoom: 2.2 }, { id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['clock', 'bench', 'sign'],
  }),
  'mining-town': mark('mining-town', {
    staging: [{ id: 'street', x: 420, y: 590 }, { id: 'headframe', x: 900, y: 585 }],
    entrances: [{ side: 'road', x: 60, y: 600 }],
    exits: [{ side: 'mine', x: 1220, y: 590 }],
    layers: { background: 'hills and headframe', midground: 'false-front buildings', foreground: 'dust road' },
    lighting: { key: 'late-sun', practicals: [] },
    cameraMarks: [{ id: 'establish', x: 640, y: 340, zoom: 1 }],
    interactionTargets: ['sign', 'map'],
  }),
  archive: mark('archive', {
    staging: [{ id: 'table', x: 640, y: 575 }, { id: 'stacks', x: 280, y: 580 }],
    entrances: [{ side: 'door', x: 1100, y: 590 }],
    exits: [{ side: 'door', x: 1100, y: 590 }],
    layers: { background: 'shelves', midground: 'reading table', foreground: 'document boxes' },
    lighting: { key: 'archive-lamp', practicals: ['desk-lamp'] },
    cameraMarks: [{ id: 'map-insert', x: 640, y: 470, zoom: 2 }],
    interactionTargets: ['map', 'book', 'box'],
  }),
  'town-hall': mark('town-hall', {
    staging: [
      { id: 'moderator', x: 640, y: 560 }, { id: 'panel-a', x: 280, y: 575 }, { id: 'panel-b', x: 430, y: 575 },
      { id: 'panel-c', x: 850, y: 575 }, { id: 'panel-d', x: 1000, y: 575 },
    ],
    entrances: [{ side: 'aisle', x: 640, y: 700 }],
    exits: [{ side: 'wings', x: 80, y: 590 }],
    layers: { background: 'civic seal and drapes', midground: 'debate dais', foreground: 'audience rail' },
    lighting: { key: 'stage-wash', practicals: ['podium-spots'] },
    cameraMarks: [{ id: 'group', x: 640, y: 360, zoom: 1.05 }, { id: 'audience', x: 640, y: 520, zoom: 1.2 }],
    interactionTargets: ['podium', 'mic', 'pothole-sign'],
  }),
  spacecraft: mark('spacecraft', {
    staging: [{ id: 'helm', x: 400, y: 575 }, { id: 'captain', x: 640, y: 570 }, { id: 'science', x: 900, y: 575 }],
    entrances: [{ side: 'lift', x: 120, y: 590 }],
    exits: [{ side: 'lift', x: 120, y: 590 }],
    layers: { background: 'viewport and planet', midground: 'consoles', foreground: 'rail' },
    lighting: { key: 'console-glow', practicals: ['viewport', 'status-lamps'] },
    cameraMarks: [{ id: 'viewport', x: 640, y: 240, zoom: 1.4 }, { id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['console', 'viewport'],
  }),
  orbit: mark('orbit', {
    staging: [{ id: 'eva-left', x: 380, y: 560 }, { id: 'eva-right', x: 900, y: 560 }],
    entrances: [{ side: 'airlock', x: 160, y: 580 }],
    exits: [{ side: 'airlock', x: 160, y: 580 }],
    layers: { background: 'starfield and planet', midground: 'hull', foreground: 'rail' },
    lighting: { key: 'sun-rim', practicals: ['planet-bounce'] },
    cameraMarks: [{ id: 'planet', x: 860, y: 260, zoom: 1.3 }],
    interactionTargets: ['planet', 'viewport'],
  }),
  cafe: mark('cafe', {
    staging: [{ id: 'counter', x: 360, y: 575 }, { id: 'table', x: 860, y: 580 }],
    entrances: [{ side: 'door', x: 80, y: 590 }],
    exits: [{ side: 'door', x: 80, y: 590 }],
    layers: { background: 'menu wall', midground: 'counter', foreground: 'tables' },
    lighting: { key: 'cafe-window', practicals: ['espresso'] },
    cameraMarks: [{ id: 'espresso', x: 300, y: 430, zoom: 1.8 }],
    interactionTargets: ['espresso', 'cup'],
  }),
  'detective-office': mark('detective-office', {
    staging: [{ id: 'desk', x: 520, y: 575 }, { id: 'client', x: 860, y: 580 }],
    entrances: [{ side: 'door', x: 1140, y: 590 }],
    exits: [{ side: 'door', x: 1140, y: 590 }],
    layers: { background: 'blinds and case board', midground: 'desk', foreground: 'visitor chair' },
    lighting: { key: 'desk-lamp', practicals: ['blinds'] },
    cameraMarks: [{ id: 'notebook', x: 520, y: 480, zoom: 2.1 }],
    interactionTargets: ['notebook', 'phone', 'lamp'],
  }),
  submarine: mark('submarine', {
    staging: [{ id: 'sonar', x: 360, y: 575 }, { id: 'helm', x: 860, y: 575 }],
    entrances: [{ side: 'hatch', x: 80, y: 590 }],
    exits: [{ side: 'hatch', x: 80, y: 590 }],
    layers: { background: 'riveted bulkhead', midground: 'sonar and gauges', foreground: 'deck plates' },
    lighting: { key: 'sonar-glow', practicals: ['sonar', 'gauges'] },
    cameraMarks: [{ id: 'sonar-insert', x: 320, y: 280, zoom: 1.8 }, { id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['console', 'gauge'],
  }),
  street: mark('street', {
    staging: [{ id: 'curb-left', x: 320, y: 590 }, { id: 'curb-right', x: 960, y: 590 }],
    entrances: [{ side: 'left', x: -40, y: 600 }, { side: 'right', x: 1320, y: 600 }],
    exits: [{ side: 'left', x: -40, y: 600 }, { side: 'right', x: 1320, y: 600 }],
    layers: { background: 'facades', midground: 'sidewalk', foreground: 'street furniture' },
    lighting: { key: 'daylight', practicals: ['lamps'] },
    cameraMarks: [{ id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['sign', 'bench'],
  }),
  park: mark('park', {
    staging: [{ id: 'path', x: 640, y: 590 }, { id: 'bench', x: 280, y: 585 }],
    entrances: [{ side: 'path', x: 640, y: 700 }],
    exits: [{ side: 'path', x: 640, y: 700 }],
    layers: { background: 'trees and sky', midground: 'lawn', foreground: 'path' },
    lighting: { key: 'sun', practicals: [] },
    cameraMarks: [{ id: 'master', x: 640, y: 360, zoom: 1 }],
    interactionTargets: ['bench', 'plant'],
  }),
});

export const SET_ALIASES = Object.freeze({
  train_station: 'railway',
  'train-station': 'railway',
  railway_platform: 'railway',
  'railway-platform': 'railway',
  mining_town: 'mining-town',
  abandoned_town: 'mining-town',
  'abandoned-town': 'mining-town',
  town_hall: 'town-hall',
  debate_stage: 'town-hall',
  'debate-stage': 'town-hall',
  retro_scifi_lab: 'spacecraft',
  'retro-scifi-lab': 'spacecraft',
  observatory: 'spacecraft',
  submarine_interior: 'submarine',
  'submarine-interior': 'submarine',
});

export function resolveSetId(id) {
  const key = String(id ?? '').trim().toLowerCase();
  if (SET_DESIGNS[key]) return key;
  if (SET_ALIASES[key]) return SET_ALIASES[key];
  return key;
}

export function setDesignFor(id) {
  const resolved = resolveSetId(id);
  return SET_DESIGNS[resolved] ?? SET_DESIGNS.street;
}

export function listSetDesigns() {
  return Object.values(SET_DESIGNS);
}
