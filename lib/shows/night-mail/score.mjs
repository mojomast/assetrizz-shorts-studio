import {mixer} from '../../substandard-kit.mjs';

// The letter has a little sonic signature: paper, two clicks, a high shimmer.
// The clicks return at the door and the shimmer migrates into the sky.
export function score(at,low){
  const {q,bed,cues}=mixer();
  const hit=(beat,name,offset=0,gain=.43,pan=0,duration=2)=>q(name,at[beat]+offset,{gain,pan,duration});
  const music=(key,from,to,gain,fade=1)=>bed(key,at[from],at[to],gain,'music',{fadeIn:fade,fadeOut:fade});
  bed('amb_studio_room',0,at.title,.64);
  music('music_mystery_pizzicato','chute','count',.67,.3);
  hit('chute','drawer_metal',0,.49,-.34);hit('chute','paper_rustle',.51);hit('chute','clipboard_clack',1.23);hit('chute','clipboard_clack',1.56);hit('chute','commercial_pop',1.89,.38,.24);
  hit('bite','fabric_rustle',.24);hit('fourth','drawer_close',.1);hit('fourth','paper_tear',.45);hit('fourth','impact_thud',1.35);
  hit('address','paper_rustle',.03);hit('address','commercial_sparkle',.4,.24,.18);
  hit('flick','sonar_ping',.12,.2,.18);hit('guess','riser_long',1,.37,0,3);
  music('music_warm_pad','title','deadline',.74);
  hit('title','reverse_swell',0,.44,0,3);hit('title','commercial_sparkle',1.9,.35);
  bed('sub_hull_hum',at.depart,at.island,.55);bed('wind_breeze',at.depart,at.weather,.65);
  hit('depart','truck_rev',.37,.41,-.54,3.3);hit('depart','whoosh_slow',2.97,.56,.68);
  hit('deadline','paper_rustle');hit('chart','radio_squelch',.12,.25);hit('chart','sonar_ping',.46,.19,-.38);
  music('music_mystery_pizzicato','chart','approach',.49);
  hit('waveHold','fabric_rustle',.31,.27,-.4);hit('imitate','keyboard_typing',.23,.27,.48);
  hit('approach','whoosh_slow',.61,.37,-.3);hit('none','hull_groan',-.64,.27,.29,4);
  hit('report','radio_squelch',.16,.22,.37);hit('last','reverse_swell',.56,.24);
  bed('wind_storm',at.weather,at.two,.68);bed('rain_heavy',at.storm,at.bolt,.43);
  music('music_suspense_pulse','weather','bolt',.68);
  hit('weather','thunder_roll',.17,.56,-.35,5);hit('brake','impact_metal_clang',.13,.26);hit('tilt','impact_boom');
  hit('vote','sonar_ping',.15,.29,-.32);hit('commit','riser_short',1.44,.48);
  hit('turn','whoosh_fast',.12,.53,.6);hit('expense','impact_thud',.12,.43,-.41);
  hit('up','hull_groan',.7,.43,.3,3);hit('bolt',low?'light_switch':'thunder_roll',.14,.59,0,low?.4:4);
  hit('bolt',low?'sub_drop':'impact_boom',.33,.53);music('music_warm_pad','two','island',.93);
  hit('two',low?'sonar_ping':'commercial_sparkle',.16,.36,-.65);hit('floating',low?'hull_groan':'sparkler_fizzle',.22,.27,.44);
  hit('descend','whoosh_slow',.46,.42);bed('wind_breeze',at.island,at.sorry,.66);
  hit('island','impact_metal_clang',3.11,.3,-.32);hit('knock','door_knock',.09,.42,-.4);hit('knock','door_open_creak',1,.46,.45);
  bed('amb_studio_room',at.sorry,at.firstnight,.53);hit('still','footstep_wood',.04,.43,-.4);
  hit('delivery','paper_rustle',.24,.37);hit('pause','sonar_ping',.22,.13);
  music('music_warm_pad','gloves','first',.48);
  hit('circle','fabric_rustle',.42,.2,.43);hit('return','paper_rustle',.19);hit('ruling','clipboard_clack',1.69,.25,.45);
  hit('open','paper_tear',.21,.3);hit('open','commercial_sparkle',1.14,.34,.25);hit('open','reverse_swell',1.96,.21);
  bed('wind_breeze',at.read,at.sealbreak,.49);music('music_warm_pad','read','mom',.63,1.7);
  hit('firstnight','wind_storm',.01,.18,-.29,5);hit('dark','fabric_rustle',.68,.26);
  hit('saw','whoosh_slow',.07,.25,.65);hit('thank','paper_rustle',.18,.17);
  hit('sleeves','fabric_rustle',1.29,.31,-.45);
  music('music_romantic_swell','circle2','alone',.73,1.6);
  hit('sealbreak','cork_pop',.67,.3);hit('sealbreak','commercial_sparkle',1.1,.26,-.38);
  hit('ribbon','reverse_swell',.34,.42,.5);bed('wind_breeze',at.sealbreak,at.aboard,.62);
  hit('ride','whoosh_slow',.83,.47,.55);bed('sub_hull_hum',at.aboard,at.answer,.48);
  hit('scan','keyboard_typing',.07,.31,.45);hit('scan','sonar_ping',1.5,.2,-.26);
  hit('stamp','clipboard_clack',.6,.55);hit('stamp','impact_thud',.62,.51);hit('stamp','clipboard_clack',1.09,.35);
  music('music_warm_pad','reverse','black',.76);hit('answer','commercial_sparkle',.61,.32,.45);hit('credit','paper_rustle',1.78,.33);
  return cues;
}
