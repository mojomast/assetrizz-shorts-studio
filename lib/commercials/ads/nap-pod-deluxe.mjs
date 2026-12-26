import {defineAd} from '../kit.mjs';

const C = {
  ink:'#21151e', dark:'#301b29', wine:'#502a3d', trim:'#744052',
  peach:'#ffb685', blush:'#ffede0', copper:'#b56348', brass:'#dd9979',
};
const CUT = [0, 2.5, 5, 8, 11, 14, 17, 20, 23, 26];
const NODS = [11.75, 12.5, 13.25];
const display = {font:'DejaVu Sans',weight:700};
const copy = {font:'Liberation Sans',weight:700};
const tagline = 'Work can wait.';

function studio(k, shot, light = 0) {
  const drift = k.wave(.11, shot * .1) * 24;
  k.bg(C.dark);
  k.poly([[635+drift,0],[1280,0],[1280,578],[482+drift,578]], C.wine);
  k.poly([[850+drift,0],[1100+drift,0],[768+drift,578],[578+drift,578]], '#613247');
  k.line([[635+drift,0],[482+drift,578]], '#aa687c', 1.5);
  k.rect(0,578,1280,142,k.lin(0,578,0,720,'#271721','#3f2432'));
  k.line([[0,578],[1280,578]], '#925669', 1.5);
  if (light) k.rect(465,50,815,528,k.lin(465,50,1280,578,'#ffb68500','#ffb68544'),{alpha:light});
  for (let i = 0; i < 18; i++) {
    const x = 72 + i * 21;
    k.rect(x,627,1.5,i % 4 === 0 ? 14 : 6,i <= shot ? C.peach : '#875567');
  }
  k.rect(72 + shot * 21,622,5,5,C.peach);
}

function headline(k, shot, rows, {size=94, first=305, step=98}={}) {
  const at = CUT[shot];
  k.rect(74,first-size-27,74*k.p(at-.05,at+.32,'out'),4,C.peach);
  rows.forEach((row,i) => {
    const u = k.p(at-.08+i*.11,at+.4+i*.11,'out');
    k.text(row,72,first+i*step+25*(1-u),{
      ...display,size,tracking:-2.5,max:490,align:'left',
      fill:i === rows.length-1 ? C.peach : C.blush,alpha:u,
    });
  });
}

