// THE LONG FURROW: a seed ship forty days from a new world, where nothing is supposed to grow yet.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  h:{name:'Hester',emotion:'neutral',rig:rig('1019_stocky_cottagecore')},
  t:{name:'Teo',emotion:'shy',rig:rig('017_athletic_retro_tech')},
  c:{name:'Captain Oren',emotion:'neutral',rig:rig('0414_petite_retrofuturist')},
  j:{name:'Juno',emotion:'confident',rig:rig('0453_plussize_workwear')},
  o:{name:'Ofelia',emotion:'warm',rig:rig('0203_broad_vintage90s')},
  b:{name:'Tally',emotion:'neutral',rig:rig('2023_stocky_robot_lab_assistant')}
};
export const show=defineShow({slug:'seed-ship',title:'THE LONG FURROW',cast,accent:'#a8e06a'});
export const poster={synopsis:'Forty days from landfall, part of the seed vault starts to wake. It cannot be refrozen, and nothing is allowed to grow yet.',genres:['Science Fiction','Drama'],at:62.24,x:640,tagline:'Nothing grows until landfall.'};

const shade=(a='#030a14a8')=>R(0,0,1280,720,O(640,330,850,'#00000000','#00000000',a));
const stars=(n,x0,y0,w,h)=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433+i*i*7)%w,y0+(i*277)%h]);
  return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),i%3?2:3),{fill:'#e8f4ffbb'})));};
const planet=(x,y,r)=>G([E(x,y,r*1.25,r*1.25,O(x,y,r*1.25,'#7fe0c855','#7fe0c822','#7fe0c800')),C(x,y,r,O(x-r*.35,y-r*.35,r*1.6,'#8fe0b0','#2f8a8a','#123a55'),line('#0a1c2c',3)),
  E(x-r*.25,y-r*.2,r*.42,r*.2,'#c9d97a99'),E(x+r*.3,y+r*.28,r*.3,r*.16,'#c9d97a88'),E(x+r*.05,y-r*.55,r*.5,r*.07,'#ffffff77'),E(x-r*.2,y+r*.5,r*.46,r*.07,'#ffffff66')]);
// A leaf pair on a stem, base at x,y.
const shoot=(x,y,s=1,c='#8fd45a')=>G([D('M0 0 C2 -12 -2 -22 0 -34',{fill:'none',stroke:'#5f9a3c',strokeWidth:5}),D('M0 -32 C-10 -52 -34 -46 -34 -42 C-30 -28 -10 -24 0 -32Z',{fill:c,...line(INK,2)}),D('M0 -32 C10 -54 34 -50 36 -44 C30 -28 10 -24 0 -32Z',{fill:c,...line(INK,2)})],{transform:{x,y,scale:s}});
// One path for all the stems and one for all the leaves, to stay inside the art item limit.
const sprigs=(x,y,w,n)=>{const at=Array.from({length:n},(_,i)=>[Math.round(x-w/2+w*(i+.5)/n),y-(i%2)*5]);
  return [D(at.map(([a,b])=>`M${a} ${y+2} V${b-15}`).join(' '),{fill:'none',stroke:'#5f9a3c',strokeWidth:3}),D(at.map(([a,b])=>`M${a} ${b-14} C${a-5} ${b-26} ${a-17} ${b-24} ${a-17} ${b-21} C${a-14} ${b-13} ${a-5} ${b-11} ${a} ${b-14} C${a+5} ${b-26} ${a+17} ${b-24} ${a+18} ${b-21} C${a+14} ${b-13} ${a+5} ${b-11} ${a} ${b-14}Z`).join(' '),{fill:'#8fd45a'})];};
const tray=(x,y,w,grown)=>[RR(x-w/2,y,w,20,4,'#7a5236',line(INK,2)),R(x-w/2+5,y+1,w-10,5,'#3a2a1c'),...(grown?sprigs(x,y,w,4):[])];

