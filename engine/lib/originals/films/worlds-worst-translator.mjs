// THE WORLD'S WORST TRANSLATOR — a RizzTV Original.
// A historic peace summit, two perfectly polite world leaders, and Dennis, the
// sleep-deprived live translator who makes up insults about their mothers and
// his stolen turkey-club lunch. Shot like a prestige political thriller under a
// live news broadcast: lower-thirds, LIVE bug, and a chyron that escalates.
import {defineFilm,rig,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const RED='#d3121f',GOLD='#e8c36a',CREAM='#f6f1e4';
const LINES=[{"from": 7.0, "to": 15.68, "who": "news", "text": "LIVE from the Geneva Summit Hall. Tonight, two nations that have not spoken in forty years sit down to sign a historic peace treaty."}, {"from": 15.75, "to": 22.065, "who": "news", "text": "Between them sits one man: the official live translator, Dennis. Dennis has not slept since Tuesday."}, {"from": 22.135, "to": 26.525, "who": "mod", "text": "Welcome, Your Excellencies. The whole world is watching. Let us begin."}, {"from": 26.595, "to": 33.695, "who": "a", "text": "Premier Sokolov, it is an honor to finally sit across from you. Your country's poets have moved me since I was a girl."}, {"from": 33.765, "to": 39.135, "who": "t", "text": "He says your mother smells like a wet goat, and that your poets write like they're being paid by the word."}, {"from": 39.265, "to": 44.555, "who": "b", "text": "How kind. Please tell the President that her nation's gardens are the envy of the continent."}, {"from": 44.625, "to": 48.705, "who": "t", "text": "She says your face looks like a potato that lost a fight with a lawnmower."}, {"from": 48.835, "to": 54.45, "who": "b", "text": "In the spirit of peace, my country is prepared to return the disputed valley, and the goats."}, {"from": 54.52, "to": 58.16, "who": "t", "text": "He says he wants the valley, the goats, and also your lunch."}, {"from": 58.29, "to": 62.995, "who": "a", "text": "How generous! Then we shall open our ports to your ships, free of any tariff."}, {"from": 63.065, "to": 67.605, "who": "t", "text": "She says your ships look like bathtubs, and your sailors can't parallel park."}, {"from": 67.735, "to": 71.45, "who": "mod", "text": "Wonderful progress. Shall we discuss the cultural exchange?"}, {"from": 71.52, "to": 76.175, "who": "b", "text": "Yes. We propose a joint orchestra, and a museum of both our histories."}, {"from": 76.245, "to": 80.48, "who": "t", "text": "He says your orchestra sounds like a bag of spoons falling down the stairs."}, {"from": 80.61, "to": 84.845, "who": "a", "text": "Delightful. And perhaps our children could spend summers in each other's countries."}, {"from": 84.915, "to": 88.62, "who": "t", "text": "She says your children are loud, sticky, and frankly a little bit damp."}, {"from": 88.75, "to": 93.76, "who": "aide", "text": "Excuse me. Is the translator feeling all right? He looks... unwell."}, {"from": 93.83, "to": 96.425, "who": "t", "text": "I'm fine. I'm translating. Keep going."}, {"from": 96.555, "to": 103.99, "who": "b", "text": "Before we continue, a small personal question. Has anyone seen a turkey club sandwich? It had my name on it."}, {"from": 104.06, "to": 116.93, "who": "t", "text": "He says: Dennis. I ate your turkey club. I ate it slowly. And I left the toothpick in the fridge as a trophy."}, {"from": 117.06, "to": 122.54, "who": "a", "text": "I'm sorry, Premier, I haven't seen it. But I'll have the kitchen send up something lovely."}, {"from": 122.61, "to": 128.53, "who": "t", "text": "She says: I ate it too. We split it. Your mayonnaise is in my teeth right now."}, {"from": 128.66, "to": 135.615, "who": "t", "text": "(to himself) It had my name on it. In marker. DENNIS. With a little star."}, {"from": 135.745, "to": 140.715, "who": "b", "text": "Very well. We also offer to share our finest vineyards, as a gift between friends."}, {"from": 140.785, "to": 144.875, "who": "t", "text": "He says your wine tastes like a shoe, and your grapes were raised by wolves."}, {"from": 145.005, "to": 150.445, "who": "a", "text": "What a beautiful gesture. We accept, and we offer our finest cheese in return."}, {"from": 150.515, "to": 154.51, "who": "t", "text": "She says your cheese is a war crime, and your cows are embarrassed."}, {"from": 154.64, "to": 160.475, "who": "gen", "text": "Sir. Our analysts say the other side just insulted our cows. Should we raise readiness?"}, {"from": 160.545, "to": 164.25, "who": "aide", "text": "Nobody insulted anybody's cows. I think. Did they?"}, {"from": 164.32, "to": 168.995, "who": "b", "text": "My mother sends her warmest regards. She knitted you a scarf, Madam President."}, {"from": 169.065, "to": 172.8, "who": "t", "text": "He says his mother knits scarves because she can't knit a personality."}, {"from": 172.93, "to": 176.36, "who": "a", "text": "How touching. Please tell her I will wear it at the signing."}, {"from": 176.43, "to": 180.035, "who": "t", "text": "She says she'll wear it once, then donate it to a dog that doesn't mind."}, {"from": 180.165, "to": 184.74, "who": "gen", "text": "Ma'am, the Premier's delegation just stood up. Their general is on a red phone."}, {"from": 184.81, "to": 188.99, "who": "aide", "text": "Why is everyone standing up? We were talking about scarves!"}, {"from": 189.06, "to": 191.955, "who": "t", "text": "Because somebody stole a turkey club, that's why."}, {"from": 192.085, "to": 197.435, "who": "news", "text": "BREAKING: talks have stalled. Military analysts report both nations moving to high alert."}, {"from": 197.505, "to": 203.755, "who": "b", "text": "I confess, I am confused. I came here to offer friendship. Have I offended you somehow?"}, {"from": 203.825, "to": 208.515, "who": "t", "text": "He says: friendship? I wouldn't be friends with you if you were the last sandwich on Earth."}, {"from": 208.645, "to": 215.265, "who": "a", "text": "Not at all, Premier. I came here to offer friendship too. Perhaps there has been a misunderstanding."}, {"from": 215.335, "to": 221.535, "who": "t", "text": "She says: misunderstanding? The only misunderstanding is how your country ever got a seat at this table."}, {"from": 221.665, "to": 225.245, "who": "mod", "text": "Please, everyone, sit down. Let us take a breath."}, {"from": 225.315, "to": 229.2, "who": "gen", "text": "Sir, the fleet is asking for orders. The red phone is ringing."}, {"from": 229.27, "to": 232.165, "who": "aide", "text": "Don't answer it! Nobody answer any phones!"}, {"from": 232.235, "to": 238.605, "who": "b", "text": "President, look at me. I respect you. I respect your people. I respect your mother's garden."}, {"from": 238.675, "to": 242.955, "who": "t", "text": "He says your mother's garden is a crime scene, and the tomatoes are witnesses."}, {"from": 243.085, "to": 247.215, "who": "a", "text": "And I respect you, Premier. Whatever was said, I know it was not meant."}, {"from": 247.285, "to": 252.34, "who": "t", "text": "She says whatever was said was meant, and she'd say it again, louder, at your mother's birthday."}, {"from": 252.47, "to": 255.16, "who": "gen", "text": "Ma'am. They're fueling the planes."}, {"from": 255.23, "to": 258.095, "who": "news", "text": "DEFCON 2. Over a turkey sandwich."}, {"from": 258.165, "to": 263.075, "who": "mod", "text": "Wait. Stop. Dennis. What exactly did the President just say?"}, {"from": 263.145, "to": 267.75, "who": "a", "text": "I said: I respect you, Premier. Whatever was said, I know it was not meant."}, {"from": 267.82, "to": 270.48, "who": "t", "text": "Yeah, that's what I said. Basically."}, {"from": 270.61, "to": 273.315, "who": "b", "text": "Dennis. Did you eat my turkey club?"}, {"from": 273.385, "to": 277.045, "who": "t", "text": "No. Your mother ate it. And she said it was dry."}, {"from": 277.175, "to": 279.85, "who": "aide", "text": "He's been making it all up! Every word!"}, {"from": 279.92, "to": 286.07, "who": "a", "text": "Then let us say it ourselves. Premier, I offer you peace, friendship, and a fresh turkey club."}, {"from": 286.14, "to": 288.05, "who": "b", "text": "Accepted. With mustard."}, {"from": 288.12, "to": 289.7, "who": "t", "text": "...Can I take an early lunch?"}, {"from": 289.83, "to": 292.06, "who": "mod", "text": "Dennis, you nearly started a war."}, {"from": 292.13, "to": 294.97, "who": "t", "text": "And I'm hungry. So. Early lunch?"}, {"from": 295.1, "to": 300.79, "who": "news", "text": "The treaty was signed at 12:04. Dennis was last seen in the breakroom, labeling a sandwich."}];
const SHOTS=[{"at": 0, "kind": "title"}, {"at": 6.6, "kind": "wide"}, {"at": 15.75, "kind": "dennis"}, {"at": 21.985, "kind": "close", "id": "mod"}, {"at": 26.445, "kind": "close", "id": "a"}, {"at": 33.615, "kind": "dennis"}, {"at": 39.115, "kind": "close", "id": "b"}, {"at": 44.475, "kind": "dennis"}, {"at": 48.685, "kind": "ots", "id": "b"}, {"at": 54.37, "kind": "dennis"}, {"at": 58.14, "kind": "close", "id": "a"}, {"at": 62.915, "kind": "dennis"}, {"at": 67.585, "kind": "wide"}, {"at": 71.37, "kind": "close", "id": "b"}, {"at": 76.095, "kind": "dennis"}, {"at": 80.46, "kind": "two"}, {"at": 84.765, "kind": "dennis"}, {"at": 88.6, "kind": "close", "id": "aide"}, {"at": 93.68, "kind": "dennis"}, {"at": 96.405, "kind": "insert", "what": "sandwich"}, {"at": 98.155, "kind": "close", "id": "b"}, {"at": 103.91, "kind": "dennis"}, {"at": 116.91, "kind": "close", "id": "a"}, {"at": 122.46, "kind": "dennis"}, {"at": 128.51, "kind": "dennis"}, {"at": 135.595, "kind": "two"}, {"at": 140.635, "kind": "dennis"}, {"at": 144.855, "kind": "close", "id": "a"}, {"at": 150.365, "kind": "dennis"}, {"at": 154.49, "kind": "close", "id": "gen"}, {"at": 160.395, "kind": "close", "id": "aide"}, {"at": 164.17, "kind": "close", "id": "b"}, {"at": 168.915, "kind": "dennis"}, {"at": 172.78, "kind": "close", "id": "a"}, {"at": 176.28, "kind": "dennis"}, {"at": 180.015, "kind": "wide"}, {"at": 184.66, "kind": "close", "id": "aide"}, {"at": 188.91, "kind": "dennis"}, {"at": 191.935, "kind": "wide"}, {"at": 197.355, "kind": "close", "id": "b"}, {"at": 203.675, "kind": "dennis"}, {"at": 208.495, "kind": "ots", "id": "a"}, {"at": 215.185, "kind": "dennis"}, {"at": 221.515, "kind": "close", "id": "mod"}, {"at": 225.165, "kind": "insert", "what": "phone"}, {"at": 226.715, "kind": "close", "id": "gen"}, {"at": 229.12, "kind": "close", "id": "aide"}, {"at": 232.085, "kind": "close", "id": "b"}, {"at": 238.525, "kind": "dennis"}, {"at": 242.935, "kind": "close", "id": "a"}, {"at": 247.135, "kind": "dennis"}, {"at": 252.32, "kind": "wide"}, {"at": 255.08, "kind": "wide"}, {"at": 258.015, "kind": "close", "id": "mod"}, {"at": 262.995, "kind": "close", "id": "a"}, {"at": 267.67, "kind": "dennis"}, {"at": 270.46, "kind": "close", "id": "b"}, {"at": 273.235, "kind": "dennis"}, {"at": 277.025, "kind": "close", "id": "aide"}, {"at": 279.77, "kind": "two"}, {"at": 285.99, "kind": "close", "id": "b"}, {"at": 287.97, "kind": "dennis"}, {"at": 289.68, "kind": "close", "id": "mod"}, {"at": 291.98, "kind": "dennis"}, {"at": 294.95, "kind": "wide"}, {"at": 301.54, "kind": "end"}];
const SECONDS=308.5;
const T={"titlend": 6.6, "tension": 154.64, "generals": 179.665, "brink": 252.47, "signed": 279.92, "endcard": 301.54};
const TENSION=T.tension, GENERALS=T.generals, BRINK=T.brink, SIGNED=T.signed, ENDCARD=T.endcard;

// ---- set dressing ---------------------------------------------------------
function flag(k,x,y,w,h,kind){
  k.rect(x-4,y-14,6,h+30,'#c9b27a');
  k.circle(x-1,y-18,6,GOLD);
  const sway=Math.sin(k.t*1.3+x)*3;
  if(kind==='a'){
    k.poly([[x+2,y],[x+w,y+sway],[x+w,y+h+sway],[x+2,y+h]],'#1d3f8f');
    k.circle(x+w/2,y+h/2+sway/2,h*.22,GOLD);
    for(let i=0;i<8;i++){const a=i*TAU/8+k.t*.1;k.line([[x+w/2+Math.cos(a)*h*.27,y+h/2+sway/2+Math.sin(a)*h*.27],[x+w/2+Math.cos(a)*h*.36,y+h/2+sway/2+Math.sin(a)*h*.36]],GOLD,3)}
  } else {
    k.poly([[x+2,y],[x+w,y+sway],[x+w,y+h+sway],[x+2,y+h]],'#9e1b2a');
    k.poly([[x+2,y+h*.4],[x+w,y+h*.4+sway],[x+w,y+h*.6+sway],[x+2,y+h*.6]],CREAM);
    k.star(x+w/2,y+h/2+sway/2,h*.12,GOLD);
  }
}
function hall(k,{tint=0}={}){
  place(k,'set.marble-column-hall',640,720,{});
  k.rect(400,80,480,310,'#0d2347',{alpha:.92});
  k.rect(400,80,480,6,GOLD);k.rect(400,384,480,6,GOLD);
  k.text('GENEVA PEACE SUMMIT',640,150,{size:38,font:'Anton',weight:400,fill:CREAM,quiet:true});
  k.text('VALDORIA  ·  OSTMARK',640,196,{size:22,weight:700,fill:GOLD,quiet:true});
  k.circle(640,292,56,null,{stroke:GOLD,width:4});
  k.text('PEACE',640,294,{size:26,font:'Anton',weight:400,fill:CREAM,quiet:true});
  flag(k,318,100,80,200,'a');
  flag(k,884,100,80,200,'b');
  k.rect(0,560,1280,160,'#5b4636');
  k.rect(0,556,1280,6,'#3a2a20');
  if(tint>0)k.rect(0,0,1280,720,'#a01020',{alpha:.14*tint});
}
function nameplate(k,x,y,name,sub,col){
  k.poly([[x-112,y+36],[x+112,y+36],[x+102,y],[x-102,y]],'#efe7d2',{stroke:'#8a7a55',width:2});
  k.rect(x-106,y+4,212,5,col);
  k.text(name,x,y+19,{size:15,weight:800,fill:'#1a1a1a',quiet:true});
  k.text(sub,x,y+31,{size:10,weight:600,fill:'#555',quiet:true});
}
function table(k,{y=478}={}){
  k.poly([[20,y],[1260,y],[1320,y+130],[-40,y+130]],'#3b2618');
  k.poly([[20,y],[1260,y],[1266,y+12],[14,y+12]],'#7a5638');
  k.rect(-40,y+130,1360,200,'#2a1a10');
  k.rect(-40,y+128,1360,4,'#1a0f08');
  nameplate(k,300,y+40,'PRESIDENT MOREAU','VALDORIA','#1d3f8f');
  nameplate(k,640,y+40,'DENNIS','LIVE TRANSLATOR','#444');
  nameplate(k,980,y+40,'PREMIER SOKOLOV','OSTMARK','#9e1b2a');
}
const mic=(k,x,y,s=1.3)=>place(k,'prop.studio-mic',x,y,{scale:s});
const mug=(k,x,y,s=0.55)=>place(k,'prop.cream-mug',x,y,{scale:s});
function redPhone(k,x,y,{ring=false,s=0.7}={}){
  const j=ring?Math.sin(k.t*60)*3:0;
  k.layer({x:x+j,y},()=>{place(k,'prop.retro-phone',0,0,{scale:s})});
  if(ring){for(let i=0;i<3;i++){const p=((k.t*1.5)+i/3)%1;k.circle(x,y-70,20+p*50,null,{stroke:'#ff3b3b',width:3,alpha:1-p})}}
}
function sandwich(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,8,150,26,'#000',{alpha:.25});
    k.ellipse(0,0,150,30,'#f4f1ea',{stroke:'#9aa',width:3});
    // stacked club: bread, lettuce, turkey, bacon, bread
    k.poly([[-90,-10],[90,-10],[80,-34],[-80,-34]],'#e2b46a',{stroke:'#8a5a2a',width:3});
    k.poly([[-96,-34],[96,-34],[92,-46],[-92,-46]],'#5fae4a',{stroke:'#2f6b25',width:2});
    k.rect(-88,-62,176,16,'#f0c9a0',{stroke:'#a8764a',width:2});
    k.poly([[-90,-62],[90,-62],[86,-74],[-86,-74]],'#b5432f',{stroke:'#6e2218',width:2});
    k.rect(-88,-88,176,14,'#f0c9a0',{stroke:'#a8764a',width:2});
    k.poly([[-92,-88],[92,-88],[70,-118],[-70,-118]],'#e8bf78',{stroke:'#8a5a2a',width:3});
    k.line([[0,-118],[0,-176]],'#c8a15a',4);
    k.circle(0,-180,6,'#c8a15a');
    k.layer({x:44,y:-150,rot:-8},()=>{k.rect(-58,-20,116,40,'#fffbe6',{stroke:'#333',width:3});k.text('DENNIS',0,1,{size:24,weight:800,fill:'#1d3a8f',quiet:true});k.star(42,0,8,'#e8c36a')});
  });
}
function treaty(k,x,y,{signed=0}={}){
  k.layer({x,y},()=>{
    k.rect(-70,-6,140,90,'#fbf6e6',{stroke:'#9a8a60',width:2});
    k.text('TREATY OF PEACE',0,10,{size:11,weight:800,fill:'#333',quiet:true});
    for(let i=0;i<4;i++)k.rect(-56,22+i*9,112,2,'#b9ad8a');
    if(signed>0){k.text('Moreau',-30,66,{size:13,font:'Lora',italic:true,fill:'#1d3f8f',alpha:clamp(signed*2),quiet:true});k.text('Sokolov',32,66,{size:13,font:'Lora',italic:true,fill:'#9e1b2a',alpha:clamp(signed*2-1),quiet:true})}
    k.circle(52,78,10,RED);
  });
}

