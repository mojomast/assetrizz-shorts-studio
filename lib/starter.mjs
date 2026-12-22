import {normalizeMotion} from './motions.mjs';

function item(type,id,name,description,tags,data){
  return {id,version:'1.0.0',type,name,description,tags:tags.split(' '),data,
    provenance:{source:'Studio original starter collection'},license:{name:'MIT'},status:'published'};
}

// Beat in hundredths of the clip, tilt, then right/left hand and foot offsets.
function motion(id,name,description,tags,duration,loop,beats){
  const keys=beats.map(([beat,head_angle,right_wrist,left_wrist,right_ankle,left_ankle,ease])=>
    ({at:beat/100,head_angle,right_wrist,left_wrist,right_ankle,left_ankle,ease}));
  return item('motion',id,name,description,tags,normalizeMotion({id,name,duration,loop,keys}));
}

function prop(kind,id,name,description,tags,x,y,z,scale,color,label){
  return item('prop',id,name,description,`${kind} ${tags}`,{id,kind,x,y,z,scale,color,...(label?{label}:{})});
}
function camera(id,name,description,shot,zoom){
  return item('camera',id,name,description,`framing ${shot}`,{focus:[],zoom,shot});
}

export const starterItems=[
  motion('nervous-tie','Nervous tie adjustment','Check the room, tug twice at the knot, then smooth the tie down.','nervous gesture business',2.8,false,[
    [0],[10,-7,[32,-25]],[23,4,[-115,-205],[41,-38]],
    [31,9,[-242,-325],[79,-105]],[37,5,[-221,-279],[93,-119]],
    [46,2,[-248,-324],[92,-121]],[51,6,[-218,-284],[96,-122]],
    [65,-5,[-241,-323],[66,-91]],[80,-2,[-232,-142],[13,-24]],[92,2,[-39,-18]],[100]
  ]),
  motion('carry-cup','Carrying a cup','Careful alternating steps. Place a cup at the steady right hand and add a travel path.','walk carrying cup cafe loop',1.6,true,[
    [0,-2,[74,-222],[-32,-28],[25,0],[-28,0]],
    [13,1,[75,-225],[-71,-66],[48,-63],[-20,0]],
    [27,4,[71,-223],[-91,-83],[68,-24],[-9,0]],
    [42,2,[73,-219],[-56,-44],[54,0],[-16,0]],
    [57,-1,[74,-222],[-13,-28],[38,0],[-26,-22]],
    [72,-4,[76,-225],[29,-57],[24,0],[-61,-71]],
    [87,-3,[73,-220],[7,-32],[17,0],[-54,-11]],
    [100,-2,[74,-222],[-32,-28],[25,0],[-28,0]]
  ]),
  motion('sit-down','Sit and settle','Feel for the chair, fold the legs, then rest hands in lap. Lower the stage placement with the bend.','sit seated chair blocking',1.9,false,[
    [0],[15,-12,[21,-24],[-67,-78],[36,0]],
    [28,-6,[82,-103],[-115,-129],[63,-12],[-27,-6]],
    [49,12,[32,-49],[-55,-68],[89,-139],[-43,-125]],
    [58,7,[-34,-26],[7,-23],[103,-190],[-36,-184]],
    [69,-4,[-62,-21],[66,-11],[94,-168],[-38,-160]],
    [84,1,[-115,-53],[134,-44],[87,-170],[-24,-170]],
    [100,0,[-129,-39],[138,-36],[87,-170],[-24,-170]]
  ]),
  motion('check-watch','Late again','Lift a wrist, tap the dial, look up sharply and step out.','business impatient gesture',2.3,false,[
    [0],[13,5,[12,-18],[-50,-68]],[27,-11,[-51,-109],[131,-203]],
    [44,-15,[-265,-226],[155,-211]],[51,-12,[-223,-273],[151,-206]],
    [57,-13,[-262,-220],[151,-206]],[72,9,[-187,-164],[140,-182]],
    [88,3,[51,-52],[41,-78],[84,-97]],[100,2,[69,-53],[-62,-32],[105,0]]
  ]),
  motion('heavy-parcel','Heavy parcel lift','Brace wide, catch the load low, heave it to chest height and sag.','carry box weight business',2.5,false,[
    [0],[14,6,[46,-27],[-36,-22],[62,-51]],[27,11,[-54,-12],[60,-9],[95,0],[-39,0]],
    [44,7,[-100,-31],[105,-24],[95,0],[-39,0]],[53,13,[-89,-16],[97,-11],[95,0],[-39,0]],
    [69,-9,[-87,-238],[94,-231],[95,0],[-39,0]],[78,-3,[-87,-183],[94,-176],[95,0],[-39,0]],
    [91,3,[-84,-201],[97,-194],[95,0],[-39,0]],[100,5,[-84,-188],[97,-181],[95,0],[-39,0]]
  ]),

  // Reactions: leave room for the other actor's line to land.
  motion('double-take','Double take','Dismiss the news, freeze, then snap back with hands flying.','surprise reaction comedy',1.85,false,[
    [0],[12,9,[26,-25]],[25,-5,[-15,-12]],[42,-5,[-15,-12]],
    [49,21,[125,-287],[-35,-126],[59,-51]],[56,15,[178,-392],[-110,-231],[88,0]],
    [73,13,[149,-361],[-85,-213],[88,0]],[90,5,[74,-95],[-51,-42],[88,0]],[100,4,[39,-40],[-22,-13],[88,0]]
  ]),
  motion('startle-guard','Too close!','One foot recoils as a forearm shields the face. Peek out before lowering it.','fear reaction flinch',1.55,false,[
    [0],[9,-2],[18,-22,[-119,-472],[-151,-295],[26,-146],[-49,0]],
    [29,-16,[-165,-447],[-206,-329],[81,-74],[-49,0]],
    [39,-17,[-174,-434],[-186,-310],[93,0],[-49,0]],
    [63,-8,[-50,-382],[-146,-268],[93,0],[-49,0]],[81,4,[21,-292],[-57,-112],[93,0],[-49,0]],
    [100,1,[19,-56],[-32,-22],[93,0],[-49,0]]
  ]),
  motion('slow-burn','Slow burn','A long stare. The hands creep to the hips, then a single impatient foot tap.','anger reaction deadpan',3.5,false,[
    [0],[19,0],[44,-6,[-44,-31],[57,-52]],[61,-10,[-64,-94],[56,-88]],
    [75,-10,[-64,-94],[56,-88],[10,-49]],[79,-9,[-65,-89],[58,-87],[14,0]],
    [100,-12,[-65,-89],[58,-87],[14,0]]
  ]),
  motion('big-relief','What a relief','Unclench from a guarded pose. One hand stays over the heart as the other falls.','relief reaction sigh',2.1,false,[
    [0,-8,[-120,-252],[148,-229]],[15,-10,[-133,-281],[152,-266]],
    [29,-3,[-110,-289],[162,-239]],[48,11,[76,-135],[155,-219]],
    [61,6,[39,-14],[151,-212]],[76,1,[-9,-12],[147,-197]],
    [91,-3,[6,-9],[82,-71]],[100]
  ]),
  motion('penny-drops','Penny drops','Think it over, then shoot a hand up with a sudden answer.','idea reaction discovery',2.4,false,[
    [0],[19,7,[-138,-241],[62,-78]],[31,12,[-175,-344],[99,-130]],
    [51,9,[-185,-335],[95,-123]],[59,14,[-140,-297],[80,-97]],
    [70,-9,[114,-554],[-31,-73]],[78,-4,[136,-512],[-4,-37]],
    [92,-5,[138,-518],[9,-22]],[100,-3,[142,-492],[12,-15]]
  ]),
  motion('skeptic','Not convinced','Tip the head toward the speaker. A small sideways hand turn asks for proof.','reaction doubt listener',2.7,false,[
    [0],[18,-4],[37,14,[-38,-47],[70,-92]],[53,14,[-38,-47],[70,-92]],
    [67,11,[109,-220],[68,-88]],[81,10,[174,-188],[62,-79]],
    [100,8,[148,-159],[61,-79]]
  ]),

  // Dialogue and presentation.
  motion('take-floor','May I interrupt?','A hesitant half-raise gives way to a clear request for the floor.','gesture dialogue question',2.2,false,[
    [0],[16,4,[43,-91]],[30,8,[87,-243],[12,-20]],
    [47,-2,[34,-115],[48,-44]],[56,-5,[43,-127],[48,-44]],
    [71,5,[184,-412],[60,-61]],[82,2,[71,-562],[42,-56]],
    [100,1,[96,-536],[37,-43]]
  ]),
  motion('pass-baton','Over to you','Touch the chest, sweep out to the next speaker, then withdraw.','gesture host introduction',2,false,[
    [0],[16,-6,[-124,-180],[-35,-22]],[29,-3,[-148,-239],[-9,-34]],
    [42,4,[62,-346],[47,-67]],[55,9,[282,-287],[75,-96]],
    [73,5,[256,-240],[57,-72]],[88,1,[128,-91],[15,-28]],[100]
  ]),
  motion('compare-options','On the other hand','Weigh two alternatives in succession. Finish with the first one higher.','gesture explain debate',3.1,false,[
    [0],[13,-8,[6,-18],[-141,-183]],[25,-12,[-24,-43],[-209,-326]],
    [37,-5,[67,-96],[-168,-256]],[51,11,[174,-347],[-136,-152]],
    [63,8,[199,-290],[-147,-183]],[76,-3,[141,-176],[-172,-306]],
    [88,-7,[88,-117],[-193,-261]],[100]
  ]),
  motion('calm-room','Settle down','Start high, press the air down twice with the second hand trailing.','gesture dialogue calm',2.45,false,[
    [0],[12,4,[95,-232],[-38,-86]],[24,0,[142,-355],[-109,-317]],
    [38,7,[188,-154],[-162,-191]],[46,4,[172,-152],[-177,-139]],
    [57,-2,[122,-304],[-139,-256]],[72,5,[177,-123],[-181,-150]],
    [83,2,[147,-115],[-163,-103]],[100]
  ]),
  motion('tell-secret','Just between us','Shield a whisper with one hand and beckon the listener closer with the other.','gesture secret dialogue',2.65,false,[
    [0],[14,-6,[15,-39],[-106,-156]],[31,2,[-74,-297],[-193,-292]],
    [43,11,[-92,-407],[-102,-343]],[55,13,[-102,-401],[-189,-274]],
    [63,10,[-95,-417],[-94,-348]],[81,12,[-101,-403],[-67,-191]],
    [92,3,[-56,-242],[-36,-74]],[100]
  ]),
  motion('frame-size','It was this big','Measure a tiny gap, reconsider, then spread both arms to exaggerate the size.','gesture storytelling comedy',2.9,false,[
    [0],[18,5,[-114,-170],[99,-157]],[29,8,[-145,-232],[146,-232]],
    [44,8,[-145,-232],[146,-232]],[54,-5,[-118,-200],[129,-202]],
    [70,4,[277,-306],[-259,-272],[45,0],[-28,0]],[79,-2,[265,-284],[-251,-255],[45,0],[-28,0]],
    [100,3,[253,-247],[-241,-226],[45,0],[-28,0]]
  ]),
  motion('quiet-listen','Listening closely','A small head tilt leads a weight shift, then an answering dip.','listener subtle dialogue loop',4.6,true,[
    [0],[17,-4,[-8,-12],[11,-9]],[36,-7,[-16,-19],[25,-33],[11,0]],
    [56,-5,[-14,-16],[22,-29],[11,0]],[64,3,[-13,-16],[21,-26],[10,0]],
    [73,-3,[-12,-12],[19,-24],[9,0]],[100]
  ]),

  // Physical comedy and rhythm.
  motion('banana-save','Almost slipped','A foot shoots out. Windmill the arms, counter-kick and land in a wide stance.','comedy stumble balance',1.95,false,[
    [0],[12,6,[-43,-67],[-24,-22],[35,-68]],
    [23,-19,[177,-253],[-152,-479],[227,-160],[-18,0]],
    [35,-27,[102,-549],[-259,-220],[195,-93],[-36,0]],
    [45,2,[-41,-377],[-95,-61],[133,0],[-45,0]],
    [56,22,[224,-141],[-192,-330],[99,0],[-191,-137]],
    [66,11,[234,-315],[-96,-473],[99,0],[-129,-44]],
    [75,-9,[173,-275],[-227,-178],[99,0],[-83,0]],
    [88,4,[88,-67],[-93,-97],[99,0],[-83,0]],[100,-2,[29,-27],[-39,-41],[99,0],[-83,0]]
  ]),
  motion('missed-sneeze','Sneeze that never came','Two escalating windups, a breathless hold and an awkward release.','comedy sneeze fakeout',3.2,false,[
    [0],[15,-11,[-35,-116],[17,-66]],[23,-3,[-68,-168],[29,-99]],
    [37,-18,[-103,-302],[106,-160]],[45,-12,[-124,-353],[112,-154]],
    [58,-21,[-152,-395],[135,-197]],[72,-21,[-152,-395],[135,-197]],
    [81,4,[-76,-208],[73,-120]],[90,0,[31,-14],[-16,-26]],[100,9]
  ]),
  motion('not-me','Who, me?','Both hands point inward, then deny everything while one foot edges away.','comedy denial reaction',2.6,false,[
    [0],[9,11],[24,6,[-124,-219],[113,-202]],
    [38,10,[-138,-252],[120,-236]],[51,-9,[152,-337],[-175,-362],[-8,0],[-92,-61]],
    [62,8,[112,-383],[-136,-314],[-8,0],[-118,0]],
    [74,-7,[157,-332],[-194,-364],[-18,-48],[-118,0]],
    [85,3,[133,-312],[-141,-308],[-47,0],[-118,0]],[100,1,[98,-267],[-114,-239],[-47,0],[-118,0]]
  ]),
  motion('bug-chase','There’s a fly','Track it, miss overhead, swat across the chest and inspect the hand.','comedy swat mime',2.95,false,[
    [0],[12,13,[84,-108]],[23,-6,[155,-296],[-14,-37]],
    [31,9,[98,-557],[-71,-118]],[41,15,[242,-333],[-19,-56]],
    [53,-10,[107,-205],[-96,-204]],[61,-16,[-256,-259],[-146,-76]],
    [69,-7,[-201,-213],[-37,-32]],[83,8,[-61,-326],[6,-19]],
    [95,12,[-43,-312]],[100,10,[-57,-306]]
  ]),
  motion('sulk-kick','Kick a pebble','Hands tuck in, one toe tests the ground before a frustrated kick.','comedy sulk kick',2.25,false,[
    [0],[20,8,[-66,-40],[59,-39],[25,-34]],[32,11,[-74,-43],[70,-49],[67,0]],
    [45,9,[-72,-41],[67,-43],[51,-25]],[54,12,[-87,-48],[69,-49],[18,-72]],
    [65,-6,[64,-117],[-109,-85],[199,-136]],[79,-2,[17,-58],[-46,-37],[97,-39]],
    [89,5,[-47,-29],[52,-28],[72,0]],[100,8,[-69,-39],[62,-33],[72,0]]
  ]),
  motion('slow-clap','Sarcastic applause','Wait between measured claps, holding the head stubbornly to one side.','comedy clap loop',1.55,true,[
    [0,9,[-262,-216],[260,-216]],[10,9,[-262,-216],[260,-216]],
    [31,7,[-61,-188],[117,-230]],[47,6,[41,-203],[63,-260]],
    [72,7,[33,-212],[68,-254]],[84,11,[-263,-221],[261,-221]],
    [100,9,[-262,-216],[260,-216]]
  ]),
  motion('sneak','Tiptoe past','High careful feet, hands poised for balance. Animate the placement for travel.','walk stealth comedy loop',2.05,true,[
    [0,6,[135,-191],[-57,-106],[45,0],[-45,0]],
    [15,9,[59,-153],[-112,-216],[78,-137],[-34,0]],
    [29,3,[42,-112],[-151,-225],[105,-61],[-21,0]],
    [43,-4,[65,-106],[-132,-198],[69,0],[-24,0]],
    [59,-7,[142,-196],[-68,-122],[39,0],[-68,-74]],
    [72,-3,[161,-246],[-36,-91],[24,0],[-86,-151]],
    [89,4,[152,-215],[-49,-97],[37,0],[-71,-27]],
    [100,6,[135,-191],[-57,-106],[45,0],[-45,0]]
  ]),
  motion('pocket-groove','Offbeat groove','Two quick arm pumps against a slower alternating heel lift.','music dance loop',1.8,true,[
    [0,-6,[86,-167],[45,-82],[51,0],[-42,0]],
    [13,-12,[142,-349],[76,-102],[51,0],[-61,-79]],
    [25,-4,[57,-223],[99,-165],[51,0],[-44,0]],
    [34,-7,[123,-302],[63,-135],[51,0],[-45,-30]],
    [49,5,[-44,-102],[-64,-191],[52,0],[-42,0]],
    [63,13,[-88,-123],[-149,-388],[77,-102],[-42,0]],
    [76,4,[-113,-188],[-62,-214],[52,0],[-42,0]],
    [86,8,[-38,-145],[-113,-261],[58,-35],[-42,0]],
    [100,-6,[86,-167],[45,-82],[51,0],[-42,0]]
  ]),

  prop('cup','house-cup','House coffee','A takeaway cup for the counter or a careful crossing.','cafe carry',702,399,670,0.85,'#e97748'),
  prop('chair','guest-chair','Interview chair','Place behind a seated guest.','sit studio',405,612,480,1,'#367e85'),
  prop('table','round-table','Table for two','Center the conversation around a cafe table.','cafe restaurant',640,640,665,1,'#ab693e'),
  prop('sign','last-call','Last call','A closing-time cue at the edge of the set.','restaurant closing',1080,539,490,1,'#963b52','LAST CALL'),
  prop('mic','open-mic','Open mic','Center-stage microphone for a performer.','music studio',640,620,658,1,'#364366'),
  prop('plant','lobby-palm','Lobby greenery','Soften the far corner of the waiting room.','apartment decor',170,555,430,1.15,'#368a62'),
  prop('counter','pickup-counter','Pickup counter','A foreground barrier for serving scenes.','cafe service',821,651,686,1.1,'#2f6265'),
  prop('box','parcel','Special delivery','A package at the door for the heavy lift.','carry delivery',458,616,642,0.85,'#c99558'),
  prop('bench','park-bench','Rendezvous bench','Seat two in a park scene.','sit park',640,610,480,1.25,'#824d36'),
  prop('lamp','reading-lamp','Reading lamp','Frame a late-night conversation on the right.','light apartment',1050,575,500,1.05,'#f4ba54'),

  camera('house-wide','Establish the room','Open on the full stage and its entrances.','wide',1),
  camera('follow-dialogue','Follow the conversation','Use automatic speaker selection for dialogue coverage.','auto',1.25),
  camera('left-aside','Left aside','Leave room for a gesture from the left seat.','left',1.55),
  camera('right-reaction','Right reaction','Cut in on the right seat for a silent response.','right',1.9),
  camera('prop-insert','Object insert','Choose a prop as the line focus to isolate a clue or reveal.','wide',3.2),
];
