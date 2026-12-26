import {defineAd} from '../kit.mjs';

const PAPER='#f6dfb6',INK='#203f42',TEAL='#24877d',DARK='#165852',RED='#ae3d49',YARN='#f8c375';
const DISPLAY={font:'DejaVu Serif',weight:700,fill:INK,align:'left',tracking:-2};
const LABEL={font:'Liberation Sans',weight:700,fill:INK,align:'left',tracking:1.6};
const STRIPES=[RED,TEAL,RED,TEAL];

function print(k){
  k.bg(PAPER);
  for(let y=57;y<720;y+=9)for(let x=3;x<1280;x+=10){
    if((x+y)%7<3)k.circle(x+(y%2)*5,y,.8,'#203f421f');
  }
  k.rect(50,61,1180,2,'#203f4250');
  k.rect(50,659,1180,2,'#203f4250');
  for(const x of [50,1230])for(const y of [62,660]){
    k.line([[x-10,y],[x+10,y]],INK,2);k.line([[x,y-10],[x,y+10]],INK,2);
  }
}

function shape(c){
  c.moveTo(-137,-180);c.quadraticCurveTo(-23,-208,104,-180);
  c.lineTo(107,-24);c.quadraticCurveTo(106,8,153,12);
  c.bezierCurveTo(262,16,270,111,190,154);
  c.quadraticCurveTo(144,177,12,166);c.lineTo(-86,160);
  c.quadraticCurveTo(-148,151,-146,85);c.closePath();
}

function sock(k,x,y,scale,{rot=0,stamp=false}={}){
  k.layer({x,y,scale,rot},()=>{
    k.layer({x:7,y:9},()=>{k.ctx.beginPath();shape(k.ctx);k.ink('#203f4244')});
    k.layer({clip:shape},()=>{
      k.rect(-150,-205,425,392,k.lin(-145,0,237,60,DARK,TEAL,DARK));
      k.ellipse(212,96,68,87,RED);
      k.ellipse(-124,133,68,67,RED);
      k.rect(-149,-178,265,49,RED);
      for(let j=-193;j<178;j+=9)for(let i=-145;i<262;i+=9){
        k.line([[i,j],[i+3,j+4],[i+6,j]],'#f6dfb631',1.25);
      }
      for(const yy of [-139,-128])k.line([[-151,yy],[112,yy]],YARN,4);
      k.line([[163,35],[153,73],[160,119],[180,154]],'#f6dfb691',2,{dash:[3,5]});
      if(stamp){
        k.rr(-107,-102,183,75,9,YARN,{stroke:INK,width:3});
        k.line([[-94,-90],[63,-90]],RED,2,{dash:[2,4]});
        k.line([[-94,-40],[63,-40]],RED,2,{dash:[2,4]});
        k.text('MEGASOCK',-15,-55,{font:DISPLAY.font,weight:700,size:23,fill:INK,small:true});
      }
    });
    k.ctx.beginPath();shape(k.ctx);k.ink(null,{stroke:INK,width:5});
    k.ellipse(-16,-180,119,22,DARK,{stroke:INK,width:4});
    k.ellipse(-16,-181,104,13,'#102d30');
  });
}

function relative(k,x,y,i){
  const skin=['#ca835a','#804938','#f5b38b','#a96648'][i];
  const hair=['#442e2a','#262b34','#76383d','#d5c8a6'][i];
  k.layer({x,y,scale:[1.15,.95,.8,1.03][i],rot:[-9,6,-8,11][i]},()=>{
    k.rr(-31,-10,62,57,16,STRIPES[i],{stroke:INK,width:3});
    k.circle(-25,-30,8,skin,{stroke:INK,width:2});
    k.circle(25,-30,8,skin,{stroke:INK,width:2});
    k.ellipse(0,-34,24,29,skin,{stroke:INK,width:3});
    k.ellipse(-3,-55,24,13,hair);
    if(i===1)k.rr(-20,-40,40,15,5,null,{stroke:INK,width:2});
    if(i===2)k.circle(10,-66,9,hair);
    k.circle(-9,-33,2.3,INK);k.circle(9,-33,2.3,INK);
    k.arc(0,-27,8,112,248,{stroke:INK,width:2.6});
  });
}

function headline(k,words,y,start,size=82){
  k.kinetic(words,72,y,{...DISPLAY,size,start,maxWidth:635,style:'rise',dur:.32});
}

function opening(k){
  headline(k,'Sock math.',280,0,92);
  k.kinetic('Eight feet. Seven socks.',78,355,{...LABEL,size:33,start:.05,stagger:.045,dur:.28,style:'rise'});
  k.rr(703,147,479,441,22,'#203f4220',{stroke:INK,width:3});
  k.rr(724,167,436,399,14,PAPER,{stroke:INK,width:2});
  for(let i=0;i<8;i++){
    const x=782+(i%4)*109,y=270+Math.floor(i/4)*185;
    if(i===7){
      k.ellipse(x+8,y,51,43,null,{stroke:RED,width:3,dash:[5,8]});
      k.text('?',x+8,y+20,{...DISPLAY,size:65,fill:RED,align:'center',alpha:.7+.3*k.wave(1)});
    }else sock(k,x,y,.24*k.p(i*.065,i*.065+.42,'back'),{rot:i%2?9:-12});
  }
}