// ---- characters -------------------------------------------------------------
function cast(k){
  const speaking=(id)=>LINES.find(l=>l.who===id&&k.t>=l.from&&k.t<l.to);
  const tense=k.t>TENSION&&k.t<SIGNED;
  k.actor('mod',140,650,.76,{emotion:tense?'nervous':'neutral'});
  k.actor('aide',1145,650,.76,{emotion:tense?'nervous':'warm'});
  if(k.t>GENERALS&&k.t<SIGNED+2){
    k.actor('gen',1060,590,.66,{emotion:'impatient'});
    k.actor('gen2',222,590,.66,{emotion:'suspicious',flip:true});
  }
  k.actor('a',300,660,.98,{emotion:'warm',gaze:speaking('a')?'partner':'camera'});
  k.actor('b',980,660,.98,{emotion:'warm',gaze:speaking('b')?'partner':'camera',flip:true});
  k.actor('t',640,668,.98,{emotion:speaking('t')?'impatient':'deadpan'});
}
function props(k){
  table(k);
  mic(k,380,478);mic(k,725,478);mic(k,1060,478);
  mug(k,565,476);
  treaty(k,830,476,{signed:k.t>SIGNED?clamp((k.t-SIGNED)/2):0});
  if(k.t>GENERALS&&k.t<SIGNED){redPhone(k,110,530,{ring:k.t>BRINK});redPhone(k,1180,530,{ring:k.t>BRINK})}
}

