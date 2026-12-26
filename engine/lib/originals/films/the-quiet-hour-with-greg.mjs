// THE QUIET HOUR WITH GREG: a soothing late-night ASMR woodworking show,
// filmed, inexplicably, in the middle of a roaring teppanyaki restaurant.
import {rig,clamp,mix,rnd,ease,TAU} from '../cine.mjs';
import * as A from './the-quiet-hour-with-greg-art.mjs';

const cast={
  g:{name:'Greg',rig:rig('179_stocky_knitwear')},
  c1:{name:'Hibachi Chef',rig:rig('0702_broad_culinary')},
  c2:{name:'Hibachi Chef',rig:rig('1236_slim_culinary')},
  d1:{name:'Diner',rig:rig('0362_broad_barista')},
  d2:{name:'Diner',rig:rig('0356_average_studio_artist')},
  d3:{name:'Diner',rig:rig('0402_broad_knitwear')}
};

// TIMELINES
const lines=[
 {
  "from": 2.0,
  "to": 6.19,
  "who": "greg",
  "text": "Hello, friends. Welcome to The Quiet Hour. I'm Greg."
 },
 {
  "from": 7.69,
  "to": 13.86,
  "who": "greg",
  "text": "Tonight, by candlelight, we're going to build a tiny birdhouse... out of cedar."
 },
 {
  "from": 15.36,
  "to": 18.02,
  "who": "chef",
  "text": "HIBACHI! WHO'S HUNGRY?"
 },
 {
  "from": 26.52,
  "to": 31.51,
  "who": "greg",
  "text": "Isn't that a lovely little thing? Just a small house... for a small bird."
 },
 {
  "from": 33.01,
  "to": 39.59,
  "who": "greg",
  "text": "Cedar has a grain like a quiet river. See how it runs? Long... and gentle."
 },
 {
  "from": 41.09,
  "to": 48.29,
  "who": "greg",
  "text": "Every board has a story. This one grew slowly, on a cool hillside, and it remembers the rain."
 },
 {
  "from": 49.79,
  "to": 53.47,
  "who": "chef2",
  "text": "SHRIMP! FLYING SHRIMP, TABLE FOUR!"
 },
 {
  "from": 54.17,
  "to": 60.2,
  "who": "greg",
  "text": "We'll start with the finest paper. Two hundred and twenty grit. Soft as moonlight."
 },
 {
  "from": 61.7,
  "to": 66.83,
  "who": "greg",
  "text": "Little circles. No hurry. The birdhouse is not late for anything."
 },
 {
  "from": 68.33,
  "to": 72.04,
  "who": "greg",
  "text": "Listen to that fine-grit paper... pure serenity."
 },
 {
  "from": 74.64,
  "to": 78.27,
  "who": "diner",
  "text": "YEAH! ONION VOLCANO! DO IT!"
 },
 {
  "from": 78.97,
  "to": 83.8,
  "who": "greg",
  "text": "Now, a little cedar oil. Just a drop, on a soft cloth."
 },
 {
  "from": 85.3,
  "to": 91.71,
  "who": "greg",
  "text": "Watch how the grain wakes up. The amber comes out... like a sunset that decided to stay."
 },
 {
  "from": 93.21,
  "to": 97.37,
  "who": "chef",
  "text": "EGG TRICK! EGG IN THE HAT! WHO WANTS THE EGG?"
 },
 {
  "from": 98.07,
  "to": 103.8,
  "who": "greg",
  "text": "Oil the wood the way you'd comfort a sleepy cat. Slowly. With respect."
 },
 {
  "from": 105.3,
  "to": 109.94,
  "who": "greg",
  "text": "Smell that? Cedar smells like a forest that has forgiven everyone."
 },
 {
  "from": 111.44,
  "to": 114.33,
  "who": "chef2",
  "text": "KNIVES UP! SPATULA SOLO!"
 },
 {
  "from": 115.03,
  "to": 120.86,
  "who": "greg",
  "text": "Here are the walls. Four little walls. Each one wants to be a home."
 },
 {
  "from": 122.36,
  "to": 129.46,
  "who": "greg",
  "text": "We join them with tiny brass pins. Not nails. Pins. Nails are so... loud."
 },
 {
  "from": 130.96,
  "to": 136.97,
  "who": "greg",
  "text": "Tap. Tap. Gently. Like knocking on a door where everyone is napping."
 },
 {
  "from": 138.47,
  "to": 142.74,
  "who": "chef",
  "text": "FIRE! FIRE IN THE VOLCANO! STAND BACK, EVERYBODY!"
 },
 {
  "from": 143.44,
  "to": 148.42,
  "who": "greg",
  "text": "And the roof. A roof is just a promise that the rain will be kept outside."
 },
 {
  "from": 149.92,
  "to": 155.15,
  "who": "greg",
  "text": "Two slopes, meeting at the top, like two old friends agreeing on something."
 },
 {
  "from": 156.65,
  "to": 160.45,
  "who": "diner",
  "text": "WOOOO! CATCH IT! CATCH THE SHRIMP!"
 },
 {
  "from": 161.15,
  "to": 166.68,
  "who": "greg",
  "text": "Sand the edges now. Round them. A bird should never meet a sharp corner."
 },
 {
  "from": 168.18,
  "to": 172.65,
  "who": "greg",
  "text": "Feel that? Smooth as a river stone. Smooth as a whisper."
 },
 {
  "from": 174.15,
  "to": 177.68,
  "who": "greg",
  "text": "Listen to that fine-grit paper... pure serenity."
 },
 {
  "from": 180.28,
  "to": 185.38,
  "who": "chef2",
  "text": "MORE RICE! WHO ORDERED THE FRIED RICE? COMING THROUGH!"
 },
 {
  "from": 186.08,
  "to": 190.64,
  "who": "greg",
  "text": "Now the little round door. A doorway is an invitation."
 },
 {
  "from": 192.14,
  "to": 196.63,
  "who": "greg",
  "text": "We drill it slowly. The drill is just a very determined pencil."
 },
 {
  "from": 198.13,
  "to": 203.66,
  "who": "greg",
  "text": "There. A perfect circle. The bird will know exactly where to come in."
 },
 {
  "from": 205.16,
  "to": 210.35,
  "who": "chef",
  "text": "TRAIN! CHOO CHOO! SHRIMP TRAIN, OPEN WIDE!"
 },
 {
  "from": 211.05,
  "to": 217.07,
  "who": "greg",
  "text": "Under the door, a tiny perch. A little porch, for a little song."
 },
 {
  "from": 218.57,
  "to": 223.89,
  "who": "greg",
  "text": "Every bird deserves a porch. Somewhere to sit, and think about seeds."
 },
 {
  "from": 225.39,
  "to": 228.23,
  "who": "diner",
  "text": "HAPPY BIRTHDAY! HAPPY BIRTHDAY TO YOU!"
 },
 {
  "from": 228.93,
  "to": 235.85,
  "who": "greg",
  "text": "A little beeswax on the perch. Bees worked very hard on this, so we use only a little."
 },
 {
  "from": 237.35,
  "to": 242.24,
  "who": "greg",
  "text": "Look at the candle. See how it flickers? That's the wood breathing."
 },
 {
  "from": 243.74,
  "to": 248.59,
  "who": "chef2",
  "text": "VOLCANO NUMBER TWO! BIGGER ONION! BIGGEST ONION!"
 },
 {
  "from": 249.29,
  "to": 253.87,
  "who": "greg",
  "text": "Some people paint their birdhouses. Bright red. Bright blue."
 },
 {
  "from": 255.37,
  "to": 259.73,
  "who": "greg",
  "text": "But cedar doesn't need paint. Cedar is already dressed for the evening."
 },
 {
  "from": 261.23,
  "to": 265.38,
  "who": "greg",
  "text": "We'll leave it natural. Honest. The way the tree intended."
 },
 {
  "from": 266.88,
  "to": 270.95,
  "who": "chef",
  "text": "SAKE! SAKE FOR THE WHOLE TABLE! KAMPAI!"
 },
 {
  "from": 271.65,
  "to": 275.82,
  "who": "greg",
  "text": "Now we wait for the oil to settle. Waiting is part of the craft."
 },
 {
  "from": 277.32,
  "to": 281.36,
  "who": "greg",
  "text": "While we wait... let's just listen. Listen to the quiet."
 },
 {
  "from": 282.86,
  "to": 284.36,
  "who": "greg",
  "text": "Isn't it peaceful?"
 },
 {
  "from": 287.36,
  "to": 290.53,
  "who": "chef",
  "text": "PEPPER! PEPPER GRINDER, COMING AT YOU!"
 },
 {
  "from": 291.23,
  "to": 295.85,
  "who": "greg",
  "text": "There. Dry to the touch. Cool, and calm, and ready."
 },
 {
  "from": 297.35,
  "to": 303.76,
  "who": "greg",
  "text": "One last pass with the fine paper. The finest we have. Four hundred grit."
 },
 {
  "from": 305.26,
  "to": 310.74,
  "who": "greg",
  "text": "It's so fine, it barely touches. Like a cloud... sanding a cloud."
 },
 {
  "from": 312.24,
  "to": 315.88,
  "who": "diner",
  "text": "OHHH! HE CAUGHT IT! IN HIS MOUTH!"
 },
 {
  "from": 316.58,
  "to": 320.06,
  "who": "greg",
  "text": "And here it is. Our tiny cedar birdhouse."
 },
 {
  "from": 321.56,
  "to": 327.69,
  "who": "greg",
  "text": "A little roof. A little door. A little porch. And a whole lot of patience."
 },
 {
  "from": 329.19,
  "to": 334.31,
  "who": "greg",
  "text": "Somewhere out there, a little bird is looking for a quiet place to rest."
 },
 {
  "from": 335.81,
  "to": 339.3,
  "who": "chef2",
  "text": "LAST CALL! LAST ONION VOLCANO OF THE NIGHT!"
 },
 {
  "from": 340.0,
  "to": 343.95,
  "who": "greg",
  "text": "I hope it finds this one. I hope it finds a little peace."
 },
 {
  "from": 345.45,
  "to": 348.4,
  "who": "greg",
  "text": "Thank you for spending this quiet hour with me."
 },
 {
  "from": 349.9,
  "to": 353.82,
  "who": "greg",
  "text": "Take care of your wood... and your birds... and each other."
 },
 {
  "from": 355.32,
  "to": 357.98,
  "who": "greg",
  "text": "Goodnight, friends. Sweet dreams."
 },
 {
  "from": 359.48,
  "to": 362.93,
  "who": "chef",
  "text": "THANK YOU! COME BACK SOON! HIBACHI!"
 }
];

