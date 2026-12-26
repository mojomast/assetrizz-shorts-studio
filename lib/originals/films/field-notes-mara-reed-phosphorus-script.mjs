export const lessonStart=14, beatSeconds=8, linesPerLesson=7;
export const lessons=[
  {place:'planter', topic:'01 / WHY PHOSPHORUS STAYS PUT', board:['ROOT ZONE P','Energy + roots','Immobile in soil','Diffusion reach'],
    focus:[0,0,1,1,2,2,null], speech:[
    'Plants need phosphorus for ATP energy transfer, root development and early seedling vigor.',
    'Cool spring soils slow root growth, so young plants can show purple leaves even in fair soil.',
    'Unlike nitrate, phosphorus binds tightly to soil minerals and barely leaches downward.',
    'Most of the total phosphorus in a field is locked in solid minerals or organic matter.',
    'Roots mostly reach dissolved phosphorus by diffusion over just a few millimeters.',
    'Because it moves so little, root volume and placement matter just as much as the rate.',
    'To manage phosphorus well, start with the forms roots actually take up and what locks them up.'
  ]},
  {place:'lab', topic:'02 / ORTHOPHOSPHATE & SOIL pH', board:['pH & FIXATION','H₂PO₄⁻ / HPO₄²⁻','Low pH: Fe & Al','High pH: Ca lock'],
    focus:[0,0,1,1,2,null,null], speech:[
    'Roots absorb phosphorus almost entirely as dissolved orthophosphate ions in soil water.',
    'Below pH 7.2, H₂PO₄⁻ dominates; above it, HPO₄²⁻ takes over, and roots take up H₂PO₄⁻ faster.',
    'In acidic soil below pH 5.5, iron and aluminum oxides bind orthophosphate tightly.',
    'Liming an acid field toward pH 6.0 to 6.5 often frees more phosphorus than adding extra bag.',
    'In alkaline or calcareous soil above pH 7.5, free calcium precipitates phosphorus compounds.',
    'That fixation is why soil pH between roughly 6.0 and 7.0 is the availability sweet spot.',
    'Before you blame a fertilizer rate, check the pH. Chemistry decides what stays soluble.'
  ]},
  {place:'shed', topic:'03 / MAP VS DAP: DRY SOURCES', board:['AMMONIUM P','MAP  11-52-0','DAP  18-46-0','Seed-row caution'],
    focus:[0,0,1,1,null,2,null], speech:[
    'Monoammonium phosphate, or MAP, runs about 11-52-0 and dissolves into an acidic zone near pH 4.',
    'That slightly acid reaction makes MAP a steady fit on neutral to high-pH calcareous soils.',
    'Diammonium phosphate, or DAP, runs about 18-46-0 and creates a brief alkaline zone near pH 8.',
    'Because DAP releases free ammonia at high pH, it carries more risk right next to a seed.',
    'Both MAP and DAP are water-soluble orthophosphate sources once granules absorb soil moisture.',
    'On calcareous soils or close to seedlings, many growers favor MAP over DAP to curb ammonia burn.',
    'Remember fertilizer labels list P₂O₅, not pure P. Multiply P₂O₅ by 0.436 to get elemental P.'
  ]},
  {place:'shed', topic:'04 / TSP & GRANULAR CHOICES', board:['DRY OPTIONS','TSP  0-46-0','No nitrogen salt','Cost per unit P'],
    focus:[0,0,1,null,2,2,null], speech:[
    'Triple superphosphate, or TSP, is 0-46-0, made by treating rock phosphate with phosphoric acid.',
    'TSP supplies water-soluble orthophosphate plus roughly 15 percent calcium, with zero nitrogen.',
    'That zero-nitrogen analysis helps when legumes don’t need starter N or salt injury is a worry.',
    'Rock phosphate itself dissolves very slowly and usually only helps in strongly acid soils.',
    'Compare dry phosphorus products by delivered cost per pound of P₂O₅, not the price per ton.',
    'Credit the nitrogen in MAP or DAP only if the crop and timing will actually use that nitrogen.',
    'Once dissolved, orthophosphate behaves the same in soil regardless of which dry bag brought it.'
  ]},
  {place:'tank', topic:'05 / LIQUID POLYPHOSPHATE (APP)', board:['LIQUID STARTER','APP  10-34-0','Ortho + poly mix','Hydrolysis time'],
    focus:[0,1,1,2,2,0,null], speech:[
    'Ammonium polyphosphate, commonly 10-34-0, is the standard clear liquid phosphorus starter.',
    'Roughly half of APP’s phosphorus is orthophosphate; the rest is linked polyphosphate chains.',
    'Polyphosphate chains can chelate micronutrients like zinc, keeping tank mixes clear in spring.',
    'Roots still absorb orthophosphate, so soil enzymes and water must hydrolyze the chains first.',
    'In warm, moist soil that breakdown takes days; in cold soil it runs slower but still feeds early.',
    'Liquid 10-34-0 handles easily on a planter, though it often costs more per pound of P₂O₅.',
    'Pick liquid for precision placement and convenience, not because it dodges soil chemistry.'
  ]},
  {place:'planter', topic:'06 / BANDING VS BROADCAST', board:['PLACEMENT','Broadcast: build','2x2 band: starter','Pop-up limits'],
    focus:[0,0,1,1,2,2,1], speech:[
    'Broadcast phosphorus mixes with a huge volume of soil, which raises contact with fixing minerals.',
    'Broadcasting works well to build soil test levels or feed established hay and pasture stands.',
    'Banding concentrates phosphorus in a narrow strip, saturating fixation sites near young roots.',
    'A classic two-by-two band sits two inches beside and two inches below the seed for safe access.',
    'In-furrow pop-up puts low rates right with the seed; too much salt or ammonia injures seedlings.',
    'Check crop-specific salt limits, especially on sandy or dry soil and with sensitive soybeans.',
    'On low-testing or high-fixing soils, banding often gives more response per pound than broadcast.'
  ]},
  {place:'lab', topic:'07 / BRAY, OLSEN & MEHLICH-3', board:['SOIL P TESTS','Bray P1: acid','Olsen: alkaline','Mehlich-3: broad'],
    focus:[null,0,0,1,2,null,null], speech:[
    'A soil P test does not measure total phosphorus; it estimates the fraction a crop can reach.',
    'Bray P1 uses an acid fluoride extractant and works well on acidic to neutral soils.',
    'On calcareous high-pH soils, free lime neutralizes Bray acid and can under-report available P.',
    'The Olsen test uses sodium bicarbonate and is the standard choice on alkaline, calcareous soils.',
    'Mehlich-3 is a multi-element extractant widely used across acidic to mildly alkaline fields.',
    'Never compare ppm numbers across different labs or extractants without a local calibration chart.',
    'Decide with local extension whether a field fits a sufficiency rate or a build-and-maintain plan.'
  ]},
  {place:'greenhouse', topic:'08 / MYCORRHIZAE & THE ROOT WEB', board:['MYCORRHIZAE','Hyphae extend P','Tillage & hosts','High P dials down'],
    focus:[0,0,0,1,1,2,null], speech:[
    'Most crops partner with arbuscular mycorrhizal fungi that grow inside and beyond the roots.',
    'Their microscopic hyphae reach far past the narrow phosphorus depletion zone around a root.',
    'In exchange for plant sugars, the fungi haul orthophosphate back from tiny soil pores.',
    'Heavy tillage tears up fungal networks, and long bare fallows starve them of living host roots.',
    'Cover crops and reduced tillage help keep living hyphae ready for the next cash crop.',
    'When soil test phosphorus is already very high, plants send less carbon to mycorrhizal partners.',
    'Biology does not replace fertilizer on starved soil, but it helps every pound work harder.'
  ]},
  {place:'buffer', topic:'09 / RUNOFF, EROSION & 4R', board:['KEEP P IN FIELD','Particulate P','Dissolved P','4R + buffers'],
    focus:[null,0,1,null,2,2,2], speech:[
    'Even small phosphorus losses to creeks and lakes can trigger algae blooms downstream.',
    'Particulate phosphorus rides off the field attached to eroding soil during heavy rain.',
    'Dissolved reactive phosphorus washes straight off surface-applied fertilizer, manure and residue.',
    'Never spread phosphorus on frozen, snow-covered or saturated ground before a rainstorm.',
    'Subsurface banding or light incorporation cuts dissolved runoff compared to bare surface spread.',
    'Grassed waterways, cover crops and creek buffer strips slow water and trap sediment.',
    'Four-R stewardship means right source, right rate, right time and right place for water too.'
  ]},
  {place:'buffer', topic:'10 / BUILD YOUR PHOSPHORUS PLAN', board:['FIELD CHECKLIST','Match test + pH','Band where needed','Guard the creek'],
    focus:[0,0,1,1,2,null,null], speech:[
    'Start with a zone soil test using the extractant calibrated for your soil pH and region.',
    'Fix severe soil acidity first so iron and aluminum stop locking up the phosphorus you buy.',
    'On low-testing or cool spring fields, band MAP or liquid APP safely near emerging roots.',
    'On high-testing fields, skip unnecessary buildup and credit any manure phosphorus applied.',
    'Keep fertilizer below the surface when you can, and stay off frozen slopes before runoff.',
    'Support mycorrhizae with living roots and track yield strips against your soil test trends.',
    'Put phosphorus where roots can reach it and creeks cannot. I’m Mara Reed. See you next time.'
  ]}
];
export const lessonEnd=lessonStart+lessons.length*linesPerLesson*beatSeconds;
export const lines=[
  {from:1,to:7.5,who:'mara',text:'Nitrogen moves with water. Phosphorus mostly sits where you put it—until it ties up.'},
  ...lessons.flatMap(({speech,focus},i)=>speech.map((text,j)=>{
    const from=lessonStart+(i*linesPerLesson+j)*beatSeconds;
    return {from,to:from+7.6,who:'mara',text,notebookRow:focus[j]};
  }))
];