function desk(k,x,y,scale,{open=0,retract=0,dim=0,glint=0}={}) {
  k.layer({x,y,scale},() => {
    const top = -155 - open*178;
    const rear = -242 - open*18;
    const front = [[-305,top],[204,top],[300,rear],[-210,rear]];
    k.ellipse(5,148,315,40,k.rad(5,148,315,'#130c14b0','#130c1400'));
    for (const [a,b,h,w] of [[-210,-148,241,27],[269,-172,272,26],[-260,-94,242,38],[151,-94,254,38]]) {
      k.poly([[a,b],[a+w,b],[a+w-6,b+h],[a-4,b+h]],k.lin(a,b,a+w,b,C.ink,C.trim,C.ink));
      k.line([[a+w-3,b+10],[a+w-8,b+h-7]],'#e8a88d',1.5);
    }
    k.poly([[195,-157],[282,-231],[282,-140],[197,-42]],k.lin(190,-230,282,-58,'#ca8a75',C.copper,C.wine));
    const c = k.ctx;
    c.beginPath();
    c.moveTo(-292,-163); c.lineTo(204,-163);
    c.bezierCurveTo(211,-85,184,-33,119,-29);
    c.lineTo(-209,-29); c.bezierCurveTo(-272,-34,-295,-72,-292,-163);
    c.closePath();
    k.ink(k.lin(0,-163,0,-28,'#744454',[.27,'#ae726b'],[.49,'#dca48a'],[.66,'#a56760'],[1,'#5c3548']),{stroke:C.ink,width:3});
    k.rr(-214,-81,141,29,11,'#462637',{stroke:'#eeac89',width:1.5});
    for (let i = 0; i < 12; i++) k.rect(-199+i*10,-74,2,15,'#e6a88a');
    k.rr(54,-87,101,35,12,C.ink);
    k.text('HIBERN8',99,-64,{...copy,size:17,tracking:1.5,fill:C.blush,small:true});
    k.circle(139,-69,3,C.peach,{alpha:.53+.4*k.wave(.65)});

    if (open > .02) {
      k.poly([[-287,-156],[197,-156],[284,-233],[-199,-233]],'#291723',{stroke:'#f5b394',width:3});
      k.poly([[-265,-158],[185,-158],[250,-222],[-199,-222]],'#79505c');
      k.layer({x:-177,y:-181+2*k.wave(.65),rot:-10},() => {
        k.rr(-78,-29,146,49,22,'#f1c7b8',{stroke:'#955d68',width:3});
        k.ellipse(-18,-26,35,27,'#754353');
        k.ellipse(-9,-22,32,24,'#e9a688');
        k.arc(-7,-25,9,98,235,{stroke:'#56303d',width:2.5});
        k.circle(-35,-18,7,'#d18b76');
        k.line([[18,-18],[24,-12],[18,-10]],'#9d605b',2);
      });
      c.beginPath();
      c.moveTo(-159,-163); c.bezierCurveTo(-117,-245,26,-235,123,-206);
      c.quadraticCurveTo(190,-198,181,-160); c.closePath();
      k.ink(k.lin(0,-232,0,-159,'#f8b48e','#ae655f',C.wine),{stroke:'#e2a286',width:2});
      for (let i = 0; i < 5; i++) k.line([[-107+56*i,-165],[-61+53*i,-211]],'#f6b28e88',2);
      k.line([[-280,-150],[-235,top+8]],'#eab493',8);
      k.line([[220,-181],[254,(top+rear)/2+8]],'#a86458',7);
    }

    k.poly(front,k.lin(-259,top,120,rear,'#914e52',[.28,'#e59873'],[.58,'#f8bf9d'],[1,'#aa665a']),{stroke:'#f4b292',width:2.5});
    k.poly([front[0],front[1],[204,top+19],[-305,top+19]],k.lin(0,top,0,top+21,'#ffd4b4','#9b5c54'));
    k.poly([front[1],front[2],[300,rear+15],[204,top+19]],'#a96054');
    if (retract < 1) {
      k.layer({x:95,y:rear+24,sy:1-retract},() => {
        k.ellipse(0,0,60,11,'#713f445e');
        k.rr(-11,-61,22,61,6,C.trim);
        k.rr(-97,-154,194,113,14,k.lin(-97,-154,97,-42,'#ffcfab',C.copper),{stroke:C.ink,width:3});
        k.rr(-90,-147,180,99,10,'#241721');
        k.rr(-74,-127,148,63,7,k.lin(-74,-127,74,-64,'#754352',C.wine));
        k.arc(0,-97,16,0,280,{stroke:C.peach,width:3});
        k.circle(0,-97,3,C.peach);
        k.circle(0,-151,1.7,C.ink);
      });
      k.layer({x:-156,y:rear+42,sy:1-retract},() => {
        k.ellipse(5,4,43,13,'#713f445e');
        k.arc(22,-19,14,0,180,{stroke:'#f9c1a2',width:5});
        k.rr(-22,-40,44,43,9,k.lin(-22,0,22,0,'#9d574f','#ffd2ac',C.brass));
        k.ellipse(0,-40,21,6,'#683944',{stroke:'#ffcbab',width:3});
      });
    }
    if (dim) k.rr(-227,-141,399,6,3,C.peach,{alpha:dim*(.55+.35*k.wave(.55))});
    if (glint > .01) k.star(204,top,27*glint,C.blush,{points:4,inner:.16});
  });
}

