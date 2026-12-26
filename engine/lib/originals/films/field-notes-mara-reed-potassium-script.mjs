export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'hayfield',topic:'01 / WHAT POTASSIUM DOES',board:['POTASSIUM IN PLANTS','Water balance','Enzyme activity','Stalks & winter survival'],
    focus:[null,0,0,1,2,2,null],speech:[
    'Last time we followed nitrogen. Today it’s potassium, or K. The plant puts it to a different kind of work.',
    'Leaves have tiny pores called stomata. Potassium helps the guard cells open and close them.',
    'Those pores let carbon dioxide in, but they let water out. The plant has to balance both.',
    'Potassium activates enzymes that help the plant make and move sugars.',
    'Enough K can help crops make stronger stalks and stand up better at harvest.',
    'Adequate K can also help perennial crops survive winter. That doesn’t mean extra is better.',
    'To see what the crop can get, let’s start beneath our boots.'
  ]},
  {place:'greenhouse',topic:'02 / THREE STORES OF SOIL K',board:['FROM CLAY TO ROOT','Fixed in clay layers','Exchangeable on surfaces','Dissolved in soil water'],
    focus:[null,0,0,1,2,1,0],speech:[
    'Much of the K in soil is part of minerals. Weathering releases it too slowly to count on this season.',
    'Some two-to-one clays can trap K ions between their layers. We call that fixed K.',
    'Fixed K isn’t the same as K built into a mineral. Some fixed K can come back out over time.',
    'Exchangeable K sits on charged surfaces. It can move into the soil water much more readily.',
    'Roots take up dissolved K ions from soil water. They don’t take them straight out of the clay.',
    'As roots draw down dissolved K, exchangeable K can help refill that supply.',
    'The clay can take up K, too. How much it traps or releases depends in part on the clay mineral.'
  ]},
  {place:'windmill',topic:'03 / WHAT CEC TELLS YOU',board:['CATION EXCHANGE','Clay & organic matter','Sandy soils','Clayey soils'],
    focus:[0,0,0,1,1,2,null],speech:[
    'CEC means cation exchange capacity. It tells you how much positive charge a soil can hold by exchange.',
    'Clay and organic matter give soil many of its negatively charged exchange sites.',
    'Those sites can hold potassium, calcium or magnesium. CEC doesn’t tell you how much K is there.',
    'A sandy soil low in organic matter often has a low CEC, so it can hold less exchangeable K.',
    'With enough water moving through a coarse soil, some K can leach below the roots.',
    'A soil with more clay often buffers swings in dissolved K. The clay mineral still matters.',
    'Use texture and CEC as context. A locally calibrated soil test is what guides the K recommendation.'
  ]},
  {place:'spreader',topic:'04 / POTASH: POTASSIUM CHLORIDE',board:['MURIATE OF POTASH','KCl  /  0-0-60','About 45–47% chloride','Keep salt off the seed'],
    focus:[0,0,0,1,2,2,1],speech:[
    'Muriate of potash is potassium chloride, or KCl. It’s usually the lowest-cost K source.',
    'A common grade is zero-zero-sixty. That last number is percent K expressed as K₂O equivalent.',
    'It’s a reporting convention, not a claim that the bag contains potassium oxide.',
    'Standard KCl fertilizer is also about 45 to 47 percent chloride by weight.',
    'KCl has a high salt index. Too close to seed, it can make it harder for seedlings to take up water.',
    'Use local limits for seed-row placement. A rate that works broadcast may be too salty in the furrow.',
    'Check whether the crop can handle the chloride load before buying on price alone.'
  ]},
  {place:'shed',topic:'05 / THE SULFATE SOURCES',board:['CHOOSING A K SOURCE','Potassium sulfate','Potassium-magnesium sulfate','Check the bag & soil test'],
    focus:[0,0,1,1,2,2,2],speech:[
    'Sulfate of potash is potassium sulfate. A common grade is zero-zero-fifty.',
    'That grade usually brings about 17 to 18 percent sulfur and much less chloride than KCl.',
    'Langbeinite is potassium-magnesium sulfate. A typical grade is zero-zero-twenty-two.',
    'It also supplies about 11 percent magnesium and 22 percent sulfur.',
    'The lower K grade means more pounds of product to supply the same pounds of K₂O.',
    'If the field needs magnesium as well as K, langbeinite can cover both. Check the soil test first.',
    'Compare price per pound of K₂O, and count the other nutrients only if you need them.'
  ]},
  {place:'greenhouse',topic:'06 / WHEN CHLORIDE MATTERS',board:['CHLORIDE & CROP QUALITY','Sensitive crops','Root-zone buildup','Match the source'],
    focus:[0,0,0,1,1,2,2],speech:[
    'Chloride is a plant nutrient in small amounts. Trouble starts when a sensitive crop gets too much.',
    'Too much chloride can lower tuber dry matter in some potatoes and hurt the burning quality of tobacco.',
    'Sensitivity varies among berries and fruit crops, and even among varieties or rootstocks.',
    'In a greenhouse, count the chloride in irrigation water as well as in fertilizer.',
    'With limited drainage, salts can build up around roots. Check the growing medium and water.',
    'Many field crops, such as corn, tolerate ordinary KCl applications when placement is safe.',
    'When the chloride load is a concern, choose a low-chloride K source and follow crop-specific guidance.'
  ]},
  {place:'hayfield',topic:'07 / LUXURY CONSUMPTION',board:['MORE K ISN’T MORE YIELD','Extra K uptake','Dry-cow rations','Test forage minerals'],
    focus:[0,0,0,1,1,2,2],speech:[
    'A crop can take up more K without yielding more. We call that luxury consumption.',
    'Forage can carry that extra K right into the bale. You paid for it, but you didn’t get more hay.',
    'On a high-testing field, a big K application can raise forage K without paying back in yield.',
    'High-K forage can make it harder to balance pre-calving dairy rations to prevent milk fever.',
    'High K can also reduce magnesium absorption in cattle, adding to the risk of grass tetany.',
    'Test the forage for minerals, not just protein. Bring the results to your livestock nutritionist.',
    'Let the soil test guide the fertilizer decision and the forage test guide the feeding decision.'
  ]},
  {place:'corncrib',topic:'08 / SCOUT FOR K DEFICIENCY',board:['READ THE OLDER LEAVES','Lower leaves first','Yellow or scorched edges','Confirm before treating'],
    focus:[0,1,1,2,2,2,2],speech:[
    'Potassium can move within a plant. When supply is short, symptoms often start on older leaves.',
    'In corn, look for yellowing from the tips down the edges of lower leaves.',
    'Those edges can turn brown and look scorched. Weak stalks and lodging can show up as well.',
    'A brown edge isn’t a soil test. Drought, root damage and salt injury can look similar.',
    'A dry or compacted root zone can limit K uptake even when the soil tests adequate.',
    'Compare affected and healthy areas. Take separate soil samples and follow tissue sampling guidance.',
    'Read the tissue test by crop and growth stage. Diagnose the cause before adding more fertilizer.'
  ]},
  {place:'spreader',topic:'09 / READ YOUR SOIL TEST',board:['THE SOIL TEST REPORT','Extractable K','Local response threshold','Build, maintain or skip'],
    focus:[0,0,1,1,2,2,0],speech:[
    'A soil test measures what its extractant pulls out. It doesn’t measure every pound of K in the field.',
    'Sampling depth, season and how the lab handles moist samples can shift the reported number.',
    'Below a locally calibrated critical level, the crop is more likely to respond to added K.',
    'Use Extension guidance calibrated for your crop, soil and lab method. Don’t borrow a cutoff.',
    'Some programs build low-testing soil toward a target range, then maintain it near that range.',
    'On high-testing soil the recommendation may be to skip K for now and test again later.',
    'Sample at a consistent depth and time of year. Compare like with like before calling it a trend.'
  ]},
  {place:'hayfield',topic:'10 / COUNT WHAT LEAVES THE FIELD',board:['THE HARVEST K BUDGET','Hay & silage removal','Residue & manure credits','Use your yield'],
    focus:[0,0,0,1,1,2,null],speech:[
    'Grain harvest leaves much of the plant behind. Corn silage takes most of the plant with it.',
    'Alfalfa and grass hay can remove a lot of K, especially over several cuttings.',
    'Use a removal value for the crop you actually harvested. A grain number won’t do for silage.',
    'Baling straw exports more K. Where residues stay, their K can wash back into the soil.',
    'Manure brings K back. Credit it where you spread it, using a manure test and the applied rate.',
    'Multiply yield by K removal per ton. Match the moisture basis and keep the units in K₂O.',
    'Test the soil, match the source, and count what leaves. I’m Mara Reed. See you next time.'
  ]}
];
export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'mara',text:'You sold the hay. How much potassium went out the gate with it?'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'mara',text,notebookRow:focus[j]};
  }))
];
