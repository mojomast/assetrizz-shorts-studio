import { normalizeMotion } from '../motions.mjs';
import { motionKeys, packItem } from './shared.mjs';

function motion(id, name, description, tags, duration, loop, beats) {
  return packItem('motion', id, name, description, tags,
    normalizeMotion({ id, name, duration, loop, keys: motionKeys(beats) }));
}

// 24 distinctly authored motions: 4 held poses, 5 emotional reactions,
// 4 locomotion loops, 3 physical-comedy bits, 3 listening/working loops,
// 2 seated gestures and 3 sports/dance/action clips.
export const expressiveMotions = [
  // Held expressive poses.
  motion('proud-hands-hips', 'Proud stance',
    'Plant both hands on the hips, lift the chin and settle into a held power pose.',
    'pose confidence stance proud', 3.0, false, [
      [0],
      [14, 4, [-18, -20], [-16, -22], [18, 0], [-18, 0]],
      [32, -8, [-72, -98], [74, -100], [34, 0], [-34, 0]],
      [48, -13, [-86, -94], [88, -96], [34, 0], [-34, 0]],
      [58, -11, [-84, -90], [86, -92], [34, 0], [-34, 0]],
      [76, -14, [-88, -96], [90, -98], [34, 0], [-34, 0]],
      [100, -12, [-86, -94], [88, -96], [34, 0], [-34, 0]]
    ]),
  motion('dramatic-point', 'Dramatic accusation',
    'Draw the arm back, then thrust a high accusing point across the stage with the off arm swept behind. Ends on the held point.',
    'pose drama gesture point accuse', 2.7, false, [
      [0],
      [14, 6, [-42, -70], [-26, -34]],
      [30, 12, [-88, -150], [-70, -96], [22, 0], [-30, 0]],
      [44, -10, [-24, -290], [-168, -204], [42, -18], [-32, 0]],
      [52, -14, [246, -394], [-206, -226], [46, 0], [-36, 0]],
      [64, -12, [258, -406], [-214, -236], [46, 0], [-36, 0]],
      [80, -9, [238, -390], [-202, -222], [46, 0], [-36, 0]],
      [100, -8, [226, -380], [-196, -214], [46, 0], [-36, 0]]
    ]),
  motion('chin-stroke-think', 'Chin-stroke ponder',
    'Cup one elbow with the off hand and stroke the chin twice while the head tilts between two ideas. Holds the thinking pose.',
    'pose think gesture ponder chin', 3.2, false, [
      [0],
      [16, 6, [-54, -122], [26, -38]],
      [34, 10, [-128, -286], [46, -158]],
      [46, 15, [-158, -330], [62, -176]],
      [56, 10, [-142, -310], [62, -176]],
      [68, 16, [-162, -334], [62, -176]],
      [82, 12, [-158, -328], [62, -176]],
      [100, 11, [-160, -330], [62, -176]]
    ]),
  motion('victory-salute', 'Victory salute',
    'Pump once low, then throw a two-finger victory salute high with the free hand on the hip and hold it.',
    'pose celebrate sports victory salute', 2.4, false, [
      [0],
      [12, 4, [-24, -38], [-16, -22], [20, 0], [-20, 0]],
      [22, 6, [64, -148], [-36, -52], [24, 0], [-24, 0]],
      [34, -8, [268, -512], [-78, -104], [32, 0], [-28, 0]],
      [46, -13, [274, -566], [-82, -112], [32, 0], [-28, 0]],
      [60, -10, [262, -536], [-82, -112], [32, 0], [-28, 0]],
      [74, -14, [276, -572], [-82, -112], [32, 0], [-28, 0]],
      [100, -13, [272, -566], [-82, -112], [32, 0], [-28, 0]]
    ]),

  // Emotional reactions.
  motion('jaw-drop-freeze', 'Jaw-drop freeze',
    'Gasp, bring both hands to the cheeks and freeze on tiptoe for a long beat before a tiny disbelieving tilt.',
    'reaction shock surprise freeze gasp', 2.2, false, [
      [0],
      [10, 2, [-16, -28], [-14, -26]],
      [22, -4, [-92, -300], [70, -280], [20, -8], [-20, -8]],
      [32, -12, [-124, -420], [104, -414], [24, -14], [-24, -14]],
      [46, -14, [-130, -432], [110, -426], [24, -14], [-24, -14]],
      [64, -14, [-130, -432], [110, -426], [24, -14], [-24, -14]],
      [78, -17, [-128, -428], [108, -422], [24, -14], [-24, -14]],
      [100, -15, [-128, -428], [108, -422], [24, -14], [-24, -14]]
    ]),
  motion('cringe-recoil', 'Cringe recoil',
    'Pull back with both palms pushing the sight away, one heel lifting as the shoulders shrink from the cringe.',
    'reaction disgust cringe recoil pull-away', 2.5, false, [
      [0],
      [10, -4, [-20, -30], [-22, -28]],
      [22, -8, [62, -168], [52, -160], [18, 0], [-12, 0]],
      [36, -16, [152, -252], [-140, -240], [26, 0], [-34, -14]],
      [50, -19, [178, -276], [-162, -260], [30, 0], [-42, 0]],
      [64, -16, [160, -260], [-150, -244], [30, 0], [-42, 0]],
      [78, -9, [86, -182], [88, -172], [18, 0], [-28, 0]],
      [100, -2, [16, -44], [18, -40], [4, 0], [-8, 0]]
    ]),
  motion('happy-cry-dab', 'Happy-cry dab',
    'Lift the chest on a sob, dab each eye with the back of a wrist and fan the face with the other hand before settling.',
    'reaction joy emotional cry dab', 3.0, false, [
      [0],
      [14, 3, [-18, -28], [-18, -28]],
      [26, -8, [58, -214], [-38, -150], [12, -8], [-12, -8]],
      [40, -12, [-108, -386], [64, -202], [18, 0], [-18, 0]],
      [52, -6, [-118, -394], [58, -196], [18, 0], [-18, 0]],
      [64, -13, [-104, -380], [-70, -212], [18, 0], [-18, 0]],
      [78, -9, [36, -152], [-64, -248], [14, 0], [-14, 0]],
      [90, -5, [-46, -356], [26, -86], [10, 0], [-10, 0]],
      [100, 0, [8, -40], [-10, -24]]
    ]),
  motion('suspicious-squint', 'Suspicious squint',
    'Lean toward the speaker, shade the eyes with one hand like a visor, plant the other on the hip and hold a slow squint.',
    'reaction doubt listener squint suspicious', 2.8, false, [
      [0],
      [16, 2, [-12, -24], [-14, -22]],
      [28, 10, [-84, -352], [42, -84], [16, 0], [-20, 0]],
      [44, 15, [-118, -360], [56, -92], [24, 0], [-22, 0]],
      [58, 10, [-150, -352], [56, -92], [24, 0], [-22, 0]],
      [74, 16, [-126, -362], [58, -94], [24, 0], [-22, 0]],
      [100, 13, [-132, -358], [56, -92], [24, 0], [-22, 0]]
    ]),
  motion('fuming-fists', 'Fuming fists',
    'Coil both fists at chest height and shake with alternating tremors, then exhale sharply and let the arms drop.',
    'reaction anger fume tremble fists', 2.6, false, [
      [0],
      [16, -4, [42, -40], [-42, -40], [26, 0], [-26, 0]],
      [28, -8, [64, -146], [-58, -132], [30, 0], [-30, 0]],
      [34, -6, [72, -152], [-50, -138], [30, 0], [-30, 0]],
      [40, -10, [56, -140], [-66, -150], [30, 0], [-30, 0]],
      [46, -6, [72, -152], [-50, -138], [30, 0], [-30, 0]],
      [52, -10, [56, -140], [-66, -150], [30, 0], [-30, 0]],
      [60, -12, [70, -156], [-64, -150], [30, 0], [-30, 0]],
      [72, 8, [48, -172], [-48, -170], [30, 0], [-30, 0]],
      [82, 4, [66, -152], [-60, -142], [30, 0], [-30, 0]],
      [100, 0, [24, -46], [-24, -42], [22, 0], [-22, 0]]
    ]),

  // Locomotion variations (all loops close exactly on their opening pose).
  motion('strut-walk', 'Strut walk',
    'A confident high-step strut with wide arm swings and the chin carried high. Add a travel path to move across stage.',
    'locomotion walk strut loop confident', 1.8, true, [
      [0, -8, [-46, -92], [-172, -252], [46, -10], [-36, 0]],
      [13, -11, [-20, -142], [-92, -182], [68, -96], [-32, 0]],
      [26, -7, [92, -182], [-18, -112], [58, 0], [-28, 0]],
      [38, -6, [172, -246], [46, -96], [46, 0], [-40, -22]],
      [50, -8, [46, -92], [172, -252], [36, 0], [-46, -10]],
      [63, -11, [20, -142], [92, -182], [32, 0], [-68, -96]],
      [76, -7, [18, -112], [-92, -182], [30, 0], [-58, 0]],
      [88, -6, [-46, -96], [-172, -246], [40, -22], [-46, 0]],
      [100, -8, [-46, -92], [-172, -252], [46, -10], [-36, 0]]
    ]),
  motion('parade-march', 'Parade march',
    'Crisp high-knee marching in place with pumping elbows and a proud little head bob.',
    'locomotion march loop sports parade', 1.4, true, [
      [0, 0, [-84, -180], [36, -96], [40, 0], [-36, 0]],
      [12, 4, [44, -92], [-92, -206], [48, -150], [-36, 0]],
      [25, -2, [-24, -140], [-24, -140], [40, 0], [-36, 0]],
      [38, 0, [-42, -128], [40, -160], [40, 0], [-40, -40]],
      [50, 0, [-36, -96], [84, -180], [36, 0], [-40, 0]],
      [62, 4, [92, -206], [-44, -92], [36, 0], [-48, -150]],
      [75, -2, [24, -140], [24, -140], [36, 0], [-40, 0]],
      [88, 0, [-40, -160], [42, -128], [40, -40], [-36, 0]],
      [100, 0, [-84, -180], [36, -96], [40, 0], [-36, 0]]
    ]),
  motion('backpedal-shuffle', 'Backpedal shuffle',
    'Lean back on the heels and paddle quick guarding steps in reverse, wrists up and ready.',
    'locomotion backpedal shuffle loop action retreat', 1.6, true, [
      [0, -8, [70, -190], [-64, -184], [42, -16], [-42, -12]],
      [13, -10, [58, -164], [-76, -204], [56, -64], [-38, 0]],
      [25, -7, [76, -202], [-56, -168], [48, -26], [-40, -8]],
      [38, -9, [60, -176], [-70, -196], [40, 0], [-48, -30]],
      [50, -8, [64, -184], [-70, -190], [42, -12], [-42, -16]],
      [63, -10, [76, -204], [-58, -164], [38, 0], [-56, -64]],
      [75, -7, [56, -168], [-76, -202], [40, -8], [-48, -26]],
      [88, -9, [70, -196], [-60, -176], [48, -30], [-40, 0]],
      [100, -8, [70, -190], [-64, -184], [42, -16], [-42, -12]]
    ]),
  motion('hobble-limp', 'Hobble limp',
    'Favour a stiff right leg with two uneven hops, one hand braced on the thigh and the free arm flailing for balance.',
    'locomotion limp loop comedy hobble', 2.2, true, [
      [0, 6, [-84, -76], [-128, -184], [30, 0], [-34, 0]],
      [15, 12, [-92, -92], [-166, -236], [32, -14], [-44, -92]],
      [30, 8, [-86, -84], [-136, -196], [34, -4], [-58, -18]],
      [44, 13, [-94, -96], [-152, -212], [30, -10], [-38, 0]],
      [58, 4, [-80, -70], [-116, -164], [34, -6], [-52, -84]],
      [72, 11, [-92, -90], [-152, -206], [46, -28], [-36, 0]],
      [86, 9, [-88, -82], [-138, -188], [40, -10], [-34, -6]],
      [100, 6, [-84, -76], [-128, -184], [30, 0], [-34, 0]]
    ]),

  // Physical comedy.
  motion('hot-potato-juggle', 'Hot-potato juggle',
    'Toss an invisible hot potato hand to hand, bounce on the toes, then fumble and trap it low.',
    'comedy mime juggle hot-potato fumble', 2.2, false, [
      [0],
      [10, 4, [-46, -78], [-64, -52], [22, -14], [-22, -14]],
      [20, -4, [122, -252], [-74, -156], [26, 0], [-26, 0]],
      [32, 2, [-96, -332], [138, -214], [22, -20], [-22, -20]],
      [44, -6, [156, -262], [-92, -356], [26, 0], [-26, 0]],
      [56, 3, [-104, -374], [148, -244], [22, -24], [-22, -24]],
      [68, -8, [168, -330], [-86, -206], [26, -8], [-26, -8]],
      [82, 6, [-42, -74], [36, -58], [24, 0], [-24, 0]],
      [92, 1, [100, -352], [-94, -316], [20, -16], [-20, -16]],
      [100, 0, [-18, -32], [18, -30]]
    ]),
  motion('tightrope-wobble', 'Tightrope wobble',
    'Stretch both arms like a balance pole and inch along an invisible wire with counter-tilting head and shuffling ankles.',
    'comedy balance wobble tightrope mime', 2.6, true, [
      [0, -4, [230, -262], [-222, -270], [26, 0], [-26, 0]],
      [15, -10, [262, -338], [-188, -246], [-18, -18], [10, 0]],
      [30, 6, [172, -248], [-268, -328], [14, 0], [-34, -14]],
      [45, -9, [262, -330], [-180, -252], [-16, -10], [12, 0]],
      [60, 7, [180, -250], [-260, -334], [16, 0], [-34, -12]],
      [75, -8, [254, -324], [-190, -248], [-18, -16], [12, 0]],
      [90, 4, [224, -258], [-236, -268], [18, 0], [-24, 0]],
      [100, -4, [230, -262], [-222, -270], [26, 0], [-26, 0]]
    ]),
  motion('invisible-door', 'Invisible door',
    'Plant the feet, push an invisible door with both palms, strain until it gives way, stumble through and straighten up embarrassed.',
    'comedy mime door push stumble', 2.5, false, [
      [0],
      [12, 6, [98, -184], [-94, -178], [18, 0], [-18, 0]],
      [26, 12, [152, -256], [-148, -250], [28, 0], [-28, 0]],
      [40, 18, [168, -270], [-164, -262], [34, -8], [-34, -8]],
      [52, 20, [174, -276], [-170, -266], [36, -10], [-36, -10]],
      [60, 26, [86, -92], [-80, -88], [54, -38], [-40, 0]],
      [70, 14, [212, -228], [-198, -214], [46, 0], [-46, 0]],
      [82, 2, [64, -152], [-62, -148], [34, 0], [-34, 0]],
      [94, -4, [22, -62], [-20, -58], [26, 0], [-26, 0]],
      [100, -2, [10, -24], [-10, -22], [24, 0], [-24, 0]]
    ]),

  // Listening and working loops.
  motion('attentive-listen-loop', 'Attentive listen loop',
    'Cup one hand behind the ear, lean toward the speaker and answer with two small timely nods. Loops seamlessly.',
    'listener loop attentive listening nod', 3.6, true, [
      [0, 6, [-64, -206], [18, -62], [18, 0], [-18, 0]],
      [18, 11, [-88, -268], [24, -64], [22, 0], [-20, 0]],
      [32, 7, [-84, -262], [22, -62], [20, 0], [-18, 0]],
      [46, 13, [-92, -272], [28, -68], [24, 0], [-22, 0]],
      [60, 8, [-82, -260], [22, -62], [20, 0], [-18, 0]],
      [76, 12, [-88, -268], [24, -64], [22, 0], [-20, 0]],
      [90, 7, [-70, -222], [20, -62], [18, 0], [-18, 0]],
      [100, 6, [-64, -206], [18, -62], [18, 0], [-18, 0]]
    ]),
  motion('typing-desk-loop', 'Typing at the desk',
    'Both hands tap low in alternating bursts while the head scans between screens. Pair with a seated lower body.',
    'work loop seated typing desk office', 1.8, true, [
      [0, 6, [22, -64], [-24, -62], [74, -152], [-44, -146]],
      [10, 8, [20, -80], [-26, -58], [74, -152], [-44, -146]],
      [20, 5, [24, -60], [-22, -82], [74, -152], [-44, -146]],
      [30, 7, [22, -82], [-24, -60], [74, -152], [-44, -146]],
      [41, 4, [20, -58], [-26, -80], [74, -152], [-44, -146]],
      [52, 7, [24, -80], [-22, -60], [74, -152], [-44, -146]],
      [62, 9, [22, -62], [-24, -82], [74, -152], [-44, -146]],
      [72, 5, [20, -80], [-26, -60], [74, -152], [-44, -146]],
      [82, 7, [24, -58], [-22, -78], [74, -152], [-44, -146]],
      [92, 6, [22, -64], [-24, -62], [74, -152], [-44, -146]],
      [100, 6, [22, -64], [-24, -62], [74, -152], [-44, -146]]
    ]),
  motion('stirring-pot-loop', 'Stirring the pot',
    'Lean over a pot and stir one full slow clockwise circle with the right hand while the left steadies the rim. Loops seamlessly.',
    'work loop cooking kitchen stir pot', 2.0, true, [
      [0, 13, [128, -242], [-84, -234], [26, 0], [-26, 0]],
      [12, 15, [108, -178], [-82, -236], [26, 0], [-26, 0]],
      [25, 13, [60, -154], [-86, -234], [26, 0], [-26, 0]],
      [37, 16, [12, -178], [-82, -236], [26, 0], [-26, 0]],
      [50, 13, [-12, -242], [-84, -234], [26, 0], [-26, 0]],
      [62, 15, [10, -304], [-82, -236], [26, 0], [-26, 0]],
      [75, 13, [60, -328], [-86, -234], [26, 0], [-26, 0]],
      [87, 16, [110, -304], [-82, -236], [26, 0], [-26, 0]],
      [100, 13, [128, -242], [-84, -234], [26, 0], [-26, 0]]
    ]),

  // Seated gestures.
  motion('seated-wave', 'Seated greeting wave',
    'Keep the legs folded in a seated stance and raise one hand for three friendly waves before returning it to the lap.',
    'seated gesture greeting wave hello', 2.2, false, [
      [0, 0, [-118, -48], [-122, -46], [80, -160], [-30, -156]],
      [16, -4, [-40, -170], [-120, -46], [80, -160], [-30, -156]],
      [28, -8, [176, -498], [-120, -46], [80, -160], [-30, -156]],
      [40, -5, [112, -486], [-120, -46], [80, -160], [-30, -156]],
      [52, -9, [184, -506], [-120, -46], [80, -160], [-30, -156]],
      [64, -5, [112, -486], [-120, -46], [80, -160], [-30, -156]],
      [76, -8, [176, -498], [-120, -46], [80, -160], [-30, -156]],
      [90, 2, [-58, -160], [-120, -46], [80, -160], [-30, -156]],
      [100, 0, [-118, -48], [-122, -46], [80, -160], [-30, -156]]
    ]),
  motion('seated-toast', 'Seated toast',
    'From a seated stance, lift an imaginary glass to eye level, pause for the salute, then set it down while the off hand stays grounded.',
    'seated gesture celebrate toast interaction', 2.4, false, [
      [0, 2, [-112, -46], [-120, -44], [80, -160], [-30, -156]],
      [18, 4, [-46, -196], [-118, -44], [80, -160], [-30, -156]],
      [34, -6, [72, -386], [-116, -44], [80, -160], [-30, -156]],
      [46, -9, [86, -412], [-116, -44], [80, -160], [-30, -156]],
      [58, -12, [78, -426], [-116, -44], [80, -160], [-30, -156]],
      [72, -6, [84, -398], [-116, -44], [80, -160], [-30, -156]],
      [86, 0, [-28, -150], [-118, -44], [80, -160], [-30, -156]],
      [100, 2, [-112, -46], [-120, -44], [80, -160], [-30, -156]]
    ]),

  // Sports, dance and action.
  motion('twist-dance-loop', 'Twist dance loop',
    'Swing both arms together left and right while the heels lift on the beat and the head snaps the opposite way. Loops seamlessly.',
    'dance loop twist party music', 1.6, true, [
      [0, -4, [-30, -205], [-100, -195], [46, 0], [-46, 0]],
      [12, 2, [228, -232], [172, -172], [44, -12], [-42, 0]],
      [25, -2, [-20, -212], [-108, -198], [48, 0], [-48, 0]],
      [37, -10, [-236, -184], [-246, -228], [42, 0], [-44, -12]],
      [50, -4, [-30, -205], [-100, -195], [46, 0], [-46, 0]],
      [62, 2, [228, -232], [172, -172], [44, -12], [-42, 0]],
      [75, -2, [-20, -212], [-108, -198], [48, 0], [-48, 0]],
      [87, -10, [-236, -184], [-246, -228], [42, 0], [-44, -12]],
      [100, -4, [-30, -205], [-100, -195], [46, 0], [-46, 0]]
    ]),
  motion('jab-cross-combo', 'Jab-cross combo',
    'Hold a tight guard, snap a left jab, pivot into a full right cross, then recover the guard and repeat the jab.',
    'sports action boxing combo jab cross', 1.8, false, [
      [0, 4, [-96, -342], [102, -328], [30, 0], [-32, 0]],
      [10, 6, [-92, -338], [224, -318], [30, 0], [-26, -10]],
      [20, 2, [-100, -346], [90, -326], [30, 0], [-32, 0]],
      [30, 8, [40, -352], [108, -330], [26, -8], [-34, 0]],
      [40, -8, [324, -346], [114, -332], [20, -18], [-36, 0]],
      [48, -6, [298, -338], [106, -328], [16, -22], [-38, 0]],
      [60, 3, [-98, -340], [100, -326], [24, 0], [-36, 0]],
      [74, 6, [-92, -336], [220, -316], [30, 0], [-26, -10]],
      [84, 2, [-100, -344], [92, -326], [30, 0], [-34, 0]],
      [100, 4, [-96, -342], [102, -328], [30, 0], [-32, 0]]
    ]),
  motion('jump-rope-loop', 'Jump rope loop',
    'Turn an invisible rope with both wrists and take two light two-foot hops per loop, landing softly between turns.',
    'sports loop action jump-rope cardio', 1.5, true, [
      [0, -4, [168, -232], [-168, -232], [34, 0], [-34, 0]],
      [8, 2, [126, -104], [-126, -104], [34, -8], [-34, -8]],
      [16, 4, [42, -96], [-42, -96], [34, -38], [-34, -38]],
      [25, -2, [-30, -112], [30, -112], [36, -104], [-36, -104]],
      [34, 3, [36, -188], [-36, -188], [34, -26], [-34, -26]],
      [42, 0, [130, -214], [-130, -214], [34, -6], [-34, -6]],
      [50, -4, [168, -232], [-168, -232], [34, 0], [-34, 0]],
      [58, 2, [126, -104], [-126, -104], [34, -8], [-34, -8]],
      [66, 4, [42, -96], [-42, -96], [34, -38], [-34, -38]],
      [75, -2, [-30, -112], [30, -112], [36, -104], [-36, -104]],
      [84, 3, [36, -188], [-36, -188], [34, -26], [-34, -26]],
      [92, 0, [130, -214], [-130, -214], [34, -6], [-34, -6]],
      [100, -4, [168, -232], [-168, -232], [34, 0], [-34, 0]]
    ])
];