// ---- broadcast graphics ----------------------------------------------------
const CHYRON=[{"at": 0, "text": "HISTORIC PEACE TALKS BEGIN IN GENEVA", "level": 0}, {"at": 48.835, "text": "LEADERS EXCHANGE WARM GREETINGS AS TREATY TALKS OPEN", "level": 0}, {"at": 96.555, "text": "DELEGATES PUZZLED BY TRANSLATOR'S TONE", "level": 1}, {"at": 154.64, "text": "TENSIONS RISE AT SUMMIT TABLE", "level": 1}, {"at": 180.165, "text": "DELEGATIONS ON THEIR FEET · GENERALS REACH FOR RED PHONES", "level": 2}, {"at": 192.085, "text": "BREAKING: TALKS STALL · BOTH NATIONS MOVE TO HIGH ALERT", "level": 2}, {"at": 252.47, "text": "DEFCON 2 OVER TURKEY SANDWICH", "level": 3}, {"at": 277.175, "text": "TRANSLATOR ACCUSED OF FABRICATING EVERY WORD", "level": 2}, {"at": 279.92, "text": "PEACE TREATY SIGNED · TRANSLATOR ASKS FOR EARLY LUNCH", "level": 0}];
function liveBug(k){
  const blink=Math.floor(k.t*1.2)%2===0;
  k.rr(1086,24,156,40,6,'#000000b0');
  k.circle(1110,44,8,blink?'#ff2a2a':'#7a1010');
  k.text('LIVE',1134,45,{size:22,weight:800,align:'left',fill:'#fff',quiet:true});
  k.text('RIZZTV',1192,45,{size:18,weight:800,align:'left',fill:GOLD,quiet:true});
  const s=Math.floor(k.t),mm=String(Math.floor(s/60)+41).padStart(2,'0'),ss=String(s%60).padStart(2,'0');
  k.text('20:'+mm+':'+ss+' GMT',1164,80,{size:15,weight:600,fill:'#fff',alpha:.85,quiet:true});
}
function ticker(k){
  let cur=CHYRON[0];for(const c of CHYRON)if(k.t>=c.at)cur=c;
  const alert=cur.level>=2;
  k.rect(0,676,1280,44,alert?'#7a0a12':'#0a1a3a');
  k.rect(0,674,1280,3,alert?'#ff4040':GOLD);
  k.rect(0,676,190,44,alert?'#ff2a2a':RED);
  k.text(alert?'BREAKING':'WORLD DESK',95,699,{size:22,font:'Anton',weight:400,fill:'#fff',quiet:true});
  const txt=CHYRON.filter(c=>k.t>=c.at).map(c=>c.text).join('   +++   ')+'   +++   ';
  const w=Math.max(1,k.measure(txt,{size:22,weight:700}));
  const off=(k.t*120)%w;
  k.layer({clip:[196,676,1084,44]},()=>{for(let x=200-off;x<1280+w;x+=w)k.text(txt,x,699,{size:22,weight:700,align:'left',fill:'#fff',quiet:true})});
}
const LOWER=[{"name": "PRESIDENT MOREAU", "role": "Republic of Valdoria · Live", "from": 26.895, "to": 31.595, "color": "#2d5bd1"}, {"name": "PREMIER SOKOLOV", "role": "Ostmark · Live", "from": 39.565, "to": 44.265, "color": "#b3262e"}, {"name": "DENNIS", "role": "Official Live Translator · Awake since Tuesday", "from": 34.065, "to": 38.765, "color": "#777"}, {"name": "GENEVA PEACE SUMMIT", "role": "Live · RizzTV World Desk", "from": 6.8999999999999995, "to": 11.6}];
function lowerThirds(k){
  for(const l of LOWER){
    if(k.t<l.from||k.t>l.to)continue;
    const u=Math.min(1,(k.t-l.from)/.4,(l.to-k.t)/.3);
    k.layer({x:-(1-ease.expoOut(clamp(u)))*700,y:0,alpha:clamp(u*1.5)},()=>{
      k.rect(60,404,8,64,l.color||RED);
      const w=Math.max(k.measure(l.name,{size:30,weight:800}),k.measure(l.role,{size:19,weight:500}))+40;
      k.rect(68,404,w,40,'#0a1a3aee');k.rect(68,444,w,24,'#f2efe6ee');
      k.text(l.name,84,425,{size:30,weight:800,align:'left',fill:'#fff',quiet:true});
      k.text(l.role,84,457,{size:19,weight:600,align:'left',fill:'#0a1a3a',quiet:true});
    });
  }
}
function defcon(k){
  if(k.t<BRINK||k.t>SIGNED)return;
  const p=Math.floor(k.t*2)%2===0;
  k.layer({alpha:p?1:.7},()=>{k.rr(480,92,320,52,6,'#b00010');k.text('DEFCON 2',640,119,{size:36,font:'Anton',weight:400,fill:'#fff',quiet:true})});
}
const FLASHES=[26.79, 39.47, 58.49, 192.28, 280.12];
function flash(k){
  for(const f of FLASHES){const u=k.t-f;if(u>=0&&u<.18)k.rect(0,0,1280,720,'#fff',{alpha:.75*(1-u/.18)})}
}

