// PAWN OF THE DEAD: a Nevada strip-mall pawn reality show where every customer is mid-transformation into a zombie,
// and owner Earl Harlan treats it strictly as a business inconvenience.
import {rig,draw,ease,clamp,mix,rnd} from '../cine.mjs';
import {place,asset} from '../../assets/index.mjs';
import * as A from './pawn-of-the-dead-art.mjs';

const cast={
  e:{name:'Earl Harlan',rig:rig('0276_broad_workwear')},
  t:{name:'Trevor',rig:rig('1510_average_streetwear')},
  g:{name:'Gus',rig:rig('179_stocky_knitwear')},
  b:{name:'Brenda',rig:rig('1389_plussize_knitwear')},
  p:{name:'Percy',rig:rig('0553_stocky_vintage50s')},
  x:{name:'Phil',rig:rig('1364_average_maritime')},
};

// TIMELINE (filled from measured voice durations)
const lines=[{"from": 0.8, "to": 8.445, "who": "n", "text": "Las Vegas, Nevada. Just off the Strip, past the wedding chapels and the discount mattress barns, there's a pawn shop.", "scene": "cold", "line": 0}, {"from": 8.475, "to": 14.5, "who": "e", "text": "Every day, folks walk in here with something they love, and walk out with a little less than they hoped.", "scene": "cold", "line": 1}, {"from": 14.53, "to": 18.035, "who": "e", "text": "Lately, though, the folks walking in have been walking a little funny.", "scene": "cold", "line": 2}, {"from": 23.365, "to": 27.85, "who": "e", "text": "You know what the number one rule of this business is? Never fall in love with the merchandise.", "scene": "intro", "line": 3}, {"from": 27.88, "to": 32.225, "who": "e", "text": "Rule number two: never let the merchandise fall in love with your assistant.", "scene": "intro", "line": 4}, {"from": 32.255, "to": 37.635, "who": "t", "text": "Hi, I'm Trevor. I do inventory, I do the register, and apparently, I do snacks.", "scene": "intro", "line": 5}, {"from": 38.965, "to": 42.585, "who": "g", "text": "Urrrgh... how much... for the guitar?", "scene": "g1", "line": 6}, {"from": 42.615, "to": 51.385, "who": "e", "text": "Well, let's have a look at her. Hmm. Dusty. Strings are older than my knees. You the original owner?", "scene": "g1", "line": 7}, {"from": 51.415, "to": 58.255, "who": "g", "text": "Braaaains... I mean... yes. Bought it in Reno. Nineteen ninety-four.", "scene": "g1", "line": 8}, {"from": 58.285, "to": 68.985, "who": "e", "text": "Nineteen ninety-four. Okay. And you're dripping on my glass. That's fine. That's what the rag is for.", "scene": "g1", "line": 9}, {"from": 69.015, "to": 72.03, "who": "g", "text": "I want... three hundred dollars.", "scene": "g1", "line": 10}, {"from": 72.06, "to": 81.76, "who": "e", "text": "Three hundred. Buddy, I gotta be honest with you, the pawn value on this is about sixty. Best I can do is forty.", "scene": "g1", "line": 11}, {"from": 81.79, "to": 84.76, "who": "g", "text": "Forty?! I will... eat your face!", "scene": "g1", "line": 12}, {"from": 84.79, "to": 90.815, "who": "e", "text": "Eating my face doesn't raise the offer. It lowers it. Now it's thirty-five.", "scene": "g1", "line": 13}, {"from": 92.145, "to": 101.94, "who": "g", "text": "He lowballed me. I came in here a man with a guitar and a dream, and now I'm a man with a guitar, a dream, and a craving for cerebellum.", "scene": "th1", "line": 14}, {"from": 103.27, "to": 108.56, "who": "b", "text": "Hhhrrrngh. Signed baseball. Hank Aaron. I want five hundred.", "scene": "b1", "line": 15}, {"from": 108.59, "to": 122.905, "who": "e", "text": "Hank Aaron, huh? Let me see the signature. Uh-huh. And let me see the certificate. Uh-huh. And Trevor, buddy, you okay over there?", "scene": "b1", "line": 16}, {"from": 122.935, "to": 124.96, "who": "t", "text": "She's chewing on my shoulder, Earl!", "scene": "b1", "line": 17}, {"from": 124.99, "to": 131.045, "who": "e", "text": "Yeah, I can see that. Ma'am, please don't chew on the staff. It's a liability thing.", "scene": "b1", "line": 18}, {"from": 131.075, "to": 133.86, "who": "b", "text": "Sorry. Habit. Four hundred?", "scene": "b1", "line": 19}, {"from": 133.89, "to": 139.4, "who": "e", "text": "The signature says Hank Aaron, but the ball says souvenir stand. Best I can do is fifty bucks.", "scene": "b1", "line": 20}, {"from": 140.73, "to": 146.49, "who": "b", "text": "Fifty dollars. I've been turning into a zombie since Tuesday, and this is the worst part of my week.", "scene": "th2", "line": 21}, {"from": 147.82, "to": 160.71, "who": "e", "text": "Look, people come in here in all kinds of shape. Divorces, bad Vegas weekends, the occasional apocalypse. I don't judge. I appraise.", "scene": "th3", "line": 22}, {"from": 162.04, "to": 167.735, "who": "p", "text": "Grrraaagh... cards. Holographic. Nineteen nineties. Whole binder.", "scene": "p1", "line": 23}, {"from": 167.765, "to": 178.335, "who": "e", "text": "Oh, now we're talking. Let me flip through. Charizard, Blastoise, a very shiny one with a dragon on it. Nice condition, considering the ooze.", "scene": "p1", "line": 24}, {"from": 178.365, "to": 181.495, "who": "p", "text": "Trevor... smells... like lunch.", "scene": "p1", "line": 25}, {"from": 181.525, "to": 185.13, "who": "t", "text": "Earl! He's chewing on my shoulder now! The other one!", "scene": "p1", "line": 26}, {"from": 185.16, "to": 195.63, "who": "e", "text": "Look, I gotta call my buddy who's an expert in 1990s holographic Pokémon cards, and also you're chewing on my assistant's shoulder, so best I can do is forty bucks store credit.", "scene": "p1", "line": 27}, {"from": 195.66, "to": 198.155, "who": "p", "text": "Store credit?! Rrrraaagh!", "scene": "p1", "line": 28}, {"from": 198.185, "to": 202.095, "who": "e", "text": "Store credit's great. You can get a lamp. We got a lot of lamps.", "scene": "p1", "line": 29}, {"from": 203.425, "to": 208.22, "who": "x", "text": "Phil's Cards and Curios. If it's shiny, I've cried over it.", "scene": "call", "line": 30}, {"from": 208.25, "to": 216.385, "who": "e", "text": "Phil, it's Earl. I got a binder of nineties holos, and a guy who's about sixty percent zombie. What's the play?", "scene": "call", "line": 31}, {"from": 216.415, "to": 222.855, "who": "x", "text": "Condition is everything, Earl. Are the corners clean? Any whitening? Any bite marks?", "scene": "call", "line": 32}, {"from": 222.885, "to": 226.84, "who": "e", "text": "Corners are clean. There's some drool on the Charizard sleeve.", "scene": "call", "line": 33}, {"from": 226.87, "to": 236.54, "who": "x", "text": "Drool lowers value. Zombie drool lowers it more. I'll be there in twenty. Don't let him eat the binder.", "scene": "call", "line": 34}, {"from": 237.87, "to": 244.215, "who": "t", "text": "I've been bitten three times today. Earl says that's not a workplace injury, it's a customer service opportunity.", "scene": "th4", "line": 35}, {"from": 245.545, "to": 249.11, "who": "e", "text": "Alright, guitar guy's back. How's the transformation going?", "scene": "g2", "line": 36}, {"from": 249.14, "to": 255.195, "who": "g", "text": "Worse. My arm fell off in the parking lot. I brought it. Can I pawn the arm?", "scene": "g2", "line": 37}, {"from": 255.225, "to": 259.45, "who": "e", "text": "No, sir. We don't buy arms. We buy guitars. Still forty.", "scene": "g2", "line": 38}, {"from": 259.48, "to": 260.445, "who": "g", "text": "Thirty?", "scene": "g2", "line": 39}, {"from": 260.475, "to": 264.94, "who": "e", "text": "You're negotiating yourself down. I'll take it. Thirty dollars, cash.", "scene": "g2", "line": 40}, {"from": 266.27, "to": 274.375, "who": "g", "text": "I came in wanting three hundred. I left with thirty and one less arm. That's Vegas, baby.", "scene": "th5", "line": 41}, {"from": 275.705, "to": 279.735, "who": "b", "text": "Braaaains... I'll take the fifty. For the baseball.", "scene": "b2", "line": 42}, {"from": 279.765, "to": 282.365, "who": "e", "text": "Smart lady. Cash or store credit?", "scene": "b2", "line": 43}, {"from": 282.395, "to": 285.37, "who": "b", "text": "Cash. Store credit... can't buy braaaains.", "scene": "b2", "line": 44}, {"from": 285.4, "to": 287.675, "who": "e", "text": "You'd be surprised what we got in the back.", "scene": "b2", "line": 45}, {"from": 289.005, "to": 295.965, "who": "x", "text": "Alright, let's see this binder. Oh, beautiful. First edition shadowless. And who's this fella on your assistant?", "scene": "phil", "line": 46}, {"from": 295.995, "to": 299.26, "who": "p", "text": "Hrrrnnngh. Mine. Cards. Mine.", "scene": "phil", "line": 47}, {"from": 299.29, "to": 305.435, "who": "x", "text": "Sir, I respect the passion, but you're leaving teeth marks on a mint sleeve. That's gonna cost you.", "scene": "phil", "line": 48}, {"from": 305.465, "to": 309.655, "who": "x", "text": "Best I can do is sixty dollars. Seventy, if he stops chewing.", "scene": "phil", "line": 49}, {"from": 309.685, "to": 310.35, "who": "p", "text": "...Deal.", "scene": "phil", "line": 50}, {"from": 310.38, "to": 317.235, "who": "e", "text": "See? Everybody's happy. Phil gets the cards, the customer gets sixty bucks, and Trevor gets a tetanus shot.", "scene": "phil", "line": 51}, {"from": 318.565, "to": 323.595, "who": "t", "text": "I don't feel so good, Earl. Is it warm in here? Do we have any... brains in the back?", "scene": "end", "line": 52}, {"from": 323.625, "to": 332.67, "who": "e", "text": "Trevor. Buddy. If you're gonna turn, clock out first. I'm not paying overtime to a zombie.", "scene": "end", "line": 53}, {"from": 332.7, "to": 340.02, "who": "e", "text": "And that's the pawn business. You buy low, you sell high, and you keep a rag under the counter. For the glass.", "scene": "end", "line": 54}, {"from": 341.35, "to": 347.18, "who": "n", "text": "Next time, on Pawn of the Dead: a haunted slot machine, and Trevor calls in undead.", "scene": "tag", "line": 55}];
const seconds=350.43;

