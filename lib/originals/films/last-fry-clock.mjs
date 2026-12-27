// Seconds, on the same clock as the action and the foley.
export const lines=[
  [.6,2.7,'m','Kyle. Put it down.'],
  [3.1,5.6,'k','You said you were full.'],
  [6.1,8.8,'m','I was full of burger.'],
  [22.2,24.5,'k','Did you just parry my elbow?'],
  [24.9,27.2,'m','I know your whole order.'],
  [42.4,44.9,'k','You forgot the side.'],
  [52.4,54.6,'m','That was my good roof.'],
  [56.1,58.5,'k','Matthew. Look up.'],
  [65.2,67.9,'m','Fine. We split it.'],
  [68.3,70.7,'k','Lengthwise.'],
  [75,77.3,'m','The salt line is mine!'],
  [80.1,82.7,'k','Then I get the crunch!'],
  [104.3,106.8,'m','Perfect. Two equal halves.'],
  [109.9,111.8,'k','Did that bird just...'],
  [113,115.1,'m','You still hungry?'],
  [115.5,117.8,'k','I could do another burger.']
].map(([from,to,who,text])=>({from,to,who,text}));
export const combos=[
  [12.36,0,'cross'],[13.14,1,'cross'],[13.79,0,'jab'],[14.32,0,'hook'],[15.2,1,'kick'],[16.22,0,'cross'],[16.74,1,'jab'],[17.25,0,'kick'],[18.12,1,'elbow'],[19.02,0,'hook'],[20.28,1,'elbow'],
  [29.25,1,'kick'],[30.6,0,'upper'],[31.4,0,'cross'],[32.33,1,'kick'],[33.1,1,'cross'],[33.8,0,'hook'],[34.72,1,'upper'],[35.7,0,'kick'],[36.2,1,'jab'],[37.12,0,'cross'],[38.1,1,'kick'],[39.1,0,'upper'],[40.45,1,'cross'],
  [47.2,1,'axe'],[60.55,0,'cross'],[61.28,1,'jab'],[62.12,0,'upper'],[62.78,1,'kick'],[63.73,0,'cross']
];
export const cues=[
  [0,'wind_breeze',.48,120],[.16,'plate_clink',.4],[2.9,'paper_rustle',.32],[5.88,'music_suspense_stab',.45],[8.73,'riser_short',.6],[10.13,'impact_boom',.64],[11.47,'whoosh_slow',.5],
  ...combos.flatMap(([t,f,strike],i)=>[[t-.2,'whoosh_fast',.3,.36,f?.62:-.62],[t,i%4===0?'impact_metal_clang':strike==='kick'?'impact_thud':'impact_punch',.7,.7,f?-.32:.32]]),
  [20.24,'sub_drop',.64],[22,'wind_breeze',.3,6],[27.32,'riser_short',.53],[28.55,'impact_boom',.59],[30.59,'whoosh_slow',.72],[40.48,'sub_drop',.51],[41.41,'whoosh_fast',.42],[44.3,'riser_long',.49],[47.15,'impact_boom',.6],[48.92,'impact_crash',.65],[49.32,'thunder_roll',.7,5],
  [51.93,'carton_thump',.45],[55.27,'reverse_swell',.6],[58.49,'whoosh_slow',.46],[64,'impact_boom',.51],[68.3,'glass_clink',.22],[70.56,'riser_long',.47,5],[72.1,'thunder_roll',.56,6],[77.24,'impact_boom',.52],[78.19,'sparkler_fizzle',.56,5],[82.2,'riser_short',.42],[83.7,'impact_boom',.69],[84.65,'wind_storm',.55,12],[85.95,'thunder_roll',.7,6],[90.22,'sub_drop',.62],[93.42,'impact_crash',.55],[96.14,'impact_boom',.72],[96.47,'thunder_roll',.48,6],[101.75,'plate_clink',.42],[102.88,'commercial_sparkle',.38],[107.2,'whoosh_fast',.5],[108.09,'goose_honk',.46],[112.18,'goose_honk',.3],[117.9,'impact_punch',.61],[118.04,'whistle_blow',.3,1.7]
];