// The ship from outside: a ring of lit cabins and a gold sail.
export function exterior({near=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#040817','#132a4a')),stars(120,0,0,1280,720),
  near?planet(1010,500,250):planet(1110,150,70),
  P([[120,170],[470,330],[120,500],[250,330]],V(120,170,470,500,'#ffe29a','#c9913a'),line(INK,3)),D('M250 330 H640 M120 170 L470 330 M120 500 L470 330',{fill:'none',stroke:'#e8c270',strokeWidth:4}),
  RR(440,308,470,46,22,'#8fa9b8',line(INK,3)),
  E(640,331,62,170,'none',{stroke:'#c8d8e0',strokeWidth:34}),E(640,331,62,170,'none',{stroke:INK,strokeWidth:2}),
  ...Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return C(640+62*Math.cos(a),331+170*Math.sin(a),7,i%4===1?'#ff9ac8':'#ffe9a4',line(INK,2))}),
  RR(760,292,130,80,30,'#c8d8e0',line(INK,3)),C(858,332,18,'#bfe9ff',line(INK,3)),C(815,332,10,'#ffe9a4'),C(920,331,13,'#a8e06a',{anim:{type:'pulse',speed:.3,amplitude:2}}),
  shade()
]);}
// Bay four of the vault: banks of frosted drawers. warm: the frost has gone.
export function vault({warm=false}={}){const [a,b,d,e]=warm?['#3a4a52','#24323a','#8a9a98','#a5b4ae']:['#24506e','#123049','#9fd4ea','#cfefff'];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,a,b)),
    ...[30,1010].flatMap(x0=>Array.from({length:12},(_,i)=>{const x=x0+(i%3)*82,y=96+Math.floor(i/3)*122;return G([RR(x,y,76,112,8,d,line(INK,3)),RR(x+8,y+10,60,24,4,e),R(x+22,y+52,32,10,'#345'),C(x+38,y+84,6,warm&&i%4===0?'#ffb04a':'#6fe0ff')])})),
    // Round hatch
    C(640,290,190,'#8fa9b8',line(INK,4)),C(640,290,150,V(0,140,0,440,a,'#0b1c2a'),line(INK,3)),
    ...Array.from({length:8},(_,i)=>{const t=i/8*Math.PI*2;return C(640+170*Math.cos(t),290+170*Math.sin(t),9,'#4a6272')}),
    RR(560,150,160,52,8,'#e6f2f4',line(INK,3)),T('BAY  4',640,188,32,'#123049'),
    R(0,600,1280,120,'#1a2a36'),R(0,596,1280,6,INK),...Array.from({length:12},(_,i)=>R(i*112+20,628,80,8,'#2c4050')),
    ...(warm?[E(640,590,420,26,'#7fc4d844'),...[300,520,770,940].map(x=>D('M0 0 C-7 12 -8 18 0 22 C8 18 7 12 0 0Z',{fill:'#c9f1fa',transform:{x,y:110},anim:{type:'snow',speed:.5,amplitude:200,phase:x%7/7}}))]
      :[180,420,860,1100].map((x,i)=>E(x,602,120,20,'#ffffff30',{anim:{type:'float',speed:.12,amplitude:6,phase:i/4}}))),
    shade()
  ]);}
