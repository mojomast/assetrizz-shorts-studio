// Declarative two-to-four performer interaction recipes. Each track is a
// normalized key list played over the interaction line; blocking metadata says
// how participants converge at the beat. Compiled by lib/creative-pack.mjs.
const k = (at, head = 0, rw = [0, 0], lw = [0, 0], ra = [0, 0], la = [0, 0], ease = 'smooth') =>
  ({ at, head_angle: head, right_wrist: rw, left_wrist: lw, right_ankle: ra, left_ankle: la, ease });

export const interactionRecipes = [
  {
    id: 'toast-clink', title: 'Toast clink', genre: 'talk', pattern: 'pair',
    summary: 'Two guests raise glasses, clink at the beat, sip in unison and set the glasses down.',
    tags: ['interaction', 'celebration', 'toast', 'partner', 'prop'],
    beat: 0.5, spacing: 150, open: 110, release: true,
    line: 'To the happy couple!',
    props: [
      { kind: 'cup', x: 624, y: 366, z: 820, scale: 1.35, color: '#e97748' },
      { kind: 'cup', x: 660, y: 362, z: 821, scale: 1.35, color: '#f0c36b' }
    ],
    tracks: [
      { role: 'host', keys: [
        k(0, 2, [-112, -64], [-118, -60]),
        k(0.18, -5, [-40, -192], [-116, -58]),
        k(0.5, -9, [168, -372], [-114, -56]),
        k(0.58, -6, [156, -388], [-114, -56]),
        k(0.72, -4, [160, -414], [-112, -54]),
        k(0.86, 2, [-24, -250], [-116, -58]),
        k(1, 2, [-112, -64], [-118, -60])
      ] },
      { role: 'guest', keys: [
        k(0, 2, [-118, -60], [-112, -64]),
        k(0.18, -5, [-116, -58], [-40, -192]),
        k(0.5, -9, [-114, -56], [-168, -366]),
        k(0.58, -6, [-114, -56], [-156, -382]),
        k(0.72, -4, [-112, -54], [-160, -408]),
        k(0.86, 2, [-116, -58], [-24, -246]),
        k(1, 2, [-118, -60], [-112, -64])
      ] }
    ]
  },
  {
    id: 'comfort-shoulder', title: 'Comforting shoulder', genre: 'talk', pattern: 'pair',
    summary: 'A supporter steps in, rests a hand on a friend’s far shoulder and pats twice while the friend wipes an eye.',
    tags: ['interaction', 'support', 'comfort', 'emotional', 'partner'],
    beat: 0.5, spacing: 165, open: 95, release: false,
    line: 'You did the right thing.',
    tracks: [
      { role: 'supporter', keys: [
        k(0, 0, [-64, -108], [-70, -104]),
        k(0.28, 6, [-36, -176], [-64, -100]),
        k(0.5, 9, [206, -318], [-58, -96]),
        k(0.62, 6, [224, -336], [-58, -96]),
        k(0.74, 8, [204, -310], [-58, -96]),
        k(0.86, 5, [222, -332], [-60, -98]),
        k(1, 5, [212, -322], [-60, -98])
      ] },
      { role: 'friend', keys: [
        k(0, 8, [-60, -120], [40, -112]),
        k(0.26, 16, [-58, -116], [46, -150]),
        k(0.5, 20, [-54, -112], [86, -322]),
        k(0.58, 17, [-54, -112], [72, -300]),
        k(0.72, 19, [-52, -110], [86, -326]),
        k(0.86, 12, [-56, -116], [24, -70]),
        k(1, 9, [-60, -120], [40, -112])
      ] }
    ]
  },
  {
    id: 'steady-catch', title: 'Steadying catch', genre: 'comedy', pattern: 'pair',
    summary: 'A stumbler pitches forward off balance and a partner lunges in to catch the forearm at the beat.',
    tags: ['interaction', 'support', 'action', 'rescue', 'partner'],
    beat: 0.45, spacing: 142, open: 128, release: true,
    line: 'Whoa, I have got you!',
    tracks: [
      { role: 'stumbler', keys: [
        k(0, -4, [20, -60], [-20, -60], [20, 0], [-20, 0]),
        k(0.22, -14, [120, -260], [-140, -220], [42, -20], [-20, -70]),
        k(0.4, -6, [160, -300], [-60, -140], [36, 0], [-46, -10]),
        k(0.5, 6, [176, -272], [-24, -76], [24, 0], [-42, 0]),
        k(0.64, -2, [150, -250], [36, -70], [26, 0], [-40, 0]),
        k(0.82, 2, [60, -120], [24, -54], [30, 0], [-36, 0]),
        k(1, 0, [8, -24], [8, -22], [28, 0], [-30, 0])
      ] },
      { role: 'catcher', keys: [
        k(0, 0, [-24, -80], [40, -70], [22, 0], [-24, 0]),
        k(0.24, -6, [-88, -140], [40, -58], [30, -10], [-42, -20]),
        k(0.45, -8, [-170, -278], [-8, -64], [40, 0], [-52, -18]),
        k(0.58, -5, [-184, -304], [-12, -68], [40, 0], [-54, -12]),
        k(0.78, -2, [-150, -252], [-18, -70], [36, 0], [-46, 0]),
        k(0.9, 2, [-70, -160], [-10, -30], [30, 0], [-38, 0]),
        k(1, 0, [-26, -84], [-8, -28], [28, 0], [-34, 0])
      ] }
    ]
  },
  {
    id: 'team-huddle', title: 'Team huddle', genre: 'game', pattern: 'group',
    summary: 'Four teammates close shoulder to shoulder, bounce twice on the chant and break outward with arms thrown high.',
    tags: ['interaction', 'sports', 'team', 'group', 'celebration'],
    beat: 0.45, spacing: 112, open: 58, release: true,
    line: 'Hands in! One, two, break!',
    tracks: [
      { role: 'captain', keys: [
        k(0, -4, [-70, -140], [-110, -100]),
        k(0.32, 6, [60, -210], [-150, -160]),
        k(0.45, 12, [150, -236], [-176, -196]),
        k(0.54, 8, [140, -228], [-168, -188]),
        k(0.64, 13, [152, -240], [-178, -198]),
        k(0.74, 8, [140, -226], [-168, -186]),
        k(0.9, -8, [-30, -360], [-120, -420]),
        k(1, -6, [-40, -420], [-130, -470])
      ] },
      { role: 'wing-left', keys: [
        k(0, -2, [-60, -120], [50, -150]),
        k(0.32, 8, [-130, -196], [120, -214]),
        k(0.45, 14, [-172, -214], [166, -240]),
        k(0.54, 9, [-162, -204], [156, -230]),
        k(0.64, 15, [-174, -216], [168, -242]),
        k(0.74, 9, [-162, -204], [156, -230]),
        k(0.9, -6, [-70, -400], [80, -410]),
        k(1, -8, [-60, -450], [70, -460])
      ] },
      { role: 'center', keys: [
        k(0, 2, [40, -140], [-40, -140]),
        k(0.32, 10, [140, -214], [-140, -214]),
        k(0.45, 17, [172, -238], [-172, -238]),
        k(0.54, 11, [160, -226], [-160, -226]),
        k(0.64, 18, [174, -242], [-174, -242]),
        k(0.74, 11, [160, -226], [-160, -226]),
        k(0.9, -8, [120, -430], [-120, -430]),
        k(1, -10, [130, -480], [-130, -480])
      ] },
      { role: 'wing-right', keys: [
        k(0, -2, [-50, -150], [60, -120]),
        k(0.32, 8, [-120, -214], [130, -196]),
        k(0.45, 14, [-166, -240], [172, -214]),
        k(0.54, 9, [-156, -230], [162, -204]),
        k(0.64, 15, [-168, -242], [174, -216]),
        k(0.74, 9, [-156, -230], [162, -204]),
        k(0.9, -6, [-80, -410], [70, -400]),
        k(1, -8, [-70, -460], [60, -450])
      ] }
    ]
  },
  {
    id: 'whisper-aside', title: 'Whisper aside', genre: 'comedy', pattern: 'pair',
    summary: 'One performer shields a whisper, the listener leans in, then recoils wide-eyed at the secret.',
    tags: ['interaction', 'secret', 'comedy', 'dialogue', 'partner'],
    beat: 0.48, spacing: 128, open: 88, release: true,
    line: 'Not a word to the inspector.',
    tracks: [
      { role: 'whisperer', keys: [
        k(0, 2, [-40, -110], [-30, -80]),
        k(0.2, 6, [-84, -300], [-40, -84]),
        k(0.48, 12, [-118, -372], [-52, -92]),
        k(0.58, 10, [-106, -356], [-52, -92]),
        k(0.68, 12, [-120, -374], [-52, -92]),
        k(0.86, 0, [-40, -130], [-24, -54]),
        k(1, -2, [6, -34], [-4, -24])
      ] },
      { role: 'listener', keys: [
        k(0, 4, [-46, -90], [30, -70]),
        k(0.22, 8, [-56, -110], [70, -280]),
        k(0.48, 15, [-52, -104], [88, -328]),
        k(0.6, 17, [-50, -100], [90, -332]),
        k(0.72, -14, [-120, -260], [140, -240], [30, 0], [-38, -18]),
        k(0.84, -6, [-40, -90], [30, -60], [16, 0], [-26, 0]),
        k(1, 0, [-8, -24], [8, -22])
      ] }
    ]
  },
  {
    id: 'arm-in-arm-walk', title: 'Arm-in-arm walk', genre: 'talk', pattern: 'pair',
    summary: 'Two companions link inner arms and stroll two synchronized steps while chatting. Pair with a shared travel path.',
    tags: ['interaction', 'support', 'walk', 'warmth', 'partner'],
    beat: 0.35, spacing: 118, open: 72, release: false,
    line: 'Shall we take the long way around?',
    tracks: [
      { role: 'escort', keys: [
        k(0, -2, [96, -152], [-70, -124], [24, 0], [-34, -30]),
        k(0.14, 2, [132, -236], [-64, -118], [26, 0], [-44, -96]),
        k(0.35, 4, [136, -244], [-58, -112], [34, -62], [-32, 0]),
        k(0.52, 0, [128, -232], [-60, -114], [26, 0], [-36, -70]),
        k(0.68, -2, [138, -246], [-58, -110], [36, -64], [-30, 0]),
        k(0.84, 2, [130, -234], [-62, -116], [24, 0], [-42, -58]),
        k(1, -2, [96, -152], [-70, -124], [24, 0], [-34, -30])
      ] },
      { role: 'partner', keys: [
        k(0, -2, [-68, -122], [92, -150], [-32, -30], [24, 0]),
        k(0.14, 2, [-62, -116], [126, -234], [-44, -94], [22, 0]),
        k(0.35, 4, [-56, -110], [134, -242], [-30, 0], [30, -62]),
        k(0.52, 0, [-58, -112], [126, -230], [-34, -68], [22, 0]),
        k(0.68, -2, [-56, -108], [136, -244], [-28, 0], [32, -64]),
        k(0.84, 2, [-60, -114], [128, -232], [-40, -56], [20, 0]),
        k(1, -2, [-68, -122], [92, -150], [-32, -30], [24, 0])
      ] }
    ]
  },
  {
    id: 'group-photo-pose', title: 'Group photo pose', genre: 'comedy', pattern: 'group',
    summary: 'Three guests squeeze into a tight line, drape arms around each other and freeze for the flash before relaxing.',
    tags: ['interaction', 'group', 'pose', 'celebration', 'comedy'],
    beat: 0.4, spacing: 136, open: 82, release: false,
    line: 'Everyone squeeze in and say chowder!',
    tracks: [
      { role: 'left-guest', keys: [
        k(0, 0, [-20, -40], [-24, -40]),
        k(0.24, -2, [110, -210], [-70, -150]),
        k(0.4, -4, [158, -252], [-112, -188]),
        k(0.5, -6, [150, -244], [-104, -180]),
        k(0.74, -6, [150, -244], [-104, -180]),
        k(0.86, -2, [152, -246], [-108, -184]),
        k(1, -2, [156, -250], [-106, -180])
      ] },
      { role: 'center-guest', keys: [
        k(0, 2, [-50, -100], [50, -100]),
        k(0.24, 0, [-110, -300], [110, -300]),
        k(0.4, -4, [-160, -380], [160, -380]),
        k(0.5, -8, [-176, -396], [176, -396]),
        k(0.74, -8, [-176, -396], [176, -396]),
        k(0.86, 0, [-148, -360], [148, -360]),
        k(1, -2, [-160, -372], [160, -372])
      ] },
      { role: 'right-guest', keys: [
        k(0, 0, [24, -40], [20, -40]),
        k(0.24, -2, [70, -150], [-110, -210]),
        k(0.4, -4, [112, -188], [-158, -252]),
        k(0.5, -6, [104, -180], [-150, -244]),
        k(0.74, -6, [104, -180], [-150, -244]),
        k(0.86, -2, [108, -184], [-152, -246]),
        k(1, -2, [106, -180], [-156, -250])
      ] }
    ]
  },
  {
    id: 'dance-dip', title: 'Dance dip', genre: 'game', pattern: 'pair',
    summary: 'A lead lifts a joined hand, turns the follower under it and catches a low backward dip at the beat.',
    tags: ['interaction', 'dance', 'celebration', 'partner', 'music'],
    beat: 0.55, spacing: 132, open: 104, release: true,
    line: 'May I have this dance?',
    tracks: [
      { role: 'lead', keys: [
        k(0, -2, [-30, -80], [30, -70]),
        k(0.22, -4, [120, -380], [-20, -100]),
        k(0.42, -2, [168, -452], [30, -120]),
        k(0.55, -8, [172, -430], [118, -262], [-10, 0], [-30, -14]),
        k(0.68, -6, [168, -418], [112, -252], [-10, 0], [-30, -14]),
        k(0.84, 0, [90, -300], [-20, -100], [18, 0], [-24, 0]),
        k(1, 0, [8, -36], [-8, -24], [24, 0], [-24, 0])
      ] },
      { role: 'follower', keys: [
        k(0, -2, [-30, -70], [30, -80]),
        k(0.22, -6, [10, -100], [-130, -390]),
        k(0.42, -8, [40, -130], [-166, -448]),
        k(0.55, -20, [124, -262], [-164, -418], [26, -12], [-38, 0]),
        k(0.68, -17, [116, -250], [-160, -410], [26, -12], [-38, 0]),
        k(0.84, -4, [18, -96], [-70, -220], [22, 0], [-28, 0]),
        k(1, 0, [8, -24], [-8, -36], [22, 0], [-24, 0])
      ] }
    ]
  },
  {
    id: 'heavy-lift-duo', title: 'Two-person heavy lift', genre: 'comedy', pattern: 'pair',
    summary: 'Two carriers crouch on opposite sides of a crate, lift in unison on the beat and shuffle two loaded steps.',
    tags: ['interaction', 'support', 'work', 'carry', 'prop'],
    beat: 0.45, spacing: 170, open: 112, release: false,
    line: 'One, two, lift!',
    props: [{ kind: 'box', x: 640, y: 606, z: 720, scale: 1.05, color: '#c99558', label: 'FRAGILE' }],
    tracks: [
      { role: 'lifter-left', keys: [
        k(0, 4, [-20, -70], [30, -70], [30, 0], [-30, 0]),
        k(0.2, 18, [100, -150], [-10, -140], [46, -6], [-46, -6]),
        k(0.45, 10, [126, -236], [24, -226], [34, -16], [-40, -4]),
        k(0.6, 4, [122, -246], [20, -236], [34, 0], [-42, -26]),
        k(0.72, 8, [124, -242], [22, -232], [38, -34], [-40, 0]),
        k(0.86, 4, [122, -246], [20, -236], [34, 0], [-44, -20]),
        k(1, 4, [120, -240], [22, -232], [36, 0], [-36, 0])
      ] },
      { role: 'lifter-right', keys: [
        k(0, 4, [30, -70], [-20, -70], [-30, 0], [30, 0]),
        k(0.2, 18, [-10, -140], [100, -150], [-46, -6], [46, -6]),
        k(0.45, 10, [24, -226], [-126, -236], [-36, -8], [34, -14]),
        k(0.6, 4, [20, -236], [-122, -246], [-42, -24], [36, 0]),
        k(0.72, 8, [22, -232], [-124, -242], [-40, 0], [38, -34]),
        k(0.86, 4, [20, -236], [-122, -246], [-44, -20], [34, 0]),
        k(1, 4, [22, -232], [-120, -240], [-36, 0], [36, 0])
      ] }
    ]
  },
  {
    id: 'back-slap-congrats', title: 'Back-slap congratulations', genre: 'comedy', pattern: 'pair',
    summary: 'A handshake turns into a warm pull-in with two hearty back slaps while the winner laughs and straightens up.',
    tags: ['interaction', 'celebration', 'sportsmanship', 'support', 'partner'],
    beat: 0.5, spacing: 160, open: 102, release: true,
    line: 'Congratulations, you earned every point!',
    tracks: [
      { role: 'congratulator', keys: [
        k(0, 0, [-30, -70], [-24, -60]),
        k(0.24, -2, [118, -212], [-20, -100]),
        k(0.5, -6, [176, -268], [148, -296], [16, 0], [-24, 0]),
        k(0.58, 4, [172, -260], [132, -278], [16, 0], [-24, 0]),
        k(0.66, -4, [176, -270], [152, -300], [16, 0], [-24, 0]),
        k(0.74, 4, [170, -258], [134, -276], [16, 0], [-24, 0]),
        k(0.88, -2, [60, -150], [-18, -80], [8, 0], [-12, 0]),
        k(1, 0, [8, -34], [-6, -24])
      ] },
      { role: 'winner', keys: [
        k(0, 0, [-24, -60], [-30, -70]),
        k(0.24, -2, [-20, -100], [-118, -212]),
        k(0.5, 6, [46, -140], [-174, -266], [22, 0], [-26, 0]),
        k(0.58, 12, [52, -150], [-168, -258], [22, 0], [-26, 0]),
        k(0.66, 4, [46, -140], [-174, -268], [22, 0], [-26, 0]),
        k(0.74, 12, [52, -150], [-168, -258], [22, 0], [-26, 0]),
        k(0.88, 0, [18, -80], [-60, -150], [10, 0], [-14, 0]),
        k(1, 0, [8, -24], [-8, -34])
      ] }
    ]
  },
  {
    id: 'mirror-imitation', title: 'Mirror imitation', genre: 'comedy', pattern: 'pair',
    summary: 'One performer waves, points and strikes a hands-on-hips pose; the partner copies each move a beat late and freezes caught out.',
    tags: ['interaction', 'comedy', 'mime', 'imitation', 'partner'],
    beat: 0.5, spacing: 190, open: 124, release: false,
    line: 'Stop copying me!',
    tracks: [
      { role: 'leader', keys: [
        k(0, 0, [-30, -70], [-30, -70]),
        k(0.14, -4, [150, -442], [-40, -90]),
        k(0.24, -4, [80, -420], [-40, -90]),
        k(0.36, -6, [210, -350], [-60, -110]),
        k(0.46, -6, [208, -342], [-60, -110]),
        k(0.56, -8, [-70, -92], [70, -92]),
        k(0.7, -8, [-70, -92], [70, -92]),
        k(0.84, 2, [-4, -60], [4, -58]),
        k(1, 6, [0, -40], [0, -40])
      ] },
      { role: 'mirror', keys: [
        k(0, 0, [-30, -70], [-30, -70]),
        k(0.22, -4, [150, -442], [-40, -90]),
        k(0.32, -4, [80, -420], [-40, -90]),
        k(0.44, -6, [210, -350], [-60, -110]),
        k(0.54, -6, [208, -342], [-60, -110]),
        k(0.64, -8, [-70, -92], [70, -92]),
        k(0.78, -8, [-70, -92], [70, -92]),
        k(0.88, 2, [140, -300], [-30, -80]),
        k(0.94, 6, [0, -50], [-4, -46]),
        k(1, 4, [-14, -58], [10, -54])
      ] }
    ]
  },
  {
    id: 'double-high-five', title: 'Double high-five team-up', genre: 'game', pattern: 'group',
    summary: 'Two flankers hold their palms high while the center player jumps and slaps both hands at the beat, then all celebrate.',
    tags: ['interaction', 'sports', 'celebration', 'group', 'partner'],
    beat: 0.52, spacing: 158, open: 98, release: true,
    line: 'Up top, both of you!',
    tracks: [
      { role: 'left-teammate', keys: [
        k(0, 2, [-40, -100], [-26, -70]),
        k(0.28, -4, [164, -480], [-30, -78]),
        k(0.46, -6, [198, -506], [-30, -78], [14, 0], [-22, 0]),
        k(0.52, -4, [186, -510], [-30, -78], [14, 0], [-22, 0]),
        k(0.6, 2, [152, -456], [-32, -80], [8, 0], [-18, 0]),
        k(0.74, -6, [168, -498], [-34, -86]),
        k(0.86, -4, [80, -360], [-46, -110]),
        k(1, -2, [140, -444], [-40, -90])
      ] },
      { role: 'center', keys: [
        k(0, 4, [-40, -90], [40, -90], [22, 0], [-22, 0]),
        k(0.3, 14, [-70, -160], [70, -160], [26, -16], [-26, -16]),
        k(0.52, -8, [206, -498], [-206, -498], [26, -58], [-26, -58]),
        k(0.62, -4, [190, -470], [-190, -470], [24, 0], [-24, 0]),
        k(0.76, -10, [214, -506], [-214, -506], [24, 0], [-24, 0]),
        k(0.9, -4, [160, -430], [-160, -430], [22, 0], [-22, 0]),
        k(1, 0, [-20, -70], [20, -70], [22, 0], [-22, 0])
      ] },
      { role: 'right-teammate', keys: [
        k(0, 2, [-26, -70], [-40, -100]),
        k(0.28, -4, [-30, -78], [-164, -480]),
        k(0.46, -6, [-30, -78], [-198, -506], [-14, 0], [22, 0]),
        k(0.52, -4, [-30, -78], [-186, -510], [-14, 0], [22, 0]),
        k(0.6, 2, [-32, -80], [-152, -456], [-8, 0], [18, 0]),
        k(0.74, -6, [-34, -86], [-168, -498]),
        k(0.86, -4, [-46, -110], [-80, -360]),
        k(1, -2, [-40, -90], [-140, -444])
      ] }
    ]
  }
];
