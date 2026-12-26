// CSI: FOOD COURT. A gritty, blue-tinted procedural about one tray of orange chicken, down near the Sbarro.
import {clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {shades,EYE,tray,marker,tape,dispenser,hud,fingerprint,dna,ballistics,swingLamp,chyron,csiLook,flash} from './csi-food-court-art.mjs';

const person=id=>{const a=asset(id);return {name:a.name,rig:a.rig}};
const LINES=[{"from": 2.4, "to": 4.804, "who": "narrator", "speaker": "Narrator", "text": "Previously, on CSI Food Court."}, {"from": 4.974, "to": 15.027, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Twelve oh six, Tuesday. Westfield Galleria food court. One tray of orange chicken. Down. Near the Sbarro."}, {"from": 15.197, "to": 17.0, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Matthew. It's a tray."}, {"from": 17.17, "to": 20.208, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "It's a crime scene, Kyle. Put your sunglasses on."}, {"from": 20.378, "to": 21.301, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "We're indoors."}, {"from": 21.471, "to": 23.246, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Justice doesn't care about lighting."}, {"from": 24.316, "to": 26.08, "who": "narrator", "speaker": "Narrator", "text": "CSI. Food court."}, {"from": 28.45, "to": 36.406, "who": "witness", "speaker": "Sbarro Witness", "text": "It happened so fast. One second the tray was standing. The next second, orange. Everywhere. Orange."}, {"from": 36.576, "to": 38.164, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Ma'am, did you see who did it?"}, {"from": 38.334, "to": 44.233, "who": "witness", "speaker": "Sbarro Witness", "text": "I saw a hand. A reaching hand. And then I saw the chicken fall, and I haven't slept since."}, {"from": 44.403, "to": 48.921, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Nobody sleeps in this food court. Not until we know who tipped that tray."}, {"from": 49.091, "to": 54.738, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Tape it off. All of it. The tray, the sauce, the little fortune cookie nobody ordered."}, {"from": 54.908, "to": 55.784, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "That's a dumpling."}, {"from": 55.954, "to": 57.8, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Then tape off the dumpling."}, {"from": 57.97, "to": 68.114, "who": "lab", "speaker": "Lab Tech Dana", "text": "Detective. I've dusted the tray for prints. We have a partial thumb, a full palm, and what I can only describe as a very confident pinky."}, {"from": 68.284, "to": 68.997, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Run them."}, {"from": 69.167, "to": 77.051, "who": "lab", "speaker": "Lab Tech Dana", "text": "I ran them. Twice. The database says the pinky belongs to a man who once returned a library book in 2009."}, {"from": 77.221, "to": 78.184, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Is that relevant?"}, {"from": 78.354, "to": 80.683, "who": "lab", "speaker": "Lab Tech Dana", "text": "In this lab, everything is relevant."}, {"from": 80.853, "to": 81.902, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Then enhance it."}, {"from": 82.072, "to": 83.099, "who": "lab", "speaker": "Lab Tech Dana", "text": "Enhancing."}, {"from": 83.269, "to": 84.586, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Enhance the enhancement."}, {"from": 84.756, "to": 91.565, "who": "lab", "speaker": "Lab Tech Dana", "text": "Enhancing the enhancement. There. See that ridge? That's not a fingerprint. That's a sauce print."}, {"from": 91.735, "to": 92.864, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Sauce has prints?"}, {"from": 93.034, "to": 95.673, "who": "lab", "speaker": "Lab Tech Dana", "text": "Orange sauce has a memory, detective."}, {"from": 96.843, "to": 99.826, "who": "narrator", "speaker": "Narrator", "text": "Fourteen hundred hours. The forensic sauce lab."}, {"from": 102.196, "to": 111.618, "who": "lab", "speaker": "Lab Tech Dana", "text": "I've sequenced the sauce. DNA profile is ninety nine point nine percent orange chicken, and point one percent... human despair."}, {"from": 111.788, "to": 113.146, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Despair has DNA?"}, {"from": 113.316, "to": 118.673, "who": "lab", "speaker": "Lab Tech Dana", "text": "This despair does. Whoever knocked this tray over was under enormous emotional pressure."}, {"from": 118.843, "to": 120.142, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Or they were hungry."}, {"from": 120.312, "to": 122.715, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Hunger is just despair with a receipt."}, {"from": 122.885, "to": 125.525, "who": "lab", "speaker": "Lab Tech Dana", "text": "I've also run tray trajectory ballistics."}, {"from": 125.695, "to": 126.356, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Show me."}, {"from": 126.526, "to": 137.153, "who": "lab", "speaker": "Lab Tech Dana", "text": "The tray left the table at eleven degrees, rotated forty degrees clockwise, and landed sauce side down. That is not a bump. That is a reach."}, {"from": 137.323, "to": 138.298, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "A reach for what?"}, {"from": 138.468, "to": 141.609, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "That's the question this whole mall is asking, Kyle."}, {"from": 141.779, "to": 147.164, "who": "witness", "speaker": "Sbarro Witness", "text": "There was a young man. Nervous. He kept looking at the napkin dispenser like it owed him money."}, {"from": 147.334, "to": 148.642, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "The napkin dispenser."}, {"from": 148.812, "to": 152.924, "who": "witness", "speaker": "Sbarro Witness", "text": "He asked for a napkin. They gave him one. He looked at it like it wasn't enough."}, {"from": 153.094, "to": 155.384, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "So we have a suspect who wanted more napkins."}, {"from": 155.554, "to": 159.274, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "We have a suspect who wanted more than anyone should ever want."}, {"from": 160.444, "to": 167.306, "who": "narrator", "speaker": "Narrator", "text": "Sixteen thirty. Interview room two. One table. One suspect. One lamp, swinging."}, {"from": 169.876, "to": 174.715, "who": "suspect", "speaker": "The Suspect", "text": "I told you, I was just getting lunch! Orange chicken, fried rice, and a soda!"}, {"from": 174.885, "to": 179.188, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "And yet the tray is on the floor, and the Sbarro will never be the same."}, {"from": 179.358, "to": 181.381, "who": "suspect", "speaker": "The Suspect", "text": "I didn't mean to! I swear!"}, {"from": 181.551, "to": 183.899, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Then tell us what happened. From the beginning."}, {"from": 184.069, "to": 191.008, "who": "suspect", "speaker": "The Suspect", "text": "I got my food. I sat down. I opened the box, and there was sauce, so much sauce, and I looked for a napkin."}, {"from": 191.178, "to": 191.73, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "And?"}, {"from": 191.9, "to": 198.726, "who": "suspect", "speaker": "The Suspect", "text": "And they gave me one. One napkin, detective. Have you ever tried to eat orange chicken with one napkin?"}, {"from": 198.896, "to": 200.835, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "I have, actually. It was fine."}, {"from": 201.005, "to": 202.241, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Not now, Kyle."}, {"from": 202.411, "to": 209.175, "who": "suspect", "speaker": "The Suspect", "text": "It wasn't fine! It was a disaster waiting to happen! So I reached across the table. For the dispenser."}, {"from": 209.345, "to": 210.129, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "You reached."}, {"from": 210.299, "to": 217.853, "who": "suspect", "speaker": "The Suspect", "text": "I reached! And my sleeve caught the tray, and the tray went over, and the chicken, oh god, the chicken!"}, {"from": 218.023, "to": 220.43, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Say it. Say what you were reaching for."}, {"from": 221.5, "to": 223.455, "who": "suspect", "speaker": "The Suspect", "text": "I was just trying to grab an extra napkin!"}, {"from": 223.625, "to": 224.727, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "An extra napkin."}, {"from": 224.897, "to": 230.13, "who": "suspect", "speaker": "The Suspect", "text": "An extra napkin! That's all! I'm sorry! I'm so sorry, orange chicken!"}, {"from": 230.3, "to": 236.292, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Book him. Tray tipping in the second degree. And get him a napkin. Two, if he's earned them."}, {"from": 237.662, "to": 243.993, "who": "narrator", "speaker": "Narrator", "text": "The tray was cleaned up by four. The sauce was not. In the food court, it never is."}, {"from": 244.163, "to": 250.8, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Somewhere out there, a napkin dispenser is still full. And somewhere, someone is still reaching."}, {"from": 250.97, "to": 252.135, "who": "kyle", "speaker": "Det. Kyle Vega", "text": "Can we get lunch now?"}, {"from": 252.305, "to": 255.234, "who": "matthew", "speaker": "Det. Matthew Cross", "text": "Yeah. But we're sitting far away from the Sbarro."}];
const T={"titleEnd": 27.27, "end": 258.9};
const at=i=>LINES[i].from;
const push=(k,a,b,z0,z1)=>mix(z0,z1,k.p(a,b,'linear'));

// Detective with indoor sunglasses. Sunglasses follow the idle bob.
function det(k,who,x,y,s,o={}){
  k.actor(who,x,y,s,o);
  const bob=Math.sin(k.t*2.1+(who==='k'?1.7:0))*1.6*s;
  shades(k,x+(o.flip?-4:4)*s,y-EYE[who]*s+bob,s,{glint:o.glint??0});
}
const bg=(k,id,o={})=>place(k,id,640,720,o);

// ---- shots ----
function coldOpen(k){
  const z=push(k,0,at(2),1.0,1.12);
  k.cam({zoom:z,y:380},()=>{
    bg(k,'set.startup-canteen');
    tray(k,640,640,.9,{rot:-8});
    marker(k,470,660,1,.9);marker(k,820,650,2,.9);marker(k,560,690,3,.8);
    det(k,'m',330,760,1.25,{emotion:'confident'});
    det(k,'k',960,760,1.25,{emotion:'neutral',flip:true});
  });
  tape(k,{y:668,rot:-3});
  chyron(k,'WESTFIELD GALLERIA FOOD COURT','TUESDAY  ·  12:06 PM',k.p(at(1),at(1)+1));
  csiLook(k,{flare:[1080,120,.5]});
  flash(k,1.2);flash(k,at(1)+.4);
}
function shadesMoment(k){
  // Kyle: "We're indoors." Matthew lowers his sunglasses... no, he keeps them on.
  const z=push(k,at(2),at(6),1.0,1.08);
  k.cam({zoom:z},()=>{
    bg(k,'set.startup-canteen',{scale:1.3});
    det(k,'m',420,1180,2.3,{emotion:'confident',glint:k.p(at(5),at(5)+.8,'linear')});
    det(k,'k',900,1120,2.1,{emotion:'confused',flip:true});
  });
  csiLook(k,{flare:[200,140,.6]});
}
function title(k){
  k.bg('#020814');
  k.cam({zoom:push(k,at(6)-.2,T.titleEnd,1.25,1.0)},()=>{
    tray(k,640,470,1.6,{rot:12});
    marker(k,380,560,1,1.4);marker(k,900,540,2,1.4);
  });
  const u=k.p(at(6)-.1,at(6)+.6,'expoOut');
  k.text('CSI',640,250,{size:190,weight:900,fill:'#d8f1ff',alpha:u,stroke:'#0b3d78',width:8});
  k.text('FOOD COURT',640,410,{size:96,weight:900,fill:'#7fd0ff',alpha:k.p(at(6)+.3,at(6)+.9,'expoOut'),stroke:'#041a33',width:6});
  k.rect(340,470,600*k.p(at(6)+.6,at(6)+1.4),4,'#e23b2f');
  csiLook(k,{flare:[mix(100,1180,k.p(at(6),T.titleEnd,'linear')),300,.8],bars:2.39});
}
function witnessScene(k){
  const wide=k.t<at(9);
  if(wide){
    k.cam({zoom:push(k,at(7)-2,at(9),1.02,1.1),x:600},()=>{
      bg(k,'set.startup-canteen');
      k.actor('w',640,770,1.3,{emotion:'sad',motion:'idle'});
      det(k,'k',300,780,1.3,{emotion:'neutral'});
      det(k,'m',1010,780,1.3,{emotion:'confident',flip:true});
      tray(k,470,700,.45,{rot:20});
    });
  }else{
    k.cam({zoom:push(k,at(9),at(11),1,1.08)},()=>{
      bg(k,'set.startup-canteen',{scale:1.5});
      k.actor('w',640,1300,2.6,{emotion:'sad'});
    });
    k.plate(()=>{},{});
  }
  chyron(k,'WITNESS  ·  SBARRO COUNTER','STATEMENT RECORDED 12:14 PM',k.t<at(8)?k.p(at(7),at(7)+1):0);
  csiLook(k,{flare:[150,100,.45]});
}
function tapeOff(k){
  k.cam({zoom:push(k,at(11),at(14),1.15,1.0),y:420,rot:-3},()=>{
    bg(k,'set.startup-canteen',{scale:1.2});
    tray(k,640,600,1.1,{rot:-15});
    k.ellipse(560,660,22,12,'#f1e2b8');k.ellipse(560,652,18,9,'#fff6dc'); // the "dumpling"
    marker(k,440,640,1);marker(k,860,630,2);marker(k,600,700,3,.8);
    det(k,'m',250,800,1.35,{emotion:'confident'});
    det(k,'k',1060,800,1.35,{emotion:'confused',flip:true});
  });
  tape(k,{y:560,rot:4,label:'CRIME SCENE  DO NOT CROSS'});tape(k,{y:690,rot:-6,label:'FOOD COURT  DO NOT CROSS'});
  if(k.t>at(12))k.text('EXHIBIT C: "DUMPLING"',600,690,{size:20,fill:'#fff',bg:'#000a',weight:800});
  csiLook(k,{flare:[1150,160,.5]});
  flash(k,at(11)+.3);flash(k,at(13)+.2);
}
function prints(k){
  k.cam({zoom:1.04},()=>{
    bg(k,'set.evaluation-test-room');
    k.actor('l',330,790,1.35,{emotion:'neutral'});
    det(k,'m',950,790,1.35,{emotion:'confident',flip:true});
    det(k,'k',1140,800,1.25,{emotion:'neutral',flip:true});
  });
  // monitor with fingerprint
  k.rr(560,150,520,330,12,'#03101f');k.rr(572,162,496,306,8,'#06203d');
  fingerprint(k,760,320,1.25,{reveal:k.p(at(14),at(14)+4)});
  hud(k,572,162,496,306,{label:'LATENT PRINT  //  TRAY EDGE'});
  chyron(k,'FORENSIC UNIT','PRINT ANALYSIS',k.p(at(14)-1.5,at(14)-.5));
  csiLook(k,{flare:[90,80,.4]});
}
function enhance(k){
  const step=k.t<at(20)?0:k.t<at(21)?1:k.t<at(22)?2:3;
  const z=[1,1.8,3.2,5.2][step];
  k.bg('#020a16');
  k.cam({zoom:z,x:640,y:360},()=>{
    fingerprint(k,640,380,2.2,{reveal:1,sauce:step>=3});
  });
  if(step<3&&step>0)k.plate(()=>{},{});
  hud(k,240,110,800,480,{label:['PRINT SCAN','ENHANCE','ENHANCE > ENHANCE','ENHANCE COMPLETE: SAUCE PRINT'][step],color:step>=3?'#ffb02e':'#5fd3ff'});
  k.text(['','ENHANCE','ENHANCE','SAUCE PRINT MATCH'][step],640,640,{size:54,weight:900,fill:'#bfeaff',alpha:.9});
  k.scanlines(.12);
  csiLook(k,{vig:.8,flare:null});
}
function sauceLab(k){
  k.cam({zoom:push(k,at(25),at(31),1.0,1.1)},()=>{
    bg(k,'set.monitoring-booth',{scale:1.15});
    k.actor('l',640,800,1.4,{emotion:'confident'});
    det(k,'m',260,800,1.3,{emotion:'neutral'});
    det(k,'k',1040,800,1.3,{emotion:'confused',flip:true});
  });
  k.rr(380,90,520,170,10,'#020c1a',{alpha:.9});
  dna(k,400,110,480,130,{label:'SAUCE DNA  //  99.9% ORANGE CHICKEN'});
  chyron(k,'FORENSIC SAUCE LAB','14:00',k.t<at(26)+2?k.p(at(25)+1,at(25)+2):0);
  csiLook(k,{flare:[1180,90,.5]});
}
function ballisticsShot(k){
  k.cam({zoom:1.02},()=>{
    bg(k,'set.blueprint-floor-plan',{scale:1.1});
    det(k,'m',180,820,1.3,{emotion:'confident'});
    det(k,'k',1110,820,1.3,{emotion:'neutral',flip:true});
  });
  ballistics(k,330,120,640,420,{u:k.p(at(33),at(33)+6)});
  csiLook(k,{flare:[640,60,.4]});
}
function napkinLead(k){
  const insert=k.t>=at(37)&&k.t<at(38);
  if(insert){
    k.bg('#06101c');
    k.cam({zoom:push(k,at(37),at(38),1.3,1.6)},()=>{dispenser(k,640,520,3.2)});
    hud(k,380,120,520,460,{label:'PERSON OF INTEREST: NAPKIN DISPENSER'});
  }else{
    k.cam({zoom:push(k,at(36),at(41),1.0,1.1)},()=>{
      bg(k,'set.startup-canteen',{scale:1.25});
      k.actor('w',520,1180,2.2,{emotion:k.t>at(38)?'nervous':'sad'});
      det(k,'m',1000,1180,2.2,{emotion:'confident',flip:true});
      dispenser(k,760,640,.9);
    });
  }
  csiLook(k,{flare:[120,120,.5]});
}
function interrogationSetup(k){
  k.bg('#02040a');
  const [lx,ly]=swingLamp(k,640,-10,{len:150,amp:16});
  k.cam({zoom:push(k,at(41),at(42),1.2,1.0)},()=>{
    k.rect(240,470,800,26,'#3a3f4a');k.rect(260,496,30,230,'#23262e');k.rect(990,496,30,230,'#23262e');
    k.actor('s',640,720,1.35,{emotion:'nervous'});
    det(k,'m',380,760,1.3,{emotion:'confident'});
    det(k,'k',920,760,1.3,{emotion:'neutral',flip:true});
  });
  k.spot([[lx,ly+140,760]],{dark:.55,color:'#01030a'});
  chyron(k,'INTERVIEW ROOM TWO','16:30',k.p(at(41)+.5,at(41)+1.5));
  csiLook(k,{vig:.85,flare:null,bars:2.39});
}
function interrogation(k){
  const t=k.t;
  const confess=t>=at(55);
  // rotate coverage: suspect close, detectives two-shot, overhead-ish wide
  const phase=Math.floor((t-at(42))/9)%3;
  const [lx,ly]=swingLamp(k,660,-10,{len:130,amp:confess?20:13,speed:confess?2.1:1.5});
  if(t>=at(54)&&t<at(55)){
    k.bg('#02040a');
    k.cam({zoom:push(k,at(54),at(55),1,1.12)},()=>{
      det(k,'m',640,1700,3.6,{emotion:'confident',glint:k.p(at(54),at(55),'linear')});
    });
  }else if(confess&&t<at(58)){
    k.bg('#02040a');
    k.cam({zoom:push(k,at(55),at(58),1.05,1.25),shake:t<at(55)+.4?6:0},()=>{
      k.actor('s',640,1560,3.4,{emotion:'sad'});
      // tears
      for(let i=0;i<2;i++){const yy=352+((k.t*70+i*45)%150);k.ellipse(640+(i?46:-46),yy,7,15,'#bfe6ff',{alpha:.95});k.ellipse(640+(i?46:-46),352,9,6,'#bfe6ff',{alpha:.9})}
    });
  }else if(phase===0||t>=at(58)){
    k.bg('#02040a');
    k.cam({zoom:1.05},()=>{
      k.rect(140,520,1000,26,'#3a3f4a');
      k.actor('s',660,740,1.45,{emotion:confess?'sad':'nervous'});
      det(k,'m',330,790,1.35,{emotion:'confident'});
      det(k,'k',980,790,1.35,{emotion:'neutral',flip:true});
      tray(k,640,516,.26,{rot:8});
    });
  }else if(phase===1){
    k.bg('#02040a');
    k.cam({zoom:push(k,0,1,1,1),x:640},()=>{
      k.actor('s',600,1380,3.0,{emotion:'nervous'});
    });
  }else{
    k.bg('#02040a');
    det(k,'m',420,1400,3.0,{emotion:'confident'});
    det(k,'k',900,1400,3.0,{emotion:t>at(49)&&t<at(50)?'happy':'neutral',flip:true});
  }
  k.spot([[lx,ly+160,760]],{dark:.5,color:'#01030a'});
  csiLook(k,{vig:.85,flare:null,bars:2.39});
}
function epilogue(k){
  k.cam({zoom:push(k,at(59),T.end,1.0,1.15),y:380},()=>{
    bg(k,'set.startup-canteen');
    tray(k,640,650,.7,{rot:4,spilled:false});
    det(k,'m',420,790,1.3,{emotion:'confident'});
    det(k,'k',860,790,1.3,{emotion:'happy',flip:true});
    dispenser(k,1060,640,1);
  });
  csiLook(k,{flare:[mix(200,1100,k.p(at(59),T.end,'linear')),110,.6]});
  k.fade(T.end-2.5,T.end,{out:true});
}

export default {
  id:'csi-food-court',title:'CSI: FOOD COURT',tagline:'One tray of orange chicken. Down. Near the Sbarro.',seconds:T.end,
  cast:{
    m:{...person('character.matthew-detective'),name:'Det. Matthew Cross'},
    k:{...person('character.kyle-detective'),name:'Det. Kyle Vega'},
    l:{...person('character.silver-scientist'),name:'Lab Tech Dana'},
    w:{...person('character.customer'),name:'Sbarro Witness'},
    s:{...person('character.shy-man'),name:'The Suspect'},
  },
  ads:[],
  lines:LINES.map(l=>({from:l.from,to:l.to,who:l.who==='narrator'?null:l.who,text:l.text})),
  draw(k){
    k.captionStyle={y:664,size:30,bg:'#020a16e6',fill:'#e8f6ff',accent:'#5fd3ff'};
    const t=k.t;
    if(t<at(2))coldOpen(k);
    else if(t<at(6)-.2)shadesMoment(k);
    else if(t<T.titleEnd)title(k);
    else if(t<at(11))witnessScene(k);
    else if(t<at(14))tapeOff(k);
    else if(t<at(19))prints(k);
    else if(t<at(25))enhance(k);
    else if(t<at(31))sauceLab(k);
    else if(t<at(36))ballisticsShot(k);
    else if(t<at(41))napkinLead(k);
    else if(t<at(42))interrogationSetup(k);
    else if(t<at(59))interrogation(k);
    else epilogue(k);
  },
  sound(s){}
};