// The bridge.
export function bridge(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2a5a62','#14303a')),
  RR(190,70,900,350,110,'#050a1c',line('#c9913a',12)),stars(60,240,100,800,290),planet(850,230,82),
  D('M490 70 V420 M790 70 V420',{fill:'none',stroke:'#c9913a',strokeWidth:8}),
  RR(40,120,110,300,14,'#0f2630',line()),...Array.from({length:6},(_,i)=>R(56,140+i*44,30+(i*37)%50,16,['#a8e06a','#ffd36a','#7fd8ff'][i%3])),
  RR(1130,120,110,300,14,'#0f2630',line()),...Array.from({length:6},(_,i)=>C(1160+(i%2)*46,160+Math.floor(i/2)*60,14,['#ffd36a','#7fd8ff','#ff8a6a'][i%3])),
  R(0,470,1280,250,V(0,470,0,720,'#6b4a35','#3a281f')),R(0,466,1280,6,INK),...Array.from({length:9},(_,i)=>R(i*150+40,478,6,242,'#00000030')),
  shade()
]);}
// Ofelia's cabin: cluttered, warm, one teapot.
export function cabin(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a8664a','#6a3a34')),...Array.from({length:14},(_,i)=>R(i*96+30,0,5,600,'#00000022')),
  C(230,200,110,'#050a1c',line('#c9913a',12)),stars(14,150,130,160,140),
  ...[170,300].flatMap((y,k)=>[R(850,y,370,14,'#4a2f22',line()),...[0,1,2,3,4].map(i=>RR(866+i*70,y-62-(i+k)%3*8,52,62+(i+k)%3*8,8,['#e8c9a0','#7fb0a8','#d9a0b0','#f0c44c','#9ab4d0'][(i+k*2)%5],line(INK,2)))]),
  D('M520 0 V90',{fill:'none',stroke:INK,strokeWidth:4}),P([[470,150],[490,90],[550,90],[570,150]],'#ffd36a',line()),E(520,170,170,130,O(520,170,170,'#ffe9a455','#ffe9a418','#ffe9a400')),
  RR(440,230,300,190,12,'#d9a86c',line()),...[0,1,2,3,4,5].map(i=>RR(456+(i%3)*94,246+Math.floor(i/3)*84,80,72,6,['#f6eed8','#c8dcc0','#f0d0c0'][i%3],line(INK,2))),
  // Side table under the window, for the teapot
  R(196,470,16,130,'#4a2f22'),R(312,470,16,130,'#4a2f22'),RR(170,450,190,24,6,'#8a5a3c',line()),
  R(0,600,1280,120,'#4c2f3a'),R(0,596,1280,6,INK),E(640,660,460,44,'#c8785a'),E(640,660,340,30,'#e0a070'),
  shade('#1a0810a8')
]);}
// The common hall. With growing: racks of trays under rose lamps.
export function hall({grow=false,grown=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,grow?'#4a2a5a':'#2f6a70',grow?'#2a1a3a':'#1b4048')),
  ...[120,480,840].map(x=>G([RR(x,60,320,430,150,grow?'#6a3a72':'#3f8288',line(INK,3)),RR(x+22,84,276,400,130,grow?'#3a2048':'#24545c')])),
  ...(grow?[140,500,860].flatMap(x=>[150,290,430].flatMap(y=>[R(x+6,y-86,268,10,'#ff9ac8',line(INK,2)),E(x+140,y-44,150,50,O(x+140,y-60,150,'#ff9ac866','#ff9ac822','#ff9ac800')),R(x,y+22,280,8,'#8a5a3c',line(INK,2)),...tray(x+74,y,120,grown),...tray(x+206,y,120,grown)]))
    :[D('M60 40 Q640 130 1220 40',{fill:'none',stroke:INK,strokeWidth:3}),...Array.from({length:9},(_,i)=>C(140+i*125,62+Math.round(34*Math.sin((i+.5)/9*Math.PI)),13,'#ffe9a4',{...line(INK,2),anim:{type:'pulse',speed:.2,amplitude:1.2,phase:i/9}})),
      RR(540,200,200,120,10,'#f6eed8',line()),T('LANDFALL',640,246,28,'#24545c'),T('40 DAYS',640,292,34,'#a3241d')]),
  R(0,580,1280,140,V(0,580,0,720,'#8a5a3c','#4a2f22')),R(0,576,1280,6,INK),
  shade()
]);}
export function title(sub){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#040817','#163456')),stars(110,0,0,1280,720),planet(640,760,330),
  ...[-1,1].map(s=>D('M0 0 C40 -10 90 -40 100 -100 C50 -96 6 -60 0 0Z',{fill:'#8fd45a',...line(INK,3),transform:{x:640,y:160,scaleX:s}})),D('M640 196 V150',{fill:'none',stroke:'#5f9a3c',strokeWidth:8}),
  T('THE LONG FURROW',644,294,96,'#02040c',{maxWidth:1100}),T('THE LONG FURROW',640,288,96,'#ffe29a',{maxWidth:1100}),R(360,318,560,5,'#a8e06a'),T(sub.toUpperCase(),640,372,34,'#e8f4ff',{maxWidth:900}),
  shade()
]);}
// Full-frame insert for cards, gauges and notes. rows: [text, size, color].
export function card(rows,{paper='#f2ead2',ink='#24343a',back='#123049'}={}){let y=108;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,back,'#060d18')),RR(250,100,780,420,18,paper,line(INK,7)),RR(270,120,740,380,10,'none',line('#c9913a',3)),
  ...rows.map(([t,size,color=ink])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:700})}),
  shade()
]);}
// The vault thermometer.
export function gauge(temp,note,hot){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1a3a52','#071420')),RR(270,80,740,450,40,'#c8d8e0',line(INK,7)),RR(310,120,660,370,22,'#06121c',line(INK,3)),
  T('VAULT BAY 4',640,182,36,'#9fd4ea'),T(temp,640,330,150,hot?'#ff8a5a':'#8fe8ff'),T(note,640,420,34,hot?'#ffd36a':'#a8e06a',{maxWidth:600}),
  C(350,160,14,hot?'#ff6a4a':'#6fe0ff',{anim:{type:'pulse',speed:.6,amplitude:3}}),shade()
]);}
export function soil({stage=0}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a2048','#140c20')),R(160,70,960,26,'#ff9ac8',line(INK,3)),E(640,200,560,240,O(640,110,560,'#ff9ac866','#ff9ac822','#ff9ac800')),
  RR(240,400,800,140,16,'#7a5236',line(INK,6)),E(640,404,390,30,'#3a2a1c',line(INK,3)),
  ...(stage===0?[360,480,600,720,840,940].map((x,i)=>E(x,398+i%2*10,16,10,'#c9a060',line(INK,2)))
    :[[380,1.9],[510,2.7],[640,3.4],[770,2.4],[900,1.7]].map(([x,s])=>shoot(x,406,s))),
  shade()
]);}
// The seedling that is not in the catalogue.
export function stranger(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#101a3a','#050a18')),stars(50,0,0,1280,380),E(640,300,300,260,O(640,300,300,'#8fc8ff55','#8fc8ff18','#8fc8ff00')),
  RR(490,430,300,120,18,'#c8785a',line(INK,5)),E(640,434,146,18,'#3a2a1c'),
  D('M640 434 C600 370 690 330 640 250 C620 215 650 190 676 204',{fill:'none',stroke:'#7fc8b0',strokeWidth:14}),
  D('M646 350 C590 300 520 330 522 344 C550 384 620 384 646 350Z',{fill:'#8fb8ff',...line(INK,3)}),D('M640 290 C680 240 752 258 752 272 C736 310 672 322 640 290Z',{fill:'#b79cff',...line(INK,3)}),
  C(676,204,24,O(670,198,30,'#ffffff','#ffe29a','#e8a840'),{...line(INK,3),anim:{type:'pulse',speed:.35,amplitude:3}}),shade()
]);}
export function black(){return art(1280,720,[R(0,0,1280,720,'#000000')]);}

