import { packItem } from './shared.mjs';

function scene(id, name, description, tags, data) {
  return packItem('scene', id, name, description, `scene recipe staged set ${tags}`, {
    id, name, ...data
  });
}

// Eight composed staging recipes. Generic placement IDs (lead, partner, …)
// are filtered by applyItem when a target stage does not carry them, while the
// prop composition still transfers. Positions, scale, flips and labels carry
// the staging metadata because scene records normalize only stage fields.
export const stagedScenes = [
  scene('street-dusk-pier-festival', 'Pier festival at dusk',
    'Street-fair staging with a busker, a stall table and a visitor between the storefront and the harbor.',
    'street dusk festival crowd busker market', {
      location: 'street', lighting: 'dusk',
      placements: [
        { actorId: 'busker', x: 360, y: 600, scale: 1 },
        { actorId: 'visitor', x: 620, y: 612, scale: 0.96 },
        { actorId: 'vendor', x: 900, y: 600, scale: 1, flip: true }
      ],
      props: [
        { id: 'balloons', kind: 'balloons', x: 220, y: 560, z: 600, scale: 1.05, color: '#e85243' },
        { id: 'mic', kind: 'mic', x: 360, y: 612, z: 640, scale: 1, color: '#364366' },
        { id: 'festival-sign', kind: 'sign', x: 884, y: 560, z: 610, scale: 0.95, color: '#2c7a7b', label: 'PIER FEST' },
        { id: 'stall-table', kind: 'table', x: 900, y: 640, z: 650, scale: 1, color: '#ab693e' },
        { id: 'stall-cup', kind: 'cup', x: 868, y: 486, z: 670, scale: 0.8, color: '#e97748' },
        { id: 'raffle-box', kind: 'box', x: 1070, y: 624, z: 630, scale: 0.8, color: '#c99558', label: 'RAFFLE' },
        { id: 'corner-plant', kind: 'plant', x: 1190, y: 570, z: 590, scale: 1.05, color: '#368a62' }
      ]
    }),
  scene('restaurant-night-closing', 'Last call in the dining room',
    'After-hours restaurant staging around Old Bessie, a wiped table and a closing sign.',
    'restaurant night closing late shift two-hander', {
      location: 'restaurant', lighting: 'night',
      placements: [
        { actorId: 'closer', x: 480, y: 608, scale: 1 },
        { actorId: 'owner', x: 820, y: 608, scale: 1, flip: true }
      ],
      props: [
        { id: 'corner-plant', kind: 'plant', x: 130, y: 560, z: 570, scale: 1.1, color: '#368a62' },
        { id: 'bistro-table', kind: 'table', x: 310, y: 654, z: 640, scale: 0.9, color: '#8c5a3c' },
        { id: 'bistro-chair', kind: 'chair', x: 228, y: 622, z: 630, scale: 0.95, color: '#367e85', rotation: -6 },
        { id: 'stockpot', kind: 'pot', x: 646, y: 612, z: 660, scale: 1.05, color: '#e35643', label: 'SOUP' },
        { id: 'ladle', kind: 'ladle', x: 566, y: 470, z: 670, scale: 1.05, color: '#c9d4da' },
        { id: 'soup-bowl', kind: 'bowl', x: 716, y: 630, z: 665, scale: 1, color: '#f2e4c2', label: 'SOUP' },
        { id: 'closing-sign', kind: 'sign', x: 1070, y: 539, z: 620, scale: 0.95, color: '#963b52', label: 'LAST CALL' },
        { id: 'counter-lamp', kind: 'lamp', x: 1128, y: 580, z: 600, scale: 1, color: '#f4ba54' }
      ]
    }),
  scene('studio-day-news-desk', 'Daytime news desk',
    'Two-anchor studio desk with a counter, desktop phone, clipboard and a single microphone.',
    'studio day news desk anchor broadcast', {
      location: 'studio', lighting: 'day',
      placements: [
        { actorId: 'anchor-left', x: 420, y: 600, scale: 1 },
        { actorId: 'anchor-right', x: 860, y: 600, scale: 1, flip: true }
      ],
      props: [
        { id: 'corner-plant', kind: 'plant', x: 140, y: 560, z: 580, scale: 1.1, color: '#368a62' },
        { id: 'desk', kind: 'counter', x: 640, y: 664, z: 680, scale: 1.25, color: '#2f6265' },
        { id: 'desk-mic', kind: 'mic', x: 640, y: 456, z: 700, scale: 0.85, color: '#364366' },
        { id: 'script-clip', kind: 'clipboard', x: 520, y: 462, z: 705, scale: 0.85, color: '#a56d45', label: 'SCRIPT' },
        { id: 'tip-phone', kind: 'phone', x: 764, y: 460, z: 705, scale: 0.9, color: '#5f7f8f' }
      ]
    }),
  scene('cafe-dusk-date', 'Cafe window date',
    'A dusk two-seater by the arched window with matching cups, a low lamp and a plant.',
    'cafe dusk date two-seater conversation', {
      location: 'cafe', lighting: 'dusk',
      placements: [
        { actorId: 'guest-left', x: 420, y: 598, scale: 1 },
        { actorId: 'guest-right', x: 860, y: 598, scale: 1, flip: true }
      ],
      props: [
        { id: 'window-plant', kind: 'plant', x: 180, y: 556, z: 570, scale: 1.15, color: '#368a62' },
        { id: 'chair-left', kind: 'chair', x: 420, y: 620, z: 610, scale: 1, color: '#367e85' },
        { id: 'chair-right', kind: 'chair', x: 860, y: 620, z: 610, scale: 1, color: '#367e85' },
        { id: 'date-table', kind: 'table', x: 640, y: 644, z: 650, scale: 1, color: '#ab693e' },
        { id: 'cup-left', kind: 'cup', x: 600, y: 490, z: 680, scale: 0.82, color: '#e97748' },
        { id: 'cup-right', kind: 'cup', x: 680, y: 490, z: 680, scale: 0.82, color: '#f0c36b' },
        { id: 'date-lamp', kind: 'lamp', x: 1050, y: 575, z: 590, scale: 1.05, color: '#f4ba54' }
      ]
    }),
  scene('park-dusk-proposal', 'Proposal by the fountain',
    'Dusk park staging with a couple center, a ring box, a bouquet, a bench and an onlooker.',
    'park dusk proposal romantic bench onlooker', {
      location: 'park', lighting: 'dusk',
      placements: [
        { actorId: 'proposer', x: 540, y: 600, scale: 1 },
        { actorId: 'partner', x: 742, y: 600, scale: 1, flip: true },
        { actorId: 'onlooker', x: 1086, y: 590, scale: 0.9 }
      ],
      props: [
        { id: 'edge-plant', kind: 'plant', x: 88, y: 560, z: 570, scale: 1.1, color: '#368a62' },
        { id: 'park-bench', kind: 'bench', x: 196, y: 616, z: 600, scale: 1.1, color: '#824d36' },
        { id: 'bouquet', kind: 'bouquet', x: 640, y: 560, z: 730, scale: 0.95, color: '#8b5bb1' },
        { id: 'ring-box', kind: 'box', x: 700, y: 594, z: 735, scale: 0.55, color: '#b8324f', label: 'RING' },
        { id: 'balloons', kind: 'balloons', x: 978, y: 560, z: 605, scale: 1.05, color: '#e85243' },
        { id: 'path-lamp', kind: 'lamp', x: 1136, y: 576, z: 590, scale: 1.05, color: '#f4ba54' }
      ]
    }),
  scene('apartment-night-game-night', 'Game night at the apartment',
    'Night-time apartment gathering around a snack table with three seats and a board-game box.',
    'apartment night game-night friends table snacks', {
      location: 'apartment', lighting: 'night',
      placements: [
        { actorId: 'host', x: 420, y: 604, scale: 1 },
        { actorId: 'friend', x: 640, y: 590, scale: 0.96 },
        { actorId: 'guest', x: 860, y: 604, scale: 1, flip: true }
      ],
      props: [
        { id: 'sofa-plant', kind: 'plant', x: 168, y: 558, z: 575, scale: 1.1, color: '#368a62' },
        { id: 'chair-host', kind: 'chair', x: 420, y: 620, z: 610, scale: 1, color: '#367e85' },
        { id: 'chair-guest', kind: 'chair', x: 860, y: 620, z: 610, scale: 1, color: '#8a4f6d' },
        { id: 'game-table', kind: 'table', x: 640, y: 652, z: 655, scale: 1, color: '#ab693e' },
        { id: 'snack-bowl', kind: 'bowl', x: 640, y: 624, z: 680, scale: 1, color: '#f2e4c2', label: 'SNACKS' },
        { id: 'juice-carton', kind: 'carton', x: 596, y: 496, z: 690, scale: 1.05, color: '#f7f2e5', label: 'JUICE' },
        { id: 'game-box', kind: 'box', x: 770, y: 620, z: 665, scale: 0.8, color: '#5b6cc9', label: 'GAME' },
        { id: 'floor-lamp', kind: 'lamp', x: 1052, y: 576, z: 590, scale: 1.05, color: '#f4ba54' }
      ]
    }),
  scene('kitchen-night-service', 'Night service line',
    'A working kitchen during dinner service with stockpot, ladle, plated bowl, carton and steel appliances.',
    'kitchen night service dinner rush chef line-cook', {
      location: 'kitchen', lighting: 'night',
      placements: [
        { actorId: 'chef', x: 330, y: 600, scale: 1 },
        { actorId: 'server', x: 880, y: 600, scale: 1, flip: true }
      ],
      props: [
        { id: 'service-tray', kind: 'tray', x: 452, y: 488, z: 685, scale: 1.05, color: '#d9b56f' },
        { id: 'stockpot', kind: 'pot', x: 640, y: 612, z: 660, scale: 1.15, color: '#e35643', label: 'SOUP' },
        { id: 'ladle', kind: 'ladle', x: 556, y: 468, z: 680, scale: 1.1, color: '#c9d4da' },
        { id: 'plate-bowl', kind: 'bowl', x: 736, y: 630, z: 670, scale: 1.05, color: '#f2e4c2', label: 'SOUP' },
        { id: 'milk-carton', kind: 'carton', x: 884, y: 480, z: 690, scale: 1.1, color: '#f7f2e5', label: 'CREAM' },
        { id: 'dishwasher', kind: 'dishwasher', x: 1050, y: 555, z: 640, scale: 1.1, color: '#c6d3db' },
        { id: 'fridge', kind: 'fridge', x: 1150, y: 555, z: 645, scale: 1.05, color: '#d6e0e5', label: 'KEEP CLOSED' }
      ]
    }),
  scene('banquet-dusk-vows', 'Dusk vows at the banquet hall',
    'Wedding vows staging with an officiant between the couple, flanking bouquets, cake, tray and balloons.',
    'banquet dusk wedding vows ceremony couple', {
      location: 'banquet', lighting: 'dusk',
      placements: [
        { actorId: 'officiant', x: 640, y: 570, scale: 0.98 },
        { actorId: 'priya', x: 446, y: 602, scale: 1 },
        { actorId: 'theo', x: 836, y: 602, scale: 1, flip: true }
      ],
      props: [
        { id: 'chair-left', kind: 'chair', x: 446, y: 622, z: 605, scale: 1, color: '#8a6bb8' },
        { id: 'chair-right', kind: 'chair', x: 836, y: 622, z: 605, scale: 1, color: '#8a6bb8' },
        { id: 'bouquet-left', kind: 'bouquet', x: 292, y: 592, z: 620, scale: 1.1, color: '#8b5bb1' },
        { id: 'bouquet-right', kind: 'bouquet', x: 990, y: 592, z: 620, scale: 1.1, color: '#b84f8a' },
        { id: 'wedding-cake', kind: 'cake', x: 640, y: 620, z: 650, scale: 1.05, color: '#fff1dc', label: 'JUST MARRIED' },
        { id: 'champagne-tray', kind: 'tray', x: 760, y: 502, z: 700, scale: 1, color: '#d9b56f' },
        { id: 'balloons', kind: 'balloons', x: 1100, y: 560, z: 600, scale: 1.1, color: '#e85243' }
      ]
    })
];
