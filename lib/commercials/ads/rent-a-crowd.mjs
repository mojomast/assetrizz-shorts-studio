import {defineAd} from '../kit.mjs';

const I='#26162b', P='#f9eedc', R='#ec4964', L='#dec5f4', M='#644d69';
const TAG='Make a scene. On demand.';
const T={book:4,park:8,sheet:12,office:16,encore:20,end:24};
const display=(size,fill=I,max)=>({font:'Liberation Sans Narrow',size,weight:700,fill,max,align:'left'});
const label=(size,fill=I)=>({font:'DejaVu Sans Mono',size,weight:700,fill,align:'left'});

function board(k,no,dark=false){
  k.bg(dark?I:P);
  const ink=dark?L:I;
  k.line([[60,116],[1220,116]],ink,2,{alpha:.42});
  k.line([[60,637],[1220,637]],ink,2,{alpha:.42});
  k.text('SMALL WINS / LIVE',60,95,label(20,ink));
  k.text(no,1220,95,{...label(20,ink),align:'right'});
  for(let i=0;i<36;i++){
    const x=60+i*33;
    k.line([[x,649],[x,649+(i%5?6:13)]],ink,2,{alpha:.6});
  }
  const x=60+1160*k.p(0,30,'linear');
  k.circle(x,637,5,R);
}

function caption(k,lines,at,{fill=I,x=60,y=302,size=96,max=491}={}){
  lines.forEach((line,i)=>{
    const start=at+i*.13;
    const u=k.p(start,start+.36,'out');
    k.text(line,x-23*(1-u),y+i*size*.83,{...display(size,fill,max),alpha:u});
  });
}

function tick(k,x,y,r,u=1){
  k.circle(x,y,r,L,{stroke:I,width:3});
  k.trace([[x-r*.49,y],[x-r*.12,y+r*.36],[x+r*.54,y-r*.44]],u,I,r*.25);
}

function rays(k,x,y,r,phase,fill,count=10){
  for(let i=0;i<count;i++){
    const a=(i+.5)*Math.PI*2/count, u=.88+.12*k.wave(1.2,phase+i*.26);
    const p=r*u,q=p+14+14*k.rnd(i,4);
    k.line([[x+Math.cos(a)*p,y+Math.sin(a)*p],[x+Math.cos(a)*q,y+Math.sin(a)*q]],fill,4);
  }
}

function car(k,x,y,rot,fill,s=1){
  k.layer({x,y,rot,scale:s},()=>{
    k.rr(-95,-43,204,96,28,'#10091466');
    for(const a of [-70,61])for(const b of [-45,29])k.rr(a,b,15,17,5,I);
    k.rr(-104,-41,208,82,25,fill,{stroke:I,width:4});
    k.rr(-69,-31,132,62,16,I);
    k.poly([[-56,-22],[-34,-20],[-34,20],[-56,22],[-62,0]],M);
    k.poly([[28,-21],[53,-24],[57,0],[53,24],[28,21]],L);
    k.rr(-30,-22,53,44,8,fill,{stroke:I,width:2});
    k.line([[-20,-15],[12,-15]],P,3,{alpha:.7});
    for(const q of [-1,1]){
      k.rr(86,q*21-6,12,12,4,P);
      k.rr(-102,q*22-6,9,12,3,R);
    }
  });
}

function spectator(k,x,y,idx,at,scale=1){
  const first=at+(idx%6)*.08+Math.floor(idx/6)*.17;
  const lift=k.p(first,first+.48,'back');
  if(lift<=0)return;
  const skin=['#e9b18c','#965b55','#ce8c6e','#f0c6a8'][idx%4];
  const shirt=[L,R,P][(idx+Math.floor(idx/6))%3];
  const beat=k.wave(1.85+idx%3*.13,k.rnd(idx,2));
  const hand=8+28*(.5+.5*beat);
  k.layer({x,y:y+54*(1-lift)-3*beat,scale:scale*(.76+.24*lift),alpha:k.p(first,first+.2)},()=>{
    k.ellipse(0,0,41,7,'#150c1966');
    for(const d of [-1,1]){
      k.line([[13*d,-42],[14*d,-7],[24*d,-5]],I,12);
      k.line([[27*d,-63],[37*d,-82],[hand*d,-111]],I,18);
      k.line([[27*d,-63],[37*d,-82],[hand*d,-111]],shirt,11);
      k.circle(hand*d,-111,8,skin,{stroke:I,width:2.5});
    }
    k.rr(-29,-77,58,46,14,shirt,{stroke:I,width:3});
    if(idx%3===0)k.line([[-23,-50],[23,-50]],I,4,{alpha:.55});
    k.circle(0,-91,18,skin,{stroke:I,width:3});
    k.arc(0,-91,17,267,435,{stroke:I,width:idx%2?8:5});
    k.circle(-6,-91,1.8,I);
    k.circle(6,-91,1.8,I);
    k.ellipse(0,-83,4,2.6,I);
    if(beat<-.91)k.star(0,-127,9,P,{points:4,inner:.23});
  });
}