const SECONDS=374.6;

// moments (seconds) filled after timing
const M={"clangs": [110.84, 15.559999999999999, 286.96000000000004, 181.28, 368.6], "tosses": [50.089999999999996, 93.71, 156.85, 205.56, 311.44], "fires": [[138.17, 144.47], [243.44, 249.74], [335.51, 341.81], [74.34, 80.64]], "cheers": [74.64, 156.65, 225.39, 312.24], "volcano": [53.17], "birthday": [225.39], "breaths": [66.73, 172.55], "serenity": [68.33, 174.15], "stages": [[0, 0.12], [115.03, 0.46], [143.44, 0.71], [186.08, 0.84], [211.05, 1.0]], "oil": 78.97, "title": [19.02, 26.02], "end": [364.6, 374.6], "taps": [131.16]};

const pulse=(t,at,len)=>t<at||t>at+len?0:Math.sin(Math.PI*(t-at)/len);

function room(k){A.restaurant(k)}

// background action: chefs behind the grill, diners at the sides
function background(k,{chefMood='work'}={}){
  const t=k.t;
  // diners seated at the grill sides, small and far
  const cheer=(at)=>pulse(t,at,1.6);
  const excited=Math.max(...M.cheers.map(cheer),0);
  k.actor('d1',120,520,.5,{motion:excited>.2?'celebrate':'idle',emotion:excited>.2?'excited':'happy',flip:true,from:M.cheers[0]});
  k.actor('d2',1170,520,.5,{motion:excited>.2?'celebrate':'idle',emotion:excited>.2?'surprised':'happy'});
  k.actor('d3',1060,525,.46,{motion:excited>.2?'big-wave':'idle',emotion:'happy',flip:true});
  // chefs
  const clang=M.clangs.some(at=>pulse(t,at,.5)>.1);
  const toss=M.tosses.some(at=>t>=at&&t<at+1.4);
  k.actor('c1',470,455,.66,{motion:clang?'celebrate':toss?'triumphant':'present',emotion:'confident',flip:true});
  k.actor('c2',880,455,.64,{motion:toss?'hands-up':clang?'triumphant':'present',emotion:'excited'});
  const fire=Math.max(...M.fires.map(([a,b])=>t<a?0:t>b?0:Math.min(1,(t-a)/.4,(b-t)/.8)),0);
  const volc=t<M.volcano[0]?0:clamp((t-M.volcano[0])/6);
  const lava=Math.max(...M.fires.map(([a,b])=>t<a+1?0:clamp((t-a-1)/2)*clamp((b+6-t)/3)),0);
  k.layer({x:660,y:470,scale:.92},()=>A.grill(k,{fire,volcano:Math.max(volc,.0),lava}));
  // spatula clangs
  for(const at of M.clangs){if(t>=at-.3&&t<at+.5)A.spatulas(k,690,250,(t-at+.3)/.8,1.1)}
  // flying shrimp arcs
  for(const [at,x0,x1,kind] of M.tosses.map((at,i)=>[at,i%2?860:470,i%2?1060:190,i%3])){
    if(t<at||t>at+1.4)continue;
    const u=(t-at)/1.4,x=mix(x0,x1,u),y=330-Math.sin(Math.PI*u)*200;
    if(kind===2)A.egg(k,x,y,u*720,1.3); else A.shrimp(k,x,y,u*540-40,1.6);
  }
  // birthday sparkler moment
  if(M.birthday.some(at=>t>=at&&t<at+4)){const at=M.birthday.find(at=>t>=at&&t<at+4);for(let i=0;i<10;i++){const a=rnd(i,5)*TAU,r=((t-at)*60+i*9)%70;k.circle(1010+Math.cos(a)*r,380+Math.sin(a)*r,2.5,'#fff3b0',{alpha:.9})}}
}