const byScene={};
for(const l of lines)(byScene[l.scene]??=[]).push(l);
const S=sc=>byScene[sc][0].from, E=sc=>byScene[sc].at(-1).to;
const say=(k,id)=>{const l=lines.find(l=>l.who===id&&k.t>=l.from-.05&&k.t<l.to+.05);return l?[l.from,l.to,l.text]:undefined};

// sickly green cast for the mid-transformation customers
function zombie(k,id,x,y,s,o={}){
  const c=k.ctx,lvl=o.sick??1;
  c.save();c.filter=`sepia(${.35*lvl}) hue-rotate(${62*lvl}deg) saturate(${1+.5*lvl}) brightness(${1-.12*lvl})`;
  k.actor(id,x,y,s,{motion:'idle',emotion:'angry',rot:o.rot??(Math.sin(k.t*1.3+x)*1.6),...o,sick:undefined});
  c.restore();
  if(o.drip!==false)A.drips(k,x+8*s,y-262*s,{n:2,len:60*s,speed:.55});
}
function person(k,id,x,y,s,o={}){k.actor(id,x,y,s,{motion:'idle',say:say(k,id),...o})}

// ---------- sets ----------
function shop(k,{ooze=[],trevor=true,trevorBite=null,earl={}}={}){
  A.pawnInterior(k);
  // Trevor behind the counter at the right, sometimes being chewed
  if(trevor){
    const bitten=trevorBite&&k.t>=trevorBite;
    person(k,'t',1060,640,1.02,{emotion:bitten?'nervous':'neutral',motion:bitten?'nervous':'idle',rot:bitten?Math.sin(k.t*9)*1.2:0});
  }
  person(k,'e',earl.x??470,650,1.12,{emotion:'deadpan',motion:'idle',...earl});
}
function counter(k,ooze){A.glassCounter(k,{top:486,ooze})}

