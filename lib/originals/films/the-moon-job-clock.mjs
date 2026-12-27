// Time in seconds. The quiet stretches are for the lift, pursuit and hatch.
export const lines=[
  [.55,3.6,'p','At midnight, somebody stole the moon.'],
  [4.4,6.8,'p','We have a suspect.'],
  [7.85,10.85,'m','Pip. That’s a goose.'],
  [11.23,14.38,'p','Please keep your voice down.'],
  [18.25,21.99,'p','Get it back before the tide goes out.'],
  [22.27,24.2,'k','How far out?'],
  [24.65,26.62,'p','Kansas.'],
  [27.45,31.45,'m','We swap it for something round. Same weight.'],
  [32.1,34.68,'m','What did you bring?'],
  [35.66,37.8,'k','Blueberry.'],
  [41.15,43.56,'p','Easy. Slowly.'],
  [48.28,50.36,'k','See? Piece of cake.'],
  [54.8,56.64,'m','Punch it!'],
  [61.4,64.76,'p','I distinctly remember saying slowly.'],
  [68.45,71.31,'k','Something’s knocking.'],
  [71.7,73.68,'m','On the door?'],
  [74.22,77,'k','Inside the moon.'],
  [79.2,82.91,'m','She wasn’t stealing it. She was nesting.'],
  [83.29,85.45,'k','Turn us around!'],
  [91.2,94.65,'m','It’s okay. We brought it back.'],
  [104.5,107.62,'k','Huh. A little light sleeper.'],
  [110,112.98,'m','Pip, why is Saturn calling?'],
  [113.75,116.85,'p','They’d like a family rate.']
].map(([from,to,who,text])=>({from,to,who,text}));
export const voices={m:'am_michael',k:'am_puck',p:'bm_fable'};
export const cuts=[0,3.9,7.32,11.08,14.5,18,22.1,24.42,27,31.8,35,38,41,44,48,50.5,52.2,54.65,57,61,65,68,71.5,74,77.32,79,83.1,85.6,88.45,91,95,98.35,101.3,104.2,108,109.8,113.3,117.2,120];
export const fx=[
  ['wind_breeze',0,.5,3.9],['sub_hull_hum',3.9,.35,12.5],['amb_studio_room',18,.4,22.1],['wind_breeze',22.1,.54,27],['amb_office',27,.5,38],['station_offair_hum',38,.34,54.8],['sub_hull_hum',55,.54,90],['wind_breeze',90,.53,120],
  ['reverse_swell',.1,.51],['light_switch',2.42,.69],['sub_drop',2.5,.59],['radio_squelch',4.1,.31],['camera_click',6.96,.52],['music_suspense_stab',7.28,.35],['fabric_rustle',10.71,.3],['goose_honk',13.93,.26],
  ['commercial_whoosh_in',14.47,.69],['clipboard_clack',15.15,.42],['impact_thud',16.12,.49],['paper_rustle',18.09,.5],['sonar_ping',20.35,.31],['water_splash',24.31,.53],
  ['light_switch',27,.43],['clipboard_clack',29.32,.41],['drawer_open',33.85,.5],['microwave_ding',35.2,.41],['commercial_sparkle',36.43,.39],['door_locked_rattle',38.17,.42],
  ['gameshow_wheel_tick',40.06,.37],['gameshow_wheel_tick',41.51,.37],['gameshow_wheel_tick',43.14,.38],['reverse_swell',43.62,.5],['whoosh_fast',45,.67],['carton_thump',46.2,.53],['glass_clink',47.32,.32],
  ['paper_tear',50.54,.65],['sub_drop',51.14,.41],['goose_honk',52.42,.66],['klaxon_alarm',53.06,.3],['impact_metal_clang',54.5,.36],['truck_rev',55.4,.51],['whoosh_fast',57.35,.71],
  ['thunder_roll',58.53,.29],['goose_honk',59.43,.49],['whoosh_slow',60.4,.42],['hull_groan',64.1,.22],['whoosh_fast',65.1,.56],['impact_boom',66.44,.53],
  ['door_knock',67.1,.6],['door_knock',70.68,.45],['glass_clink',74.02,.35],['door_knock',76.63,.49],['paper_tear',77.52,.47],['sonar_ping',78.37,.22],
  ['reverse_swell',81.58,.3],['whoosh_slow',85.51,.61],['impact_thud',88.42,.38],['water_slosh',89.06,.36],['fabric_rustle',91.15,.31],['door_knock',94.88,.45],['paper_tear',96.34,.53],
  ['cork_pop',98.35,.59],['commercial_sparkle',98.46,.67],['goose_honk',100.6,.21],['reverse_swell',101.2,.38],['phone_ring_classic',108.1,.38],['phone_hangup',109.54,.32],['goose_honk',116.69,.35],['commercial_pop',117.28,.57]
];
export const music=[
  ['music.noir-held-breath',0,7.25,.64],['music.caper-case-joint',7.66,13.52,.59],
  ['music.caper-crew',14.5,24.28,.76],['music.caper-planning',27,34.65,.66],
  ['music.caper-case-joint',37.48,48.15,.62],['music.caper-goes-wrong',52.36,57.15,.77],
  ['music.action-ostinato',57.05,67.3,.84],['music.noir-held-breath',68.4,76.1,.54],
  ['music.epic-memory',77.5,85.56,.62],['music.epic-quest',85.63,91,.67],
  ['music.bell-lullaby',92.4,101.25,.64],['music.warm-resolution',101.2,108.04,.85],
  ['music.caper-crew',116.86,120,.83]
];
export function soundtrack(s,lookup){
 for(const [id,at,gain,to] of fx)if(to)s.bed(id,at,to,gain);else s.q(id,at,{gain,...(id==='goose_honk'&&at===100.6?{rate:1.76}:{})});
 for(const [id,from,to,gain] of music)s.music(lookup(id).tune,{from,to,gain,fadeIn:.18,fadeOut:.32});
}
