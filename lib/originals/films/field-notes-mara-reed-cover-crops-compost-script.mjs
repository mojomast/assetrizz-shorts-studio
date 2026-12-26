export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'hoop',topic:'01 / KEEP THE GROUND COVERED',board:['SOIL ARMOR','Living roots','Surface cover','Compost'],diagram:'roots',
    focus:[0,0,1,1,2,2,null],speech:[
      'Between cash crops, living roots keep feeding soil microbes with sugars.',
      'Start with a cover that can establish in the time and moisture you have.',
      'Leaves and leftover stems take the hit from raindrops so bare soil doesn’t have to.',
      'A cover can slow runoff and buy water more time to soak in.',
      'Finished compost adds already decomposed material. It doesn’t replace living roots.',
      'I use both for different jobs. Neither one tells me how much nitrogen my crop will get.',
      'For that, look at what the microbes are eating.'
    ]},
  {place:'bales',topic:'02 / CARBON TO NITROGEN',board:['RESIDUE BY WEIGHT','About 20–25:1','Straw: tie-up','Clover: release'],diagram:'ratio',
    focus:[0,0,1,1,2,2,null],speech:[
      'Carbon to nitrogen, or C to N, compares the weight of those two elements.',
      'Around 20 to 25 to one is a rough microbial break-even, not a hard cutoff.',
      'Straw is carbon-rich. Microbes may pull nitrate and ammonium from soil as they break it down.',
      'That temporary nitrogen tie-up is called immobilization. It can leave less for the next crop.',
      'Young clover is usually lower in C to N. Microbes may release more nitrogen than they take up.',
      'That’s net mineralization. Nitrogen first comes free as ammonium; timing depends on conditions.',
      'A ratio is a clue, not a fertilizer credit. Weather and plant maturity matter too.'
    ]},
  {place:'drill',topic:'03 / LEGUMES ADD NITROGEN',board:['LEGUME COVERS','Choose a legume','Check nodules','Estimate N credit'],diagram:'roots',
    focus:[0,0,1,1,1,2,2],speech:[
      'Clover, hairy vetch and field peas are legumes. Pick one suited to your winter and planting window.',
      'With the right bacteria, legumes can turn nitrogen gas from the air into nitrogen in plant tissue.',
      'If needed, coat the seed with a fresh inoculant matched to that legume. Check the label.',
      'Dig up a few plants gently. Don’t pull them or you may leave the nodules behind.',
      'Slice a nodule. Pink or red inside usually means it’s actively fixing nitrogen.',
      'A thin stand has less nitrogen to give. Use local guidance on biomass, maturity and credit.',
      'Only part of that nitrogen will reach the next crop in time. Don’t credit the whole plant.'
    ]},
  {place:'roller',topic:'04 / GRASSES CATCH NITRATE',board:['GRASS COVERS','Scavenge nitrate','Grow biomass','Watch for heading'],diagram:'grass',
    focus:[0,0,1,1,2,2,null],speech:[
      'Cereal rye and oats don’t fix nitrogen. Their roots can catch nitrate left by the last crop.',
      'Some of that nitrate might otherwise wash below the root zone between crops.',
      'Rye often overwinters where oats winterkill, so they can fit very different windows.',
      'More grass growth can mean more mulch and weed suppression, but also more residue to plant into.',
      'As rye heads, stems get tougher and the C to N ratio tends to climb.',
      'That older mulch lasts longer. It may tie up plant-available nitrogen as it decomposes.',
      'If the next crop needs nitrogen early, plan for the gap instead of counting all the rye nitrogen.'
    ]},
  {place:'hoop',topic:'05 / BRASSICAS AND MIXES',board:['MIX FOR A JOB','Radish / mustard','Grass + legume','Look at the stand'],diagram:'mix',
    focus:[0,0,0,1,1,2,2],speech:[
      'Daikon radish and mustard grow fast in a good window and take up leftover nitrogen.',
      'A big radish taproot can leave a channel as it rots. It won’t fix every compacted layer.',
      'Watch the rotation. Mustard and radish can share pests and diseases with other brassicas.',
      'Try pairing a grass for durable mulch with a legume for lower C to N residue.',
      'A mix can balance the residue, but the grass may crowd out the legume.',
      'Look at what grew, not just what was in the bag. The stand tells you which job it can do.',
      'Start with two jobs you can name. More species don’t automatically make a better cover.'
    ]},
  {place:'roller',topic:'06 / WHEN TO TERMINATE',board:['CEREAL RYE','Boot: head enclosed','Anthesis: flowering','Check soil water'],diagram:'grass',
    focus:[0,0,1,1,2,2,null],speech:[
      'For cereal rye, boot stage means the head is still inside the upper leaf sheath.',
      'Earlier rye leaves less mulch and usually ties up less nitrogen. It’s hard to crimp-kill at boot.',
      'A roller-crimper works better at anthesis, when rye is shedding pollen. Check for regrowth.',
      'Don’t count on early rolling alone. Match your termination method to growth stage.',
      'Winterkill can do the work in cold climates, but check live crowns before planting.',
      'Waiting can build mulch, but a living cover uses water. In a dry spring, consider ending it sooner.',
      'Set a planting deadline. Check soil water and the cover’s stage before you pick a kill date.'
    ]},
  {place:'compost',topic:'07 / FINISHED COMPOST',board:['COMPOST PROCESS','Heat + oxygen','Cool and cure','Verify maturity'],diagram:'pile',
    focus:[0,0,0,1,1,2,2],speech:[
      'A hot compost pile is busy. Air and enough moisture keep the decomposers working.',
      'Managed heat can kill many weed seeds and pathogens, but time at temperature matters.',
      'Turn or aerate as your process requires. A hot center alone doesn’t prove the edges got hot.',
      'Once the active phase slows, let the pile cure. Cool doesn’t always mean mature.',
      'Finished material should smell earthy and shouldn’t heat strongly again when turned and moistened.',
      'If seedlings are the plan, ask for a maturity or germination test. Check soluble salts too.',
      'Unfinished, carbon-rich compost can tie up nitrogen. Don’t leave your crop to finish the pile.'
    ]},
  {place:'spreader',topic:'08 / CREDIT WHAT MANURE ADDS',board:['MANURE ANALYSIS','Representative lab sample','First-year available N','Phosphorus · setbacks'],diagram:'sample',
    focus:[0,0,1,1,1,2,2],speech:[
      'Sample the manure you’ll actually spread. Mix representative subsamples and follow lab instructions.',
      'Ask for nutrients on an as-applied basis, or convert dry-basis results using moisture.',
      'Ammonium is available sooner, but surface applications can lose some as ammonia.',
      'Only part of the organic nitrogen mineralizes in year one. Count both fractions with local factors.',
      'Multiply first-year available nitrogen per ton or gallon by your measured application rate.',
      'Check soil-test phosphorus first. Applying just for nitrogen can build up too much phosphorus.',
      'Follow local setbacks and food-safety rules. Write down the load, field, rate and date.'
    ]},
  {place:'compost',topic:'09 / BUILD STABLE CRUMBS',board:['SOIL STRUCTURE','Organic inputs','Stable aggregates','Infiltration'],diagram:'crumb',
    focus:[1,0,1,1,2,2,null],speech:[
      'Pick up a soil crumb. An aggregate is a cluster of particles that holds together.',
      'Roots and compost supply organic matter, and microbes make sticky compounds as they feed.',
      'Fungal threads help bind crumbs. Glomalin-related soil proteins are one part of that story.',
      'Stable crumbs resist breaking apart in rain. That means less fine material to seal the surface.',
      'Spaces between crumbs let water soak in, and a less crusted surface helps seedlings emerge.',
      'Drop equal-sized dry crumbs from two strips into water and compare how fast they fall apart.',
      'One jar isn’t proof. Repeat across the field and track changes over several seasons.'
    ]},
  {place:'drill',topic:'10 / PLAN A ROTATION TRIAL',board:['NEXT SEASON','Fit the window','Combine N credits','Measure the strips'],diagram:'trial',
    focus:[0,0,1,1,2,2,2],speech:[
      'Start at the next cash crop’s planting date and work backward to a cover you can end in time.',
      'After a late harvest, rye may fit. An earlier harvest may give a legume enough time to establish.',
      'Budget nitrogen for the next crop. Credit both the cover and tested compost, without double counting.',
      'Finished compost often releases little nitrogen in year one. Use local guidance, not total N.',
      'Try side-by-side strips with and without the new practice. Repeat the pair across the field.',
      'Log cover biomass, planting conditions and yield. Compare costs as carefully as you compare yield.',
      'Change one thing at a time, and keep the notes. I’m Mara Reed. See you next season.'
    ]}
];
export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'mara',text:'Before we feed the next crop, let’s see what the last cover left us.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'mara',text,notebookRow:focus[j]};
  }))
];