// ---------- shots ----------
function exterior(k){
  const t=k.t;
  place(k,'set.shopping-street',640,720,{scale:1.0});
  // desert mesas faint behind
  k.rect(0,0,1280,720,'#ffb060',{alpha:.10,blend:'multiply'});
  // pawn sign over the middle shop
  k.rr(470,150,340,90,8,'#1a1014',{stroke:'#3a2a30',width:5});
  k.text('HARLAN\'S PAWN',640,212,{size:52,font:'Anton',weight:400,fill:'#ffd35a',stroke:'#5a2a10',width:3});
  k.rr(520,250,200,44,6,'#0d2a12',{stroke:'#1c4a22',width:3});
  k.text('WE BUY GOLD',620,282,{size:26,weight:800,fill:'#7dff8a'});
  // shambling customer far off walking toward the door
  const u=clamp((t-1)/15);const x=mix(1240,800,u);
  zombie(k,'g',x,735,1.0,{motion:'walk',sick:.8,rot:Math.sin(t*2)*4});
  k.cam({x:mix(700,640,clamp(t/20)),y:380,zoom:mix(1.0,1.12,clamp(t/22))},()=>{});
  k.grade('golden',.45);k.letterbox(2.0);
  k.text('LAS VEGAS, NEVADA',90,120,{size:30,weight:800,align:'left',tracking:6,alpha:k.inOut(1.2,7,.5,.5)});
  k.text('HARLAN\'S PAWN  ·  EAST TROPICANA STRIP MALL',90,156,{size:20,weight:600,align:'left',fill:'#ffe2a8',alpha:k.inOut(1.8,7,.5,.5)});
}
function exteriorRaw(k){
  place(k,'set.shopping-street',640,720);
  k.rect(0,0,1280,720,'#ffb060',{alpha:.10,blend:'multiply'});
  k.rr(470,150,340,90,8,'#1a1014',{stroke:'#3a2a30',width:5});
  k.text('HARLAN\'S PAWN',640,212,{size:52,font:'Anton',weight:400,fill:'#ffd35a',stroke:'#5a2a10',width:3});
  k.rr(520,250,200,44,6,'#0d2a12',{stroke:'#1c4a22',width:3});
  k.text('WE BUY GOLD',620,282,{size:26,weight:800,fill:'#7dff8a'});
}

