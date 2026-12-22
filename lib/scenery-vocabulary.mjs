// Shared stage vocabulary for browser modules (/lib/*) and Node validators.
// public/core/scenery.mjs owns the drawing functions and keeps the matching
// ordered lists; tests/expansion-foundation.test.mjs enforces parity.
export const locations=Object.freeze([
  'street','restaurant','studio','cafe','park','apartment','kitchen','banquet','classroom','library'
]);
export const propKinds=Object.freeze([
  'cup','table','chair','sign','mic','plant','counter','box','bench','lamp',
  'cake','dishwasher','fridge','carton','tray','bouquet','balloons','podium','clipboard','pot','ladle','bowl','phone',
  'vector'
]);
export const propCatalog=Object.freeze([
  ['cup','Warm drink'],['table','Table'],['chair','Chair'],['sign','Sign board'],['mic','Microphone'],
  ['plant','Potted plant'],['counter','Counter'],['box','Delivery box'],['bench','Park bench'],['lamp','Floor lamp'],
  ['cake','Celebration cake'],['dishwasher','Dishwasher'],['fridge','Refrigerator'],['carton','Carton'],
  ['tray','Serving tray'],['bouquet','Flower bouquet'],['balloons','Balloon bundle'],['podium','Podium'],
  ['clipboard','Clipboard'],['pot','Stockpot'],['ladle','Ladle'],['bowl','Serving bowl'],['phone','Desk phone'],
  ['vector','Original vector artwork']
]);
