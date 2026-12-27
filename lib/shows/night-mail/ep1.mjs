import {put,prop,cam,shake,rig,motions,drift,grip} from '../kit.mjs';
import {screenplay,clock,castNames,slug} from './script.mjs';
import {depot,cockpit,lantern,counter,consoleDesk} from './sets.mjs';
import {sky,island,cloud} from './sky.mjs';
import {train,letter,bot,trail} from './objects.mjs';
import {title} from './title.mjs';
import {score} from './score.mjs';
import * as I from './inserts.mjs';

export const brief='A letter with no address, a keeper on his last shift and one impossible delivery before dawn. You choose how the Night Mail crosses the storm.';
export const choice={id:'storm-route',title:'Fly the Night Mail. Which way?',default:'high',openSeconds:clock.resolve-clock.open,
  options:[{id:'high',label:'Over the lightning',episodeId:slug+'-high',offset:clock.resolve},
    {id:'low',label:'Under the islands',episodeId:slug+'-low',offset:clock.resolve}]};
const actors=[
  {id:'m',name:castNames.m,role:'Night pilot',emotion:'confident',rig:rig('0878_slim_aviation')},
  {id:'p',name:castNames.p,role:'Pneumatic sorting assistant',emotion:'deadpan'},
  {id:'e',name:castNames.e,role:'Light keeper',emotion:'warm',rig:rig('1326_stocky_knitwear')},
  {id:'past',name:'Blue Sleeves',role:'Pilot, thirty years earlier',emotion:'warm',rig:rig('0878_slim_aviation','0247_tall_maritime')}
];
const pose=(at,x,y,head_angle)=>({at,left_wrist:[-20,-10],right_wrist:[x,y],head_angle});
const signature={id:'hello',name:'The little circle',duration:2.65,loop:false,keys:[pose(0,0,0,2),pose(.14,115,-356,-4),pose(.27,20,-489,-6),pose(.39,177,-454,4),pose(.51,41,-502,-6),pose(.62,153,-411,5),pose(.72,95,-352,3),pose(.81,39,-431,0),pose(.9,127,-466,-4),pose(1,56,-201,-1)]};
const brace={id:'brace',name:'Pull the brake',duration:1.5,loop:true,keys:[0,.26,.62,1].map((at,i)=>({at,left_wrist:[70,-209+i%3*27],right_wrist:[-58,-184-i%3*27],head_angle:[1,13,-7,1][i]}))};
const move=(id,art,z,keys,extra={})=>{
  const path=keys.map(([at,x,y,scale=1])=>({at:Number(at.toFixed(3)),x,y,scale}));
  return prop(id,art,path[0].x,path[0].y,z,{scale:path[0].scale,path,...extra});
};
const still=(id,art,x,y,z,scale=1,extra={})=>prop(id,art,x,y,z,{scale,...extra});
const home=(id,art,x,y,z,scale,ownerId)=>still(id,art,x,y,z,scale,{ownerId});
const focus={left:cam(395,350,1.87,399,343,1.95),right:cam(895,357,1.86,892,347,1.94),
  pair:cam(635,355,1.21,645,349,1.29),wide:cam(640,360,1),slow:cam(640,360,1,640,360,1.055),
  pan:cam(586,369,1.13,686,350,1.105),push:cam(640,360,1.05,640,350,1.29),
  jolt:shake(640,360,1.08,12),close:cam(640,342,1.12,640,332,1.25)};

