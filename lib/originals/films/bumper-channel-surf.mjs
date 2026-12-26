import {defineFilm,clamp,ease,mix,rnd} from '../cine.mjs';

const flips=[1,2,3,4];
const signal=[
  ['02','SPOON CAM','#ab8cf7','#282242'],
  ['14','MOTH FM','#ffa988','#442a3b'],
  ['37','SOUP RADAR','#88e7c9','#204047'],
  ['61','DEAD AIR','#a8afcf','#2a304c']
];
const mono={font:'DejaVu Sans Mono',weight:700};

function station(k){
  k.bg(k.lin(0,0,1280,720,'#181447','#362062','#161439'));
  for(let i=0;i<7;i++){
    const inset=i*22;
    k.rr(28+inset,24+inset,1224-2*inset,672-2*inset,90,'#00000000',{stroke:'#c391ff28',width:2});
  }
  const u=clamp((k.t-4)/.52);
  k.layer({x:640,y:360,scale:mix(.74,1,ease.back(u))},()=>{
    k.rr(-388,-142,776,302,58,'#100d2e',{stroke:'#8564cf',width:3});
    k.rr(-388,-156,776,302,58,'#25205b',{stroke:'#bc97ff',width:4});
    k.rr(-332,-100,112,112,32,'#c5ff73');
    k.poly([[-292,-77],[-292,-12],[-240,-45]],'#25205b');
    k.text('RizzTV',43,2,{font:'DejaVu Sans',weight:900,italic:true,size:139,fill:'#fff5e5'});
    k.line([[-331,45],[331,45]],'#8564cf',2);
    k.text('GOOD SIGNAL. QUESTIONABLE PROGRAMMING.',0,100,{...mono,size:25,tracking:2,fill:'#c5ff73'});
  });
  for(const [x,y] of [[104,150],[1170,150],[104,570],[1170,570]]){
    const r=7+3*Math.sin(k.t*4+x);
    k.line([[x-r,y],[x+r,y]],'#c5ff73',2);
    k.line([[x,y-r],[x,y+r]],'#c5ff73',2);
  }
}

function interference(k,index){
  const [channel,label,color,base]=signal[index];
  const age=k.t-Math.floor(k.t);
  const tear=index===0?0:1-clamp(age/.28);
  k.bg(base);
  k.layer({x:tear*68*Math.sin(age*36)},()=>{
    for(let i=0;i<8;i++)k.rect(62+i*146,108,116,270,color,{alpha:.11+.07*(i%3)});
    k.rr(246,155,788,394,78,'#00000022',{stroke:color,width:3,alpha:.44});
    k.ellipse(640,353,196,180,'#00000000',{stroke:color,width:3,alpha:.62});
    k.line([[640,166],[640,541]],color,2,{alpha:.55});
    k.line([[433,353],[847,353]],color,2,{alpha:.55});
    k.text(channel,640,424,{...mono,size:214,fill:color,alpha:.87});
  });
  for(let i=0;i<9;i++){
    const y=48+(i*83+k.t*165)%620;
    k.rect(0,y,1280,i%3===0?13:4,color,{alpha:.13+tear*.14});
  }
  for(let i=0;i<136;i++){
    const x=(rnd(i,1)*1280+k.t*(i%2?35:-31)+1280)%1280;
    const y=(rnd(i,2)*720+k.t*47)%720;
    k.rect(x,y,4+rnd(i,3)*(16+tear*55),3+4*rnd(i,4),i%3?color:'#ecebf7',{alpha:.19+tear*.22});
  }
  k.scanlines(.21);
  k.rr(129,78,318,66,14,'#171632');
  k.text(label,288,125,{...mono,size:39,fill:color});
  k.rr(860,78,288,66,14,'#171632');
  k.circle(889,111,8,color);
  k.text('NO SIGNAL',1022,125,{...mono,size:35,fill:color});
}

function television(k){
  const inIdent=k.t>=flips.at(-1);
  const zoom=k.tween(4.10,4.82,1,1.84,'inOut');
  k.cam({x:k.tween(4.10,4.82,640,571,'inOut'),y:k.tween(4.10,4.82,360,321,'inOut'),zoom},()=>{
    k.ellipse(608,601,533,59,'#0e0c22a8');
    k.rr(99,56,953,533,48,'#251c43',{stroke:'#15112b',width:13});
    k.rr(90,47,924,525,43,k.lin(90,47,1014,570,'#bd99c8','#766190','#554673'),{stroke:'#231a43',width:10});
    k.rr(111,70,858,498,41,'#33284f');
    k.rr(159,88,824,467,44,'#171330');
    k.layer({clip:[181,101,780,440,33]},()=>{
      k.layer({x:181,y:101,sx:780/1280,sy:440/720},()=>{
        if(inIdent)station(k);
        else interference(k,Math.min(3,Math.floor(k.t)));
      });
      k.line([[211,126],[397,126]],'#ffffff35',6);
    });
    for(let i=0;i<8;i++)k.rr(129,188+i*26,16,14,6,'#a18db5');
    k.circle(138,467,10,inIdent?'#c5ff73':'#ffaaad');
    k.rr(265,575,554,23,10,'#493659');
  });
}