function crowd(k,x,y,spacing,rowGap,scale,at){
  for(let i=0;i<12;i++)spectator(k,x+(i%6)*spacing+(i<6?0:spacing*.26),y+Math.floor(i/6)*rowGap,i,at,scale);
}

function parking(k,celebrating){
  board(k,'01 / CURBSIDE');
  const x=596,y=151,w=624,h=455;
  k.rr(x+8,y+10,w,h,24,I);
  k.rr(x,y,w,h,24,M,{stroke:I,width:3});
  k.layer({clip:[x,y,w,h,24]},()=>{
    k.rect(x,y,w,213,L);
    if(celebrating){
      k.rr(614,179,588,175,17,'#b48fc6');
      k.line([[614,263],[1202,263]],I,3,{alpha:.32});
      crowd(k,660,261,91,89,.77,T.park+.08);
    }else{
      for(let i=0;i<12;i++){
        const a=x+28+(i%6)*96,b=y+25+Math.floor(i/6)*92;
        k.rr(a,b,76,62,12,'#c4aad8',{stroke:'#a88abc',width:2});
        k.line([[a+12,b+47],[a+64,b+47]],'#a88abc',3);
      }
    }
    k.rect(x,351,w,15,P);
    k.line([[596,365],[1220,365]],I,3);
    k.line([[618,418],[1200,418]],P,2,{alpha:.36});
    k.rr(811,430,231,104,14,null,{stroke:P,width:4,dash:[12,9]});
    k.line([[614,553],[1201,553]],P,3,{dash:[28,25],alpha:.5});
    car(k,701,475,0,L,.72);
    car(k,1140,475,0,P,.72);
    const [cx,cy,rot]=celebrating?[926,481,0]:k.keys([
      [0,[1113,549,-4]],[.45,[1110,550,0]],[1.45,[983,549,6],'inOut'],
      [2.1,[936,516,19],'inOut'],[2.75,[916,481,3],'inOut'],[3.15,[926,481,0],'out']
    ]);
    car(k,cx,cy,rot,R,.91);
    if(celebrating){
      rays(k,926,481,107,0,P,8);
      tick(k,1031,422,22,k.p(T.park+.25,T.park+.61));
    }
  });
  if(celebrating){
    caption(k,['One space.','Full house.'],T.park+.2,{y:291});
    k.burst(477,474,T.park+.55,{color:R,r0:7,r1:72,width:6});
    k.text('12 / 12 ON THEIR FEET',62,517,{...label(24,M),alpha:k.p(9.1,9.45)});
  }else if(k.t<2){
    caption(k,['Parallel','parked?'],0,{y:291,size:116});
  }else{
    caption(k,['And nobody','saw?'],2,{y:291,size:106});
  }
}

function clapMark(k,x,y,scale,fill,ink){
  const open=5+12*(.5+.5*k.wave(1.35));
  const hand=[[-26,37],[-30,7],[-23,-8],[-22,-33],[-17,-38],[-11,-34],[-11,-50],[-5,-55],[1,-51],[1,-55],[8,-60],[15,-54],[15,-48],[22,-51],[28,-45],[28,-14],[24,13],[16,25],[16,43]];
  k.layer({x,y,scale},()=>{
    k.layer({x:-open,rot:-22},()=>k.poly(hand,fill,{stroke:ink,width:4}));
    k.layer({x:open,y:10,rot:23,sx:-1},()=>k.poly(hand,fill,{stroke:ink,width:4}));
    k.line([[-22,-75],[-32,-91]],ink,5);
    k.line([[1,-76],[1,-101]],ink,5);
    k.line([[24,-75],[36,-90]],ink,5);
  });
}

