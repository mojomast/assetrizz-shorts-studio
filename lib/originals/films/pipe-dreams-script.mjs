export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'yard',topic:'01 / FIND THE SHUTOFF',board:['VALVE CHECK','Main shutoff','Fixture stops','Tag and test'],focus:[0,0,0,1,1,2,2],speech:[
    'Find the house main before you need it. Look where the service pipe enters the house.',
    'On a typical ball valve, the lever points along the pipe when open and across it when shut.',
    'A gate valve usually has a round wheel. Turn it clockwise gently; never force a stuck one.',
    'Little valves under sinks and behind toilets usually shut off just that fixture.',
    'After you close the valve, open the faucet or flush once. Make sure the flow actually stops.',
    'Tag the main and show everyone where it is. Test accessible valves gently from time to time.',
    'If a valve sticks, leaks or won’t fully close, leave it alone and get a plumber to look at it.'
  ]},
  {place:'garage',topic:'02 / KEEP THE TRAP SEALED',board:['DRAIN CROSS-SECTION','Water seal','S-trap siphon','Vent to air'],focus:[0,0,0,1,2,2,0],speech:[
    'That U under the sink holds a little water after each use. That’s the trap seal.',
    'The water blocks sewer gas. The drain can still carry waste over the bend.',
    'A rarely used floor drain can dry out. Add water to the trap and see if the odor goes away.',
    'An old S-trap turns straight down after the bend. Fast flow can siphon its seal out.',
    'A properly vented P-trap has a trap arm that leads to a vented drain, not straight down.',
    'The vent stack admits air as water drains. Gurgling can mean a clog or a vent problem.',
    'If an odor returns with a full trap, get the drain and vent checked. Don’t climb onto the roof.'
  ]},
  {place:'shed',topic:'03 / THE TOILET THAT KEEPS GOING',board:['FLUSH VALVE','Dye in tank','Chain slack','Seat and seal'],focus:[0,0,0,1,2,2,0],speech:[
    'If the toilet refills by itself, first check if water is escaping from the tank to the bowl.',
    'Put a few drops of food coloring in the tank. Wait about 15 minutes without flushing.',
    'Color in the bowl means tank water is getting through. Then flush to clear the dye.',
    'Check the flapper chain. It needs a little slack, but not enough to get caught under the seal.',
    'Turn off the toilet stop and flush. Wipe the flapper’s seat gently; don’t scratch it.',
    'If the flapper is warped or worn, match a new one to the toilet model. Some use a canister seal.',
    'Run the dye test again. If it still leaks, inspect the flush valve or ask a plumber.'
  ]},
  {place:'shed',topic:'04 / SET THE FILL LEVEL',board:['FILL VALVE','Check overflow','Adjust the float','Clip the refill tube'],focus:[0,0,1,1,2,2,1],speech:[
    'If the tank water spills over the top of the overflow tube, check the fill valve and float.',
    'The float rises with the water. It should tell the valve to stop before water hits that tube.',
    'Use the tank’s marked waterline or the maker’s instructions to set the float.',
    'Flush and watch it refill. If the valve won’t shut, turn off the stop and replace the valve.',
    'Clip the small refill hose above the overflow opening. Don’t push it down inside.',
    'That air gap helps prevent siphoning. The hose sends some refill water to the bowl.',
    'After any repair, dry the connections. Refill and check outside the tank for new drips.'
  ]},
  {place:'garage',topic:'05 / PICK THE RIGHT PIPE',board:['MATERIAL SAMPLES','PEX: flexible supply','Copper: rigid supply','PVC: often DWV'],focus:[0,0,1,1,2,2,0],speech:[
    'Match pipe to the job. Potable supply is pressurized; drain, waste and vent is usually not.',
    'Potable-rated PEX bends around corners. Use fittings and tools listed for that PEX system.',
    'Copper is rigid and widely used for supply. Use approved press fittings or lead-free solder.',
    'Torch work carries fire risk. Follow the local rules and leave it to a pro if unsure.',
    'White PVC stamped DWV is for drain, waste and vent. It isn’t rated for pressure.',
    'Some PVC is rated for cold water under pressure. Ordinary PVC isn’t for domestic hot supply.',
    'Read the pipe markings and local code. Use the specified primer and cement on PVC sockets.'
  ]},
  {place:'driveway',topic:'06 / FOLLOW THE WATER',board:['LEAK TRIAGE','Read the meter','Isolate a branch','Supply or drain?'],focus:[0,0,0,1,1,2,2],speech:[
    'Start by turning off every use, including irrigation, ice makers and automatic refills.',
    'If your meter has a leak triangle or other flow indicator, see if it still moves.',
    'No indicator? Note the reading, wait with all uses off, then compare. Slow leaks take time.',
    'Shut a toilet stop or a known branch valve and check again. That can narrow down the leak.',
    'If the reading still changes with the house main shut, the service line may be leaking.',
    'A supply leak can run when nothing drains. A drain leak often shows up only during use.',
    'Cold pipes can also sweat evenly in humid air. Dry the area and watch where wetness starts.'
  ]},
  {place:'closet',topic:'07 / FLUSH A TANK HEATER',board:['TANK MAINTENANCE','Isolate and cool','Flush sediment','Fill before restart'],focus:[0,0,0,1,1,2,2],speech:[
    'Check your exact tank heater manual before flushing. If a valve is seized or corroded, stop.',
    'Shut off the heat source as directed. For an electric tank, switch off its breaker.',
    'Let the water cool. Close the cold feed and open a hot tap to relieve pressure and admit air.',
    'Use a drain hose rated for hot water and route it to a safe, approved drain before opening.',
    'Drain and flush out sediment as directed. If flow stops or the drain valve leaks, call a pro.',
    'Close the drain and refill. Leave a hot tap open until it runs steadily with no air sputter.',
    'Restore heat only when full. Ask about checking the anode rod; it corrodes to protect the tank.'
  ]},
  {place:'closet',topic:'08 / LEAVE THE RELIEF LINE OPEN',board:['T&P RELIEF','Temperature / pressure','Open discharge','Testing and drips'],focus:[0,1,1,1,2,2,2],speech:[
    'The T&P valve opens if tank temperature or pressure gets too high. It isn’t a drain valve.',
    'Never cap, plug or add a shutoff to the relief valve or its discharge pipe.',
    'That pipe needs a clear route to an approved, visible discharge point, per local code.',
    'Discharge can scald. Keep clear of the outlet; it should point down at the termination.',
    'Follow the manual for testing. If the discharge setup is unsafe or unclear, ask a plumber.',
    'A steady drip can mean high pressure, thermal expansion or a bad valve. Don’t ignore it.',
    'For a forceful hot discharge, keep clear. Shut off heat only if safe and get urgent help.'
  ]},
  {place:'van',topic:'09 / CLEAR A SIMPLE CLOG',board:['CLOG KIT','Match the plunger','Try a hand auger','Skip the caustics'],focus:[0,0,0,1,1,2,2],speech:[
    'A cup plunger seals on a flat sink drain. A flange plunger fits down into a toilet outlet.',
    'For a sink, block the overflow and any second drain so pressure reaches the clog.',
    'Keep enough water to cover the cup. Start gently to avoid splashing and work the seal.',
    'If that fails, a closet auger has a sleeve to protect the toilet. Don’t force the cable.',
    'A small hand auger may clear an accessible sink branch. Stop if the cable binds.',
    'Skip caustic drain cleaners. If one is already in the drain, don’t plunge or add chemicals.',
    'Tell the plumber what went in. Several fixtures backing up together need a different plan.'
  ]},
  {place:'van',topic:'10 / KNOW WHEN TO CALL',board:['CALL A PROFESSIONAL','Gas or sewer','Hidden leaks','Permit check'],focus:[0,0,0,1,1,2,2],speech:[
    'If you smell gas, leave. Don’t touch switches. Call the gas utility from a safe distance.',
    'Leave gas line work to a qualified, licensed professional. Don’t try to find the leak yourself.',
    'If sewage comes up in several drains, stop using water and call a licensed plumber.',
    'Wet walls or warm slab spots can signal a hidden leak. Document it without opening the wall.',
    'If water is near electrical equipment, stay clear. Shut the main only if you can reach it safely.',
    'Ask the local building office about permits for moving pipes or replacing a water heater.',
    'Know the main. Use the right part. Call early when the job’s out of sight. I’m Dale Kovacs.'
  ]}
];

export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'dale',text:'A drip at two in the morning is a bad time to learn where your shutoff is.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'dale',text,notebookRow:focus[j]};
  }))
];
