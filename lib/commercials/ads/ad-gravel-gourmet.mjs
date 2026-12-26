import {defineAd} from '../kit.mjs';

const SOIL='#222b28', FELT='#394640', IVORY='#f0e6ce', BRASS='#d6af73', INSET='#171f1c';
const SERIF={font:'GFS Baskerville',weight:400,fill:IVORY};
const SANS={font:'Liberation Sans',weight:700,fill:BRASS,tracking:2.4};
const STONES=[
  ['#c9a98b','#92755f','#5f4841','#735548'],
  ['#c1c4b2','#777f75','#4d554f','#35423c'],
  ['#bda19b','#8b7477','#564853','#4d3943']
];
const RAIN=3.5, RAKE=9.5, SERVING=12.5;

function contour(c,pts){
  c.beginPath();
  c.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.closePath();
}

function stone(k,x,y,scale,id,rot=0){
  const pts=[[-109,17],[-85,-41],[-41,-71],[30,-68],[79,-45],[109,-4],[95,39],[46,63],[-29,60],[-88,42]];
  const [light,mid,dark,edge]=STONES[id];
  k.layer({x,y,scale,rot},()=>{
    k.ellipse(8,56,106,21,'#1018166a');
    k.poly(pts,k.lin(-80,-55,61,60,light,mid,dark),{stroke:edge,width:2.5});
    k.poly([pts[0],pts[1],pts[2],[-21,-27],[-59,14]],light,{alpha:.44});
    k.poly([pts[2],pts[3],pts[4],[44,-27],[-21,-27]],light,{alpha:.66});
    k.poly([[-21,-27],[44,-27],[64,11],[-8,31],[-59,14]],mid,{alpha:.52});
    k.poly([[44,-27],pts[4],pts[5],[64,11]],dark,{alpha:.48});
    k.poly([pts[5],pts[6],pts[7],[-8,31],[64,11]],edge,{alpha:.46});
    k.poly([pts[0],[-59,14],[-8,31],pts[7],pts[8],pts[9]],dark,{alpha:.62});
    k.line([pts[1],[-24,-37],[13,-19],[54,-17],pts[4]],light,2,{alpha:.65});
    k.layer({clip:c=>contour(c,pts)},()=>{
      for(let i=0;i<125;i++){
        const a=k.rnd(i,id*3+1)*220-110,b=k.rnd(i,id*3+2)*132-70,r=k.rnd(i,id*3+3);
        k.ellipse(a,b,.8+r*2.7,.6+r,i%4?edge:IVORY,{alpha:.13+r*.29});
      }
      k.line([[-106,19],[-81,15],[-43,19],[-10,14],[22,22],[54,17],[104,27]],light,1.5,{alpha:.4});
    });
  });
}

function monogram(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.circle(0,0,35,null,{stroke:BRASS,width:1.5});
    k.circle(0,0,30,null,{stroke:BRASS,width:1,alpha:.5});
    k.poly([[-21,11],[-12,-11],[3,-18],[20,-8],[25,8],[8,18],[-9,17]],null,{stroke:BRASS,width:1.8});
    k.line([[-21,11],[-4,2],[3,-18]],BRASS,1.5);
    k.line([[-4,2],[9,6],[20,-8]],BRASS,1.5);
    k.line([[9,6],[8,18]],BRASS,1.5);
  });
}

function frame(k){
  k.bg(k.rad(884,297,860,FELT,SOIL,INSET));
  k.rr(29,54,1222,613,4,null,{stroke:'#d6af735c',width:1.5});
  for(const x of [29,1251])for(const y of [54,667])k.star(x,y,7,BRASS,{points:4,inner:.27});
  k.rect(46,628,1188,1,'#d6af735c');
  k.text('DECORATIVE STONE  /  DO NOT EAT',640,653,{...SANS,fill:IVORY,size:24});
}