function titles(k){
  const t=k.t,t0=E('cold')+.3;
  k.bg('#0a0706');
  k.plate(()=>exteriorRaw(k),{blur:6,alpha:.55});
  k.rect(0,0,1280,720,'#000',{alpha:.45});
  const slam=ease.out(clamp((t-t0-.4)/.35));
  k.layer({scale:mix(2.2,1,slam),x:640,y:330,alpha:slam},()=>{
    k.text('PAWN OF THE DEAD',0,0,{size:150,font:'Anton',weight:400,fill:'#f2e6c8',stroke:'#1a0c06',width:12});
    k.text('PAWN OF THE DEAD',6,-6,{size:150,font:'Anton',weight:400,fill:'#b3201a',alpha:.0});
  });
  k.text('EVERY DEAL HAS A PRICE. SOME HAVE TEETH.',640,420,{size:30,weight:700,tracking:4,fill:'#d8c49a',alpha:k.p(t0+1.2,t0+1.8)});
  // ooze drips from the title
  if(t>t0+.8)for(let i=0;i<9;i++){const x=250+i*98,u=clamp((t-t0-.8-i*.07)/2.2);k.rr(x,318,7,u*120,4,'#0b0d0a');k.circle(x+3.5,318+u*120,6,'#0b0d0a')}
  A.realityBug(k);
  k.grain(.12);k.fade(S('intro')-.35,S('intro'),{out:true});
}

function talkingHead(k,id,{name,role,sick=0,line}={}){
  A.confessional(k);
  const push=1+ (k.t-(line?line.from-1:0))*.006;
  k.cam({x:640,y:380,zoom:1.25*push},()=>{
    if(sick)zombie(k,id,640,760,1.55,{sick,emotion:'sad',motion:'idle'});
    else person(k,id,640,760,1.55,{emotion:id==='t'?'nervous':'deadpan',motion:'idle'});
  });
  k.vignette(.55);
  k.nameCard(name,role,(line?line.from:k.t)-.2,(line?line.to:k.t)+.8,{x:90,y:540,color:sick?'#8fd16a':'#ffd23f'});
  A.realityBug(k);
  k.grade('golden',.25);
}

