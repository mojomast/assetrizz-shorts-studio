import {defineAd} from '../kit.mjs';

const INK='#240e18',WINE='#60243a',MINT='#91ffd5',PAPER='#fff2db',ROSE='#b75c77';
const TITLE='Snooze & Associates',TAGLINE='We’ll get you back to bed.';
const TYPE={font:'Liberation Sans Narrow',weight:700},BODY={font:'Liberation Sans',weight:700};
const T={lawyer:4,alarm:7,chat:10,verdict:13,award:16,call:19,logo:23,closed:26};

function headline(k,text,x,y,size,max,from,{fill=PAPER,align='left'}={}){
  k.layer({x,y:k.tween(from,from+.37,y+35,y,'back'),alpha:k.p(from,from+.18)},()=>{
    k.text(text,0,0,{...TYPE,size,max,align,fill,stroke:INK,width:8,shadow:[3,5,0,INK]});
  });
}

function set(k,x,y){
  k.bg(k.lin(0,0,1280,720,'#3d1425',INK));
  k.layer({clip:[0,48,1280,672]},()=>{
    k.rays(x,y,'#a03e5e',{count:17,alpha:.23,speed:.011});
    k.ellipse(x,y,420,380,k.rad(x,y,410,'#ba54735e','#ba547300'));
    for(let i=0;i<85;i++){
      k.circle(1280*k.rnd(i,2),55+555*k.rnd(i,3),1+2*k.rnd(i,4),'#fff2db19');
    }
    k.rect(26,55,1228,627,null,{stroke:'#fff2db32',width:2});
    k.rect(34,63,1212,611,null,{stroke:'#fff2db18',width:1});
  });
}

function zig(k,x,y,s,rot){
  k.layer({x,y,scale:s,rot},()=>k.poly([[5,-49],[-27,3],[-3,3],[-9,44],[29,-9],[6,-9]],MINT,{stroke:INK,width:5}));
}

function clock(k,x,y,scale,rot=0,{ring=false}={}){
  k.layer({x,y,scale,rot},()=>{
    k.ellipse(8,174,174,19,'#160a14aa');
    for(const flip of [-1,1]){
      k.layer({sx:flip},()=>{
        k.line([[73,91],[110,149]],INK,26);
        k.line([[74,94],[110,149]],ROSE,13);
        k.line([[72,-83],[102,-120]],INK,26);
        k.layer({x:100,y:-125,rot:31},()=>{
          k.rr(-54,-29,108,59,29,WINE,{stroke:INK,width:8});
          k.arc(0,0,21,-75,88,{stroke:PAPER,width:4,alpha:.55});
        });
      });
    }
    k.rr(-39,-150,78,28,12,ROSE,{stroke:INK,width:7});
    k.circle(8,10,139,INK);
    k.circle(0,0,138,k.lin(0,-145,0,145,ROSE,WINE),{stroke:INK,width:8});
    k.circle(0,0,110,k.rad(-32,-45,190,PAPER,'#cdb2ab'),{stroke:INK,width:7});
    for(let i=0;i<12;i++)k.layer({rot:i*30},()=>k.rect(-2,-97,4,i%3===0?14:7,WINE));
    k.rr(-89,-47,178,86,11,INK);
    k.rect(-78,-40,156,3,'#ffffff30');
    k.text('7:03',0,22,{...TYPE,size:75,max:140,fill:MINT});
    k.arc(0,0,125,-62,29,{stroke:PAPER,width:5,alpha:.65});
    if(ring){
      const lift=1+.15*k.wave(1.5);
      zig(k,-171,-109,lift,-21);
      zig(k,172,-121,lift,18);
    }
  });
}

function brief(k,text,x,y,start,width=570){
  k.layer({x,y:k.tween(start,start+.32,y-22,y,'back'),alpha:k.p(start,start+.16)},()=>{
    k.poly([[6,6],[width+13,6],[width-10,65],[-4,65]],INK);
    k.poly([[12,0],[width,0],[width-12,54],[0,54]],MINT);
    k.text(text,25,38,{...BODY,size:30,max:width-52,align:'left',fill:INK});
  });
}