function phone(k,encore){
  const at=encore?T.encore:T.book,press=at+1.65,ready=at+2;
  const active=k.t>=ready;
  board(k,encore?'04 / ENCORE':'02 / DISPATCH',true);
  const [a,b]=encore?(active?['Already','standing.']:['Fixed','a typo?']):(active?['12 cheering','strangers.']:['Rent a','standing ovation.']);
  caption(k,[a,b],active?ready:at+.06,{fill:P,y:282,size:99,max:605});
  const bob=6*k.wave(.34);
  k.layer({x:930,y:k.tween(at,at+.54,404,374,'back')+bob,rot:k.tween(at,at+.54,8,-4,'out')},()=>{
    k.rr(-179,-225,376,474,50,'#100a14');
    k.rr(-188,-237,376,474,50,P,{stroke:R,width:5});
    k.rr(-168,-216,336,432,37,L,{stroke:I,width:4});
    k.rr(-38,-211,76,12,6,I);
    k.text(active?(encore?'BACK AGAIN':'ON THE WAY'):'BOOK A CROWD',0,-158,{...label(23),align:'center'});
    if(active){
      for(let i=0;i<12;i++){
        const x=-101+i%4*67,y=-100+Math.floor(i/4)*67,u=k.p(ready+i*.043,ready+.27+i*.043,'back');
        k.layer({x,y,scale:u},()=>{
          k.circle(0,0,26,[P,R,L][i%3],{stroke:I,width:3});
          k.circle(0,-6,7,I);
          k.rr(-11,3,22,11,6,I);
        });
      }
    }else{
      k.circle(0,-37,79,P,{stroke:I,width:3});
      clapMark(k,0,-16,.78,R,I);
    }
    k.rr(-142,112,284,70,15,active?I:R,{stroke:I,width:3});
    k.text(active?'12 CONFIRMED':'SEND OVATION',0,155,{...label(21,active?P:I),align:'center'});
    if(k.t<ready){
      const u=k.p(at+.8,press,'inOut');
      k.cursor(k.mix(245,74,u),k.mix(206,139,u),{scale:1.3,press});
    }
    k.ring(85,149,press,{color:P,r:134,width:6,dur:.4});
  });
}

function sheet(k){
  const done=14,active=k.t>=done;
  board(k,'03 / DESKSIDE');
  caption(k,active?['Even the','boring one.']:['Finished a','spreadsheet?'],active?done:T.sheet+.13,{y:293,size:100});
  k.layer({x:579,y:k.tween(T.sheet,T.sheet+.43,188,158,'back')},()=>{
    k.rr(9,11,640,441,20,I);
    k.rr(0,0,640,441,20,P,{stroke:I,width:3});
    k.rr(0,0,640,66,[20,20,0,0],I);
    for(let i=0;i<3;i++)k.circle(24+i*17,32,4,i===0?R:L);
    k.text('QUARTERLY TOTALS',91,43,label(25,P));
    k.rect(0,66,640,74,L);
    k.text('fx',28,113,label(26,M));
    k.text('=SUM(B1:B9)',93,113,label(30,I));
    k.rect(36,150,568,229,'#fff9ee');
    k.rect(36,150,568,33,L);
    k.rect(225,183,189,164,'#ec496426');
    if(active)k.rect(225,347,189,32,R);
    for(let i=0;i<=9;i++)k.line([[36,183+i*18.2],[604,183+i*18.2]],M,1,{alpha:.45});
    for(let i=0;i<=3;i++)k.line([[36+i*189.3,150],[36+i*189.3,379]],M,1,{alpha:.45});
    for(let i=0;i<3;i++){
      k.text('ABC'[i],131+i*189,173,{...label(18,M),align:'center',small:true});
      for(let j=0;j<9;j++)k.rr(59+i*189,190+j*18.2,54+47*k.rnd(i*9+j,6),5,2,i===1?'#aa6374':'#c3b3be');
    }
    k.text(active?'249':'…',319,373,{...label(28),align:'center'});
    if(active){
      tick(k,554,364,26,k.p(done,done+.28));
      k.text('TOTALS COMPLETE',36,420,label(22));
    }
    if(k.t<done+.22){
      const u=k.p(12.65,13.85,'inOut');
      k.layer({alpha:1-k.p(done+.07,done+.22)},()=>{
        k.cursor(k.mix(570,351,u),k.mix(255,369,u),{scale:1.4,press:done});
      });
    }
  });
}

function office(k){
  board(k,'03 / DESKSIDE',true);
  k.rr(581,152,639,454,23,L);
  k.layer({clip:[581,152,639,454,23]},()=>{
    k.poly([[644,152],[728,152],[1019,606],[785,606]],P,{alpha:.62});
    k.poly([[1143,152],[1201,152],[1055,606],[861,606]],P,{alpha:.45});
    k.rr(605,248,590,161,21,'#b48fc6');
    k.rr(605,385,590,158,21,'#9c71ac');
    k.line([[605,409],[1195,409]],I,3,{alpha:.35});
    crowd(k,641,369,93,134,.96,T.office+.12);
    k.confetti(17.04,{x:899,y:324,count:38,power:374,colors:[R,I,P],dur:1.25});
    k.rr(812,533,176,46,12,I);
    k.text('249',900,566,{...label(30,P),align:'center'});
  });
  if(k.t<18)caption(k,['Nine cells.','Twelve fans.'],T.office+.16,{fill:P,y:281,size:107});
  else caption(k,['Your total has','a fan club.'],18,{fill:P,y:281,size:96});
}

