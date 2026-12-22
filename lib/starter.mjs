import {normalizeMotion} from './motions.mjs';
import {expressiveMotions} from './library-packs/motions-expressive.mjs';
import {directingCameras} from './library-packs/cameras-directing.mjs';
import {broadcastGraphics} from './library-packs/graphics-broadcast.mjs';
import {stagedScenes} from './library-packs/scenes-staged.mjs';
import {stagedCharacters} from './library-packs/characters-staged.mjs';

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
function character(id,name,description,tags,role,rig){
  return item('character',id,name,description,tags,{id,name,role,rig});
}
function scene(id,name,description,tags,location,lighting='day'){
  return item('scene',id,name,description,`${location} location set ${tags}`,{id,name,location,lighting,placements:[],props:[]});
}
function graphics(id,name,description,tags,cues){
  return item('graphics',id,name,description,`graphics package ${tags}`,{cues});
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

  // Interaction and partner-contact motion pack. Pair with choreography for contact timing.
  motion('handshake-offer','Handshake • offer','Extend the right hand, keep the elbow soft and hold steady for a partner.','interaction handshake partner',1.6,false,[
    [0],[16,4,[42,-70],[-18,-28]],[36,6,[154,-244],[-36,-44]],[62,4,[198,-286],[-32,-40]],[86,3,[196,-281],[-30,-36]],[100,2,[191,-276],[-28,-32]]
  ]),
  motion('handshake-shake','Handshake • shake','Meet the grip and pump twice with a small nod before releasing.','interaction handshake partner',1.8,false,[
    [0,2,[150,-250],[-22,-30]],[18,2,[176,-272],[-24,-30]],[34,-4,[182,-214],[-28,-36]],[52,5,[188,-280],[-24,-30]],[70,-3,[178,-210],[-28,-34]],[86,4,[184,-272],[-22,-28]],[100,0,[40,-60],[-8,-12]]
  ]),
  motion('high-five-windup','High five • wind up','Sink the weight, pull the palm back and draw attention to the raised hand.','interaction highfive partner celebration',1.3,false,[
    [0],[22,7,[-46,-48],[24,-26]],[48,10,[-74,-162],[32,-34]],[72,-4,[-35,-112],[24,-26]],[100,-6,[-20,-96],[18,-22]]
  ]),
  motion('high-five-slap','High five • slap','Drive the palm up and through, follow through, then shake off the sting.','interaction highfive partner celebration',2.1,false,[
    [0,-6,[-20,-96],[18,-22]],[14,2,[96,-376],[-28,-54]],[26,8,[244,-548],[-42,-76]],[39,5,[238,-530],[-46,-84]],[58,-2,[142,-354],[-30,-48]],[76,6,[182,-184],[-52,-52],[20,-22],[-12,0]],[100,2,[46,-70],[-18,-28]]
  ]),
  motion('fist-bump','Fist bump','Hold a loose fist forward with one small downward bump.','interaction fistbump partner',1.4,false,[
    [0],[14,5,[52,-96],[-20,-26]],[38,7,[164,-246],[-30,-40]],[55,1,[168,-222],[-32,-42]],[72,5,[166,-248],[-30,-40]],[100,0,[38,-58],[-8,-12]]
  ]),
  motion('hug-open','Hug • open arms','Open both arms wide and step in, leaving the landing to the partner.','interaction hug partner warmth',1.8,false,[
    [0],[16,-4,[-76,-158],[-89,-164]],[42,10,[-142,-236],[-148,-242]],[68,7,[-118,-264],[-126,-272]],[86,4,[-54,-124],[-64,-132]],[100,2,[-30,-80],[-34,-84]]
  ]),
  motion('hug-pat','Hug • pat','Two gentle pats at shoulder height, then ease back with a smile.','interaction hug partner warmth',2.2,false,[
    [0,2,[-30,-80],[-34,-84]],[18,6,[-64,-232],[-74,-224]],[34,2,[-44,-206],[-58,-216]],[50,6,[-68,-238],[-72,-226]],[66,3,[-46,-210],[-58,-216]],[82,5,[-66,-230],[-70,-222]],[100,0,[-12,-24],[-16,-28]]
  ]),
  motion('shoulder-tap','Shoulder tap','Reach across, tap twice, then withdraw with a questioning tilt.','interaction tap attention partner',1.9,false,[
    [0],[18,6,[86,-146],[12,-22]],[40,9,[212,-266],[18,-28]],[54,5,[196,-252],[18,-28]],[70,9,[214,-268],[18,-28]],[84,2,[54,-92],[8,-18]],[100,-4,[8,-18],[0,0]]
  ]),
  motion('hand-on-heart','Hand on heart','Place the right palm on the chest and incline the head with sincerity.','pose sincerity oath reaction',2.6,false,[
    [0],[16,-5,[86,-198],[-16,-24]],[38,-2,[176,-246],[-28,-32]],[58,-2,[180,-242],[-28,-32]],[82,-6,[176,-240],[-24,-28]],[100,-6,[174,-238],[-22,-26]]
  ]),
  motion('shared-laugh','Shared laugh','Head tips back, shoulders bounce three times and one hand fans the face.','reaction laugh group joy',2.4,false,[
    [0],[12,-10,[4,-10],[4,-10]],[24,-24,[42,-84],[-22,-44],[12,0],[-8,0]],[38,-16,[58,-104],[-28,-54],[8,0],[-6,0]],[52,-25,[44,-88],[-22,-46],[12,0],[-8,0]],[67,-15,[58,-102],[-28,-52],[8,0],[-6,0]],[82,-18,[38,-64],[-18,-34]],[100,-4,[8,-12],[-6,-8]]
  ]),
  motion('back-turn-dismiss','Back turn','Turn the shoulder with a flat palm, pause, then glance back once.','reaction dismiss rude comedy',2.5,false,[
    [0],[16,8,[46,-84],[-24,-38]],[34,-4,[122,-46],[34,-18],[-22,0],[18,0]],[52,-6,[120,-44],[36,-16],[-22,0],[18,0]],[72,4,[112,-116],[28,-22],[-20,0],[16,0]],[100,2,[78,-72],[18,-16],[-14,0],[10,0]]
  ]),
  motion('offer-seat','Offer a seat','Sweep one arm toward an empty chair and bow slightly.','gesture hospitality host proposal',2.2,false,[
    [0],[14,-5,[-64,-142],[-44,-72]],[36,12,[-188,-214],[-76,-118]],[58,8,[-212,-166],[-68,-104]],[78,2,[-178,-132],[-54,-86]],[100,0,[-40,-62],[-18,-34]]
  ]),
  motion('seated-idle','Seated • rest','A breathing, listening loop with hands settled low and small head drifts.','seated loop listener idle',4.2,true,[
    [0,0,[-124,-42],[-128,-40]],[28,2,[-121,-40],[-126,-38]],[52,-2,[-126,-43],[-130,-41,],[0,0]],[74,1,[-122,-41],[-127,-39]],[100,0,[-124,-42],[-128,-40]]
  ]),
  motion('seated-talk','Seated • explain','One hand lifts to make a point while the other stays grounded and the head nods.','seated loop dialogue explain',3.4,true,[
    [0,0,[-122,-42],[-128,-40]],[16,-6,[-82,-198],[-124,-42]],[32,5,[18,-286],[-120,-40]],[48,1,[-42,-208],[-124,-42]],[64,-4,[24,-274],[-122,-40]],[82,3,[-72,-174],[-126,-42]],[100,0,[-122,-42],[-128,-40]]
  ]),
  motion('bow-flourish','Theatrical bow','Sweep one arm wide before folding into a deep, held bow.','gesture bow host stage',2.8,false,[
    [0],[16,-6,[96,-286],[-76,-42]],[34,24,[-156,-262],[92,-58]],[56,27,[-174,-214],[78,-44]],[76,22,[-160,-206],[70,-40]],[100,5,[-18,-24],[8,-10]]
  ]),
  motion('tip-hat','Tip the cap','Catch the brim, lift it with a nod, then settle it back in place.','gesture hat greeting comedy',2.1,false,[
    [0],[12,-6,[-64,-236],[-22,-24]],[28,6,[-142,-354],[-34,-34]],[48,-2,[-138,-430],[-34,-34]],[68,7,[-146,-356],[-34,-34]],[86,2,[-72,-244],[-22,-24]],[100,0,[0,0],[0,0]]
  ]),
  motion('wipe-brow','Wipe the brow','Sweep a forearm across the forehead, flick it away and exhale.','reaction relief tired working',2.5,false,[
    [0],[12,-8,[54,-104],[-18,-28]],[30,9,[-126,-398],[-26,-36]],[48,14,[-182,-404],[-28,-36]],[64,4,[72,-116],[-24,-30]],[82,8,[86,-62],[-18,-24]],[100,2,[22,-24],[-8,-12]]
  ]),
  motion('face-palm','Face palm','Hold still, pinch the bridge of the nose, then cover the eyes.','reaction exasperation comedy',2.6,false,[
    [0],[8,2,[24,-46],[-12,-22]],[22,3,[118,-278],[-18,-28]],[42,9,[172,-384],[-22,-30]],[62,13,[182,-396],[-22,-30]],[82,8,[158,-354],[-20,-26]],[100,4,[74,-138],[-10,-18]]
  ]),
  motion('sneeze-real','Sneeze','Two shallow breaths, a sharp forward snap and a long recovery.','reaction sick comedy sneeze',2.2,false,[
    [0],[12,-8,[-22,-66],[16,-54]],[22,-4,[-34,-92],[26,-72]],[36,-18,[-54,-174],[52,-134]],[48,-26,[-74,-212],[72,-160]],[60,-8,[-32,-84],[28,-58]],[78,8,[24,-42],[-10,-24]],[100,2,[10,-18],[-4,-8]]
  ]),
  motion('hero-landing','Hero landing','Drop low, brace one fist to the floor and rise with the free arm out.','pose action superhero entrance',2.6,false,[
    [0],[18,-4,[-22,-24],[16,-20]],[30,26,[62,-72],[-82,-54],[82,-126],[-62,-118]],[54,24,[74,-40],[-92,-74],[88,-148],[-68,-136]],[76,6,[-96,-242],[148,-196],[64,-84],[-44,-70]],[100,0,[-22,-34],[24,-24]]
  ]),
  motion('gracious-loss','Gracious loss','A small shrug, one hand offered in congratulations and a genuine nod.','interaction reaction sportsmanship partner',2.8,false,[
    [0],[6,-4,[-16,-24],[16,-28]],[24,9,[54,-164],[-54,-124]],[48,2,[186,-262],[-72,-92]],[68,6,[176,-248],[-62,-76]],[86,-4,[94,-154],[-28,-44]],[100,0,[18,-24],[-10,-14]]
  ]),

  // Canon props for the expanded kitchens, banquet hall, classroom and library.
  prop('pot','old-bessie','Old Bessie stockpot','A big enamel pot with a name plate and two wisps of steam.','kitchen soup wedding canon',150,520,660,1.15,'#e35643','SOUP'),
  prop('ladle','silver-ladle','Silver ladle','A long-handled ladle for serving chowder or soup.','kitchen serving tool',280,520,665,1.15,'#c9d4da'),
  prop('clipboard','inspection-clipboard','Inspection clipboard','A four-line checklist for inspectors, judges and quiz hosts.','office inspection checklist',540,470,650,1.05,'#a56d45','CHECK'),
  prop('bowl','serving-bowl','Serving bowl','A wide steaming bowl for the head table or a cooking segment.','kitchen serving table',640,635,670,1.1,'#f2e4c2','SOUP'),
  prop('cake','wedding-cake','Three-tier wedding cake','A piped three-tier cake with a gold topper and optional plaque.','banquet wedding cake celebration',640,590,690,1.15,'#fff1dc','JUST MARRIED'),
  prop('dishwasher','dishwasher','Commercial dishwasher','A stainless dishwasher with a porthole door, status lamps and steam.','kitchen appliance dishpit',1050,555,640,1.1,'#c6d3db'),
  prop('fridge','fridge','Kitchen refrigerator','A tall two-door refrigerator with magnets and a label plate.','kitchen appliance fridge',1140,555,645,1.05,'#d6e0e5','KEEP CLOSED'),
  prop('carton','milk-carton','Milk carton','A gable-top carton for milk, juice or an expired surprise.','kitchen prop food carton',880,470,680,1.2,'#f7f2e5','MILK'),
  prop('tray','serving-tray','Serving tray','A tray with a cloche and two coupe glasses for banquet service.','banquet serving tray',720,480,680,1.1,'#d9b56f'),
  prop('bouquet','flower-bouquet','Flower bouquet','A purple vase of fresh blooms for a reception table.','banquet flowers decor',410,570,640,1.1,'#8b5bb1'),
  prop('balloons','balloon-bundle','Celebration balloons','Five weighted balloons for openings, parties and watch nights.','party celebration balloons',260,560,600,1.1,'#e85243'),
  prop('podium','podium','Speaking podium','A wooden lectern with a gooseneck mic and name plaque.','speech press conference studio',640,585,665,1.05,'#b86048','WELCOME'),
  prop('phone','desk-phone','Tip-line desk phone','A retro desk phone with three glowing line keys.','office newsroom phone',840,490,680,1.2,'#5f7f8f'),

  // Additional framing presets built on the four shots and zoom.
  camera('two-shot-tight','Tight two-shot','Frame two performers close enough to read both reactions.','auto',1.75),
  camera('wide-establish','Grand establish','A clean wide view to open a location or a big ensemble beat.','wide',1.05),
  camera('speaker-close','Speaker close-up','A strong single for a punchline, confession or reveal.','auto',2.25),
  camera('reaction-snap','Reaction snap','A deep single for a silent listener reaction.','right',2.4),
  camera('left-reaction','Left reaction','A deep single for a silent listener on stage left.','left',2.35),
  camera('detail-insert','Detail insert','Isolate a prop or clue at macro scale with focus supplied by the line.','wide',4.1),
  camera('group-medium','Group medium','Fit three or four performers without losing their expressions.','auto',1.45),
  camera('stage-left-single','Stage left single','A medium single biased toward the left side of the stage.','left',1.85),

  // Recurring Lantern Bay cast records. IDs match the flagship production scripts.
  character('marnie','Marnie Bell','Restaurant owner and reluctant master of ceremonies.','lantern-bay cast owner restaurant','Owner',{base:'rigchar_001_average_workwear',fullBody:true}),
  character('milo','Milo Calloway','Server, taste-tester and the calm eye of every storm.','lantern-bay cast server restaurant','Server',{base:'rigchar_002_athletic_tailored',fullBody:true,clothing:{outfit:'outfit_exp_apron_work_outfit_athletic'}}),
  character('verity','Verity Vane','Signal News reporter who arrives before the facts do.','lantern-bay cast reporter news','Reporter',{base:'rigchar_003_plussize_academic',fullBody:true}),
  character('nana','Nana Saffron','Regular customer with a warm chair, a sharp memory and a soft heart.','lantern-bay cast regular restaurant','Regular',{base:'rigchar_2001_tall_robot_service_butler',fullBody:true,accessories:{neck_acc:'beaded_wooden_necklace_neck_acc'}}),
  character('gull','Gideon Gull','Harbor regular who believes in queues, signals and second helpings.','lantern-bay cast regular harbor','Regular',{base:'rigchar_2103_stocky_monster_bog_witch',fullBody:true}),
  character('crumb','Lachlan Crumb','Health inspector with a clipboard, a checklist and a conscience.','lantern-bay cast inspector clipboard','Inspector',{base:'rigchar_2202_petite_alien_cyclops',fullBody:true}),
  character('priya','Priya Nair','Wedding planner at the Gilded Spoon who planned for everything but the dishwasher.','lantern-bay cast wedding-planner banquet','Wedding planner',{base:'rigchar_001_average_workwear',fullBody:true,clothing:{outfit:'outfit_canvas_overalls_average'}}),
  character('theo','Theo Park','Dishwasher technician and the groom, in that order on a bad day.','lantern-bay cast technician groom banquet','Dishwasher technician',{base:'rigchar_002_athletic_tailored',fullBody:true}),

  // Complete reusable set records using the shared stage locations.
  scene('gilded-kitchen','The Gilded Spoon kitchen','A working commercial kitchen with a pass window, range, hood and steel counters.','kitchen restaurant set day night','kitchen','day'),
  scene('gilded-banquet','The Gilded Spoon banquet hall','A dusk-lit reception hall with chandeliers, tall windows and a parquet dance floor.','banquet wedding reception set dusk','banquet','dusk'),
  scene('room-12','Room 12 classroom','A warm classroom with a chalkboard, clock and three rows of desks.','classroom school set day','classroom','day'),
  scene('reading-room','Lantern Bay reading room','A tall reading room with arched sunset window, bookcases and brass lamps.','library reading room set dusk','library','dusk'),

  // Ready-to-apply broadcast graphics packages.
  graphics('breaking-news-banner','Breaking news package','Ticker, lower third and coming-up card for a fictional bulletin.','news breaking ticker lower-third',[
    {type:'ticker',start:0.5,duration:8,title:'LIVE','detail':'Fictional bulletin • Lantern Bay • Community news, harbor weather and tomorrow’s tide.'},
    {type:'lower-third',start:2,duration:5,title:'BREAKING NEWS','detail':'Fictional report • Signal News'},
    {type:'coming-up',start:9,duration:5,title:'COMING UP','detail':'The Gilded Spoon reopens after the wedding chaos'}
  ]),
  graphics('station-opening-package','Station opening package','A bumper, explainer and lower third for a show opening.','opening bumper ident lower-third',[
    {type:'bumper',start:0,duration:5,title:'LANTERN BAY','detail':'Original local television'},
    {type:'explainer',start:5,duration:4,title:'TONIGHT','detail':'A new episode from the Gilded Spoon'},
    {type:'lower-third',start:9,duration:4,title:'THE DISHWASHER INCIDENT','detail':'A fictional sitcom'}
  ]),
  graphics('rolling-credits','Closing credits package','Two credit rolls followed by a station ident.','credits closing ident',[
    {type:'credits',start:0,duration:7,title:'THE DISHWASHER INCIDENT','detail':'Marnie Bell • Milo Calloway • Priya Nair'},
    {type:'credits',start:7,duration:6,title:'THE GILDED SPOON','detail':'Nana Saffron • Gideon Gull • Theo Park'},
    {type:'bumper',start:14,duration:4,title:'LANTERN BAY','detail':'Fictional programming'}
  ]),
  graphics('weather-and-promo','Weather and promotion package','Weather card, explainer and coming-up promotion.','weather promo coming-up chart',[
    {type:'weather',start:0,duration:6,title:'HARBOR WEATHER',detail:'Clear with a chance of chowder',celsius:17},
    {type:'explainer',start:6,duration:5,title:'TIDE TABLE','detail':'Low tide at 18:42 • High tide at 00:51'},
    {type:'coming-up',start:12,duration:5,title:'UP NEXT','detail':'Field Notes: Behind the Kitchen Door'}
  ]),

  // Additive expansion collection (library-expansion-2): 24 motions, 12 cameras,
  // 12 graphics packages, 8 staged scenes and 4 character profiles. Appended after
  // the original 99 starter records so existing IDs, versions and payloads stay unchanged.
  ...expressiveMotions,
  ...directingCameras,
  ...broadcastGraphics,
  ...stagedScenes,
  ...stagedCharacters
];
