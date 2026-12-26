import {defineFilm,mix} from '../cine.mjs';
import {anchorDesk,board,mapArt} from './local-weather-art.mjs';

const ink='#152347',navy='#102651',cyan='#89edff',gold='#ffdf64',white='#f7f9ef';
const forecast={from:1.85,to:4.65,who:'w',text:'100% chance of RizzTV.'};
const cut=4.8;

function masthead(k){
  k.rr(49,49,1182,59,7,navy,{stroke:'#6598ba',width:2});
  k.text('RizzTV',72,91,{font:'sans-serif',align:'left',size:36,fill:white});
  k.line([[216,65],[216,93]],cyan,2);
  k.text('GRAVEL BAY  /  ACTION WEATHER',242,88,{font:'sans-serif',align:'left',size:23,tracking:2,fill:cyan});
  k.circle(1116,79,5,'#ff6464');
  k.text('LIVE',1163,87,{font:'sans-serif',size:23,tracking:2,fill:white});
}

function forecaster(k){
  const blink=k.on(1.05,1.16)||k.on(4.56,4.7);
  const talks=k.on(forecast.from,forecast.to);
  const mouth=talks?2+4*Math.abs(Math.sin((k.t-forecast.from)*17)):0;
  k.layer({x:326,y:322+1.3*Math.sin(k.t*2)},()=>{
    k.ellipse(0,205,151,118,'#27395f',{stroke:ink,width:6});
    k.poly([[-55,112],[54,112],[25,215],[-24,215]],white);
    k.poly([[-13,131],[13,131],[17,149],[8,160],[19,211],[0,228],[-19,211],[-8,160],[-17,149]],'#d24658');
    k.poly([[-68,106],[-102,140],[-75,155],[-96,171],[-33,219],[-52,127]],'#506687');
    k.poly([[68,106],[102,140],[75,155],[96,171],[33,219],[52,127]],'#506687');
    k.rr(-33,63,66,57,16,'#b97159',{stroke:ink,width:5});
    for(const x of [-80,80])k.ellipse(x,11,16,22,'#d88e6b',{stroke:ink,width:5});
    k.rr(-81,-110,162,207,[60,60,46,46],'#e8a681',{stroke:ink,width:6});
    k.poly([[-83,-40],[-91,-83],[-73,-119],[-27,-133],[65,-124],[90,-97],
      [80,-68],[63,-83],[-5,-77],[-56,-84],[-69,-42]],'#303751',{stroke:ink,width:5});
    k.line([[-66,-107],[-29,-116],[26,-113],[67,-105]],'#687289',5);
    for(const x of [-37,37]){
      k.rr(x-27,-31,54,36,8,'#f9e9d3',{stroke:ink,width:5});
      if(blink)k.line([[x-10,-12],[x+10,-12]],ink,4);
      else k.ellipse(x+(k.on(3.45,4.46)?5:0),-11,5,8,ink);
      k.line([[x-19,-45],[x+18,-45]],ink,5);
    }
    k.line([[-10,-18],[10,-18]],ink,5);
    k.line([[2,-9],[-7,21],[7,21]],'#a55d4e',4);
    if(mouth)k.ellipse(0,51,20,mouth,'#70394a');
    else k.line([[-20,51],[20,51]],'#70394a',4);
  });
}

function radar(k){
  const angle=k.t*78;
  for(const [r,a] of [[81,.45],[137,.33],[193,.23]])
    k.circle(866,342,r,null,{stroke:'#35768d',width:3,alpha:a});
  k.arc(866,342,165,angle-77,angle,{stroke:'#69bdaa',width:5,alpha:.65});
  if(!k.on(forecast.from)){
    k.rr(714,267,304,119,9,navy);
    k.text('TONIGHT',866,316,{font:'sans-serif',size:38,fill:white});
    k.text('LOCAL RADAR',866,351,{font:'sans-serif',size:22,tracking:3,fill:cyan});
    return;
  }
  k.layer({x:866,y:335,scale:mix(.78,1,k.p(forecast.from,2.2,'back'))},()=>{
    k.rr(-181,-99,362,173,10,navy,{stroke:cyan,width:3});
    k.text('100%',0,9,{font:'sans-serif',size:104,fill:gold});
    k.text('CHANCE OF RizzTV',0,50,{font:'sans-serif',size:30,tracking:1,fill:white});
  });
}

