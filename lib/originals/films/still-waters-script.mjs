export const lessonStart=14;
export const beatSeconds=8;
export const linesPerLesson=7;
export const lessons=[
  {place:'dock',topic:'01 / THE POND BREATHES',board:['DISSOLVED OXYGEN','Read in mg/L','Check before sunrise','Warm water holds less'],
    focus:[0,0,1,1,2,2,null],speech:[
      'Fish use oxygen dissolved in water. It moves across their gills.',
      'Measure it in milligrams per liter. Many warmwater fish do best at 5 mg/L or more.',
      'Plants and algae add oxygen in daylight. At night, they use it along with the fish.',
      'Check just before sunrise, when oxygen is often lowest. One afternoon reading can fool you.',
      'Warm water holds less oxygen at saturation. Fish can need more just as the pond can hold less.',
      'Hot, still weather and several cloudy days can bring oxygen down. Check again if either sets in.',
      'Fish gulping at the surface near dawn? Check oxygen immediately and start surface aeration.'
    ]},
  {place:'pumphouse',topic:'02 / MOVE WATER, ADD AIR',board:['AERATION','Surface exchange','Bubble plume lifts water','Start deep systems gently'],
    focus:[0,0,1,1,2,2,0],speech:[
      'A surface aerator stirs the top layer. That helps oxygen move into the water from the air.',
      'Size it for the pond and the fish load. A decorative fountain may not move enough water.',
      'A bottom diffuser lifts deep water in its bubble plume. The rising water spreads at the surface.',
      'Match the diffuser and pump to depth and shape. A cove may need its own circulation.',
      'In a layered pond, abruptly mixing low-oxygen bottom water upward can make things worse.',
      'Get a startup plan from the installer or extension office. Monitor oxygen as you build runtime.',
      'Check airflow and clean the intake. Keep shore-side power on GFCI protection.'
    ]},
  {place:'windmill',topic:'03 / A POND IN LAYERS',board:['THERMAL PROFILE','Warm surface layer','Rapid temperature change','Cool deep layer'],
    focus:[0,0,1,1,2,2,1],speech:[
      'Our surface sample is warm. Drop the probe deeper and it may read a lot cooler.',
      'In summer, warm, less dense water can sit above cooler, denser water.',
      'The band where temperature drops quickly is the thermocline. It slows mixing between layers.',
      'Lower the temperature and oxygen probes in steps. Write down both at each depth.',
      'Down deep, decay uses oxygen. Little light and slow mixing mean there may be little replacement.',
      'The cool layer is no refuge if it has too little oxygen. Check both numbers before drawing a map.',
      'Shallow ponds often mix more easily. On calm days, even a shallow pond can layer for a while.'
    ]},
  {place:'dock',topic:'04 / WHEN LAYERS MIX',board:['TURNOVER WATCH','Cooling, wind or storms','Oxygen falls in fish habitat','Aerate the surface'],
    focus:[0,0,1,1,2,2,1],speech:[
      'As the surface cools, the density difference shrinks. Wind can then mix the pond more easily.',
      'Turnover is normal. It can happen in fall or after strong summer weather breaks up the layers.',
      'If a lot of deep water is low in oxygen, mixing can drive oxygen down where fish live.',
      'A fish kill after a storm is not proof of turnover. Test oxygen and call local pond specialists.',
      'If oxygen is low, run surface aeration and pause feeding. Check oxygen while the system runs.',
      'Do not start a deep diffuser at full runtime in a distressed pond. Focus on the surface first.',
      'Keep that depth profile from before the storm. It gives you something real to compare.'
    ]},
  {place:'bench',topic:'05 / FOLLOW THE NITROGEN',board:['NITROGEN CYCLE','NH₃ + NH₄⁺','Nitrite','Nitrate'],
    focus:[0,0,0,1,1,2,null],speech:[
      'Fish waste and decaying feed can raise total ammonia nitrogen in a pond.',
      'Most kits report both forms together: un-ionized ammonia, NH₃, and ammonium, NH₄⁺.',
      'Higher pH and warmer water raise the share in the more toxic NH₃ form.',
      'With oxygen, microbes convert ammonia to nitrite, then nitrate. That process also uses alkalinity.',
      'Nitrite can interfere with oxygen transport in fish. Check it even when ammonia reads low.',
      'Nitrate is usually less acutely toxic to pond fish. It can still feed unwanted algae.',
      'Check the kit units and record temperature and pH. Ask for targets for your fish and water.'
    ]},
  {place:'bench',topic:'06 / pH IS NOT ALKALINITY',board:['BUFFER CAPACITY','pH: acidic or basic','Alkalinity: acid buffer','Test before you lime'],
    focus:[0,1,0,0,1,2,2],speech:[
      'pH tells you how acidic or basic the water is right now.',
      'Alkalinity is the capacity to neutralize acid. Bicarbonate often provides much of that buffer.',
      'In daylight, algae pull out carbon dioxide and pH can rise. At night, pH can fall again.',
      'Measure near dawn and late afternoon on the same day. The swing is useful information.',
      'Write down alkalinity as milligrams per liter of calcium carbonate equivalent.',
      'If buffering is low, ask extension about agricultural limestone and a rate based on testing.',
      'Quicklime and hydrated lime are not substitutes. A fast pH jump can harm or kill fish.'
    ]},
  {place:'boathouse',topic:'07 / KEEP NUTRIENTS ON LAND',board:['RUNOFF CONTROL','Keep a planted buffer','Cut excess inputs','Track bloom changes'],
    focus:[2,2,1,0,1,2,2],speech:[
      'Nitrogen and phosphorus can drive blooms. Blooms can make oxygen swing sharply across a day.',
      'When a bloom dies off, microbes breaking it down can drain oxygen fast.',
      'Start uphill. Keep spilled feed, manure and lawn fertilizer out of the runoff path.',
      'Keep a strip of dense vegetation along the shore. Give concentrated runoff its own controls.',
      'Avoid fertilizing just before heavy rain. Fix bare ground that washes into the pond.',
      'Suspect a harmful bloom? Keep people and pets out and contact your local health office.',
      'Do not treat a whole bloom on a guess. Identify it and get advice before applying anything.'
    ]},
  {place:'paddleboat',topic:'08 / COUNT THE FISH LOAD',board:['STOCKING & FEED','Biomass, not just count','Feed to conditions','Plan for peak demand'],
    focus:[0,0,2,1,1,2,2],speech:[
      'Stocking is about total fish weight, not just the number of fish you put in.',
      'Those fingerlings will grow. So will the demand for oxygen and the amount of waste.',
      'Ask extension for a stocking plan for your species, pond area, depth and aeration.',
      'If you feed, offer only what the fish promptly eat. Cut back if feed is left floating.',
      'Pause feeding during an oxygen emergency. Test again before returning to your normal routine.',
      'Keep a harvest log. Review the fish load before summer, when oxygen is hardest to keep up.',
      'Aeration helps. It is not a license to stock past what you can monitor and manage.'
    ]},
  {place:'bench',topic:'09 / MAKE A TESTING ROUTINE',board:['SAMPLING LOG','Calibrate the meters','Log depth, time, weather','Secchi: track clarity'],
    focus:[0,0,null,1,2,2,1],speech:[
      'Calibrate the oxygen and pH meters as directed. Check reagent dates before you leave.',
      'Use clean vials and follow kit safety directions. Never put used reagents back in the pond.',
      'Work from stable footing. If you sample from a boat, wear a life jacket.',
      'Log the site, depth, time and weather. Measure oxygen, pH and temperature in the field.',
      'Lower a Secchi disk on the shaded side until it vanishes. Note where it comes back on the way up.',
      'Average those two depths. Clarity can change with mud as well as algae; it is not a toxin test.',
      'Compare readings taken the same way each time. Add extra checks during heat and after storms.'
    ]},
  {place:'windmill',topic:'10 / KEEP A POND LOG',board:['SEASONAL ROUND','Spring: check gear','Summer: check at dawn','Fall: watch for mixing'],
    focus:[0,0,1,1,2,2,null],speech:[
      'In spring, inspect the aerator and shore buffer. Take a baseline before the hottest weather.',
      'Write down the fish you plan to stock and the feed you expect to use.',
      'In summer, measure oxygen at dawn and check temperature and oxygen at several depths.',
      'After cloudy days or a bloom collapse, check again. A good reading last week is not insurance.',
      'As the pond cools in fall, keep checking the profile. Watch how fast the layers disappear.',
      'Bring your log to extension if things change. A date and a depth make each reading more useful.',
      'The surface may look the same tomorrow. Take a reading anyway. I’m Owen Halvorsen.'
    ]}
];

export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'owen',text:'The pond looks still. Before sunrise, it can be running out of breath.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'owen',text,notebookRow:focus[j]};
  }))
];