function plaintiff(k){
  set(k,957,309);
  const shock=(1-k.p(0,.55))*17*Math.sin(k.t*44);
  clock(k,972+shock,340,1.19+k.tween(0,4,0,.12,'inOut'),-13+3*k.wave(.64),{ring:true});
  headline(k,'WOKEN UP',75,247,119,591,0);
  headline(k,'BEFORE 9 AM?',75,383,124,610,.12,{fill:MINT});
  brief(k,'Wrongfully woken?',79,453,2,369);
}

function attorney(k,x,y,scale,point){
  const head=k.wave(.8)*2;
  k.layer({x,y,scale},()=>{
    k.poly([[-180,294],[-161,150],[-116,108],[-44,83],[53,83],[137,105],[189,157],[222,294]],INK,{stroke:INK,width:14});
    k.poly([[-180,294],[-161,155],[-118,111],[-58,90],[-93,190],[-65,203],[-48,294]],WINE,{stroke:ROSE,width:3});
    k.poly([[58,90],[138,111],[184,159],[222,294],[48,294],[91,184],[66,169]],WINE,{stroke:ROSE,width:3});
    k.poly([[-54,86],[55,86],[31,151],[0,241],[-34,151]],PAPER,{stroke:INK,width:5});
    k.poly([[-22,126],[24,126],[8,150],[20,221],[0,241],[-20,217],[-10,150]],MINT,{stroke:INK,width:4});
    k.poly([[89,207],[142,203],[136,221],[94,224]],PAPER,{stroke:INK,width:4});
    k.layer({y:head},()=>{
      k.rr(-42,31,84,76,21,'#cc8c77',{stroke:INK,width:6});
      k.ellipse(-82,-14,23,30,'#d99b80',{stroke:INK,width:6});
      k.ellipse(81,-13,22,30,'#d99b80',{stroke:INK,width:6});
      k.rr(-81,-114,162,187,[62,53,54,56],k.lin(-81,0,81,0,'#d99b80','#fad0a8','#db9a82'),{stroke:INK,width:7});
      const c=k.ctx;
      c.beginPath();c.moveTo(-82,-24);c.bezierCurveTo(-110,-139,-44,-159,41,-142);
      c.quadraticCurveTo(99,-130,86,-34);c.lineTo(62,-69);
      c.quadraticCurveTo(5,-57,-49,-95);c.quadraticCurveTo(-68,-71,-82,-24);
      k.ink(INK,{stroke:INK,width:5});
      k.line([[-71,-82],[-55,-115],[-14,-126],[33,-119]],ROSE,5);
      k.line([[-61,-36],[-31,-29],[-13,-21]],INK,7);
      k.line([[16,-22],[33,-32],[63,-39]],INK,7);
      for(const i of [-1,1]){
        k.ellipse(i*36,-10,22,11,PAPER,{stroke:INK,width:4});
        k.ellipse(i*36+2,-10,6,9,INK);
      }
      k.line([[1,-20],[-8,9],[9,11]],WINE,4);
      k.line([[-24,42],[-1,39],[24,33]],INK,6);
    });
    k.layer({x:110-45*point,y:184-14*point,rot:-12+18*point,scale:.83+.26*point},()=>{
      k.rr(-46,-32,94,168,36,WINE,{stroke:INK,width:8});
      k.rr(-35,35,73,49,10,PAPER,{stroke:INK,width:6});
      k.rr(-47,-35,91,91,28,'#da9a80',{stroke:INK,width:7});
      k.layer({x:-13,y:-12,rot:-31},()=>{
        k.rr(-21,-43,47,67,23,'#f6c49e',{stroke:INK,width:7});
        k.rr(-10,-36,26,34,13,'#ffdbb8',{stroke:'#a85558',width:3});
      });
      k.line([[9,13],[24,10],[39,15]],WINE,4);
    });
  });
}

function lawyer(k,call=false){
  const a=call?T.call:T.lawyer;
  set(k,953,306);
  const i=k.p(a,a+.48,'back'),point=k.p(a+.38,a+.75,'back');
  k.layer({clip:[657,78,559,call?494:540]},()=>{
    k.ellipse(950,351,223,266,'#b75c7733',{stroke:ROSE,width:4});
    k.ellipse(950,351,204,246,null,{stroke:'#fff2db43',width:2});
    attorney(k,1160-221*i,278,1.38,point);
  });
  if(call){
    headline(k,'NO NAP,',83,248,125,525,a+.15);
    headline(k,'NO FEE.',83,386,135,530,a+.4,{fill:MINT});
  }else{
    headline(k,'YOU MAY BE',80,207,86,535,a+.05);
    headline(k,'ENTITLED TO',80,303,91,535,a+.24);
    headline(k,'MORE SLEEP.',80,424,109,575,a+.48,{fill:MINT});
    brief(k,'SNOOZE & ASSOCIATES',81,512,a+.93,497);
  }
}