function wide(k,{customer,items,ooze=[],bite=false,earlMood='deadpan'}={}){
  A.pawnInterior(k);
  // customer side left-of-centre in front of counter, earl behind
  person(k,'e',560,640,1.08,{emotion:earlMood});
  person(k,'t',1080,630,.98,{emotion:bite?'nervous':'neutral',motion:bite?'flail':'idle'});
  if(customer)customer(k);
  counter(k,ooze);
  if(items)items(k);
  A.register(k,860,486,0.8);
  A.realityBug(k);
}

const oozeAt=(x,a=1,r=70)=>({x,a,r});

function guitarDeal(k){
  const t=k.t,L=byScene.g1;
  const arrive=clamp((t-S('g1')+1.2)/2.2);
  const gx=mix(-120,330,ease.out(arrive));
  if(t<L[1].from){
    wide(k,{customer:k2=>zombie(k2,'g',gx,760,1.12,{motion:arrive<1?'walk':'idle',sick:.7}),items:k2=>{if(arrive>.8)A.guitar(k2,gx+120,470,.62,{rot:70})}});
    k.cam({x:640,y:380,zoom:1.02},()=>{});
  }else if(t<L[3].from){
    // two shot over the counter
    wide(k,{customer:k2=>zombie(k2,'g',330,770,1.15,{sick:.75}),items:k2=>A.guitar(k2,470,470,.55,{rot:80}),ooze:[oozeAt(400,.8,60)]});
    k.cam({x:560,y:400,zoom:1.18},()=>{});
  }else if(t<L[4].from){
    // insert: rag wiping ooze, Earl unimpressed
    A.pawnInterior(k);person(k,'e',560,640,1.08,{emotion:'deadpan'});counter(k,[oozeAt(420,1,90)]);
    const w=Math.sin(t*7)*40;A.rag(k,440+w,470,.9,{rot:w*.2});
    k.cam({x:520,y:470,zoom:1.7},()=>{});
  }else if(t<L[6].from){
    wide(k,{customer:k2=>zombie(k2,'g',330,770,1.15,{sick:.85}),items:k2=>A.guitar(k2,470,470,.55,{rot:80}),ooze:[oozeAt(400,1,80)]});
    const sp=lines.find(l=>l.who==='g'&&l.text.startsWith('Forty'));
    if(sp&&t>=sp.from)k.cam({x:360,y:330,zoom:1.9},()=>{}); else k.cam({x:470,y:380,zoom:1.3},()=>{});
  }else{
    wide(k,{customer:k2=>zombie(k2,'g',330,770,1.15,{sick:.9}),ooze:[oozeAt(400,1,80)]});
    k.cam({x:560,y:340,zoom:1.75},()=>{});
  }
  k.grade('golden',.2);
}

function baseballDeal(k){
  const t=k.t,L=byScene.b1;
  const bite=t>=L[2].from-0.6;
  const scene=(k2)=>{
    A.pawnInterior(k2);
    person(k2,'e',520,640,1.08,{emotion:'deadpan'});
    person(k2,'t',1000,640,1.0,{emotion:bite?'nervous':'neutral',motion:bite?'surprised':'idle'});
    zombie(k2,'b',bite?1050:340,bite?800:770,1.12,{sick:.8,flip:bite,rot:bite?-34+Math.sin(t*8)*2:0,emotion:'angry'});
    counter(k2,[oozeAt(380,.9,70),...(bite?[oozeAt(900,.8,60)]:[])]);
    A.baseball(k2,420,470,.9);
    A.register(k2,760,486,.8);
    A.realityBug(k2);
  };
  if(!bite)k.cam({x:600,y:390,zoom:1.12},scene);
  else if(t<L[3].from)k.cam({x:960,y:380,zoom:1.55},scene);
  else if(t<L[5].from)k.cam({x:560,y:350,zoom:1.7},scene);
  else k.cam({x:640,y:390,zoom:1.15},scene);
  k.grade('golden',.2);
}

function cardDeal(k){
  const t=k.t,L=byScene.p1;
  const bite=t>=L[2].from-.4;
  const scene=k2=>{
    A.pawnInterior(k2);
    person(k2,'e',520,640,1.08,{emotion:'deadpan'});
    person(k2,'t',1010,640,1.0,{emotion:bite?'nervous':'neutral',motion:bite?'flail':'idle'});
    zombie(k2,'p',bite?1062:350,bite?800:770,1.12,{sick:.95,flip:bite,rot:bite?-34+Math.sin(t*9)*2.5:0});
    counter(k2,[oozeAt(420,1,80),oozeAt(900,bite?.9:0,60)]);
    A.cardBinder(k2,470,472,.62,{open:t>L[1].from?1:.15});
    A.register(k2,760,486,.8);
    A.realityBug(k2);
  };
  const sig=L[4];
  if(t<L[1].from)k.cam({x:620,y:390,zoom:1.1},scene);
  else if(t<L[2].from)k.cam({x:500,y:440,zoom:1.6},scene);
  else if(t<sig.from)k.cam({x:960,y:380,zoom:1.5},scene);
  else if(t<sig.to){
    // the signature line: slow push on Earl, deadpan
    const u=clamp((t-sig.from)/(sig.to-sig.from));
    k.cam({x:520,y:mix(380,330,u),zoom:mix(1.35,1.8,u)},scene);
  }else k.cam({x:640,y:390,zoom:1.15},scene);
  k.grade('golden',.2);
}