function blocking(at,low){
  const scenes=[];
  function set(id,name,backdrop,placements=[],props=[]){scenes.push({id,name,location:'studio',lighting:'day',backdrop,placements,props})}
  const mira=(x=423,y=698,scale=1.23,options={})=>put('m',x,y,scale,{z:500,...options});
  const keeper=(x=858,y=700,scale=1.19)=>put('e',x,y,scale,{z:501});
  const pip=(start,end,x=837,y=326,scale=1.35)=>prop('pip',bot(),x,y,680,{...drift(x,y,start,end,{period:3.1,amp:16}),scale});
  const dash=()=>still('instruments',consoleDesk(),640,704,730,1.06);
  const item=()=>home('delivery',letter(),89,-226,760,.66,'m');
  set('sort','The shredder',I.chute(),[],[move('flight',letter(),800,[[0,640,370,.4],[.75,640,346,.73],[1.46,621,383,.48],[2.24,630,320,2.4],[at.fourth,632,387,.52],[at.fourth+.55,630,359,.8],[at.fourth+1.14,672,371,.4],[at.fourthEnd,615,370,5.45]])]);
  set('depot','Dead letter office',depot(),[mira()],[pip(at.bite,at.title),still('brass',counter(),640,704,710,1.06),item()]);
  set('address','An unusual address',I.stationery('address'));
  set('title','Main title',title());
  function flight(id,start,end,mode,points,opts={}){
    const a=at[start],b=at[end],{bank=0,rock=null,extra=[]}=opts;
    const path=points.map(([x,y,s],i)=>[a+(b-a)*i/(points.length-1),x,y,s]);
    const angle=bank*Math.PI/180;
    const tail=path.map(([t,x,y,s])=>[t,Math.max(24,x-(244*Math.cos(angle)+22*Math.sin(angle))*s),Math.min(700,Math.max(145,y+(22*Math.cos(angle)-244*Math.sin(angle))*s)),s]);
    set(id,id+' • Postal line',sky(mode),[],[
      ...(rock?[still('rock',island(id!=='memory'),rock[0],rock[1],220,rock[2])]:[]),
      move('cloudFar',cloud(),240,[[a,1050,465,.85],[b,340,427,.87]]),
      move('slipstream',trail(),380,tail,{rotation:bank}),move('express',train(),440,path,{rotation:bank}),...extra,
      move('cloudNear',cloud(),810,[[a,1254,667,1.8],[b,30,594,2.3]])]);
  }
  flight('launch','depart','rule','night',[[103,465,.35],[332,431,.6],[611,344,1.45],[1140,237,.38]],{bank:-10});
  const stowed=()=>still('delivery',letter(),647,493,744,.63,{rotation:-5});
  set('cab','Cab seven',cockpit(),[mira()],[dash(),pip(at.rule,at.weather),stowed()]);
  set('seal','Light in the seams',cockpit(),[],[still('glow',letter(),640,320,365,3.18,{rotation:-5})]);
  set('map','The night route',I.chart(),[],[move('marker',I.meteor(),620,[[at.chart,200,380,.33],[at.chart+1.7,617,245,.44],[at.chartEnd,1060,379,.41]])]);
  flight('glide','approach','none','night',[[274,417,.58],[567,341,1.1],[873,312,.76]]);
  flight('thunder','weather','storm','storm',[[439,343,.53],[604,381,.83],[709,346,.61]],{extra:[still('flash',I.lightning(),957,360,243,1,{start:at.weather+.25,end:at.weather+1.04})]});
  set('storm','The wall',cockpit('storm'),[mira()],[dash(),pip(at.storm,at.vote,860,312),stowed()]);
  set('fork','Route selector',I.chart(true),[],[still('marker',train(),200,377,630,.44)]);
  flight(low?'dive':'climb','turn','expense','storm',low?[[198,214,.42],[506,297,.99],[988,479,.57]]:[[198,506,.42],[506,397,.99],[988,163,.57]],{bank:low?21:-21});
  set('steep','Hard bank',cockpit('storm'),[mira(440,696,1.25,{rotation:low?8:-8})],[dash(),pip(at.expense,at.bolt,845,282),stowed()]);
  if(low){
    flight('cave','bolt','two','night',[[340,384,.55],[698,431,.53]],{rock:[783,162,1.3]});
    flight('whales','two','stars','night',[[225,487,.31],[613,444,.34]],{extra:[move('mother',I.whale(),480,[[at.two,406,290,.69],[at.stars,895,309,1.03]]),move('baby',I.whale(),473,[[at.two,139,353,.25],[at.stars,406,224,.38]])]});
    set('calf','A small salute',sky('night'),[],[move('child',I.whale(),420,[[at.floating,329,346,1.15],[at.account,747,264,1.51]])]);
  }else{
    flight('bolt','bolt','two','storm',[[305,380,.7],[991,238,.44]],{bank:-14,extra:[still('bolt',I.lightning(),625,322,450,1,{start:at.bolt+.13,end:at.bolt+.85})]});
    flight('beyond','two','stars','aurora',[[206,455,.51],[496,350,.66],[851,314,.41]],{bank:-9,extra:[move('star',I.meteor(),702,[[at.two,33,343,.6],[at.stars,1200,152,.4]])]});
  }
  set('float','Through the glass',cockpit(low?'night':'aurora'),[mira(419,702,1.18,{path:[{at:at.stars,x:419,y:702},{at:at.floating,x:437,y:664},{at:at.descend,x:405,y:683}]})],[dash(),pip(at.stars,at.descend,830,314),move('delivery',letter(),688,[[at.stars,585,440,.68],[at.floating,650,215,.73],[at.descend,558,423,.66]],{rotation:15})]);
  flight('descent','descend','island','night',[[336,257,.61],[826,375,.51]],{bank:12});
  flight('land','island','knock','night',[[200,275,.41],[526,331,.45],[707,340,.32]],{rock:[958,354,1.09]});
  set('door','Needle Island',sky('night'),[],[still('home',island(),640,361,410,1.53)]);
  set('keeper','End of the line',lantern(),[mira(415,693,1.16,{path:[{at:at.sorry,x:267,y:688},{at:at.stillEnd,x:426,y:696}]}),keeper()],[pip(at.sorry,at.open,647,408,.87)]);
  set('handoff','Special delivery',lantern(),[mira(465),keeper(794)],[item()]);
  set('ellis','Window light',lantern(),[keeper(875,1085,2.29)]);
  set('mira','Blue sleeves',lantern(),[mira(400,1090,2.29)]);
  set('open','Broken seal',lantern(),[],[still('closed',letter(),640,385,441,2.61,{end:at.open+.54}),still('opened',letter(true),640,418,441,2.61,{start:at.open+.54})]);
  set('note','The first night',I.stationery('note'));
  flight('memory','firstnight','thank','night',[[204,403,.41],[778,223,.36],[1102,148,.23]],{rock:[842,346,1.19]});
  set('memoryCab','Thirty years earlier',cockpit(),[put('past',592,765,1.43,{z:500})],[dash()]);
  set('window','A thousand replies',lantern('aurora'),[],[still('opened',letter(true),640,493,275,1.75),...Array.from({length:13},(_,i)=>move('glint'+i,I.meteor(),303,[[at.sealbreak+i*.09,640,395,.07],[at.ribbon,84+i*91,145+(i*61)%133,.24+i%3*.09]]))]);
  set('ribbon','Aurora',sky('aurora'),[],[still('needle',island(),861,418,225,.96),...Array.from({length:9},(_,i)=>move('starlight'+i,I.meteor(),300,[[at.ribbon,283+i*76,344-i*16,.25],[at.alone,92+128*i,149+i%3*77,.36]]))]);
  set('aurora','First night off',lantern('aurora'),[mira(),keeper()]);
  flight('together','ride','aboard','aurora',[[266,438,.25],[547,340,.85],[1010,287,.5]],{rock:[212,454,.65],bank:-8});
  for(const [id,name] of [['aboard','A fare question'],['goodbye','Two little circles']])set(id,name,cockpit('aurora'),[mira(),keeper()],[dash(),pip(at.aboard,at.answer,636,274,1.05)]);
  set('post','Handle with care',I.stationery('stamp'),[],[move('stamp',I.seal(),680,[[at.stamp+.38,694,395,2.54],[at.stamp+.62,694,395,1],[at.stamp+1.5,694,395,1]],{start:at.stamp+.38})]);
  set('answers','Someone waves back',sky('dawn'),[],[still('tower',island(),641,367,350,1.21),move('salute',I.meteor(),651,[[at.answer,601,191,.22],[at.answer+.6,811,254,.67],[at.answer+1.3,644,150,.63],[at.answer+2,508,240,.71],[at.answer+2.7,646,308,.72],[at.answerEnd,1227,174,.14]])]);
  set('end','End titles',I.finish());set('black','Out',I.black());
  return scenes;
}

