// Public shelves combine the genre metadata on new releases with editorial picks
// for shorts that originally had only a format and a broad comedy tag.
const shelf=(id,name,color,tags,picks='',keywords='')=>({id,name,color,keywords,
  tags:tags.toLowerCase().split('|').filter(Boolean),picks:picks.split(/\s+/).filter(Boolean)});
export const genres=[
  shelf('mystery','Mystery & Crime','#176b87','mystery|crime|crime procedural|heist|thriller|political thriller',
    'fog-harbor-blues midnight-laundromat-detective goose-noir the-ham-job polite-heist elevator-pitch-heist antique-roadshow-scam lawn-order honk-court mc-b-under-the-headframe mc-f-midnight-signal flagships-behind-kitchen-door painted-bench dry-gulch','noir detective suspense courtroom heists'),
  shelf('sci-fi','Sci-Fi','#41449a','sci-fi|science fiction|space opera',
    'ring-of-pluto seed-ship return-policy moon-landlord orbital-dmv space-hoa hoa-space-station neo-suburb-2099 time-travel-barista brick-and-shorty the-left-sock welcome-back set-night-signal human-in-the-loop mall-walkers parallel-park-99','science fiction sci fi space time travel'),
  shelf('comedy','Comedy','#bd412b','comedy|sitcom|farce|comedy drama|dramedy|satire',
    'dry-gulch partial-powers the-ham-job mc-g-casino-night flagships-interactive gate-fourteen','funny laughs'),
  shelf('fantasy','Fantasy & Magic','#773f9c','fantasy|superhero',
    'lesser-prophecy hex-and-homework magical-tax-season medieval-tech-support set-lantern-tales set-side-quests noodle-fist captain-lint local-weather tiny-mayor-big-pigeon suburban-kaiju-hoa dino-real-estate high-noon-rinse','magical wizard superheroes'),
  shelf('drama','Drama','#9c3558','drama|period drama|telenovela|melodrama|romance|dramedy|comedy drama|coming of age',
    'casa-marigold second-fiddle mc-a-hard-water mc-b-under-the-headframe knights-move ping-pong-heart','romantic dramas'),
  shelf('adventure','Action & Adventure','#b7541c','action|adventure|disaster|superhero|western|road trip|travel',
    'lifeboat-nine mountain-rescue high-noon-rinse captain-lint dust-to-dust last-muffin one-take cart-giga-drive antique-road-rage noodle-fist wave-of-laundry outrun-the-pack set-side-quests sofa-so-good the-red-stapler-of-destiny silent-running-sandwich','rescue survival westerns'),
  shelf('spooky','Supernatural','#266456','supernatural',
    'after-the-bell haunted-ikea vampire-dmv haunted-food-truck ghost-inspector-general pawn-of-the-dead mc-f-midnight-signal shadow-tax unexpected-item midnight-drive-thru soup-knows hungry-roommate','ghosts vampires spooky horror haunted'),
  shelf('sitcoms','Sitcoms','#b22d44','sitcom', 'mc-a-hard-water hench flagships-dishwasher-incident sunset-court','situation comedy'),
  shelf('work','Workplace','#41678b','workplace|medical',
    'waiting-room tape-four mandatory-fun human-in-the-loop hench carry-on one-take group-chat elevator-pitch the-red-stapler-of-destiny medieval-tech-support dentist-small-talk gym-bro-librarian orbital-dmv vampire-dmv pigeon-air-traffic worlds-worst-translator big-honk goose-noir quiet-car elevator-agreement midnight-drive-thru','office shift'),
  shelf('games','Sports & Games','#137477','sports|competition|game show|reality|reality tv',
    'paper-crown-wrestling hard-sweep guess-the-wet is-it-ham queue-finals power-nap the-chair-waits grandma-esports-pro ping-pong-heart range-of-motion outrun-the-pack bake-off-99 gnome-island underwater-cooking-show knights-move mall-walkers mc-g-casino-night antique-roadshow-scam antique-tupperware','game shows reality tv competition esports'),
  shelf('food','Food & Cooking','#a14624','cooking show',
    'black-flag-bakery supper-rush grandmas-tactical-kitchen rise-and-grind soup-knows speed-of-soup noodle-fist underwater-cooking-show flagships-interactive bake-off-99 haunted-food-truck time-travel-barista last-muffin is-it-ham set-dough-club silent-running-sandwich one-crisp csi-food-court','baking kitchen food'),
  shelf('music','Music & Stage','#89357e','musical|music',
    'second-fiddle curtain-up extreme-commute-the-musical detention-fm i-agree set-silent-reels','theatre theater musicals performing arts'),
  shelf('nature','Nature & Learning','#386e30','nature|educational|education|documentary|mockumentary',
    'under-the-hedge hive-minded still-waters field-notes-mara-reed grafted rise-and-grind pipe-dreams set-paper-wild wild-baggage set-patent-pending the-quiet-hour-with-greg night-museum','documentaries how to educational science'),
  shelf('family','Kids & Family','#904393','kids|preschool',
    'iron-sprout puddle-post night-museum mountain-rescue sesame-street the-grinch jingle-all-the-way harry-potter set-paper-wild sock-neighbourhood','children family'),
  shelf('broadcast','News & Talk','#2267a3','news|talk show|podcast',
    'flagships-signal-news mc-f-midnight-signal mc-c-news-at-six local-weather','radio interview broadcast'),
  shelf('holiday','Holiday','#a32638','holiday','the-grinch jingle-all-the-way die-hard bad-santa','christmas festive')
];
export const collections=[
  shelf('interactive','Interactive','#953e72','interactive','mc-g-casino-night flagships-interactive','choices choose your ending'),
  shelf('moose-crossing','Moose Crossing','#296350','moose crossing','mc-b-under-the-headframe mc-a-hard-water'),
  shelf('lantern-bay','Lantern Bay','#25588c','lantern bay','flagships-after-hours flagships-dishwasher-incident'),
  shelf('matthew-kyle','Matthew & Kyle','#825029','matthew & kyle','sub-standard nobody-asked','matthew and kyle'),
  shelf('pilots','Five-minute pilots','#664cb0','','','new shows premieres'),
  shelf('visual','Visual shorts','#006775','','set-ink-hours set-lantern-tales set-paper-wild set-patent-pending set-night-signal set-silent-reels set-made-up-numbers set-punctuation set-dough-club set-side-quests happy-anniversary','experimental art design'),
  shelf('everyday','Everyday absurdity','#a33755','','thermostat-wars the-allen-key one-crisp group-chat tape-four the-chair-waits high-noon-rinse honk-court local-weather moon-landlord the-left-sock mandatory-fun power-nap quiet-car last-muffin elevator-agreement lawn-order i-agree sofa-so-good happy-anniversary set-punctuation set-made-up-numbers set-ink-hours big-honk unexpected-item','absurd surreal'),
  shelf('retro','Retro TV','#70409e','ads|station idents|retro broadcast','rizztv-bumpers rizztv-commercials local-weather set-night-signal guess-the-wet','commercial breaks bumpers')
];
export const shelves=[...genres,...collections];
export const formats={all:'All formats',movies:'Movies',series:'Series',shorts:'Shorts'};
export const sorts={newest:'Newest first',az:'Title A–Z',quick:'Shortest first',long:'Longest first'};
const cache=new WeakMap();
export function shelvesFor(m){
  if(!cache.has(m)){
    const tags=(m.genres||[]).map(x=>x.toLowerCase());
    cache.set(m,shelves.filter(s=>s.picks.includes(m.id)||s.tags.some(t=>tags.includes(t))||
      (s.id==='pilots'&&m.kind==='series'&&m.chapterCount===1&&Math.round(m.duration)===300&&/pilot/i.test(m.subtitle))));
  }
  return cache.get(m);
}
const clean=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const index=new WeakMap();
function terms(m){
  if(!index.has(m))index.set(m,clean([m.title,m.subtitle,m.synopsis,m.year,m.kind,...(m.genres||[]),...(m.keywords||[]),...shelvesFor(m).flatMap(s=>[s.name,s.keywords])].join(' ')));
  return index.get(m);
}
export function selectTitles(movies,{format='all',genre='',query='',sort='newest'}={}){
  const words=clean(query).split(' ');
  const result=movies.filter(m=>(!genre||shelvesFor(m).some(s=>s.id===genre))&&
    (format==='all'||m.kind===({movies:'movie',series:'series',shorts:'short'})[format])&&words.every(w=>terms(m).includes(w)));
  const cmp=sort==='az'?(a,b)=>a.title.localeCompare(b.title):sort==='quick'?(a,b)=>a.duration-b.duration:sort==='long'?(a,b)=>b.duration-a.duration:(a,b)=>(b.releaseOrder||0)-(a.releaseOrder||0);
  const term=clean(query);
  return result.sort((a,b)=>(term&&sort==='newest'?Number(!clean(a.title).includes(term))-Number(!clean(b.title).includes(term)):0)||cmp(a,b));
}