function remote(k){
  const press=flips.reduce((amount,at)=>Math.max(amount,clamp(1-Math.abs(k.t-at)/.18)),0);
  const exit=k.p(4.15,4.65,'in');
  k.layer({x:1069+255*exit-9*press,y:558+198*exit+7*press,rot:-29+5*press+18*exit},()=>{
    k.rr(3,-170,161,374,48,'#18112e',{stroke:'#17102c',width:9});
    k.rr(-12,-183,159,374,44,k.lin(-12,-183,147,166,'#687491','#383152'),{stroke:'#17102c',width:8});
    k.rr(5,-167,126,64,22,'#25213d');
    k.rr(20,-155+5*press,96,37,13,press>.55?'#f9ffac':'#c5ff73',{stroke:'#15152b',width:4});
    k.poly([[62,-149],[82,-137],[62,-125]],'#252940');
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)k.rr(15+col*38,-79+34*row,26,19,7,'#aea9cc');
    k.rr(22,44,92,18,8,'#8580a7');
    k.rr(35,77,63,11,5,'#211a38');
    k.rr(35,97,63,11,5,'#211a38');
    const c=k.ctx;
    c.beginPath();c.moveTo(93,282);
    c.bezierCurveTo(69,237,73,178,100,153);
    c.bezierCurveTo(140,114,121,53,119,-6);
    c.bezierCurveTo(114,-45,108,-72-51*press,88,-84-46*press);
    c.bezierCurveTo(66,-106-38*press,72,-133-14*press,98,-129-14*press);
    c.bezierCurveTo(154,-125,184,-20,194,27);
    c.bezierCurveTo(209,75,249,128,250,180);
    c.lineTo(243,282);c.closePath();
    k.ink('#ec8c77',{stroke:'#261936',width:8});
    k.rr(86,-125-14*press,30,24,9,'#ffd3a4');
    k.rr(88,226,177,98,22,'#7563bf',{stroke:'#261936',width:8});
    k.line([[107,242],[244,242]],'#ae98ed',5);
  });
}

export default defineFilm({
  id:'bumper-channel-surf',
  format:'bumper',
  title:'Channel Surf',
  tagline:'Four clicks to questionable programming.',
  seconds:7.5,
  editorial:{mode:'fiction'},
  draw(k){
    k.bg(k.lin(0,0,1280,720,'#262147','#493263','#1f183c'));
    for(let i=-3;i<15;i++)k.poly([[i*112,0],[i*112+53,0],[i*112-173,720],[i*112-226,720]],'#e2a7f00a');
    k.rect(0,570,1280,150,k.lin(0,570,0,720,'#403052','#211931'));
    k.line([[0,572],[1280,572]],'#9875a5',4);
    television(k);
    remote(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({bpm:120,chords:'Dm Bb',drums:{kick:'x......x',snap:'....x...',hat:'..x...x.'},
      parts:[{voice:'chip',pattern:'x..x..x.',mode:'arp',length:1,gain:.25},{voice:'bass',pattern:'x...x...',mode:'root',octave:2,length:3,gain:.4}]},{to:4,gain:.46,fadeOut:.18});
    for(const [i,at] of flips.entries()){
      s.q('light_switch',at-.07,{gain:.22,pan:.64,rate:1+i*.15});
      s.q('station_channel_switch',at,{gain:i===3?.20:.36,pan:-.18,rate:.95+i*.1,to:at+.32});
    }
    s.q('commercial_whoosh_in',4.18,{gain:.17});
    s.music({bpm:120,melody:[
      {voice:'chip',notes:'D5:2 F5:2 A5:2 C6:2 D6:8',gain:.36},
      {voice:'pad',notes:'-:8 D4+F4+A4+C5:19',gain:.26},
      {voice:'sub',notes:'D2:14',gain:.28}
    ]},{from:4,gain:.59,fadeOut:.25});
  }
});