function paperHead(k,nod) {
  k.layer({x:0,y:-154,rot:8*nod,sy:1-.27*nod},() => {
    const edge = [[-69,5],[-82,-43],[-74,-100],[-40,-138],[40,-142],[76,-112],[84,-54],[67,6],[34,40],[-33,42]];
    k.layer({x:8,y:5},() => k.poly(edge,'#975344',{stroke:'#442937',width:2}));
    k.poly(edge,'#f2ba9a',{stroke:'#ffe1bd',width:7});
    k.poly([[-75,-49],[-70,-99],[-39,-131],[38,-135],[70,-108],[78,-56],[58,-72],[48,-103],[-30,-83],[-56,-60],[-57,-28]],C.wine);
    k.line([[-68,-78],[-34,-116],[31,-127]],'#965d65',3);
    k.ellipse(-57,-29,10,14,'#de947f');
    k.ellipse(56,-31,10,13,'#df9581');
    for (const side of [-1,1]) {
      const a=side*28;
      k.line([[a-10,-57],[a+7,-59]],C.wine,4);
      k.ellipse(a,-43,4.5,Math.max(1.5,6-4*nod),C.ink);
      k.ellipse(side*44,-25,12,5,'#e19b83');
    }
    k.line([[0,-41],[-7,-19],[4,-17]],'#a3615c',2.5);
    k.arc(3,-13,19,108,252,{stroke:C.wine,width:3});
    k.line([[31,30],[55,12],[69,-12]],'#b17a6c',1.8,{dash:[3,4]});
  });
}

function paperPerson(k,x,y,scale,{nod=0,turn=1,medal=0,base=true}={}) {
  k.layer({x,y,scale},() => {
    if (base) {
      k.ellipse(6,8,160,24,'#180e18a0');
      k.poly([[-17,-106],[39,-106],[113,6],[55,6]],'#955944',{stroke:'#f4b486',width:3});
      k.poly([[-132,0],[102,0],[136,-20],[-98,-20]],'#cf8a65',{stroke:'#ffbd8a',width:2});
      k.poly([[-132,0],[102,0],[102,10],[-132,10]],'#884d4b');
    }
    k.layer({sx:turn},() => {
      const edge = [[-129,-8],[-124,-82],[-97,-116],[-36,-137],[-24,-185],[29,-185],[39,-136],[98,-115],[129,-82],[135,-8]];
      k.layer({x:9,y:3},() => k.poly(edge,'#9f5c4c',{stroke:'#462532',width:4}));
      k.poly(edge,k.lin(0,-183,0,-8,'#eaad8d','#bb7469'),{stroke:'#ffdcb9',width:6});
      k.poly([[-32,-145],[-51,-129],[-28,-81],[0,-106],[28,-83],[48,-130],[35,-144],[0,-124]],'#ffe3bc');
      k.poly([[-7,-108],[8,-108],[15,-49],[0,-36],[-15,-49]],C.wine);
      k.line([[-121,-19],[121,-19]],'#79474f',2,{dash:[3,5]});
      paperHead(k,nod);
      if (medal > 0) k.layer({x:69,y:-65,scale:medal,rot:10*k.wave(1.05)},() => {
        k.poly([[-14,6],[-22,38],[-3,30],[12,40],[17,4]],'#70354d',{stroke:'#f0a584',width:2});
        k.star(0,0,25,C.peach,{points:12,inner:.83,stroke:'#ffe6b7',width:2});
        k.circle(0,0,13,'#e79663',{stroke:'#975444',width:2});
        k.star(0,0,8,C.blush);
      });
    });
  });
}