function foreground(k,{stage=1,oil=0,sanding=true}={}){
  const t=k.t;
  A.bench(k);
  A.tools(k);
  A.candle(k,170,520,1.25);
  A.oilTin(k,1090,520,1.1);
  // Greg, centre-left, behind the bench so the bench covers his lower body
  const breath=M.breaths.some(at=>t>=at&&t<at+2.2);
  const sand=sanding&&!breath;
  const bob=sand?Math.sin(t*7)*3:0;
  k.actor('g',520,712+bob*.3,1.2,{motion:breath?'idle':sand?'pickup':'present',emotion:breath?'calm':'warm',gaze:'camera'});
  A.birdhouse(k,700,522,stage,1.0,{oil});
  if(sand){
    const sx=690+Math.sin(t*7)*40, sy=452+Math.cos(t*7)*5;
    // Greg's arm reaching over to sand the birdhouse roof/side
    const hx=648+Math.sin(t*7)*22, hy=432+Math.cos(t*7)*4;
    k.line([[575,455],[hx-40,470],[hx-8,hy+6]],'#4f5c31',30);
    k.line([[575,455],[hx-40,470],[hx-8,hy+6]],'#d8c79a',20);
    k.circle(hx-4,hy+4,14,'#e8b48c');
    A.sandpaper(k,hx+8,hy,Math.sin(t*7)*8+10,.8);
  }
  // sawdust motes in the candlelight
  for(let i=0;i<18;i++){const x=(rnd(i,61)*1280+t*8*(.5+rnd(i,62)))%1280,y=200+rnd(i,63)*320+Math.sin(t*.6+i)*12;k.circle(x,y,1.6+rnd(i,64)*1.6,'#ffe2b0',{alpha:.35})}
}

