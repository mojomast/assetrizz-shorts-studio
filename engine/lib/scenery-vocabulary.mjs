// Shared stage vocabulary for browser modules (/lib/*) and Node validators.
// public/core/scenery.mjs owns the drawing functions and keeps the matching
// ordered lists; tests/expansion-foundation.test.mjs enforces parity.
export const locations=Object.freeze([
  'street','restaurant','studio','cafe','park','apartment','kitchen','banquet','classroom','library',
  'dining-room','railway','mining-town','archive','town-hall','spacecraft','orbit','detective-office','submarine','garage'
]);
export const propKinds=Object.freeze([
  'cup','table','chair','sign','mic','plant','counter','box','bench','lamp',
  'cake','dishwasher','fridge','carton','tray','bouquet','balloons','podium','clipboard','pot','ladle','bowl','phone',
  'clock','map','notebook','plate','book','console','viewport','planet','espresso','pothole',
  'vector'
]);
export const propCatalog=Object.freeze([
  ['cup','Warm drink'],['table','Table'],['chair','Chair'],['sign','Sign board'],['mic','Microphone'],
  ['plant','Potted plant'],['counter','Counter'],['box','Delivery box'],['bench','Park bench'],['lamp','Floor lamp'],
  ['cake','Celebration cake'],['dishwasher','Dishwasher'],['fridge','Refrigerator'],['carton','Carton'],
  ['tray','Serving tray'],['bouquet','Flower bouquet'],['balloons','Balloon bundle'],['podium','Podium'],
  ['clipboard','Clipboard'],['pot','Stockpot'],['ladle','Ladle'],['bowl','Serving bowl'],['phone','Desk phone'],
  ['clock','Station clock'],['map','Historical map'],['notebook','Detective notebook'],['plate','Serving plate'],
  ['book','Bound book'],['console','Spacecraft console'],['viewport','Viewport'],['planet','Planet'],
  ['espresso','Espresso machine'],['pothole','Pothole marker'],
  ['vector','Original vector artwork']
]);
