export const lessonStart=14,beatSeconds=8,linesPerLesson=7;

export const lessons=[
  {place:'spreader',topic:'01 / THE ROOT ZONE',board:['WHAT pH TELLS YOU','pH 5 vs. pH 6','pH 5: 10× the H⁺ activity','Match the crop'],diagram:'phScale',
    focus:[0,1,1,2,2,null,0],speech:[
      'Two soil samples can look the same. One can read pH five while the other reads six.',
      'Soil pH is a logarithmic scale. At five, hydrogen ion activity is ten times what it is at six.',
      'That one point changes which nutrients dissolve and what roots can take up.',
      'But six isn’t a universal target. Start with what you plan to grow.',
      'Blueberries want more acid than alfalfa. Liming them to the same pH makes no sense.',
      'I use a soil test, not the color of the dirt or a guess from the fence line.',
      'Now let’s look at what the meter sees, and what’s still hiding in the soil.'
    ]},
  {place:'bench',topic:'02 / TWO KINDS OF ACIDITY',board:['ACTIVE + RESERVE','Solution: H⁺','Surfaces: H⁺, Al³⁺','Watch root growth'],diagram:'exchange',
    focus:[0,1,1,1,2,2,null],speech:[
      'The pH reading reflects active acidity: hydrogen ions, H plus, in the soil solution.',
      'Clay and organic matter have charged sites that hold exchangeable ions.',
      'Exchangeable hydrogen and aluminum are part of the soil’s reserve acidity.',
      'As dissolved aluminum reacts with water, it releases more hydrogen ions.',
      'Below about pH 5.2, soluble aluminum can stunt roots in susceptible soils and crops.',
      'Short roots have less soil to draw from when a week turns dry.',
      'Raise the pH with lime if the soil test calls for it, and less aluminum stays dissolved.'
    ]},
  {place:'hopper',topic:'03 / WHERE ACIDITY COMES FROM',board:['ACIDITY ADDS UP','Ammonium → nitrate','H⁺ is released','Bases leave the field'],diagram:'nitrification',
    focus:[0,1,1,2,2,2,null],speech:[
      'Remember ammonium from our nitrogen episode? Follow it one step farther.',
      'As soil microbes turn ammonium into nitrate, they release hydrogen ions.',
      'Ammonium sulfate, and urea after it forms ammonium, can acidify soil over time.',
      'Rainfall can wash base cations like calcium, magnesium and potassium below the roots.',
      'A harvested crop takes some of those bases off the field, too.',
      'That’s why an old lime application doesn’t settle the question forever.',
      'Keep records and test again rather than giving up the nitrogen your crop needs.'
    ]},
  {place:'greenhouse',topic:'04 / NUTRIENTS AND pH',board:['A WORKING RANGE','Most row crops: 6–7','P can tie up','Micros vary'],diagram:'bars',
    focus:[0,1,1,2,2,0,null],speech:[
      'For most row crops, roughly pH six to seven is a useful range. Check your crop’s target.',
      'In acid soils, iron and aluminum can tie up phosphorus.',
      'At high pH, phosphorus can form less soluble compounds with calcium.',
      'Iron, manganese, zinc and boron generally become less available as pH climbs.',
      'Molybdenum often goes the other way: less is available at low pH.',
      'Strong acidity can also hamper legume nodulation and the nitrogen it brings.',
      'Don’t chase pH seven by default. More lime isn’t always more nutrition.'
    ]},
  {place:'bench',topic:'05 / READ BOTH pH NUMBERS',board:['THE SOIL REPORT','Water pH: where now?','Buffer pH: lime need','Compare like samples'],diagram:'bars',
    focus:[0,1,1,1,2,2,null],speech:[
      'Water pH is where the soil stands now. Compare it with your crop’s target to see if you need lime.',
      'Buffer pH helps a lab estimate how much lime it will take to reach that target.',
      'The lab adds a solution that resists a pH change. Reserve acidity pulls its pH down.',
      'Buffer pH isn’t another reading of field pH, or a direct measurement of exchange capacity.',
      'Clay and organic matter can hold more reserve acidity than sand at the same water pH.',
      'So the clayey sample can need more lime for the same pH rise. Read the actual report.',
      'Use the lab’s locally calibrated lime recommendation, not someone else’s buffer chart.'
    ]},
  {place:'tank',topic:'06 / CHOOSE THE RIGHT LIME',board:['TWO LIMESTONES','Calcitic: CaCO₃','Dolomitic: CaMg(CO₃)₂','Use the Mg test'],diagram:'bag',
    focus:[0,1,null,2,2,null,2],speech:[
      'Calcitic lime is mostly calcium carbonate. It supplies calcium as it reacts.',
      'Dolomitic lime is calcium magnesium carbonate. It supplies magnesium as well as calcium.',
      'Both use carbonate to neutralize acidity, so less aluminum stays dissolved.',
      'If the soil test calls for lime and magnesium is low, dolomitic lime can do both jobs.',
      'If magnesium is adequate, there’s no reason to pay extra just to add more.',
      'Compare delivered cost for the same neutralizing value, not just the price per ton.',
      'If you need magnesium but not lime, ask about a magnesium source that won’t raise pH.'
    ]},
  {place:'hopper',topic:'07 / READ THE LIME TAG',board:['QUALITY PER TON','CCE: neutralizing power','Finer works faster','ENV / ECCE'],diagram:'sieve',
    focus:[0,0,1,1,2,2,2],speech:[
      'Calcium carbonate equivalent, CCE, rates neutralizing power against pure calcium carbonate.',
      'Pure calcium carbonate is the 100 percent reference. Some materials can rate higher.',
      'The tag also tells you about particle size. Lime reacts at the surface of each particle.',
      'Fine material passing a 60-mesh sieve reacts faster than coarser 8-mesh material.',
      'Effective neutralizing value combines CCE and fineness. Your area may call the rating ECCE.',
      'For a 2 ton/acre recommendation at 100% ENV, apply 2.5 tons/acre of an 80% ENV lime.',
      'Match the tag to the lab’s rating and units. Some ratings also account for moisture.'
    ]},
  {place:'shed',topic:'08 / GYPSUM IS NOT LIME',board:['CHECK THE CHEMISTRY','Gypsum: CaSO₄·2H₂O','Supplies Ca + S','Not a pH correction'],diagram:'bag',
    focus:[1,1,null,2,null,2,2],speech:[
      'Gypsum supplies calcium and sulfur. That doesn’t make it a substitute for limestone.',
      'Gypsum’s calcium can replace sodium on soil exchange sites in some sodic soils.',
      'That only solves the sodium problem if it can be leached away with adequate drainage.',
      'Gypsum has sulfate, not carbonate. It doesn’t neutralize acidity like lime.',
      'In some acid subsoils, gypsum can ease aluminum stress without liming the soil.',
      'That’s a different job from raising the pH of your topsoil.',
      'For a low pH, use the soil test’s lime recommendation instead of swapping in gypsum.'
    ]},
  {place:'spreader',topic:'09 / GIVE LIME TIME',board:['FIELD APPLICATION','Apply months ahead','Mix if appropriate','Plan high rates'],diagram:'plan',
    focus:[0,0,1,1,2,2,null],speech:[
      'Lime is sparingly soluble. It reacts where it lands and moves slowly down the profile.',
      'Apply it months before you need the pH change, and look for a dry, trafficable field.',
      'If you already till, mixing lime through the recommended depth puts it in contact with more soil.',
      'In no-till, surface lime can change the top layer first. Sample depths as your lab advises.',
      'If the rate is very high, check whether the local recommendation calls for splitting it.',
      'Calibrate the spreader for your material so the actual rate matches the plan.',
      'Record the product, effective rate and date. Leave enough time before you judge the result.'
    ]},
  {place:'tank',topic:'10 / MAKE A LIME PLAN',board:['BEFORE YOU SPREAD','Sample by zone','Read pH + Mg','Rate, record, retest'],diagram:'plan',
    focus:[0,0,1,1,2,2,null],speech:[
      'Sample by management zone. Keep the sandy rise and the heavier bottom separate.',
      'Take several cores per zone, at the depth your lab recommends, and make a composite.',
      'Read the water pH with the crop target. Use buffer pH and the lab’s rate if lime is needed.',
      'Read the magnesium result before deciding between calcitic and dolomitic lime.',
      'Use the product’s ENV to adjust the rate to the same basis as the lab recommendation.',
      'Mark the zones you treated. Retest in two to three years, or follow your local schedule.',
      'Test the soil, then buy the lime. I’m Mara Reed. See you next time.'
    ]}
];

export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'mara',text:'Two fields can read the same pH and need very different amounts of lime.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'mara',text,notebookRow:focus[j]};
  }))
];
