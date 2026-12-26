export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'field', topic:'01 / START WITH THE CROP', board:['ROOT ZONE','Crop demand','Soil supply','The gap'],
    focus:[2,0,0,null,1,2,2], speech:[
    'A fertilizer bag tells you what’s in the bag. It doesn’t tell you what your field needs.',
    'Plants use nitrogen to build proteins and chlorophyll. Too little can slow growth.',
    'Yellow older leaves can signal nitrogen stress. Wet roots or disease can look similar.',
    'Scout the pattern first. A yellow low spot and a yellow whole field tell different stories.',
    'Roots take up most of their nitrogen as nitrate or ammonium in the soil solution.',
    'The question is how much the crop needs that the soil and last crop won’t supply.',
    'That gap is what we fertilize for. Let’s follow a little nitrogen through the soil.'
  ]},
  {place:'bench', topic:'02 / THE NITROGEN CYCLE', board:['SOIL N CYCLE','Organic N','Ammonium  NH₄⁺','Nitrate  NO₃⁻'],
    focus:[0,1,0,1,2,2,2], speech:[
    'Most soil nitrogen is tied up in organic matter. Roots can’t use most of it directly.',
    'Microbes release some of it as ammonium. That’s mineralization.',
    'Microbes can also tie up available nitrogen while breaking down high-carbon straw.',
    'Ammonium is positively charged. Clay and organic matter can hold some of it in place.',
    'In aerated soil, microbes turn ammonium through nitrite into nitrate. That’s nitrification.',
    'Nitrate sticks poorly to most soil and can move below roots when water drains through.',
    'In saturated soil, other microbes can turn nitrate into gases. That’s denitrification.'
  ]},
  {place:'barn', topic:'03 / UREA & AMMONIUM SULFATE', board:['DRY PRODUCTS','Urea  46% N','Ammonium sulfate','21% N · 24% S'],
    focus:[0,0,0,0,0,2,1], speech:[
    'Urea is a concentrated dry source: 46 percent nitrogen by weight.',
    'The enzyme urease breaks it down. At the surface, some nitrogen can escape as ammonia.',
    'Warm weather, surface residue and high soil pH can raise the risk of that loss.',
    'Where suitable, incorporate urea or time it for enough rain or irrigation to move it in.',
    'If surface urea must sit, a urease inhibitor can buy time. It doesn’t stop nitrate leaching.',
    'Ammonium sulfate is usually 21 percent nitrogen and 24 percent sulfur, as sulfate.',
    'Use it if sulfur is needed. Repeated use can lower soil pH; test before deciding about lime.'
  ]},
  {place:'tractor', topic:'04 / UAN & ANHYDROUS AMMONIA', board:['LIQUID OPTIONS','UAN: three forms','Anhydrous: injected','Match the placement'],
    focus:[0,0,0,2,1,1,1], speech:[
    'UAN is a liquid blend. Common grades contain 28 to 32 percent nitrogen by weight.',
    'About half its nitrogen is urea. The rest is roughly equal parts ammonium and nitrate.',
    'That urea share can still volatilize. Don’t assume a liquid has to stay in the field.',
    'UAN on leaves can burn them. Follow crop guidance for placement and growth stage.',
    'Anhydrous ammonia is 82 percent nitrogen. It’s injected by trained operators.',
    'It takes specialized equipment and suitable soil conditions. It’s not a casual substitute.',
    'Once retained as ammonium it can still nitrify. Injection doesn’t prevent later losses.'
  ]},
  {place:'silo', topic:'05 / CALCIUM AMMONIUM NITRATE', board:['COMPARE SOURCES','Nitrate: mobile','Ammonium: retained','Cost per unit of N'],
    focus:[null,0,null,null,2,2,null], speech:[
    'Calcium ammonium nitrate, or CAN, supplies nitrogen in both nitrate and ammonium forms.',
    'The nitrate is immediately available. It can also move with drainage before roots get it.',
    'CAN avoids the surface urease reaction that makes urea prone to ammonia loss.',
    'The limestone or dolomite in common grades doesn’t replace a soil-test lime program.',
    'Compare delivered cost per pound of actual nitrogen, not the price of a bag or a ton.',
    'Add spreading costs, likely losses and the value of sulfur if the crop actually needs it.',
    'Pick the source that fits the soil, placement and weather. There’s no universal winner.'
  ]},
  {place:'barn', topic:'06 / MANURE IS A NUTRIENT SOURCE', board:['MANURE CREDIT','Sample the material','Credit available N','Track phosphorus'],
    focus:[0,0,1,1,2,null,1], speech:[
    'Manure contains nutrients, but a load from this year may differ from last year’s.',
    'Sample the manure. A lab can measure ammonium nitrogen and total nitrogen.',
    'Ammonium can be available now if retained. Organic nitrogen becomes available over time.',
    'Use local estimates for first-year availability. Credit earlier applications where advised.',
    'Manure brings phosphorus, too. A field high in phosphorus may need a different N source.',
    'Keep it away from water and avoid runoff-prone conditions. Follow your nutrient plan.',
    'Add those credits before setting a fertilizer rate. Don’t pay twice for the same nitrogen.'
  ]},
  {place:'bench', topic:'07 / TAKE A USEFUL SOIL SAMPLE', board:['SAMPLE BY ZONE','Consistent depth','Composite cores','Lab + local guidance'],
    focus:[null,1,1,2,2,2,2], speech:[
    'Split fields into management zones. Don’t mix the hilltop and the wet hollow by default.',
    'Take multiple cores per zone, at the depth your lab recommends. Mix them for one sample.',
    'Avoid unusual patches unless you want to diagnose them. Sample those separately.',
    'Use the lab’s timing and handling directions. Nitrate changes with weather and storage.',
    'Routine pH tests help guide liming. A pH reading is not a measurement of available N.',
    'Where locally calibrated, a pre-sidedress nitrate test can help guide an in-season rate.',
    'Use the lab result with crop history and local extension guidance, not by itself.'
  ]},
  {place:'tractor', topic:'08 / THE FOUR Rs', board:['4R STEWARDSHIP','Right source + rate','Right time','Right place'],
    focus:[null,0,0,1,1,2,1], speech:[
    'The four Rs are right source, right rate, right time and right place.',
    'Source: match the nitrogen form to crop needs, placement and the loss risk.',
    'Rate: use local recommendations and subtract the manure and legume credits they call for.',
    'Time: keep more of the supply close to crop demand, not sitting there months ahead.',
    'On suitable fields, split the rate: part near planting and the rest as uptake accelerates.',
    'Place nutrients near active roots where appropriate, without crowding sensitive seed.',
    'Don’t chase a storm. Heavy rain can move nitrate below roots or leave the soil saturated.'
  ]},
  {place:'field', topic:'09 / MAKE ROTATION WORK', board:['ROTATION STRIP','Legume: fixes N','Grass: catches N','Credit the next crop'],
    focus:[0,0,2,2,1,1,null], speech:[
    'Peas, clover and other legumes can host bacteria that fix nitrogen from the air.',
    'Check nodulation. Where recommended, use the inoculant matched to the legume.',
    'Harvested grain or hay carries nitrogen off the field. Not all the fixed N stays behind.',
    'The next crop’s legume credit depends on the species, stand and management.',
    'Rye and other grass covers catch leftover nitrate; they do not fix nitrogen.',
    'Mature grass residue can tie up N as it breaks down. Plan termination and timing locally.',
    'Try a cover on a strip first. Record stand, residue and how the following crop responds.'
  ]},
  {place:'fence', topic:'10 / PUT IT ALL TOGETHER', board:['NEXT SEASON','Test + credit','Match + time','Measure + adjust'],
    focus:[0,0,1,1,2,2,1], speech:[
    'Say corn follows clover on a sandy field. Start with the local corn recommendation.',
    'Use the local clover credit, and count manure too if that field received any.',
    'On sand, watch for nitrate below the roots. Consider splitting the remaining rate.',
    'If surface urea can’t be moved in soon, revisit placement, source or a urease inhibitor.',
    'Leave a comparison strip if you can. Measure harvest and record the weather and timing.',
    'Keep the soil tests and the numbers. They’ll tell you more than one good-looking row.',
    'Feed the crop when it can use nitrogen. I’m Mara Reed. See you next time.'
  ]}
];
export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'mara',text:'Before you buy a pound of nitrogen, ask where it’s going to end up.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'mara',text,notebookRow:focus[j]};
  }))
];