export function makeEpisode(route='high',interactive=true){
  const {at,lines}=screenplay(route),low=route==='low',scenes=blocking(at,low);
  const clip=lines.map(({row:[sceneId,actorId,,text,shot,{label,motion}],duration})=>{
    const sc=scenes.find(s=>s.id===sceneId),present=sc.placements.map(p=>p.actorId);
    const direction={},performances={};
    for(const a of present){
      const cue=direction[a]={gaze:present.length>1?(a==='m'?'e':'m'):sc.props.some(p=>p.id==='pip')?'pip':'camera',emotion:a==='e'?'warm':'confident'};
      if(actorId==='p'&&sc.props.some(p=>p.id==='pip'))cue.gaze='pip';
      if(['mira','ellis','memoryCab'].includes(sceneId))cue.gaze='camera';
      if(['sleeves','mother','mom','could','thank','pause'].includes(label))cue.emotion='shy';
      if(['storm','steep'].includes(sceneId))cue.emotion='nervous';
      if(a==='m'&&['delivery','bite','third','zip'].includes(label)){cue.handTarget=grip('delivery','right',[0,28]);cue.gaze='delivery'}
      if(motion&&(!actorId||actorId===a))performances[a]=motion;
      if(label==='saw')performances.past='hello';
    }
    return {sceneId,actorId,duration,text,...(!actorId?{silent:true}:{}),camera:focus[shot],direction,performances};
  });
  const transitions=[['title','iris',.5],['launch','wipe',.48],['map','wipe_left',.32],['thunder','whip_pan',.35],['land','crossfade',.48],['memory','crossfade',.65],['ribbon','fade_from_white',.65],['together','crossfade',.65],['end','iris',.55],['black','fade',.6]].map(([sceneId,type,duration])=>({sceneId,type,duration}));
  return {id:interactive?slug:slug+'-'+route,title:'NIGHT MAIL',kind:'comedy',editorial:{mode:'fiction'},studio:{version:1,masthead:'compact',headTurn:.45,brief,groundShadows:false},
    stage:{version:1,actors,scenes},motions:[...motions,signature,brace],transitions,lines:clip,
    ...(interactive?{decisions:[{...choice,at:{line:lines.findIndex(l=>l.start===clock.open)}}]}:{}),
    markers:[{time:at.title,label:'Night Mail'},{time:at.vote,label:'Choose the crossing'},{time:at.island,label:'Needle Island'},{time:at.read,label:'Blue sleeves'},{time:at.aboard,label:'The fare'}],
    cues:[{type:'location',title:'North Sorting Office',detail:'Last dispatch',start:at.chute,duration:2.3},
      {type:'lower-third',title:'Mira Vale',detail:'Pilot  /  Night Mail 07',start:at.depart+.4,duration:3.4},
      {type:'location',title:'Needle Island',detail:'Before first light',start:at.island+.35,duration:3.1}],
    sound:{duckOn:'none',targetLufs:-16,ceilingDb:-1},soundCues:score(at,low)};
}
export default ()=>makeEpisode();