function phoneCall(k){
  const t=k.t;
  // split: Earl on the shop phone left, Phil in his card shop right
  k.split([{pts:[[-10,-10],[660,-10],[600,730],[-10,730]],draw:a=>{
    A.pawnInterior(a);person(a,'e',330,720,1.35,{emotion:'deadpan'});
    A.handset(a,420,360,1.1,{rot:-20});
  }},{pts:[[676,-10],[1290,-10],[1290,730],[616,730]],draw:b=>{
    place(b,'set.charity-shop-corner',640,720);
    person(b,'x',900,760,1.4,{emotion:'confident'});
    A.cardBinder(b,1130,700,.7);
  }}],{gap:7,color:'#f2e6c8'});
  k.rect(0,64,300,46,'#000a');k.text('EARL  ·  HARLAN\'S PAWN',150,96,{size:22,weight:800});
  k.rect(980,76,300,46,'#000a');k.text('PHIL  ·  CARDS & CURIOS',1130,108,{size:22,weight:800});
  A.realityBug(k);
}

function guitarReturn(k){
  const t=k.t,L=byScene.g2;
  const scene=k2=>{
    A.pawnInterior(k2);
    person(k2,'e',540,640,1.08,{emotion:'deadpan'});
    person(k2,'t',1080,630,.98,{emotion:'nervous'});
    zombie(k2,'g',330,770,1.15,{sick:1,rot:6+Math.sin(t*1.5)*2});
    counter(k2,[oozeAt(400,1,90)]);
    A.guitar(k2,470,470,.55,{rot:80});
    // the arm, brought along, laid on the counter (comic, no gore: a sleeve)
    if(t>=L[1].from){k2.layer({x:640,y:468,rot:-8},()=>{k2.rr(-70,-16,140,30,14,'#6b6a3a',{stroke:'#1a120c',width:3});k2.circle(76,0,13,'#7f9a5a',{stroke:'#1a120c',width:3})})}
    A.register(k2,860,486,.8);
    A.realityBug(k2);
  };
  if(t<L[2].from)k.cam({x:600,y:400,zoom:1.15},scene); else k.cam({x:560,y:380,zoom:1.4},scene);
  k.grade('golden',.2);
}

function baseballReturn(k){
  const t=k.t;
  A.pawnInterior(k);
  person(k,'e',540,640,1.08,{emotion:'deadpan'});
  person(k,'t',1080,630,.98,{emotion:'nervous'});
  zombie(k,'b',340,770,1.12,{sick:1});
  counter(k,[oozeAt(400,.8,70)]);
  A.baseball(k,440,470,.9);
  A.register(k,820,486,.8);
  A.realityBug(k);
  k.cam({x:620,y:390,zoom:1.18},()=>{});
  k.grade('golden',.2);
}

function philVisit(k){
  const t=k.t,L=byScene.phil;
  const scene=k2=>{
    A.pawnInterior(k2);
    person(k2,'e',470,640,1.05,{emotion:'deadpan'});
    person(k2,'x',760,650,1.08,{emotion:'confident'});
    person(k2,'t',1110,630,.95,{emotion:'nervous'});
    zombie(k2,'p',1160,800,1.05,{sick:1,flip:true,rot:-34+Math.sin(t*8)*2});
    counter(k2,[oozeAt(900,.9,70)]);
    A.cardBinder(k2,640,472,.6,{open:1});
    A.realityBug(k2);
  };
  if(t<L[2].from)k.cam({x:680,y:390,zoom:1.1},scene);
  else if(t<L[5].from)k.cam({x:760,y:350,zoom:1.55},scene);
  else k.cam({x:640,y:390,zoom:1.12},scene);
  k.grade('golden',.2);
}

