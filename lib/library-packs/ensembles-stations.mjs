// Ensemble lineups and station identity presets. They are published as `other`
// records by lib/creative-pack.mjs and validated/previewed there.
export const ensembles = [
  {
    id: 'gilded-spoon-opening-crew', title: 'The Gilded Spoon opening crew',
    context: { location: 'banquet', lighting: 'dusk', purpose: 'Wedding-service ensemble for banquet episodes and opening-night stories.' },
    members: [
      { characterId: 'priya', role: 'Wedding planner', x: 210, y: 606 },
      { characterId: 'suki-tanaka', role: 'Maître d’', x: 420, y: 602 },
      { characterId: 'juniper-osei', role: 'Pastry chef', x: 640, y: 598 },
      { characterId: 'coral-higgins', role: 'Florist', x: 860, y: 602, flip: true },
      { characterId: 'bram-tallisker', role: 'Bandleader', x: 1064, y: 606, flip: true }
    ],
    chemistry: 'Priya plans the impossible, Suki controls the floor, Juniper guards the dessert table, Coral edits the room with flowers and Bram conducts every entrance.',
    note: 'Five-hander for wide group beats; split into a kitchen pair (Priya + Juniper) and a floor trio (Suki + Coral + Bram) for coverage.'
  },
  {
    id: 'pier-nine-night-shift', title: 'Pier 9 night shift',
    context: { location: 'restaurant', lighting: 'night', purpose: 'Late closing-shift ensemble around the pass and the last tables.' },
    members: [
      { characterId: 'marnie', role: 'Owner', x: 344, y: 606 },
      { characterId: 'milo', role: 'Server', x: 536, y: 602 },
      { characterId: 'juniper-osei', role: 'Pastry chef', x: 744, y: 602, flip: true },
      { characterId: 'suki-tanaka', role: 'Maître d’', x: 936, y: 606, flip: true }
    ],
    chemistry: 'Marnie refuses to close early, Milo keeps the tickets honest, Juniper finishes plated desserts in silence and Suki turns away the last walk-ins with a smile.',
    note: 'Four-hander for closing-time scenes; works with the restaurant-night-closing scene recipe and the kitchen-night-service line.'
  }
];

export const stationIdentities = [
  {
    id: 'harbor-classics', name: 'Harbor Classics', number: '11', logo: 'HC', accent: '#d9a441',
    genres: ['talk', 'documentary'], tagline: 'The tapes you wore out, rolling again.',
    tokens: { ink: '#10141f', paper: '#f5ead2', accent: '#d9a441', onAccent: '#14110a', muted: '#7a6a4f' }
  },
  {
    id: 'pier-nine-live', name: 'Pier 9 Live', number: '12', logo: 'P9', accent: '#25c2a0',
    genres: ['talk', 'comedy'], tagline: 'Doors open, cameras rolling, chowder hot.',
    tokens: { ink: '#0c1b20', paper: '#eef8f4', accent: '#25c2a0', onAccent: '#041713', muted: '#4d7a72' }
  },
  {
    id: 'night-tide', name: 'Night Tide', number: '13', logo: 'NT', accent: '#7d8cff',
    genres: ['documentary', 'talk'], tagline: 'Slow fog, long memories, one lantern on the pier.',
    tokens: { ink: '#0b1026', paper: '#e8ebff', accent: '#7d8cff', onAccent: '#070a1c', muted: '#596099' }
  },
  {
    id: 'lantern-kids', name: 'Lantern Kids', number: '14', logo: 'LK', accent: '#9ad0ff',
    genres: ['documentary', 'comedy'], tagline: 'Small stories, big wonder, kind endings.',
    tokens: { ink: '#0d2033', paper: '#f4fbff', accent: '#9ad0ff', onAccent: '#062036', muted: '#5a86a8' }
  }
];