function studio(k){
  k.bg(k.lin(0,0,1280,720,'#244f7c','#0a172e'));
  for(let x=46;x<1280;x+=118){
    k.rect(x,112,4,443,'#91d6e62c');
    k.rect(x+10,112,87,443,'#12274d45');
  }
  k.rect(0,567,1280,153,'#0a1931');
  board(k,557,158,618,()=>mapArt(k,{bank:false}));
  radar(k);
  forecaster(k);
  anchorDesk(k,326,704);
  k.rr(75,572,470,50,5,navy);
  k.rect(75,572,8,50,gold);
  k.text('MILO BAROMETER',101,605,{font:'sans-serif',align:'left',size:27,tracking:2,fill:white});
  k.text('FICTION · SYNTHETIC',1191,607,{font:'sans-serif',align:'right',size:22,tracking:2,fill:cyan});
  masthead(k);
}

function signoff(k){
  k.bg(k.lin(0,0,1280,720,'#234f79','#101f41'));
  k.grid({gap:46,color:'#b7e9ff1b',dx:k.t*11,dy:-k.t*9});
  const spin=(k.t-cut)*30;
  for(let i=0;i<4;i++){
    const r=255+i*65;
    k.circle(640,353,r,null,{stroke:'#87e5ff35',width:2});
    k.arc(640,353,r,spin+i*84,spin+88+i*84,{stroke:'#87e5ff88',width:4});
  }
  k.layer({x:640,y:357,scale:mix(.85,1,k.p(cut,cut+.32,'back'))},()=>{
    k.rr(-421,-175,842,360,34,'#09162d');
    k.rr(-421,-188,842,360,31,navy,{stroke:cyan,width:4});
    k.line([[-354,-101],[-218,-101]],cyan,3);
    k.line([[218,-101],[354,-101]],cyan,3);
    k.text('FORECAST CERTAIN',0,-90,{font:'sans-serif',size:28,tracking:5,fill:cyan});
    k.text('RizzTV',0,68,{font:'sans-serif',size:172,max:750,weight:900,fill:gold,shadow:[0,5,0,'#59404a']});
    k.text('100% CHANCE',0,126,{font:'sans-serif',size:32,tracking:6,fill:white});
  });
  k.text('FICTION · SYNTHETIC',640,637,{font:'sans-serif',size:23,tracking:3,fill:white});
}

export default defineFilm({
  id:'bumper-weather-report',title:'Forecast Certain',tagline:'A deadpan Gravel Bay forecast: 100% chance of RizzTV.',
  format:'bumper',seconds:7.5,editorial:{mode:'fiction'},
  cast:{w:{name:'Milo Barometer'}},
  lines:[forecast],
  draw(k){
    k.captionStyle={y:676,size:36,bg:'#0a142af2',accent:gold};
    if(k.t<cut)studio(k);
    else signoff(k);
    k.wipe(cut,{type:'bars',dur:.34,colors:[gold,cyan,navy]});
  },
  sound(s){
    s.music({bpm:120,chords:'Dm Gm A7',drums:{wood:'x.......x...x...'},drumGain:.18,
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x.......x.......',length:4,gain:.24}],
      melody:[{voice:'organ',notes:'D5:3 F5:3 A5:2 -:8 G5:4 F5:4 D5:6 -:2 C#5:4 E5:4 A4:6',gain:.31}]},
      {to:cut-.12,gain:.4,fadeOut:.18});
    s.q('radio_squelch',0,{gain:.16,rate:1.55});
    s.q('commercial_pop',forecast.from,{gain:.18,rate:.75});
    s.q('whoosh_fast',cut-.2,{gain:.26,rate:1.45});
    s.music({bpm:120,chords:'D',melody:[
      {voice:'brass',notes:'D5:2 A4:2 F#5:4 D5+F#5+A5:14',gain:.28},
      {voice:'organ',notes:'D3+A3:22',gain:.16}
    ]},{from:cut,gain:.45,fadeOut:.37});
  }
});