function stageAt(t){
  let s=0;for(const [at,v] of M.stages)if(t>=at)s=v;return s;
}
function oilAt(t){return t>=M.oil?1:0}

function wide(k,zoom=1){
  k.cam({x:640,y:360,zoom},()=>{
    room(k);background(k);foreground(k,{stage:stageAt(k.t),oil:oilAt(k.t)});
  });
}

function titleCard(k){
  const t=k.t;
  wide(k,1.02);
  const a=k.inOut(M.title[0],M.title[1],.8,.8);
  if(a>0){
    k.rect(0,0,1280,720,'#0a0608',{alpha:.45*a});
    k.text('THE QUIET HOUR',640,290,{size:128,font:'Lora',italic:true,weight:400,fill:'#f6e6c8',alpha:a,stroke:'#2a1408',width:6});
    k.text('w i t h   G r e g',640,360,{size:44,font:'Lora',italic:true,weight:400,fill:'#f0c27a',alpha:a*k.p(M.title[0]+.6,M.title[0]+1.4)});
    k.line([[400,395],[880,395]],'#f0c27a',2,{alpha:a*.8});
    k.text('Tonight: a tiny cedar birdhouse',640,440,{size:30,font:'Lora',italic:true,weight:400,fill:'#f6e6c8',alpha:a*k.p(M.title[0]+1,M.title[0]+1.8)});
  }
}