function pedestal(k,x,y,width){
  k.ellipse(x,y+24,width*.6,28,'#1409108c');
  k.rr(x-width/2,y-23,width,61,10,k.lin(x-width/2,y,x+width/2,y,INK,ROSE,WINE),{stroke:INK,width:6});
  k.ellipse(x,y-20,width/2,22,ROSE,{stroke:INK,width:6});
  k.ellipse(x,y-23,width/2-24,11,WINE,{stroke:'#fff2db39',width:2});
}

function evidence(k,chat=false){
  const a=chat?T.chat:T.alarm;
  set(k,950,363);
  const launch=k.p(a,a+.46,'back');
  pedestal(k,938,553,471);
  k.layer({x:939,y:302+(1-launch)*155,scale:.88+.12*launch,alpha:k.p(a,a+.19)},()=>{
    if(!chat)clock(k,0,0,1.18,-8+2*k.wave(.64));
    else{
      k.layer({rot:7},()=>{
        k.rr(-107,-203,214,391,36,ROSE,{stroke:INK,width:10});
        k.rr(-94,-191,185,369,26,INK,{stroke:PAPER,width:3});
        k.rr(-30,-179,60,9,4,ROSE);
        for(let i=0;i<3;i++){
          const pop=k.p(a+.24+i*.25,a+.57+i*.25,'back');
          k.layer({x:i%2?-21:16,y:-123+i*75,scale:pop},()=>{
            const fill=i%2?PAPER:MINT,side=i%2?-1:1;
            k.rr(-59,0,118,52,15,fill);
            k.poly([[side*35,46],[side*52,46],[side*48,63]],fill);
            for(let j=-1;j<=1;j++)k.circle(j*19,26+k.wave(1.15,j*.17)*2,4,INK);
          });
        }
      });
      zig(k,-144,-91,1.08,-20);
      zig(k,149,-125,1+.15*k.wave(1.5),16);
    }
  });
  brief(k,chat?'EXHIBIT B':'EXHIBIT A',81,165,a+.06,245);
  headline(k,chat?'THE GROUP':'BIG',81,353,112,579,a+.2);
  headline(k,chat?'CHAT.':'ALARM.',81,472,139,585,a+.32,{fill:MINT});
}

function gavel(k,x,y,rot){
  k.layer({x,y,rot},()=>{
    k.rr(-1,-17,277,42,19,WINE,{stroke:INK,width:9});
    k.line([[48,-6],[247,-6]],ROSE,5);
    k.rr(-63,-88,126,176,21,k.lin(-64,0,64,0,WINE,ROSE,WINE),{stroke:INK,width:9});
    for(const yy of [-88,62])k.rr(-80,yy,160,28,9,PAPER,{stroke:INK,width:7});
    k.rr(-65,-29,130,58,4,MINT,{stroke:INK,width:5});
    k.line([[-48,-14],[45,-14]],'#ffffffa6',4);
  });
}

function verdict(k){
  const impact=T.verdict+2.45;
  set(k,917,417);
  pedestal(k,866,514,460);
  const angle=k.keys([[T.verdict,-22],[impact-.32,-40],[impact,19,'in'],[impact+.24,13]]);
  const y=k.keys([[T.verdict,358],[impact-.32,320],[impact,427,'in'],[impact+.24,413]]);
  gavel(k,875,y,angle);
  k.burst(875,502,impact,{color:MINT,r0:72,r1:190,dur:.43,width:7});
  headline(k,'OUR',80,265,129,525,T.verdict+.1);
  headline(k,'VERDICT?',80,405,137,563,T.verdict+.28,{fill:MINT});
}