function heading(k,number,top,bottom,at){
  const shift=k.tween(at,at+.48,28,0),alpha=k.p(at,at+.36);
  k.text(number,85,209+shift,{...SANS,align:'left',size:23,alpha});
  k.line([[86,227+shift],[161,227+shift]],BRASS,2,{alpha});
  k.text(top,80,320+shift,{...SERIF,align:'left',size:84,max:514,alpha});
  if(bottom)k.text(bottom,84,394+shift,{...SERIF,italic:true,align:'left',size:76,max:515,alpha});
}

function kitBox(k,x,y,scale,rot=0,closed=false){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-275,-114,550,265,15,'#131b19',{stroke:'#101714',width:6});
    k.rr(-275,-132,550,265,15,closed?FELT:'#62665a',{stroke:BRASS,width:2.5});
    k.rr(-262,-119,524,239,10,closed?SOIL:INSET,{stroke:'#c49c616b',width:1.5});
    if(closed){
      k.rr(-251,-108,502,217,7,null,{stroke:'#d6af736c',width:1});
      monogram(k,0,-48,.9);
      k.text('GRAVEL GOURMET',0,30,{...SERIF,size:50,max:430,quiet:true});
      k.text('LANDSCAPE TASTING KIT',0,70,{...SANS,size:22,max:432});
    }else{
      for(let i=0;i<3;i++){
        const x=-170+170*i;
        k.rr(x-78,-94,156,188,10,SOIL,{stroke:'#c49c618a',width:1});
        k.ellipse(x,0,69,58,INSET);
        stone(k,x,-6,.55,i,[9,-13,19][i]);
        k.text(['I','II','III'][i],x,73,{...SANS,size:19,small:true});
      }
    }
    k.rr(-25,125,50,19,5,BRASS);
    k.line([[-15,132],[15,132]],'#816640',2);
  });
}

function rake(k,x,y,rot){
  k.layer({x,y,rot},()=>{
    k.rr(-10,-164,20,278,9,BRASS,{stroke:'#816640',width:2});
    k.rr(-6,-157,4,247,2,IVORY,{alpha:.45});
    k.rr(-65,83,130,16,5,BRASS);
    for(let i=0;i<8;i++)k.rr(-62+i*17,90,7,30+i%2*3,3,BRASS);
  });
}

function flight(k){
  const p=k.p(0,.63,'back');
  heading(k,'THE LANDSCAPE COLLECTION','A tasting flight','for your driveway.',0);
  kitBox(k,932,358+(1-p)*67,.99,-12+p*4+k.wave(.32)*.8);
}

function rain(k){
  const p=k.p(3,3.65),x=902,y=352;
  heading(k,'I  /  BOUQUET','A nose of rain.',null,3);
  for(let i=0;i<4;i++){
    const u=(k.t-RAIN-i*.28)*.86,phase=u-Math.floor(u);
    const r=52+phase*185;
    k.ellipse(x+23,y+107,r,r*.23,null,{stroke:BRASS,width:2,alpha:.4*(1-phase)});
  }
  stone(k,x,y,2.07+.15*p,0,-14+k.wave(.23)*1.4);
  for(let i=0;i<10;i++){
    const a=x+(k.rnd(i,7)-.5)*219,b=y-84+k.rnd(i,8)*104;
    const u=k.p(RAIN+i*.11,RAIN+i*.11+.28);
    if(u>0){
      k.ellipse(a,b-(1-u)*90,3.8,5.8,'#eeeed1',{stroke:'#5c6458',width:1,alpha:u*.78});
      k.circle(a-1,b-2-(1-u)*90,1.4,'#fff9dd',{alpha:u});
    }
  }
}

function culDeSac(k){
  heading(k,'II  /  FINISH','Notes of','cul-de-sac.',6);
  const x=902,y=336,p=k.p(6,6.48),r=168;
  k.layer({x,y,rot:-14+9*p},()=>{
    k.line([[0,145],[0,252]],BRASS,66,{alpha:.36});
    k.circle(0,0,r+4,BRASS,{alpha:.32});
    k.line([[0,145],[0,252]],FELT,60);
    k.circle(0,0,r,FELT);
    k.arc(0,0,r-17,168,530,{stroke:BRASS,width:1.5,dash:[9,8],alpha:.66});
    k.circle(0,0,113,SOIL,{stroke:'#d6af7373',width:1.5});
    for(let i=0;i<7;i++){
      const a=(i+1)*Math.PI/4;
      k.layer({x:212*Math.sin(a),y:212*Math.cos(a),rot:-a*180/Math.PI},()=>{
        k.poly([[-19,10],[-19,-14],[0,-26],[19,-14],[19,10]],'#d6af734d',{stroke:BRASS,width:1});
        k.line([[0,-26],[0,10]],BRASS,1,{alpha:.6});
      });
    }
  });
  stone(k,x,y+8,1.37,1,13-k.wave(.36)*3);
}