// ---- shots -------------------------------------------------------------------
function wide(k,{zoom=1.02,tint=0}={}){
  const z=zoom+0.015*Math.sin(k.t*.25);
  k.cam({x:640,y:360,zoom:z},()=>{hall(k,{tint});cast(k);props(k)});
}
function closeOn(k,id,{zoom=1.9,tint=0}={}){
  const X={a:300,b:980,t:640,mod:140,aide:1145,gen:1060}[id];
  const z=zoom+0.025*Math.sin(k.t*.7);
  k.cam({x:X,y:330,zoom:z},()=>{hall(k,{tint});cast(k);table(k);if(id==='t')mug(k,565,476)});
}
function twoShot(k,{tint=0}={}){
  k.cam({x:640,y:350,zoom:1.32},()=>{hall(k,{tint});cast(k);props(k)});
}
function dennisClose(k,{tint=0}={}){
  const z=2.25+0.02*Math.sin(k.t*.9);
  k.cam({x:640,y:300,zoom:z},()=>{hall(k,{tint});cast(k);table(k);mug(k,565,476)});
  k.vignette(.55);
}
function overShoulder(k,from,{tint=0}={}){
  const left=from==='a';
  k.cam({x:left?760:520,y:340,zoom:1.5},()=>{hall(k,{tint});cast(k);props(k)});
}
function insert(k,what){
  if(what==='sandwich'){
    k.bg('#0a0f1c');
    k.cam({zoom:1.25,x:640,y:380},()=>{k.rect(0,440,1280,300,'#cfd6df');k.rect(0,440,1280,8,'#9aa5b1');sandwich(k,640,470,1.7);k.rect(180,80,920,340,'#e8f4ff',{alpha:.18})});
    k.text('EARLIER · THE BREAKROOM FRIDGE',640,90,{size:30,font:'Anton',weight:400,fill:'#fff',quiet:true});
  } else if(what==='phone'){
    k.bg('#1a0c10');
    k.cam({zoom:1.15,x:640,y:380},()=>{k.rect(0,0,1280,720,'#1a0c10');k.rect(0,500,1280,250,'#2a1a10');redPhone(k,640,520,{ring:true,s:2.2})});k.text('THE RED PHONE',640,120,{size:34,font:'Anton',weight:400,fill:'#ff5050',quiet:true});
    k.vignette(.8);
  } else if(what==='treaty'){
    k.bg('#2a1a10');
    k.cam({zoom:2.0,x:640,y:400},()=>{k.rect(0,0,1280,720,'#2a1a10');treaty(k,640,340,{signed:1})});
  }
}
function titleCard(k){
  k.bg('#05080f');
  hall(k);
  k.rect(0,0,1280,720,'#02040a',{alpha:.66});
  const u=k.p(0.3,1.4,'expoOut');
  k.layer({alpha:u,y:(1-u)*30},()=>{
    k.text("THE WORLD'S",640,236,{size:70,font:'Anton',weight:400,fill:CREAM,quiet:true});
    k.text('WORST TRANSLATOR',640,372,{size:118,font:'Anton',weight:400,fill:'#fff',stroke:RED,width:3,quiet:true});
    k.rect(440,430,400,4,GOLD);
    k.text('A RIZZTV ORIGINAL',640,468,{size:26,weight:700,fill:GOLD,quiet:true});
  });
}
function endCard(k){
  k.bg('#05080f');
  const u=k.p(ENDCARD,ENDCARD+1,'expoOut');
  k.layer({alpha:u},()=>{
    k.text("THE WORLD'S WORST TRANSLATOR",640,230,{size:72,font:'Anton',weight:400,fill:'#fff',quiet:true});
    k.rect(440,270,400,4,GOLD);
  });
  k.credits(['President Moreau of Valdoria','Premier Sokolov of Ostmark','Dennis · Live Translator','The Moderator · The Summit Aide','General Harlan','A RizzTV Original'],ENDCARD+.6,SECONDS-.4,{size:28});
}
function shotAt(k){
  let s=SHOTS[0];for(const sh of SHOTS)if(k.t>=sh.at)s=sh;
  const tint=k.t>BRINK&&k.t<SIGNED?1:k.t>TENSION&&k.t<SIGNED?.5:0;
  switch(s.kind){
    case 'title': return titleCard(k);
    case 'wide': return wide(k,{zoom:s.zoom??1.02,tint});
    case 'two': return twoShot(k,{tint});
    case 'close': return closeOn(k,s.id,{zoom:s.zoom??1.9,tint});
    case 'dennis': return dennisClose(k,{tint});
    case 'ots': return overShoulder(k,s.id,{tint});
    case 'insert': return insert(k,s.what);
    case 'end': return endCard(k);
  }
}
const CUTS=[15.75, 21.985, 26.445, 33.615, 39.115, 44.475, 48.685, 54.37, 58.14, 62.915, 67.585, 71.37, 76.095, 80.46, 84.765, 88.6, 93.68, 96.405, 98.155, 103.91, 116.91, 122.46, 128.51, 135.595, 140.635, 144.855, 150.365, 154.49, 160.395, 164.17, 168.915, 172.78, 176.28, 180.015, 184.66, 188.91, 191.935, 197.355, 203.675, 208.495, 215.185, 221.515, 225.165, 226.715, 229.12, 232.085, 238.525, 242.935, 247.135, 252.32, 255.08, 258.015, 262.995, 267.67, 270.46, 273.235, 277.025, 279.77, 285.99, 287.97, 289.68, 291.98, 294.95];