function award(k){
  set(k,951,342);
  const a=T.award;
  k.layer({x:949,y:k.tween(a,a+.56,415,343,'back'),rot:-9+2*k.wave(.53),scale:.92*k.p(a,a+.48,'back')},()=>{
    k.rr(-286,-149,571,299,9,INK);
    k.rr(-299,-161,571,299,9,PAPER,{stroke:INK,width:6});
    k.rect(-287,-149,547,275,null,{stroke:WINE,width:3});
    k.rect(-281,-143,535,263,null,{stroke:ROSE,width:1});
    k.text('DAMAGE AWARD',-13,-77,{...BODY,size:25,fill:WINE,tracking:2});
    k.text('+08:00',-13,39,{...TYPE,size:133,fill:INK,max:433});
    k.line([[-239,74],[89,74]],ROSE,2);
    k.line([[-239,88],[31,88]],ROSE,2);
    k.layer({x:180,y:89,scale:k.p(a+.5,a+.82,'back')},()=>{
      k.poly([[-31,0],[31,0],[39,91],[4,70],[-31,93]],WINE,{stroke:INK,width:4});
      k.star(0,0,48,MINT,{points:16,inner:.86,stroke:INK,width:5});
      k.circle(0,0,30,null,{stroke:WINE,width:3});
      k.line([[-14,1],[-4,11],[15,-11]],INK,6);
    });
  });
  headline(k,'EIGHT MORE',80,314,104,530,a+.15);
  headline(k,'MINUTES.',80,436,124,528,a+.38,{fill:MINT});
}

function hotline(k){
  const a=T.call;
  k.layer({y:k.tween(a,a+.42,178,0,'back'),clip:[37,559,1206,119]},()=>{
    k.rect(37,559,1206,119,INK);
    k.rect(44,566,1192,105,MINT);
    k.poly([[44,566],[437,566],[393,671],[44,671]],PAPER);
    k.text('CALL NOW',217,641,{...TYPE,size:71,max:311,fill:INK});
    k.text('1-800-555-0149',815,641,{...TYPE,size:74,max:735,fill:INK,tracking:2});
    const x=k.tween(a+.29,a+1.07,380,1390,'inOut');
    k.poly([[x,567],[x+40,567],[x-1,671],[x-41,671]],'#ffffff56');
  });
}

function pillow(k,x,y,scale){
  k.layer({x,y,scale},()=>{
    const c=k.ctx;
    c.beginPath();c.moveTo(-65,-31);
    c.quadraticCurveTo(0,-17,65,-31);
    c.quadraticCurveTo(51,0,65,31);
    c.quadraticCurveTo(0,17,-65,31);
    c.quadraticCurveTo(-52,0,-65,-31);c.closePath();
    k.ink(PAPER,{stroke:INK,width:6});
    k.line([[-48,-17],[-34,-12]],ROSE,3);
    k.line([[47,17],[34,12]],ROSE,3);
  });
}

function logo(k){
  const a=T.logo,b=T.closed;
  set(k,994,338);
  k.layer({x:154,y:347,scale:k.p(a,a+.5,'back')},()=>{
    const shield=[[-77,-100],[77,-100],[77,29],[49,63],[0,96],[-49,63],[-77,29]];
    k.layer({x:8,y:10},()=>k.poly(shield,INK,{stroke:INK,width:8}));
    k.poly(shield,MINT,{stroke:INK,width:7});
    k.layer({scale:.85},()=>k.poly(shield,WINE,{stroke:INK,width:3}));
    k.circle(0,-22,43,INK);
    k.circle(14,-30,38,WINE);
    k.star(15,-43,11,MINT,{points:4,inner:.23,rot:k.t*4});
    pillow(k,0,25,.73);
  });
  headline(k,'SNOOZE',252,336,129,501,a+.12);
  headline(k,'& ASSOCIATES',258,404,63,488,a+.32,{fill:MINT});
  k.layer({alpha:k.p(a+.48,a+.78)},()=>{
    k.text(TAGLINE,258,477,{...BODY,size:32,align:'left',fill:PAPER,max:490});
  });
  const drop=k.p(b,b+.59,'inOut'),hang=k.p(a+.33,a+.87,'back');
  k.layer({x:994,y:331+(1-hang)*-200,rot:5+3*drop*k.wave(1.2)*Math.exp(-Math.max(0,k.t-b)*1.2),alpha:k.p(a+.33,a+.56)},()=>{
    k.line([[-168,-70],[0,-194],[168,-70]],INK,13);
    k.line([[-168,-70],[0,-194],[168,-70]],PAPER,5);
    k.circle(0,-194,8,MINT,{stroke:INK,width:4});
    const flip=Math.cos(drop*Math.PI);
    k.layer({sy:Math.max(.05,Math.abs(flip))},()=>{
      k.rr(-211,-77,437,181,17,INK);
      k.rr(-219,-89,438,181,17,PAPER,{stroke:INK,width:7});
      k.rr(-208,-78,416,159,11,null,{stroke:WINE,width:3});
      if(flip>0)k.text('HOTLINE',0,24,{...TYPE,size:75,fill:INK,max:362});
      else{
        k.text('OPENS AT',0,-19,{...BODY,size:31,fill:WINE,tracking:3});
        k.text('9:01 AM',0,62,{...TYPE,size:82,fill:INK,max:352});
      }
    });
  });
  k.legal('Past naps do not guarantee future naps.',{y:703,size:20,fill:PAPER});
}