// ---- props ----
export const cup=()=>fx([shoot(0,-24,.9),RR(-22,-26,44,48,7,'#c9d3d8',line()),R(-22,-10,44,8,'#7f939c'),D('M22 -16 C42 -14 40 10 20 10',{fill:'none',stroke:'#9fb0b8',strokeWidth:7})]);
export const trayProp=(grown)=>fx([RR(-50,-6,100,30,6,'#7a5236',line()),R(-44,-5,88,8,'#3a2a1c'),...(grown?[-30,0,30].map((x,i)=>shoot(x,-2,.75+i%2*.2)):[-26,0,26].map(x=>E(x,-3,6,4,'#d9b070')))]);
export const teapot=()=>fx([shoot(-6,-40,1.1,'#a8e06a'),shoot(14,-38,.8),E(0,-6,40,34,'#e86f8f',line()),R(-22,-42,44,10,'#c8526f',line(INK,2)),D('M36 -16 C58 -18 56 -40 70 -44',{fill:'none',stroke:'#e86f8f',strokeWidth:11}),D('M-38 -20 C-64 -22 -60 16 -34 12',{fill:'none',stroke:'#e86f8f',strokeWidth:9})]);
export const tablet=()=>fx([RR(-30,-42,60,78,8,'#24343a',line()),RR(-23,-34,46,58,4,'#8fe8ff'),D('M-16 -20 H16 M-16 -6 H8 M-16 8 H14',{fill:'none',stroke:'#14506a',strokeWidth:4})]);
export const wrench=()=>fx([R(-6,-30,12,62,'#b9c3c8',line(INK,2)),D('M-18 -52 C-30 -30 -8 -20 0 -28 C8 -20 30 -30 18 -52 L8 -38 H-8Z',{fill:'#b9c3c8',...line()})]);
export const letter=()=>fx([RR(-32,-24,64,46,4,'#f2ead2',line()),D('M-22 -10 H22 M-22 2 H16 M-22 14 H6',{fill:'none',stroke:'#7b6a50',strokeWidth:3})]);
export const keys=()=>fx([...[[-12,0],[12,0]].flatMap(([x])=>[C(x,-18,13,'none',{stroke:'#e8b63f',strokeWidth:7}),R(x-4,-6,8,34,'#e8b63f',line(INK,2)),R(x+4,16,10,6,'#e8b63f')])]);
