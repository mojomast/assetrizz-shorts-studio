export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'silo',topic:'01 / WHO LIVES IN YOUR STARTER?',board:['THE CULTURE','Wild yeast → CO₂','LAB → organic acids','Flour → maltose'],
    focus:[0,0,2,1,1,2,0],speech:[
      'Flour and water are the pantry. Wild yeasts and lactic acid bacteria are the regulars.',
      'Yeast ferments sugars into carbon dioxide and ethanol. The gas helps lift the dough.',
      'Flour enzymes free maltose from starch. Some bacteria use it; some yeasts prefer other sugars.',
      'Lactic acid bacteria make lactic acid. Some also make acetic acid and carbon dioxide.',
      'Acetic acid can come from those bacteria, not only from vinegar-making acetic acid bacteria.',
      'Microbes can share nutrients or compete for them. The partnership depends on the strains.',
      'Feed by weight and watch the rise after feeding. A repeatable rise matters more than big bubbles.'
    ]},
  {place:'mixer',topic:'02 / HYDRATION BY WEIGHT',board:['BAKER’S MATH','All flour = 100%','Water ÷ flour × 100','Count the levain'],
    focus:[0,1,2,2,0,1,1],speech:[
      'In baker’s percentages, all the flour in the dough adds up to one hundred percent.',
      'Divide total water by total flour and multiply by one hundred to get hydration.',
      'A hundred grams of levain at a hundred percent hydration adds fifty grams each of flour and water.',
      'Add that levain to four hundred fifty grams flour and three hundred grams water.',
      'You now have five hundred grams total flour and three hundred fifty grams total water.',
      'Three fifty divided by five hundred is seventy percent hydration. Weigh it to repeat it.',
      'Whole grain often drinks more than white flour. Hold back some water until you feel the dough.'
    ]},
  {place:'yard',topic:'03 / BUILD A LEVAIN',board:['SEED : FLOUR : WATER','1 : 2 : 2','1 : 5 : 5','1 : 10 : 10'],
    focus:[0,0,1,2,2,null,null],speech:[
      'A levain is the portion of starter you build for a bake. Write ratios as seed, flour, water.',
      'One to two to two could be ten grams starter, twenty grams flour and twenty grams water.',
      'One to five to five gives each gram of starter more fresh food and dilutes the old acid more.',
      'At the same temperature, one to ten to ten generally takes longer to peak than one to two to two.',
      'A bigger feed carries less old acid per gram, but a ripe levain builds fresh acid as it ferments.',
      'Mark the jar. Near peak, look for strong expansion, bubbles throughout and a dome just flattening.',
      'Time a trial feed in your kitchen. Use the ratio that lines up its peak with when you mix.'
    ]},
  {place:'mixer',topic:'04 / THE FLOUR-AND-WATER REST',board:['AUTOLYSE','Flour + water first','Amylase → sugars','Protease → stretch'],
    focus:[0,0,1,1,2,0,2],speech:[
      'For a classic autolyse, stir flour and water just until no dry patches remain, then cover.',
      'Start with a twenty- to thirty-minute rest. Classic autolyse leaves out both salt and levain.',
      'Amylases cut some starch into smaller sugars, including maltose.',
      'Those sugars can feed fermentation and leave something for the crust to brown with later.',
      'Proteases cut proteins. A short rest can help the dough extend; too much can weaken it.',
      'After the rest, work in the levain and salt. Salt tightens dough and slows fermentation.',
      'Try half an hour beside a straight mix. If the rest makes your flour too slack, shorten it.'
    ]},
  {place:'dock',topic:'05 / BUILD STRENGTH GENTLY',board:['DOUGH RHEOLOGY','Gliadin: stretch','Glutenin: spring','Mix or coil-fold'],
    focus:[0,1,1,2,2,2,1],speech:[
      'Hydrated gliadins help dough stretch without springing straight back.',
      'Glutenins form long chains and help it spring back. You need stretch and spring together.',
      'Disulfide bonds link glutenin chains. Hydration and mixing help build a gas-holding network.',
      'A mixer builds strength early. Watch for smooth, elastic dough and check its temperature.',
      'For a coil fold, lift the middle with damp hands and let the ends tuck underneath.',
      'Turn the tub a quarter turn and repeat. Rest before the next fold; don’t tear the dough.',
      'A small piece should stretch into a thin film without ripping right away. Whole grain may tear sooner.'
    ]},
  {place:'silo',topic:'06 / TEMPERATURE SETS THE PACE',board:['TEMPERATURE PLAN','DDT: aim for 25 °C','Q₁₀: rate changes','Acid balance varies'],
    focus:[0,0,1,1,2,2,0],speech:[
      'Desired dough temperature is the target after mixing. Try twenty-five Celsius as a starting point.',
      'Adjust your mixing water for warm flour, a cold levain or heat picked up in the mixer.',
      'Q-ten compares reaction rates ten Celsius degrees apart. A Q-ten of two means double the rate.',
      'That’s a rough model, not a sourdough timer. Check the dough instead of doubling or halving the clock.',
      'Warmer, wetter builds often skew lactic; cooler, stiffer ones can favor more acetic tang.',
      'That’s not a switch. Strains, feed, hydration and time all affect which acids build up.',
      'Record the temperature right after mixing. Compare that number with how long bulk actually takes.'
    ]},
  {place:'courtyard',topic:'07 / READ BULK FERMENTATION',board:['BULK CHECKPOINTS','Aliquot rise','Dome + bubbles','pH 5.6 → about 4.1'],
    focus:[0,0,0,1,2,2,1],speech:[
      'Bulk starts when you mix in the levain. Put a small dough sample in a straight-sided jar.',
      'Mark the starting height. Keep the sample next to the dough so they stay at similar temperatures.',
      'From two to three centimeters is fifty percent rise. Use it to compare this recipe across bakes.',
      'Look for a slight dome, bubbles at the sides, and a jiggle when you nudge the main tub.',
      'A wheat dough may go from around pH five point six toward four point one as it ferments.',
      'That is an example, not a universal bulk cutoff. Calibrate a food probe and log your own trend.',
      'End bulk with enough strength to shape. Leave room for more fermentation in the final proof.'
    ]},
  {place:'dock',topic:'08 / SHAPE, THEN COOL',board:['FINAL PROOF','Tension, not tearing','Floured banneton','Retard at 4 °C'],
    focus:[0,0,1,1,2,2,2],speech:[
      'Pre-shape gently, then rest until the dough relaxes enough to shape without tearing.',
      'Drag the loaf lightly on a clean bench to build surface tension. Stop before the skin rips.',
      'Set it seam-up in a floured banneton if you’ll flip it out to score the smooth side.',
      'Rice flour in the basket helps prevent sticking. Cover the basket to keep the skin from drying.',
      'A fridge near four Celsius slows yeast, but the center of a loaf takes time to cool.',
      'Lactic acid bacteria slow down too, but can still build some flavor as the loaf cools.',
      'Try an overnight retard only after you know your dough; check your fridge with a thermometer.'
    ]},
  {place:'oven',topic:'09 / MAKE ROOM FOR OVEN SPRING',board:['THE FIRST MINUTES','Score an expansion seam','Steam delays crust set','Starch sets the crumb'],
    focus:[0,0,1,1,2,2,1],speech:[
      'Preheat the oven and baking surface. A score makes a weak line where the loaf can open.',
      'For an ear, try one shallow-angled cut on a cold, well-shaped loaf.',
      'Early steam keeps the surface flexible longer. A covered baker can trap the loaf’s own steam.',
      'The gases expand as the loaf heats. Yeast briefly speeds up, then dies as the crumb gets hotter.',
      'Wheat starch begins to gelatinize around fifty-five to sixty-five Celsius when water is available.',
      'Starch swells and proteins set into a crumb. The exact temperatures shift with the dough.',
      'Uncover after the spring phase so the crust can dry. Watch for hot steam when lifting a lid.'
    ]},
  {place:'courtyard',topic:'10 / BROWN, COOL, THEN SLICE',board:['THE FINISHED LOAF','Maillard: amino + sugar','Caramelization: sugar','Cool on an open rack'],
    focus:[0,0,1,1,2,2,2],speech:[
      'A dry, hot crust is where amino compounds and reducing sugars make Maillard aromas.',
      'Browning speeds up around one hundred forty Celsius and higher. It can happen below that too.',
      'Caramelization is sugar breaking down with heat, without needing amino compounds.',
      'After steam escapes, the crust can brown and smell nutty or toasted. Use color as a baking cue.',
      'Cool on a rack before slicing. Moisture moves through the loaf and the crumb firms as it cools.',
      'As bread sits, starch chains reorder. That’s retrogradation, one cause of a stale, firm crumb.',
      'Weigh the water, watch the dough and let the loaf cool. I’m Tomas Vega. See you at the bench.'
    ]}
];

export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'tomas',text:'A sourdough starter is a little bakery. Let’s learn how to read it.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'tomas',text,notebookRow:focus[j]};
  }))
];