function ending(k){
  const t=k.t,L=byScene.end;
  const turning=t>=L[0].from;
  const scene=k2=>{
    A.pawnInterior(k2);
    person(k2,'e',520,640,1.1,{emotion:'deadpan'});
    if(turning)zombie(k2,'t',900,650,1.02,{sick:clamp((t-L[0].from)/6)*.9,emotion:'sad',rot:Math.sin(t*2)*3});
    else person(k2,'t',900,640,1.02,{emotion:'nervous'});
    counter(k2,[oozeAt(700,.7,60)]);
    const w=Math.sin(t*6)*30;A.rag(k2,640+w,470,.9);
    A.register(k2,1040,486,.75);
    A.realityBug(k2);
  };
  if(t<L[2].from)k.cam({x:700,y:380,zoom:1.3},scene);
  else k.cam({x:560,y:350,zoom:1.7},scene);
  k.grade('golden',.25);
}

function tag(k){
  const t=k.t,t0=S('tag')-.6;
  k.bg('#050404');
  k.plate(()=>{A.pawnInterior(k)},{blur:3,alpha:.6});
  k.rect(0,0,1280,720,'#000',{alpha:.35});
  zombie(k,'t',640,800,1.5,{sick:.95,emotion:'angry'});
  k.text('NEXT TIME ON',640,120,{size:34,weight:800,tracking:10,fill:'#d8c49a',alpha:k.p(t0,t0+.5)});
  k.kinetic('PAWN OF THE DEAD',640,210,{start:t0+.3,stagger:.04,by:'char',style:'slam',size:110,font:'Anton',weight:400,fill:'#f2e6c8'});
  k.fade(seconds-1.2,seconds,{out:true});
}

function draw_(k){
  const t=k.t;
  k.captionStyle={fill:'#ffffff',accent:'#ffd23f',bg:'#000000cc',size:31};
  const coldEnd=E('cold'), introStart=S('intro');
  if(t<coldEnd+.25){
    // cold open: exterior, then Earl voice over the shop
    if(t<lines[1].from-.3)exterior(k);
    else {wide(k,{});k.cam({x:600,y:380,zoom:1.08},()=>{});k.grade('golden',.25)}
    k.fade(0,.8);
  }else if(t<introStart)titles(k);
  else if(t<S('g1')-.3){
    const L=byScene.intro;
    if(t<L[2].from-.3)talkingHead(k,'e',{name:'EARL HARLAN',role:'Owner, Harlan\'s Pawn',line:L[0]});
    else talkingHead(k,'t',{name:'TREVOR',role:'Assistant · Inventory · Snacks',line:L[2]});
  }else if(t<S('th1')-.3)guitarDeal(k);
  else if(t<S('b1')-.3)talkingHead(k,'g',{name:'GUS',role:'Seller · Acoustic Guitar',sick:.8,line:byScene.th1[0]});
  else if(t<S('th2')-.3)baseballDeal(k);
  else if(t<S('th3')-.3)talkingHead(k,'b',{name:'BRENDA',role:'Seller · Signed Baseball',sick:.85,line:byScene.th2[0]});
  else if(t<S('p1')-.3)talkingHead(k,'e',{name:'EARL HARLAN',role:'Owner, Harlan\'s Pawn',line:byScene.th3[0]});
  else if(t<S('call')-.3)cardDeal(k);
  else if(t<S('th4')-.3)phoneCall(k);
  else if(t<S('g2')-.3)talkingHead(k,'t',{name:'TREVOR',role:'Assistant · Recently Bitten',line:byScene.th4[0]});
  else if(t<S('th5')-.3)guitarReturn(k);
  else if(t<S('b2')-.3)talkingHead(k,'g',{name:'GUS',role:'Seller · Down One Arm',sick:1,line:byScene.th5[0]});
  else if(t<S('phil')-.3)baseballReturn(k);
  else if(t<S('end')-.3)philVisit(k);
  else if(t<S('tag')-.6)ending(k);
  else tag(k);
  // reality-show whip transitions at scene changes
  for(const sc of Object.keys(byScene)){const at=byScene[sc][0].from-.3;if(Math.abs(t-at)<.12&&sc!=='cold')k.rect(0,0,1280,720,'#fff',{alpha:.0})}
}