function reveal(k){
  headline(k,'One sock.',300,2.04,99);
  const zoom=k.tween(2,2.7,.3,1.29,'back');
  k.circle(884,367,209,YARN);
  k.ellipse(896,604,215,22,'#203f4229');
  sock(k,850,369,zoom,{rot:k.tween(2,3,-23,-8,'out'),stamp:true});
  k.star(1164,234,27,PAPER,{points:4,inner:.25,stroke:INK,width:2});
  k.star(629,465,16,RED,{points:4,inner:.25});
}

function fitting(k){
  headline(k,'Whole family.',303,4.55,70);
  const x=866,y=409+3*k.wave(.8),s=1.39;
  k.circle(908,377,229,'#f1c98e');
  k.ellipse(937,651,235,16,'#203f4229');
  const walk=k.keys([[7,0],[7.35,-1],[7.78,1],[8.19,0],[8.63,-.75],[9.03,.8],[9.45,0]]);
  k.layer({x:x+walk*17,y,rot:walk*4},()=>{
    sock(k,0,0,s,{stamp:true});
    k.layer({clip:[-300,-341,635,341-180*s]},()=>{
      for(let i=0;i<4;i++){
        const at=4.64+i*.29;
        relative(k,-149+i*80,-180*s+86-86*k.p(at,at+.46,'back')+2*k.wave(1,i*.2),i);
      }
    });
  });
  if(k.on(7,10)){
    k.kinetic('Take turns walking.',78,383,{...LABEL,size:36,start:7.04,style:'rise'});
    k.layer({x:1086,y:220,rot:-10+k.tween(7,7.55,-14,0,'back'),scale:k.p(7,7.55,'back')},()=>{
      k.circle(0,0,72,RED,{stroke:INK,width:3});
      k.arc(0,0,62,0,360,{stroke:PAPER,width:2,dash:[3,6]});
      k.line([[-30,-11],[29,-11],[13,-27]],PAPER,6);
      k.line([[30,12],[-29,12],[-13,28]],PAPER,6);
    });
  }
}

function end(k){
  k.bg(INK);
  for(let i=0;i<22;i++)k.line([[0,75+i*24],[1280,48+i*28]],'#f6dfb619',2,{dash:[2,9],dashOffset:-k.t*8});
  k.rr(52,83,1176,541,28,PAPER,{stroke:YARN,width:5});
  k.rr(66,97,1148,513,21,null,{stroke:RED,width:2,dash:[4,6]});
  k.rr(89,163,616,151,19,RED,{stroke:INK,width:4});
  k.line([[111,176],[681,176]],PAPER,2,{dash:[4,6]});
  k.line([[111,301],[681,301]],PAPER,2,{dash:[4,6]});
  k.kinetic('MegaSock',123,270,{...DISPLAY,size:98,fill:PAPER,start:10,style:'pop'});
  k.kinetic('Together, toegether.',91,377,{...LABEL,size:39,start:10.45,style:'rise'});
  k.kinetic('Dryer sold as real estate.',91,486,{...DISPLAY,size:39,start:11.55,style:'rise'});
  k.ellipse(962,552,207,17,'#203f4233');
  sock(k,907,354,1.13+3e-2*k.wave(.5),{rot:-11,stamp:true});
  k.legal('One size fits an entire household. Check zoning before tumble drying.',{fill:PAPER});
}

export default defineAd({
  id:'ad-mega-sock',title:'MegaSock',tagline:'Together, toegether.',seconds:15,
  draw(k){
    if(k.on(10)){end(k);return}
    print(k);
    if(k.on(0,2))opening(k);else if(k.on(2,4.5))reveal(k);else fitting(k);
  },
  sound(s){
    s.music({bpm:120,swing:.18,chords:'F Dm7 Bb6 C7 F',drums:{wood:'....x... ..x.x...',shaker:'x.x.x.x.'},
      parts:[{voice:'uke',pattern:'x..xx.x.',gain:.3},{voice:'bass',mode:'root',octave:2,pattern:'x.......x...x...',gain:.4}],
      melody:[{voice:'marimba',notes:'A4:2 C5:2 D5:3 A4:1 -:2 F5:2 C5:4 | G4:2 Bb4:2 E5:4 -:2 D5:2 C5:4',gain:.55,loop:true}]},{to:9.95,gain:.58});
    s.q('fabric_rustle',2,{gain:.44,rate:.8});
    for(let i=0;i<4;i++)s.q('commercial_pop',4.64+i*.29,{gain:.28,rate:1+i*.13,pan:i*.33-.5});
    s.q('chair_scrape',7.06,{gain:.32,rate:1.4});
    s.music({bpm:120,melody:[{voice:'marimba',notes:'A4:2 C5:2 D5:4 F5+A4+C5:7 -:5 G4:2 F4+A4+C5:12',gain:.65},
      {voice:'uke',notes:'F3+C4:8 C4+E4:7 -:5 F3+A3+C4:18',gain:.33},
      {voice:'bell',notes:'-:20 F5:8 C6:4 A5:8',gain:.36}]},{from:10,gain:.63,fadeOut:.28});
    s.q('book_drop',11.83,{gain:.26,rate:.84});
  }
});