function calendar(k) {
  const names = ['July','August','September'];
  for (let i=0; i<3; i++) {
    const at = CUT[5]+i*.66;
    const u = k.p(at,at+.48,'back');
    k.layer({x:728+i*171,y:125+43*(1-u),scale:.81+.06*u,rot:(i-1)*11+15*(1-u),alpha:k.p(at,at+.2)},() => {
      k.rr(-91,-82,182,164,12,'#23152075');
      k.rr(-96,-89,182,164,12,C.blush);
      k.rr(-96,-89,182,42,[12,12,0,0],C.peach);
      for (const a of [-66,56]) {
        k.circle(a,-72,7,C.wine);
        k.line([[a,-73],[a,-98]],'#a86860',7);
      }
      k.text(names[i],-5,-22,{...copy,size:29,max:165,fill:C.ink});
      for (let j=0; j<21; j++) k.circle(-66+j%7*20,3+Math.floor(j/7)*19,2.6,'#c98774');
      k.trace([[-34,24],[-11,47],[33,-3]],k.p(at+.2,at+.49,'inOut'),C.copper,7);
    });
  }
}

function webcam(k) {
  const n = Math.max(...NODS.map(t => k.p(t,t+.16,'inOut')*(1-k.p(t+.16,t+.46,'out'))));
  k.layer({x:901,y:355,scale:k.tween(11,14,.94,1.035,'inOut')},() => {
    k.rr(-302,-209,604,442,26,'#1c111ac0');
    k.rr(-306,-219,604,438,26,k.lin(0,-219,0,219,'#ffc99e','#905163'),{stroke:'#fbd0b6',width:2});
    k.rr(-296,-209,584,417,19,C.ink);
    k.circle(-4,-207,3,C.peach);
    k.layer({clip:[-281,-187,554,336,10]},() => {
      k.rect(-281,-187,554,336,'#64364b');
      k.poly([[-162,-187],[36,-187],[-91,148],[-275,148]],'#814c5d');
      k.poly([[105,-187],[169,-187],[40,148],[-15,148]],'#714055');
      k.circle(137,-43,76,'#925568');
      k.line([[-281,118],[273,118]],'#ba7b87',2);
      paperPerson(k,-4,192,1.05,{nod:n,base:false});
      for (let i=0;i<4;i++) {
        const x = (i%2 ? 1 : -1)*143, y = (i<2 ? -1 : 1)*112-15;
        k.line([[x*.84,y],[x,y],[x,y+(i<2?18:-18)]],'#ffceab',2);
      }
    });
    k.rr(-258,-168,104,38,8,C.ink);
    k.circle(-237,-149,5,C.peach,{alpha:.62+.35*k.wave(1)});
    k.text('LIVE',-203,-142,{...copy,size:22,tracking:2,fill:C.blush});
    k.rr(-31,156,62,42,20,C.wine);
    k.rr(-6,163,12,16,6,C.blush);
    k.arc(0,172,10,90,270,{stroke:C.blush,width:2});
    k.line([[0,182],[0,188]],C.blush,2);
    k.line([[-12,185],[12,163]],C.peach,3);
  });
}

function podium(k,manager) {
  const at = manager ? CUT[7] : CUT[6];
  const zoom = k.tween(at,at+2.4,manager ? 1.5 : 1.34,manager ? 1.62 : 1.4,'inOut');
  k.poly([[661,534],[1157,534],[1280,594],[596,594]],k.lin(681,530,1250,596,'#c98269','#f2b393','#af655d'));
  k.poly([[596,594],[1280,594],[1280,626],[596,626]],'#9d5860');
  k.line([[598,593],[1279,593]],'#ffd0ad',2);
  paperPerson(k,927,555,zoom,{
    nod:.13*(1+k.wave(.68)),medal:manager ? 1 : k.p(17.44,17.88,'back'),
  });
  if (manager) {
    const u = k.p(20.24,20.66,'back');
    k.layer({x:925,y:580+38*(1-u),alpha:k.p(20.22,20.41)},() => {
      k.poly([[-148,15],[148,15],[127,-45],[-127,-45]],k.lin(0,-45,0,15,'#ffe1ad','#b76c54'),{stroke:'#ffce90',width:2});
      k.poly([[-136,7],[135,7],[119,-37],[-119,-37]],C.ink);
      k.text('MANAGER',0,-3,{...copy,size:30,tracking:4,fill:C.blush});
    });
  } else {
    for (let i=0; i<19; i++) {
      const f = k.p(17.55,18.88,'out'), x = 927+(90+k.rnd(i,1)*217)*(i%2 ? 1 : -1)*f;
      const y = 295-(84+k.rnd(i,2)*114)*f+280*f*f;
      k.layer({x,y,rot:146*f+i*19,alpha:f*(1-k.p(18.85,19.74))},() => k.rect(-3,-8,6,16,i%3 ? C.peach : C.blush));
    }
  }
}