function endCard(k){
  const at=T.end;
  board(k,'APPLAUSE DELIVERY');
  const u=k.p(at,at+.5,'back');
  k.layer({x:60,y:165+60*(1-u)},()=>{
    k.rr(8,10,1160,432,25,I);
    k.rr(0,0,1160,432,25,R,{stroke:I,width:4});
    k.rr(862,0,298,432,[0,25,25,0],L,{stroke:I,width:4});
    k.line([[862,6],[862,426]],I,3,{dash:[8,9]});
    k.circle(862,0,14,P,{stroke:I,width:3});
    k.circle(862,432,14,P,{stroke:I,width:3});
    k.line([[41,211],[821,211]],I,3);
    k.text('ApplauseNow',39,182,display(153,I,785));
    k.text(TAG,46,278,display(52,I,780));
    const joke=k.p(26,26.36,'back');
    k.layer({x:46,y:315,scale:joke},()=>{
      k.rr(0,0,682,67,10,I);
      k.text('Awkward second bow sold separately.',23,44,display(35,P,635));
    });
    rays(k,1010,178,109,0,M,9);
    clapMark(k,1010,190,1.68,P,I);
    k.text('ADMIT 12',1011,330,{...label(28),align:'center'});
    for(let i=0;i<32;i++){
      const h=28+14*k.rnd(i,11);
      k.rect(915+i*6,388-h,1+3*k.rnd(i,12),h,I);
    }
  });
  k.legal('Clapping is not a legally binding performance review.',{size:23,y:702,fill:M,font:'DejaVu Sans Mono'});
}

export default defineAd({
  id:'rent-a-crowd',title:'ApplauseNow',tagline:TAG,seconds:30,cast:{},
  draw(k){
    if(k.t<T.book)parking(k,false);
    else if(k.t<T.park)phone(k,false);
    else if(k.t<T.sheet)parking(k,true);
    else if(k.t<T.office)sheet(k);
    else if(k.t<T.encore)office(k);
    else if(k.t<T.end)phone(k,true);
    else endCard(k);
    k.layer({clip:[0,46,1280,674]},()=>{
      for(const at of Object.values(T))k.wipe(at,{type:'slide',color:R,dur:.29});
    });
  },
  sound(s){
    s.music({
      bpm:120,chords:'Bb Gm Eb F',swing:.19,
      drums:{kick:'X.....x.X.......',snap:'....x.......X...',shaker:'..x...x...x...x.'},drumGain:.54,
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x..x..x.x..x.x..',length:2,gain:.52},
        {voice:'piano',octave:4,pattern:'..x..x....x..x..',length:2,gain:.32}],
      melody:[{voice:'brass',notes:'Bb4:2 D5:1 F5:1 -:3 G5:1 F5:3 D5:2 -:3 F4:2 Bb4:2 D5:4 -:8',gain:.37,loop:true}]
    },{from:0,to:23.5,gain:.47,fadeOut:.12});
    s.music({
      bpm:120,chords:'Bb',
      melody:[{voice:'brass',notes:'F4:2 Bb4:2 D5:2 F5:8 -:2 D5:2 Bb4:22',gain:.53},
        {voice:'strings',notes:'Bb3+D4+F4:30',at:2.25,gain:.39},
        {voice:'piano',notes:'Bb2+F3+Bb3:12 -:4 F3:2 Bb2+F3:25',gain:.44}]
    },{from:T.end,to:30,gain:.49,fadeOut:.47});
    s.bed('amb_outdoor_street',0,T.book,.14);
    s.bed('amb_office',T.sheet,T.office,.18);
    s.bed('amb_studio_room',23,30,.17);
    for(const at of Object.values(T))s.q('commercial_whoosh_in',at-.22,{gain:.19,rate:1.45});
    for(const at of [T.book,T.encore]){
      s.q('camera_click',at+1.65,{gain:.44});
      s.q('commercial_pop',at+2,{gain:.45});
    }
    for(const at of [T.park,T.office])s.q('crowd_applause_small',at+.17,{gain:.7,to:at+3.85,fadeOut:.35});
    s.q('crowd_cheer',T.office+.36,{gain:.32,pan:-.17});
    s.q('keyboard_typing',12.35,{gain:.45,to:13.92});
    s.q('commercial_sparkle',14,{gain:.45});
    s.q('commercial_pop',26,{gain:.35,rate:.81});
  }
});
