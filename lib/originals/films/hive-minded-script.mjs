export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'apiary', topic:'01 / KNOW THE COLONY', board:['WHO LIVES HERE','One queen','Workers: female','Drones: male'],
    focus:[null,0,0,1,1,1,2], speech:[
    'A hive is the box. The colony is the living thing inside it, and it changes every week.',
    'Usually there’s one queen. In a strong spring she can lay well over a thousand eggs a day.',
    'An egg hatches in three days. A queen emerges around day 16, a worker 21, a drone 24.',
    'Workers are female. They clean cells, nurse brood, build comb, guard the door, then forage.',
    'A summer worker may live only five or six weeks. Winter bees can last for months.',
    'The age mix matters: lose young nurse bees and the next round of brood suffers.',
    'Drones are male. They mate, and colonies usually evict them when the season turns lean.'
  ]},
  {place:'inspect', topic:'02 / INSPECT WITH A PURPOSE', board:['LOOK FOR','Eggs + brood','Food stores','Signs of disease'],
    focus:[null,null,null,0,0,1,2], speech:[
    'Pick a mild, calm day with bees flying. Know what you want to learn before you open up.',
    'Give a little cool smoke at the entrance and under the lid, then wait about a minute.',
    'Pull an outside frame first to make room. Hold frames over the hive in case she drops.',
    'One egg standing in the bottom of a cell means a queen was laying in the last three days.',
    'Healthy worker brood is usually a fairly solid patch with pearly white, curled larvae.',
    'Check for nectar, pollen and room to grow. Close up gently, without crushing bees.',
    'Sunken caps, foul odor or ropy larvae? Stop sharing gear and call your apiary inspector.'
  ]},
  {place:'mites', topic:'03 / COUNT VARROA MITES', board:['HALF CUP = 300 BEES','Alcohol wash','Sugar roll','Mites ÷ 3 = per 100'],
    focus:[null,null,0,0,1,1,2], speech:[
    'Varroa mites breed in capped brood and spread viruses. Looking at adult bees isn’t enough.',
    'Take half a cup, about 300 bees, from a brood frame. Make sure the queen isn’t in it.',
    'Alcohol wash: swirl the sample in rubbing alcohol for a minute, then strain out the mites.',
    'The wash kills those bees, but it gives a reliable count to guide the whole colony.',
    'Sugar roll: coat bees with powdered sugar in a mesh-lid jar. Wait, then shake hard.',
    'Count the fallen mites and return the bees. Damp sugar or gentle shaking can undercount.',
    'With 300 bees, divide your mite count by three. That gives mites per hundred bees.'
  ]},
  {place:'truck', topic:'04 / TURN COUNTS INTO ACTION', board:['MITE CALENDAR','Sample monthly','Act on threshold','Recheck after'],
    focus:[0,0,1,1,null,1,2], speech:[
    'Sample about once a month while bees are active, and watch closely in late summer.',
    'Late-summer colonies are raising winter bees. Mite damage then can show up months later.',
    'Many current guides call for action near two mites per hundred. Limits shift by season.',
    'Use your regional threshold. Don’t wait for crawling bees or crumpled wings.',
    'A strong colony can carry a large mite load. Big populations don’t mean low risk.',
    'Write down the date, method and count. A trend is more useful than a single memory.',
    'After any treatment, count again. That tells you whether it actually worked.'
  ]},
  {place:'shed', topic:'05 / INTEGRATED MITE CONTROL', board:['LAYER THE TOOLS','Break the cycle','Organic acids, thymol','Rotate + read label'],
    focus:[null,0,0,1,1,2,2], speech:[
    'Integrated management means monitoring, then choosing tools that fit the season and count.',
    'Removing capped drone brood traps mites. Pull it before those drones emerge.',
    'A split with a break in brood can slow mites. It helps, but you still need to sample.',
    'Oxalic acid works best with little capped brood, because it doesn’t get through the caps.',
    'Formic acid can reach into capped cells. Formic and thymol both have temperature limits.',
    'Synthetic strips have a place too. Rotate modes of action to help slow mite resistance.',
    'Use registered products. The label sets dose, temperature, safety gear and honey rules.'
  ]},
  {place:'inspect', topic:'06 / GET AHEAD OF SWARMS', board:['SWARM SEASON','Crowding + cells','Room early','Split with care'],
    focus:[null,0,0,1,1,2,2], speech:[
    'Swarming is how a colony reproduces: the old queen leaves with a large share of the bees.',
    'In the spring build-up, check every seven to ten days for crowding and queen cells.',
    'An empty queen cup is common. A cup with an egg or larva and royal jelly is a warning.',
    'Add space before they’re packed. Drawn comb gives the queen somewhere to lay right away.',
    'Cutting queen cells alone rarely changes their mind, and may leave you with no queen.',
    'One option is to move the old queen to a small split and leave good cells behind.',
    'Make sure both halves have brood or a queen, food, and enough bees to cover the frames.'
  ]},
  {place:'forage', topic:'07 / FORAGE, WATER & FEEDING', board:['THE PANTRY','Nectar + pollen','Water nearby','Feed with care'],
    focus:[0,0,1,null,2,2,2], speech:[
    'Nectar supplies carbohydrates. Pollen supplies protein and fats for raising young bees.',
    'Aim for bloom from early spring to fall. Bees often forage a couple of miles or more.',
    'Offer clean water with safe places to stand, ideally before they discover the neighbor’s.',
    'Heft the hives and check frames. A green field can still be a nectar desert.',
    'When stores are short, one-to-one sugar syrup suits spring; two-to-one suits fall.',
    'In cold weather, use dry sugar or fondant. Never feed syrup meant to end up in your honey.',
    'Avoid honey from unknown hives: it can carry disease. Reduce entrances if robbing starts.'
  ]},
  {place:'honeyhouse', topic:'08 / HARVEST RIPE HONEY', board:['BEFORE HARVEST','Mostly capped','Water under 18.6%','Leave winter food'],
    focus:[0,0,1,1,1,2,2], speech:[
    'Harvest surplus, not the pantry. Capped frames are a good first sign that honey is ready.',
    'If open cells rain nectar when you give the frame a gentle shake, leave it with the bees.',
    'Confirm with a calibrated honey refractometer. Capping alone doesn’t guarantee dryness.',
    'Aim for 18.6 percent water or lower. Many keepers like 18 or less for a safety margin.',
    'Wet honey can ferment in the jar as naturally occurring yeasts get to work.',
    'How much to leave depends on climate. Ask local keepers what gets colonies to spring.',
    'Keep honey supers off during mite treatments unless that product’s label allows them.'
  ]},
  {place:'shed', topic:'09 / EXTRACT IT CLEAN', board:['HONEY ROOM','Clean + dry','Uncap, spin, strain','Label + store'],
    focus:[0,0,1,1,1,2,2], speech:[
    'Use a clean, bee-tight room and food-safe gear. Check the food rules before you sell.',
    'Honey pulls moisture from humid air, so extract promptly and keep containers covered.',
    'Uncap the cells, balance the frames in the extractor, and start the spin gently.',
    'Strain out the wax, then let the tank stand so bubbles and fine bits can rise.',
    'Return wet supers carefully. Open sweets around the yard can start a robbing frenzy.',
    'Seal and label your jars. Crystals are natural; warm them gently if you want it liquid.',
    'Honey should never be fed to a baby under one year old, because of infant botulism risk.'
  ]},
  {place:'truck', topic:'10 / CARRY THE YEAR FORWARD', board:['BEE TRUCK NOTES','Strap and ventilate','Ready for winter','Record + compare'],
    focus:[null,0,0,1,1,2,2], speech:[
    'Moving bees? Check local rules, then travel in the cool of early morning or evening.',
    'Strap every box and keep air moving. A screened, closed hive can overheat fast.',
    'Short moves confuse foragers. A common rule: under three feet, or more than a few miles.',
    'Before winter you want healthy bees, low mites and plenty of food where they can reach it.',
    'Keep the hive dry and vented, block out mice, and protect it from harsh wind.',
    'Record queen signs, stores, mite counts and treatments. Next year starts with those notes.',
    'Look closely, count honestly, and leave them enough. I’m Augie Penrose. See you next time.'
  ]}
];
export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'augie',text:'A quiet hive can still be in trouble. Let’s learn what to look for.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'augie',text,cardRow:focus[j]};
  }))
];