function lockup(k) {
  const u = k.p(23,23.58,'out');
  k.layer({x:73,y:302+24*(1-u),alpha:u},() => {
    k.rr(-1,-146,444,172,21,C.ink,{stroke:C.brass,width:2});
    k.line([[16,10],[361,10]],'#925668',1.5);
    k.text('Hibern',20,-17,{...display,size:104,tracking:-4,align:'left',fill:C.blush,max:330});
    k.rr(368,-127,56,135,28,C.peach);
    k.text('8',396,-27,{...display,size:79,fill:C.ink,max:46});
    k.circle(395,-108,4,C.ink);
    k.circle(395,-6,4,C.ink);
  });
  k.text(tagline,76,387,{...copy,size:51,align:'left',fill:C.peach,alpha:k.p(23.28,23.69)});
  if (k.t >= 26) {
    const v = k.p(26,26.45,'back');
    k.layer({x:75,y:438,sx:v,alpha:k.p(26,26.3)},() => k.rr(0,0,441,76,11,C.peach));
    k.text('Your manager ships flat.',95,487,{...copy,size:31,align:'left',fill:C.ink,alpha:k.p(26.14,26.47)});
    k.legal('Do not store manager in damp conditions.',{y:686,size:23,fill:'#ffd0b5',font:copy.font});
  }
}

