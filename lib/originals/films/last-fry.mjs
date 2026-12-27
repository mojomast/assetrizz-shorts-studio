import {defineFilm} from '../cine.mjs';
import {brush,head,fighter,ink,cream,blue,red,gold,poses,interp,mix,clamp,ease,rand} from './last-fry-art.mjs';
import {sky,roof,smoke,burst,aura,speed,tray,fry,gull} from './last-fry-world.mjs';
import {lines,combos,cues} from './last-fry-clock.mjs';

const PI=Math.PI,colors=[blue,red];
const phase=(t,a,b)=>clamp((t-a)/(b-a)),blend=(a,b,t)=>interp(poses[a],poses[b],ease(t));
export function contact(t,first,last){
  const events=combos.filter(([at])=>at>=first&&at<last);
  let i=events.findIndex(([at],i)=>i===events.length-1||t<(at+events[i+1][0])*.5);
  const [at,who,move]=events[i],age=t-at;
  const hold=at===20.28?.41:at===30.6?.17:.092;
  const span=i?(at-events[i-1][0])/2:at-first;
  const tail=i+1<events.length?(events[i+1][0]-at)/2:last-at;
  const lead=phase(age,-span,-.09),snap=phase(age,-.09,0),back=phase(age,hold,tail);
  const power=age<0?snap*snap:1-ease(back),stun=age<hold?0:Math.sin(Math.PI*back);
  const preload=move==='kick'?'curl':move==='upper'?'kneel':'wind';
  const p=age<-.09?blend('guard',preload,lead):age<0?interp(poses[preload],poses[move],power):interp(poses[move],poses.guard,ease(back));
  const q=age<0?blend('guard','block',phase(age,-.26,-.015)):age<hold?poses.block:interp(blend('block',i%3===0?'hit':'evade',back*2.7),poses.guard,ease((back-.3)/.7));
  // At full extension the striking joint and the guard share one world point.
  const joint=move==='kick'?16:move==='elbow'?6:8;
  const reach=poses[move][joint]+poses.block[8],dy=poses[move][joint+1]-poses.block[9];
  const x=mix(154,reach/2,power),f=who?-1:1;
  const a={k:who,x:-x*f,y:0,pose:p,face:'angry'};
  const d={k:1-who,x:(x+stun*66)*f,y:dy*power-stun*22,pose:q,face:stun>.5?'hurt':'angry'};
  if(first===12){
    for(const unit of [a,d]){
      unit.pose=unit.pose.slice();
      for(const j of [12,16]){
        if(j===16&&unit===a&&move==='kick')continue;
        unit.pose[j]+=(Math.abs(unit.x)-154)*.57;
        unit.pose[j+1]=144-unit.y;
      }
    }
  }
  return {a,d,i,age,hold,move,impact:[a.x+p[joint]*f,p[joint+1]],guard:[d.x-q[8]*f,d.y+q[9]]};
}
function exchange(b,t,first,last,air){
 const {a,d,i,age,hold,impact,move}=contact(t,first,last),{layer:A,c,poly:P,line:L}=b;
 const frame=age>=0&&age<hold?t-age:t;
 const snap=age>=0?Math.max(0,1-age/.25):0;
 const rush=phase(frame,first,last),y=air?380+Math.sin(frame*3)*84:410;
 const shake=snap*(age<hold?5:12),dx=shake*Math.cos(t*76),dy=shake*Math.sin(t*86);
 const zoom=air?1.03+.31*Math.cos(frame*1.3)+.15*Math.sin(frame*4):1.32+.14*Math.sin(frame*1.2);
 const scale=(move==='elbow'&&age>-.095&&age<.49?1.69:zoom)+snap*.105;
 const roll=air?.34*Math.sin(frame*1.69):.067*Math.cos(frame*2.28);
 const ox=640+dx+(air?Math.cos(frame*2.25)*165:Math.sin(frame*2.18)*52);
 sky(b,frame,air?1:0,air?frame*260:0);
 if(!air)roof(b,frame,first>50);
 if(air||snap>.01)speed(b,frame,ox,y-85,air?.39:.28);
 A(ox,y+dy,roll,scale,()=>{
   if(!air)for(const dude of [a,d])b.oval(dude.x,148,136,14,'#130c28ad');
   if(air)for(const dude of [a,d])for(let j=1;j<=3;j++)fighter(b,dude.k,frame,dude.x+(dude.k?1:-1)*j*43,dude.y+j*8,1,dude.k?-1:1,dude.pose,{alpha:.17/j});
   if(age>-.13&&age<.08){const [X,Y]=impact,dir=a.k?-1:1;
     for(let j=0;j<8;j++)P([X,Y,X-dir*(120+rand(j)*255),Y-32+8*j,X-dir*49,Y-18+5*j],j%2?'#fff1afab':colors[a.k]+'ca');
   }
   for(const dude of [d,a])fighter(b,dude.k,frame,dude.x,dude.y,1,dude.k?-1:1,dude.pose,{face:dude.face,power:air?.55:.12});
   if(age>=0){burst(b,...impact,Math.max(.022,age-hold+.022),a.k,i%4===0?.69:.46);
     if(age<hold+.14)for(let j=0;j<5;j++){const v=(j-2)*32;L([impact[0]-166,impact[1]+v*.42,...impact,impact[0]+138,impact[1]-v*.62],cream,1.75)}
   }
 });
 if(air&&rush<.21)smoke(b,rush*5,530,830,11,1.6);
 if(age>=0&&age<.31&&(i===4||i===10)){
   A(a.k?990:230,162,a.k?.12:-.15,1+.22*ease(age/.31),()=>{b.type(i===4?'KRAK!':'THUNK',0,0,245,63,cream,ink)})
 }
}
function close(b,t,k,u,options={}){
 const {layer:A,rect:R,grad:G,poly:P,line:L}=b,x=k?762:518,col=colors[k];
 const {energy=0,face='angry',talk=0,scale=4.23+u*.89}=options;
 R(-140,-100,1680,1000,G(-50,920,ink,k?'#982039':'#114c85',k?'#ffa553':'#6af2fe'));
 speed(b,t,x,272,.31,k?1:-1);
 if(energy)aura(b,x,579,2.26,t,k,energy);
 A(x,344+Math.sin(t*3)*7,k?.064:-.064,(k?-1:1)*scale,()=>{
   P([-106,143,-85,68,-35,34,16,41,61,80,72,136],k?'#d83c19':'#1f6482',ink,4);
   P([-95,45,-50,26,-4,52,39,36,20,70,-47,52,-149,90],col,ink,4);
   head(b,k,t,face,talk,energy);
   if(t>30)for(let i=0;i<3;i++)L([-11+i*4,9,-9+i*4,14],'#692936',1);
 },scale);
}
function split(b,t,talk,k,zoom=1){
 const {c,layer:A,line:L}=b;
 for(let j=0;j<2;j++){
  c.save();c.beginPath();c.moveTo(j*1280,0);c.lineTo(735,0);c.lineTo(545,720);c.lineTo(j*1280,720);c.closePath();c.clip();
  A(j?185:-165,0,0,1,()=>close(b,t,j,0,{energy:.57,scale:4.13*zoom,talk:k===j?talk:0,face:j?'smile':'angry'}));c.restore();
 }
 L([735,0,545,720],ink,22);L([734,0,544,720],cream,5);
}
export function logo(b,x,y,s){b.layer(x,y,-.1,s,()=>{
 b.poly([-456,-102,-169,-98,-97,-188,55,-106,450,-127,331,-57,490,64,84,121,-32,188,-63,136,-480,120,-373,51],ink,cream,5);
 b.type('LAST FRY',-4,68,817,161,'#af2227',ink,-.22);b.type('LAST FRY',0,49,820,161,b.grad(-131,190,cream,'#ffdf45','#ff691b'),ink,-.22);
 b.type('MATTHEW  VS  KYLE',0,110,492,33,cream,ink);
})}
function beam(b,x,y,X,Y,t,k,h){const {layer:A,poly:P,line:L,glow}=b,col=colors[k],w=Math.hypot(X-x,Y-y);
 A(x,y,Math.atan2(Y-y,X-x),1,()=>{
  for(let j=0;j<4;j++){
   const d=h*[1.48,1,.69,.33][j];P([0,-d*.32,w*.08,-d*.85,w*.37,-d*.71,w*.77,-d*.93,w,-d*1.46,w,d*1.32,w*.69,d*.9,w*.29,d*.66,w*.09,d,0,d*.45],[col+'44',col,k?'#ffba34':'#acfaff','#fffcee'][j]);
  }
  for(let i=0;i<9;i++){const a=(i/9+t*2.53)%1;L([a*w,h*.63,(a+.18)*w,h*.31],cream,3);if(i%3===0)b.oval(a*w,0,h*.16,h*.78,null,cream,3)}
  glow(0,0,h*2.5,col);b.oval(0,0,h*.62,h*.62,'#fffddc');
 });
}
function skyWar(b,t){const {c,layer:A,poly:P,oval:E,glow}=b;const u=phase(t,83.5,96.2);const cx=640+Math.sin(t*3)*88*(1-u)+Math.sin(t*8)*51*(1-u),cy=335+Math.sin(t*2.4)*66*(1-u);const h=32+u*81;
 sky(b,t,1);speed(b,t,cx,cy,.42);
 const z=t>88&&t<89.6?1.64:t>92&&t<93.3?.74:1.02;
 A(640+8*Math.sin(63*t),351+5*Math.cos(41*t),.12*Math.sin(2*t),z,()=>{
  c.translate(-640,-351);
  for(const k of [0,1]){
   const f=k?-1:1,px=k?1111:169,py=438+Math.sin(t*4+k*PI)*23;
   aura(b,px,py,.88,t,k,.94);fighter(b,k,t,px,py,.97,f,'thrust',{power:1,talk:.85});
   beam(b,px+171*f,py-89,mix(px+171*f,cx,ease((t-83.5)*2.8)),cy,t,k,h);
  }
  if(t>=83.86){
   const radius=(65+u**3*222)*(1+.05*Math.sin(t*30));
   glow(cx,cy,radius*2.9,'#fff49a');E(cx,cy,radius*.83,radius,'#fffedb');
   for(let j=0;j<10;j++)A(cx,cy,t*(j%2?1:-1)+j,1,()=>{
    const d=radius+14*j,l=rand(Math.floor(t*18)+j)*80;
    P([0,0,d,l*.8,d*2.2,-l,d*1.45,0,d*1.83,-36,d*.94,l*.37],j%2?cream:gold);
   });
   if(t>90)fry(b,cx,cy,t*.29,.5+(u-.6)*2.18);
  }
 });
 if(t>95)b.rect(0,0,1280,720,`rgba(255,242,204,${ease((t-95)/1.25)})`);
}
export function render(ctx,seconds){
 const t=Math.floor(Math.max(0,Math.min(119.99,seconds))*48)/48;
 const b=brush(ctx),{layer:A,poly:P,line:L,rect:R,oval:E,type:T,glow,grad:G}=b;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 const active=lines.find(l=>l.from<=t&&t<l.to),who=active?.who==='k'?1:0;
 const mouth=active?.text&&t<active.to-.15?.22+Math.abs(Math.sin(Math.floor(t*14)*2.29))*.75:0;
 const face=(k,a,d,expression='angry',power=0)=>close(b,t,k,phase(t,a,d),{talk:mouth,face:expression,energy:power});
 const ground=()=>{sky(b,t);roof(b,t,t>=49)};
 const guy=(k,x,y,s,pose,opts={})=>fighter(b,k,t,x,y,s,k?-1:1,pose,{talk:who===k?mouth:0,...opts});
 const two=(pose='guard',sc=1.1)=>{for(let i=0;i<2;i++){const x=i?925:355;E(x,590,127,15,'#110c228f');guy(i,x,590-poses[pose][13]*sc,sc,pose,{headTilt:.05*Math.sin(t*5+i)})}};
 if(t<3){
  const u=ease(t/3);ground();A(640,372,-.08,1.24+u*1.33,()=>{tray(b,0,40,1);fry(b,0,14,-.034,1.22);glow(84,-12,41,'#fffec2a3')});
  for(let i=0;i<3;i++){let y=273-((t*80+46*i)%126);L([531+92*i,y,539+92*i,y-20,533+92*i,y-47],'#fff9d48c',4)}
 }else if(t<5.85)face(1,3,5.85,'smile');
 else if(t<9)face(0,5.85,9,'angry',ease((t-7.3)/1.6));
 else if(t<11.45){split(b,t,0,0,1.2);const z=ease((t-9)*3);logo(b,640,418,.96*z);burst(b,654,308,t-10.1,0,.75)}
 else if(t<12){ground();const u=ease((t-11.45)/.55);guy(0,mix(74,465,u),403,1.22,'fly');guy(1,mix(1206,813,u),423,1.2,'fly');speed(b,t,640,360,.63)}
 else if(t<22)exchange(b,t,12,22,false);
 else if(t<24.7)face(1,22,24.7,'shock');
 else if(t<27.35)face(0,24.7,27.35,'smile');
 else if(t<28.85){const u=ease((t-27.35)/1.5);ground();for(let k of [0,1]){let x=k?956:324,y=468-800*u**3;guy(k,x,y,1.13,blend('kneel','fly',u),{angle:(k?1:-1)*u*.68});smoke(b,t-27.96,x,570,18,.86)}}
 else if(t<41.42)exchange(b,t,28.85,41.42,true);
 else if(t<42.3){sky(b,t,1);speed(b,t,718,285,.86);guy(0,270,463,.96,'guard');guy(1,990,470-980*(t-41.42),1.12,'kick',{angle:t*6})}
 else if(t<45)face(1,42.3,45,'smile',1);
 else if(t<47.2){const u=phase(t,45,47.2);sky(b,t,1);speed(b,t,635,557,.76);guy(0,577,571,1,'block',{headTilt:-.41});
  for(let i=3;i>=0;i--){const q=clamp(u-.044*i);guy(1,873-101*q,140+153*q**3,.55+.6*q,blend('curl','axe',phase(q,.74,1)),{alpha:i?.36/i:1,angle:tauRoll(q)})}
 }else if(t<49){const u=phase(t,47.2,49);sky(b,t,1);speed(b,t,637,420,.65);guy(0,557,531+735*u*u,1.15,'hit',{face:'hurt',angle:-u*3});guy(1,772,293-290*u,1.15,'axe');burst(b,567,387,t-47.2,1,1.38)}
 else if(t<52.25){ground();guy(0,630,535,1.36,'kneel',{face:'hurt'});smoke(b,t-49,641,607,30,1.6);burst(b,631,564,t-49,1,1.4);fry(b,875+Math.sin(t*4)*32,500-242*(t-49),t*5,.58)}
 else if(t<55.4)face(0,52.25,55.4,'hurt');
 else if(t<59.6){sky(b,t,1);let u=ease((t-55.4)/4.2);guy(1,1106+u*382,477,1.35,'guard',{headTilt:-.6});glow(632,282,205,'#ffba3bbb');fry(b,640,293+36*Math.cos(t*3),t*2.64,.76+u*1.38);speed(b,t,638,297,.31)}
 else if(t<64.8)exchange(b,t,59.6,64.8,true);
 else if(t<71){split(b,t,mouth,who,1+(t-64.8)*.07);fry(b,640,355,.08*Math.sin(t*3),1.04)}
 else if(t<83.5){
  const k=t>=77.5?1:0,delay=k?77.5:71,u=phase(t,delay,delay+5.9),dir=k?-1:1;
  if(u<.58){sky(b,t,1);speed(b,t,640,300,u);A(640+5*Math.sin(t*94),361,dir*-.13,1+u*.94,()=>{aura(b,0,58,1.16,t,k,clamp(u*3));guy(k,0,58,1.19,blend('power','gather',u*2),{power:u*2});glow(35*dir,-43,120*u,'#fffbd4');E(35*dir,-43,64*u,64*u,cream)})}
  else face(k,delay+3.42,delay+6.1,'angry',1)
 }else if(t<96.23)skyWar(b,t);
 else if(t<102){const u=phase(t,96.23,102);sky(b,t,1);guy(0,460-570*ease(u),376-170*u,.77,'fall',{angle:-10*u});guy(1,841+550*ease(u),360+141*u,.77,'fall',{angle:u*11});
  for(let i=0;i<4;i++)burst(b,640,342,t-96.23-i*.36,i%2,2.8+i*.7);
  E(640,349,1800*u,1450*u,null,cream,17);smoke(b,t-96.38,640,554,29,1.5);
  R(0,0,1280,720,`rgba(255,246,214,${1-ease(u*3)})`);fry(b,636,336-133*Math.sin(PI*u),u*PI*2,.3+2*u,29*ease((u-.38)*2));
 }else if(t<107.1){ground();two('rest',1.03);tray(b,640,567,.78);const u=phase(t,102,103.13);fry(b,640,167+370*u*u,PI*2*u,.87,10);if(t>102.98&&t<104.24)glow(641,530,112,'#ffe89e9f')}
 else if(t<109.8){ground();two('block',1.05);tray(b,640,567,.78);const u=phase(t,107.1,109.8);if(u<.265)fry(b,640,533,0,.87,10);gull(b,-144+u*1844,221+307*Math.sin(PI*clamp(u*1.85)),.92+1.17*u,t)}
 else if(t<112.2)face(1,109.8,112.2,'shock');
 else if(t<113){sky(b,t,1);gull(b,620+340*(t-112.2),276,2.3,t)}
 else if(t<118){ground();two('rest');tray(b,640,569,.86);if(t>115.2){const u=ease((t-115.2)*1.3);gull(b,93+u*100,218,1.03,t)}}
 else{split(b,t,0,1,1.28);logo(b,640,371,1.02);R(0,0,1280,720,`rgba(8,6,19,${ease((t-119.45)*2)})`)}
 ctx.restore();
}
function tauRoll(u){return 2*PI*ease(u/.94)}
export default defineFilm({
 id:'last-fry',title:'LAST FRY',tagline:'Matthew vs. Kyle. One fry. No ground rules.',
 editorial:{mode:'fiction'},seconds:120,cast:{m:{name:'Matthew'},k:{name:'Kyle'}},lines,
 draw(k){render(k.ctx,k.t)},
 // Studio's built-in effects pass. The premiere uses a separate stereo master.
 sound(s){
  for(const [at,name,gain,duration,pan=0] of cues){
   if(name.startsWith('wind_'))s.bed(name,at,at+duration,gain);
   else s.q(name,at,{gain,pan,...(duration?{to:at+duration}:{})});
  }
 }
});