const rock={bpm:112,chords:'E7 E7 A7 E7 B7 A7 E7 B7',drums:{kick:'x.....x.x.....x.',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
  parts:[{voice:'bass',mode:'arp',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.6},{voice:'organ',pattern:'..x...x...x...x.',gain:.22,octave:4}],
  melody:[{voice:'brass',notes:'E4:2 G4:2 A4:2 B4:2 D5:4 B4:2 A4:2 | G4:2 E4:2 D4:4 E4:8',gain:.32,loop:true}]};
const funk={bpm:100,swing:.12,chords:'Am7 D7 Am7 E7',drums:{kick:'x..x..x...x.x...',snare:'....x.......x..x',hat:'x.xxx.xxx.xxx.xx'},
  parts:[{voice:'bass',mode:'arp',octave:2,pattern:'x..x.x..x.x..x..',gain:.62},{voice:'piano',pattern:'..x..x...x..x...',octave:4,gain:.25}]};
const doom={bpm:76,chords:'Dm Dm Bb A',drums:{tom:'x.......x.......'}},
  doomFull={...doom,parts:[{voice:'strings',pattern:'x...............',length:16,gain:.4},{voice:'sub',mode:'root',octave:1,pattern:'x.......x.......',length:6,gain:.6}]};

function sound(s){
  const at=sc=>S(sc), end=sc=>E(sc);
  s.music(rock,{from:0,to:at('intro')-.2,gain:.42,fadeIn:.4});
  s.bed('amb_outdoor_street',0,lines[1].from,.18);
  s.q('door_open_creak',lines[1].from-.2,{gain:.35});
  s.q('station_comedy_bumper',E('cold')+.35,{gain:.5});
  s.music(funk,{from:at('intro'),to:at('g1')-.3,gain:.34});
  s.music(funk,{from:at('g1'),to:at('th1'),gain:.22});
  s.q('door_open_creak',at('g1')-1.0,{gain:.4});s.q('hull_groan',at('g1')+.2,{gain:.35,rate:.7});
  s.q('water_slosh',lines[9].from+.3,{gain:.3,rate:.7});s.q('fabric_rustle',lines[9].from+1.2,{gain:.45});s.q('fabric_rustle',lines[9].from+1.8,{gain:.4});
  s.q('music_suspense_stab',lines[12].from,{gain:.35});
  s.music(doomFull,{from:at('th1'),to:end('th1')+.6,gain:.3});
  s.q('door_open_creak',at('b1')-.8,{gain:.4});s.q('hull_groan',at('b1'),{gain:.35,rate:.6});
  s.music(funk,{from:at('b1'),to:at('th2'),gain:.22});
  s.q('crowd_groan',lines[17].from,{gain:.25,rate:.7});
  s.music(doomFull,{from:at('th2'),to:end('th3')+.5,gain:.28});
  s.q('door_open_creak',at('p1')-.8,{gain:.4});s.q('hull_groan',at('p1'),{gain:.35,rate:.65});
  s.music(funk,{from:at('p1'),to:at('call'),gain:.22});
  s.q('paper_rustle',lines[24].from+.5,{gain:.4});
  s.q('music_rock_1994_theme',lines[27].from-.1,{gain:.18});
  s.q('phone_ring_classic',at('call')-.9,{gain:.4});
  s.music(funk,{from:at('call'),to:at('th4'),gain:.2});
  s.music(doomFull,{from:at('th4'),to:end('th4')+.5,gain:.28});
  s.q('door_open_creak',at('g2')-.6,{gain:.35});
  s.music(funk,{from:at('g2'),to:at('th5'),gain:.22});
  s.q('impact_thud',lines[37].from+2.2,{gain:.4});
  s.q('drawer_open',lines[40].from+1.5,{gain:.35});
  s.music(doomFull,{from:at('th5'),to:end('th5')+.5,gain:.28});
  s.music(funk,{from:at('b2'),to:at('phil'),gain:.22});
  s.q('door_open_creak',at('phil')-.5,{gain:.35});
  s.music(funk,{from:at('phil'),to:at('end'),gain:.24});
  s.q('commercial_sparkle',lines[46].from+1.5,{gain:.25});
  s.music(rock,{from:at('end'),to:at('tag'),gain:.34});
  s.q('hull_groan',lines[52].from,{gain:.3,rate:.6});
  s.music(doomFull,{from:at('tag')-.4,to:seconds,gain:.4});
  s.q('music_suspense_stab',at('tag'),{gain:.4});
}

export default {id:'pawn-of-the-dead',title:'PAWN OF THE DEAD',tagline:'Best I can do is forty bucks store credit.',seconds,cast,ads:[],lines,draw:draw_,sound};