export default defineAd({
  id:'snooze-lawyer',title:TITLE,tagline:TAGLINE,seconds:30,cast:{},
  draw(k){
    if(k.t<T.lawyer)plaintiff(k);
    else if(k.t<T.alarm)lawyer(k);
    else if(k.t<T.chat)evidence(k);
    else if(k.t<T.verdict)evidence(k,true);
    else if(k.t<T.award)verdict(k);
    else if(k.t<T.call)award(k);
    else if(k.t<T.logo)lawyer(k,true);
    else logo(k);
    if(k.t>=T.call)hotline(k);
    for(const at of [T.lawyer,T.verdict,T.logo]){
      if(!k.on(at-.18,at+.36))continue;
      const x=k.keys([[at-.18,-1530],[at,-60,'in'],[at+.36,1320,'out']]);
      k.layer({x,clip:c=>c.rect(-x,48,1280,672)},()=>{
        k.poly([[35,48],[1385,48],[1290,720],[-60,720]],INK);
        k.poly([[1385,48],[1406,48],[1311,720],[1290,720]],MINT);
        k.poly([[35,48],[59,48],[-36,720],[-60,720]],ROSE);
      });
    }
  },
  sound(s){
    s.music({bpm:120,chords:'Cm Cm Ab G Cm Bb Ab G',drumGain:.48,
      drums:{kick:'X.....x.x..x....',snare:'....x.......X...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[{voice:'bass',octave:2,mode:'fifth',pattern:'X..x..x.x.x...x.',length:2,gain:.44},
        {voice:'brass',octave:3,pattern:'x...X.....x.x...',length:2,gain:.29}],
      melody:[{voice:'organ',notes:'C5:2 -:2 Eb5:2 D5:2 G4:4 -:4',gain:.29,loop:true}]
    },{from:0,to:T.logo,gain:.64,fadeOut:.18});
    s.music({bpm:120,chords:'Cm Ab Cm',drumGain:.41,drums:{kick:'X.......x.......',clap:'....x.......x...'},drumTo:2.75,
      parts:[{voice:'bass',octave:2,mode:'root',pattern:'x...x...x...x...',length:4,gain:.48,to:2.8}],
      melody:[{voice:'brass',notes:'C4+G4:3 Eb4+Bb4:3 G4+C5:8 -:10 C4:3 G4:3 C5:24',gain:.54},
        {voice:'organ',notes:'C3+Eb3+G3:24 -:4 C3+Eb3+G3+C4:28',gain:.42}]
    },{from:T.logo,to:30,gain:.63,fadeOut:.52});
    s.q('oven_timer_beep',0,{gain:.66,rate:.92});
    s.q('oven_timer_beep',.54,{gain:.47,rate:.92});
    s.q('camera_click',T.alarm+.35,{gain:.49});
    s.q('camera_click',T.chat+.31,{gain:.43});
    s.q('phone_mobile_buzz',T.chat+.44,{gain:.48,to:T.chat+1.86});
    s.q('impact_thud',T.verdict+2.45,{gain:.72,rate:1.13});
    s.q('paper_rustle',T.award+.04,{gain:.64});
    s.q('clipboard_clack',T.award+.64,{gain:.55});
    s.q('commercial_pop',T.call+.33,{gain:.57});
    s.q('light_switch',T.closed+.28,{gain:.57});
    s.q('microwave_ding',T.closed+.36,{gain:.39,rate:1.26});
    for(const at of [T.lawyer,T.verdict,T.logo])s.q('whoosh_fast',at-.17,{gain:.49,rate:1.22});
  }
});