function pairing(k){
  heading(k,'III  /  PAIRING','Pair with','a rake.',9);
  const p=k.p(9,9.45,'back'),pull=k.p(RAKE,RAKE+.62,'inOut');
  k.ellipse(909,468,223,60,INSET);
  for(let i=0;i<7;i++)k.arc(909,485,73+i*19,256,256+33*pull,{stroke:BRASS,width:2,alpha:.4});
  for(let i=0;i<5;i++)stone(k,775+i*66+(i>1?pull*19:0),453+(i%3)*14,.32+(i%3)*.04,i%3,-15+i*19);
  rake(k,849+(1-p)*112+66*pull,345-(1-p)*130+14*pull,-58+31*p+k.wave(.31)*2);
}

function endCard(k){
  const p=k.p(11,11.65,'back'),serve=k.p(SERVING,SERVING+.35);
  monogram(k,128,212,1.13);
  k.line([[182,212],[580,212]],BRASS,1.5,{alpha:.74});
  k.text('Gravel',82,329,{...SERIF,align:'left',size:123});
  k.text('Gourmet',80,432,{...SERIF,align:'left',size:123});
  k.text('Terroir. By the wheelbarrow.',89,490,{...SERIF,italic:true,align:'left',size:37,max:483});
  k.text('Serves one driveway.',89,563,{...SANS,align:'left',size:25,alpha:serve});
  kitBox(k,907,224-(1-p)*58,.92,-9,true);
  kitBox(k,914,454+(1-p)*60,.95,6);
  k.legal('Vintage varies by quarry.',{y:700,fill:IVORY,size:18});
}

export default defineAd({
  id:'ad-gravel-gourmet',title:'Gravel Gourmet',tagline:'Terroir. By the wheelbarrow.',seconds:15,
  draw(k){
    frame(k);
    if(k.t<3)flight(k);
    else if(k.t<6)rain(k);
    else if(k.t<9)culDeSac(k);
    else if(k.t<11)pairing(k);
    else endCard(k);
  },
  sound(s){
    s.music({bpm:120,beatsPerChord:2,chords:'Dm Bb Gm A Dm F Gm A Bb A Dm',
      parts:[{voice:'piano',mode:'arp',pattern:'x..x..x.',octave:3,length:5,gain:.5},{voice:'strings',pattern:'x.......',octave:3,length:7,gain:.3}],
      melody:[{voice:'piano',notes:'A4:6 F4:4 E4:2 D4:12 -:4 G4:4 Bb4:7 A4:5 E4:8 -:4 F4:6 C5:2 Bb4:8 G4:8 E4:4 A4:8 F4:6 D4:6',gain:.47}]
    },{from:0,to:11,gain:.66,fadeOut:.12});
    s.q('carton_thump',.28,{gain:.22,rate:.84});
    s.q('water_splash',RAIN,{gain:.22,to:RAIN+.56,rate:1.4});
    s.q('footstep_gravel',6.2,{gain:.44,pan:.36});
    s.q('footstep_gravel',RAKE,{gain:.46,rate:.78,pan:.48});
    s.music({bpm:120,chords:'Dm',melody:[{voice:'piano',notes:'F4:3 A4:3 D5:4 A4:3 D4:17',gain:.57}],
      parts:[{voice:'strings',octave:3,pattern:'.............x..................',length:18,gain:.42}]
    },{from:11,to:15,gain:.74,fadeOut:.22});
    s.q('footstep_gravel',SERVING,{gain:.27,rate:.85,pan:-.21});
  }
});