// Longer than the kit's 180 s Original limit, so export the film object directly (same shape defineFilm returns), as other long Originals do.
export default ((film) => ({cast:{},ads:[],...film}))({
  id:'the-quiet-hour-with-greg',
  title:'The Quiet Hour with Greg',
  tagline:'Gentle cedar. Loud onion volcano.',
  seconds:SECONDS,
  cast,
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={accent:'#f0c27a',bg:'#120a08c8'};
    if(t<M.title[0]){
      // cold open: slow push in on Greg
      wide(k,1.0+t*.006);
    }else if(t<M.title[1]){
      titleCard(k);
    }else if(t>=M.end[0]){
      wide(k,1.0);
      k.credits(['The Quiet Hour with Greg','Host: Greg','Cedar: a cedar','Hibachi chefs: unaware they were unacknowledged','Diners: very supportive','No birds were hurried'],M.end[0]+1,SECONDS-1,{size:30});
    }else{
      // rotate shot types every ~7 seconds
      const seg=Math.floor((t-M.title[1])/7)%6;
      if(M.serenity.some(at=>t>=at-1.2&&t<at+5.2)){
        // the signature moment: slow push-in on Greg, calm, while the grill blazes behind him
        const at=M.serenity.find(at=>t>=at-1.2&&t<at+5.2);
        const u=clamp((t-at+1.2)/6.4);
        k.cam({x:610,y:400,zoom:1.22+u*.16},()=>{room(k);background(k);foreground(k,{stage:stageAt(t),oil:oilAt(t),sanding:false})});
      }else if(seg===0){
        wide(k,1.0);
      }else if(seg===1){
        // close on Greg
        k.cam({x:600,y:390,zoom:1.35},()=>{room(k);background(k);foreground(k,{stage:stageAt(t),oil:oilAt(t)})});
      }else if(seg===2){
        // insert: birdhouse detail, Greg's hands implied by sandpaper
        k.cam({x:660,y:420,zoom:1.45},()=>{room(k);background(k);foreground(k,{stage:stageAt(t),oil:oilAt(t)})});
      }else if(seg===3){
        // wide, slightly low
        k.cam({x:640,y:400,zoom:1.08},()=>{room(k);background(k);foreground(k,{stage:stageAt(t),oil:oilAt(t)})});
      }else if(seg===4){
        // background-forward: rack to the grill, Greg soft in front
        k.stage3d({x:660,y:330,focus:1900,aperture:30},[
          {z:1900,draw:()=>k.layer({scale:2.0,x:-660,y:-300},()=>{room(k);background(k)})},
          {z:1000,draw:()=>foreground(k,{stage:stageAt(t),oil:oilAt(t),sanding:true}),blur:6}
        ]);
      }else{
        // Greg close, candle side
        k.cam({x:600,y:400,zoom:1.25},()=>{room(k);background(k);foreground(k,{stage:stageAt(t),oil:oilAt(t)})});
      }
    }
    // nighttime warmth
    k.grade('golden',.35);
    k.vignette(.45);
    k.letterbox(2.0);
    k.fade(0,1.5);
    k.fade(SECONDS-2,SECONDS,{out:true});
  },
  sound(s){
    s.bed('amb_restaurant',0,SECONDS,.3);
  }
});