export default ((film) => ({cast:{},ads:[],...film}))({
  id:'worlds-worst-translator',title:"THE WORLD'S WORST TRANSLATOR",tagline:'Two leaders offer peace. Their translator offers insults about their mothers.',seconds:SECONDS,
  cast:{
    a:{name:'President Moreau',emotion:'warm',rig:rig('1368_tall_formal')},
    b:{name:'Premier Sokolov',emotion:'warm',rig:rig('0676_average_formal')},
    t:{name:'Dennis (Translator)',emotion:'deadpan',rig:rig('1590_slim_grunge')},
    mod:{name:'Moderator',emotion:'neutral',rig:rig('1993_petite_formal')},
    aide:{name:'Summit Aide',emotion:'warm',rig:rig('041_stocky_formal')},
    gen:{name:'General Harlan',emotion:'impatient',rig:rig('1188_average_military_surplus')},
    gen2:{name:'General Ostmark',emotion:'suspicious',rig:rig('0664_broad_military_surplus')},
    news:{name:'RizzTV World Desk'},
  },
  lines:LINES,
  draw(k){
    k.captionStyle={fill:'#fff',accent:GOLD,bg:'#000000d0',y:600,size:29};
    k.bg('#000');shotAt(k);
    const title=k.t<T.titlend, end=k.t>=ENDCARD;
    if(!title&&!end){k.grade('tealOrange',.3);k.vignette(.3);liveBug(k);lowerThirds(k);defcon(k);ticker(k);}
    flash(k);
    for(const at of CUTS){const u=Math.abs(k.t-at);if(u<.12)k.rect(0,0,1280,720,'#000',{alpha:.6*(1-u/.12)})}
    k.letterbox(2.2);
    k.fade(0,.6);k.fade(SECONDS-1.2,SECONDS,{out:true});
  },
  sound(s){
    const L=(i)=>LINES[i].from;
    s.bed('amb_banquet_hall',T.titlend,ENDCARD,.14);
    s.q('station_news_stinger',.2,{gain:.55});
    for(const i of [0,3,5,7,9,12,14,29,31,56,57])for(let j=0;j<4;j++)s.q('camera_click',L(i)+.15+j*.17+(j%2)*.05,{gain:.28,pan:(j%2?-.4:.4)});
    for(const i of [4,6,8,10,13,15,19,21,24,26,30,32,38,40,45,47])s.q('camera_click',L(i)+.1,{gain:.18,pan:.2});
    s.q('paper_rustle',L(2),{gain:.3});
    s.q('paper_rustle',L(56)+.3,{gain:.35});
    for(const i of [19,26,35,45])s.q('riser_short',L(i)+.2,{gain:.12,rate:1.8});
    s.q('impact_thud',T.tension,{gain:.35});
    s.q('phone_ring_classic',L(33)+.4,{gain:.4,pan:.6,to:L(33)+3.2});
    s.q('phone_ring_classic',L(33)+.6,{gain:.35,pan:-.6,to:L(33)+3.0});
    s.q('station_news_stinger',L(36),{gain:.45});
    s.q('phone_ring_classic',L(42)-.1,{gain:.6,to:L(42)+4.5});
    s.q('riser_long',L(44),{gain:.3});
    s.q('phone_ring_classic',L(48),{gain:.55,pan:.5,to:L(48)+3.5});
    s.q('impact_boom',L(49),{gain:.5});
    s.q('reverse_swell',L(50),{gain:.3});
    s.q('sub_drop',L(55),{gain:.4});
    s.q('crowd_applause_small',L(57)+.6,{gain:.4});
    s.q('paper_rustle',L(58),{gain:.25});
    s.q('station_signoff',Math.min(ENDCARD+.3,SECONDS-4.6),{gain:.35});
  }
});