export default defineAd({
  id:'nap-pod-deluxe',title:'Hibern8',tagline,seconds:30,cast:{},
  draw(k) {
    const t = k.t;
    const shot = CUT.findLastIndex(at => t >= at);
    studio(k,shot,shot >= 8 ? 1 : 0);
    if (shot < 3) {
      const open = k.p(5.34,6.22,'inOut');
      const glint = Math.sin(Math.PI*k.p(2.79,3.56,'inOut'));
      desk(k,908,453,k.tween(0,8,.93,1.01,'inOut'),{open,retract:k.p(5.03,5.49,'inOut'),glint});
      headline(k,shot,[['Sleep through','Q3.'],['Looks like','a desk.'],['Works like','a bed.']][shot]);
      for (let i=0; i<3; i++) {
        const at = 6.23+i*.29, u = k.p(at,at+1.2,'out'), a = Math.min(1,u*4)*(1-k.p(7.58,8));
        k.text('Z',748+i*25+25*u,242-78*u-i*12,{...copy,size:26+i*3,fill:C.blush,alpha:a,small:true});
      }
    } else if (shot === 3) {
      const turn = k.tween(8,8.72,.24,1,'back');
      k.rr(664,552,512,35,12,k.lin(0,552,0,587,'#f6b594',C.copper));
      paperPerson(k,927,560,1.43,{turn,nod:.09*(1+k.wave(.75))});
      headline(k,shot,['Meet your','cardboard','colleague.'],{first:242,size:85,step:86});
    } else if (shot === 4) {
      webcam(k);
      headline(k,shot,['Nods at all','the right','times.'],{first:242,size:85,step:86});
    } else if (shot === 5) {
      calendar(k);
      desk(k,914,508,.9,{dim:1});
      headline(k,shot,['See you','in Q4.']);
    } else if (shot < 8) {
      podium(k,shot === 7);
      headline(k,shot,shot === 6 ? ['It even got','promoted.'] : ['To your','manager.']);
    } else {
      desk(k,920,472,k.tween(23,30,.87,.97,'inOut'),{dim:1,glint:Math.sin(Math.PI*k.p(23.45,24.3,'inOut'))});
      const u = k.p(26,26.54,'back');
      k.layer({x:923,y:478+72*(1-u),scale:.91+.07*u,alpha:k.p(26,26.22)},() => {
        k.ellipse(8,139,220,21,'#170f1685');
        k.poly([[-229,81],[130,81],[239,2],[-129,2]],'#dd9b72',{stroke:'#ffcf9c',width:2});
        k.poly([[-229,81],[130,81],[130,134],[-229,134]],k.lin(0,81,0,134,'#b7785f','#98594b'),{stroke:'#eab68a',width:2});
        k.poly([[130,81],[239,2],[239,54],[130,134]],'#8c5049',{stroke:'#cf926e',width:2});
        k.poly([[-72,81],[-23,81],[85,2],[34,2]],'#efc292');
        k.rect(-72,81,49,53,'#dba376');
        k.line([[-216,116],[-104,116]],'#6c3f3f',3,{dash:[4,3]});
        k.rr(1,89,107,37,3,'#ffe0b8');
        k.line([[15,96],[93,96]],C.wine,2);
        for (let i=0;i<23;i++) k.rect(17+i*3.1,102,1+k.rnd(i,8)*1.9,16,C.ink);
        k.line([[165,97],[165,71],[155,84],[165,71],[175,71]],'#ffcca1',3);
        k.line([[191,78],[191,52],[181,65],[191,52],[201,52]],'#ffcca1',3);
      });
      lockup(k);
    }
    for (const at of [8,11,14,17,20,23]) {
      k.layer({clip:[0,46,1280,674]},() => k.wipe(at,{type:'slide',color:C.trim,dur:.36}));
    }
  },
  sound(s) {
    s.music({
      bpm:120,swing:.13,chords:'Fmaj7 Am7 Dm7 G7',drums:{kick:'X.......x...x...',snap:'....x.......x...',shaker:'..x...-.x.x...-.'},
      drumTo:22.75,
      parts:[
        {voice:'bass',mode:'fifth',octave:2,pattern:'x.....x.x....x..',length:3,gain:.47,to:22.75},
        {voice:'piano',octave:4,pattern:'..x..x....x..x..',length:2,gain:.34,pan:-.2,to:22.75},
        {voice:'pad',octave:3,pattern:'x...............',length:16,gain:.22},
      ],
      melody:[{voice:'marimba',notes:'A4:3 C5:3 E5:2 -:6 G5:2 E5:4 -:4 C5:3 D5:1 A4:4',loop:true,gain:.36,to:22.65}],
    },{from:0,to:23,gain:.52,fadeOut:.28});
    s.music({
      bpm:120,chords:'Fmaj7',
      parts:[{voice:'pad',octave:3,pattern:'x...............',length:16,gain:.26,to:2}],
      melody:[
        {voice:'bell',notes:'A4:3 C5:3 E5:2 F5:14',gain:.49},
        {voice:'marimba',notes:'E4:2 C4:2 F4:12',at:3,gain:.57},
        {voice:'piano',notes:'F3+A3+C4+E4:28',at:3.5,gain:.48},
      ],
    },{from:23,to:30,gain:.58,fadeOut:.55});
    s.bed('amb_studio_room',0,30,.15);
    s.q('commercial_sparkle',2.85,{gain:.22});
    s.q('drawer_open',5.19,{gain:.32,rate:.88});
    s.q('fabric_rustle',6.11,{gain:.26});
    s.q('paper_rustle',8.02,{gain:.39});
    s.q('camera_click',11.02,{gain:.44});
    for (const t of NODS) s.q('light_switch',t+.12,{gain:.25,rate:1.15});
    for (let i=0;i<3;i++) s.q('paper_rustle',14+i*.66,{gain:.27,rate:1.25+i*.15});
    s.q('commercial_sparkle',17.52,{gain:.37});
    s.q('clipboard_clack',20.47,{gain:.43});
    s.q('commercial_whoosh_in',22.82,{gain:.22});
    s.q('carton_thump',26.32,{gain:.45,rate:.86});
  },
});
