// NIGHT MAIL • the flying post office, its cargo and its most junior machine.
import {draw,art,fx} from '../kit.mjs';

const {C,E,RR,D,G,V,O,line}=draw;
const ink='#1b2229', blue='#192039', steel='#51617a', plum='#581631';
const ivory='#fff2c9', sun='#fffde7', brass='#efab46', honey='#ffda77', bronze='#a34c2d';
const red='#e52b36', scarlet='#ff5240', cherry='#a91536';
const path=(d,fill,o={})=>D(d,{fill,...o});
const pen=(d,color,width,o={})=>D(d,{...line(color,width),...o});
const anim=(type,speed,amplitude,phase=0)=>({anim:{type,speed,amplitude,phase}});
const pulse=(speed,amplitude,phase)=>anim('pulse',speed,amplitude,phase);
const bob=(speed,amplitude,phase)=>anim('float',speed,amplitude,phase);
const turn=(speed,amplitude,phase)=>anim('sway',speed,amplitude,phase);
const gleam=(speed,amplitude,phase)=>anim('shine',speed,amplitude,phase);
const at=(x,y,more={})=>({transform:{x,y,...more}});
const metal=(y,h)=>V(0,y,0,y+h,bronze,honey,ivory,brass,bronze,honey);
const flare=(x,y,r,fill,opts={})=>C(0,0,r,fill,{...at(x,y),...opts});
const amber=r=>O(0,0,r,'#ffec8fd9','#ffac3c66','#ff802400');
const starPath='M0 -10 C1.6 -3 2.6 -2 9 0 C2.6 1.8 1.6 3 0 10 C-1.6 3 -2.6 1.8 -9 0 C-2.6 -2 -1.6 -3 0 -10 Z';
const star=(x,y,r,fill=sun,o={})=>path(starPath,fill,{...at(x,y,{scale:r/10}),...o});

// Radial drivers, with all three pins and the coupling rod travelling with the
// cranks. Reflect the inner pivot to cancel the spin and keep the rod level.
function runningGear(){
  const axles=[-8,65,138], bogies=[-191,-111,198,236];
  const spin=anim('spin',.73,1,.09);
  const spokes=Array.from({length:12},(_,i)=>{
    const a=Math.PI*i/6, x=Math.round(27*Math.cos(a)), y=Math.round(27*Math.sin(a));
    return `M0 0 L${x} ${y}`;
  }).join(' ');
  return [
    path('M-230 28 H251 L269 59 L237 68 H-208 L-230 55 Z',blue,line()),
    pen('M-208 60 H242 M-218 53 H-49 M183 53 H249',steel,3),
    ...bogies.flatMap(x=>[
      C(x,62,19,steel,line(ink,3.5)),C(x,62,14,blue,line(ink,2))
    ]),
    pen(bogies.map(x=>`M${x} 62 h.1`).join(' '),brass,11),
    pen(bogies.map(x=>`M${x} 62 h.1`).join(' '),bronze,5),
    pen(bogies.map(x=>`M${x-12} 72 q12 13 24 0`).join(' '),'#93afbd',1.5),
    pen('M-193 60 L-112 60',ink,10),pen('M-191 60 L-111 60',steel,6),
    pen('M-174 58 H-127',brass,2),pen('M-191 60 h.1 M-111 60 h.1',honey,5),
    ...axles.flatMap(x=>[
      C(x,55,36,steel,line(ink,4)), C(x,55,30,blue,line(ink,4)),
      pen(spokes,red,4.5,{...at(x,55),...spin}),
      path('M-17 -20 Q-37 0 -17 20 L-12 12 Q-21 0 -12 -12 Z',cherry,{...at(x,55),...spin,...line('#ff7051',1.3)}),
      C(x,55,28,'none',line(brass,2.6)),C(x,55,10,bronze,line(ink,3))
    ]),
    pen(axles.map(x=>`M${x} 55 h.1`).join(' '),honey,10),
    pen(axles.map(x=>`M${x-26} 75 Q${x} 101 ${x+26} 75`).join(' '),'#93afbd',1.7),
    pen(axles.map(x=>`M${x-18} 77 Q${x} 90 ${x+18} 77`).join(' '),ivory,1.5),
    G([G([G([
      path('M-8 0 Q-6 -14 10 -5 H63 Q73 -12 83 -5 H136 Q154 -14 154 0 Q154 14 136 5 H83 Q73 12 63 5 H10 Q-6 14 -8 0 Z',metal(-8,16),line(ink,2.6)),
      pen('M12 0 H60 M86 0 H134',bronze,2),
      pen('M0 0 h.1 M73 0 h.1 M146 0 h.1',ink,9),
      pen('M0 0 h.1 M73 0 h.1 M146 0 h.1',ivory,4)
    ],spin)],at(14,0,{scaleY:-1}))],{...at(-8,55),...spin})
  ];
}

// Twin burners. The centre of the wake is (-244,22) relative to the engine.
function burner(x,y,k,phase){
  return G([
    flare(-21,0,47,amber(47),pulse(1.6,12,phase)),
    path('M8 -11 Q-24 -15 -60 -6 L-45 -5 L-91 1 L-41 6 L-62 8 Q-23 17 8 11 Z',V(-90,0,0,0,'#ff802400',scarlet,'#ffb326',sun),pulse(2.1,13,phase)),
    path('M5 -8 C-24 -7 -34 0 -73 0 Q-47 1 -26 5 L-39 6 Q-10 10 5 7 Z',sun,pulse(2.9,16,phase)),
    path('M-4 -15 L26 -10 L26 10 L-4 15 Z',metal(-15,30),line()),
    pen('M4 -12 V12 M13 -11 V11',bronze,3),
    E(-4,0,4,14,ivory,line(brass,2))
  ],at(x,y,{scale:k}));
}

function stack(){
  return [
    // Wind-sheared, luminous exhaust. The trailing edge moves, the base stays put.
    path('M-9 1 C-15 -10 -27 -14 -50 -12 C-91 -6 -116 -25 -167 -8 C-130 -13 -97 4 -57 -1 C-36 -4 -20 0 -14 6 Z M-20 -10 Q-70 -28 -114 -17 Q-66 -23 -20 -10 Z',
      V(0,0,-158,0,ivory,'#ffe49980','#ff802400'),{...at(154,-89),...turn(.5,2)}),
    pen('M0 2 Q-16 -9 -51 -6 Q-71 -3 -98 -10','#ffe49980',2,{...at(137,-88),...turn(.64,2,.5)}),
    path('M-32 -8 Q-45 -15 -70 -12 C-105 -9 -118 -21 -141 -14 Q-129 -24 -109 -19 Q-98 -26 -82 -17 Q-69 -20 -61 -16 Q-39 -17 -32 -8 Z',ivory,{opacity:.25,...at(146,-89),...turn(.4,1.7,.42)}),
    star(61,-97,3.5,ivory,pulse(.72,65)),star(107,-108,2.7,honey,pulse(.87,60,.34)),
    pen('M18 -96 h.1 M111 -87 h.1 M84 -107 h.1 M116 -105 h.1',ivory,2,gleam(.66,6)),
    // Steam dome, whistle and the flared, brass-banded chimney.
    path('M63 -36 V-49 Q63 -62 77 -62 Q91 -62 91 -49 V-36 Z M99 -38 V-63 H108 V-38 Z M98 -63 L96 -69 H109 L108 -63 Z M117 -35 L124 -47 L125 -63 L114 -83 H168 L157 -63 L158 -47 L166 -35 Z',
      V(114,-60,168,-60,blue,steel,ink,blue,steel),line()),
    path('M64 -50 Q65 -61 77 -61 Q89 -61 90 -50 Z M99 -67 H108 L106 -63 H100 Z M101 -60 H106 V-45 H101 Z M121 -72 H161 L158 -64 H124 Z M126 -53 H156 V-47 H126 Z',metal(-74,27)),
    pen('M68 -52 Q68 -57 74 -58 M125 -70 H144 M131 -60 V-57',ivory,2.5),
    RR(110,-89,62,11,4,metal(-89,11),line()),
    pen('M116 -89 H162',ivory,2),
    path('M110 -38 Q111 -48 128 -48 H158 L173 -39 Z',red,line())
  ];
}

function glass(){
  const panes=[-200,-170,-140,-110];
  const windows=panes.map(x=>`M${x} -32 q0 -7 7 -7 h10 q7 0 7 7 v19 q0 5 -5 5 h-14 q-5 0 -5 -5 Z`).join(' ')+
    ' M-46 -51 Q-46 -59 -38 -59 H-24 Q-18 -59 -18 -53 V-25 Q-18 -20 -24 -20 H-41 Q-46 -20 -46 -26 Z'+
    ' M-8 -52 Q-8 -59 -1 -59 H11 Q24 -59 32 -51 L48 -32 Q50 -29 45 -28 L-3 -21 Q-8 -21 -8 -27 Z';
  return [
    path(windows,bronze,line(brass,7)),
    path(windows,V(0,-56,0,-9,'#ff852a',honey,'#ffb326','#ffeb85',sun),line(ink,4)),
    path(panes.map(x=>`M${x+2} -31 q0 -6 5 -6 h10 q5 0 5 6 v2 h-20 Z`).join(' ')+
      ' M-44 -51 Q-44 -57 -38 -57 H-24 Q-20 -57 -20 -51 V-48 H-44 Z M-6 -48 V-53 Q-6 -57 0 -57 H10 Q21 -57 28 -52 Z',bronze,{opacity:.36}),
    pen(panes.map(x=>`M${x} -29 h24`).join(' ')+' M-46 -48 H-18 M16 -57 L31 -28',ink,2.5),
    path(panes.map(x=>`M${x+4} -11 l10 -16 h6 l-10 16 Z`).join(' ')+
      ' M-43 -31 L-35 -46 H-27 L-39 -23 H-43 Z M-6 -37 L5 -55 H13 L-5 -25 Z M7 -25 L18 -43 L20 -41 L11 -26 Z M31 -46 L34 -43 L31 -36 L28 -40 Z',sun,{opacity:.65}),
    path(panes.map(x=>`M${x+4} -25 l4 -1 l-4 8 Z`).join(' ')+
      ' M-42 -44 L-39 -44 L-42 -37 Z M-4 -54 L2 -54 L-4 -44 Z',sun,gleam(.31,1)),
    C(0,0,32,amber(32),{...at(-142,-19,{scaleX:2.8}),opacity:.53,...pulse(.38,9)}),
    C(0,0,34,amber(34),{...at(-5,-40,{scaleX:1.9}),opacity:.6,...pulse(.32,11,.4)})
  ];
}

function livery(){
  return [
    // Vestibule bellows and furnace casing. The nose is swept in one long curve.
    RR(-92,-44,45,88,6,blue,line()),
    pen('M-69 -41 V38 M-63 -41 V38',steel,3),
    path('M-234 42 V-39 Q-234 -54 -218 -54 H-81 Q-74 -54 -74 -46 V46 H-217 Q-234 46 -234 42 Z '+
      'M-58 44 V-62 Q-58 -68 -52 -68 H11 Q31 -68 45 -56 L62 -43 H164 C211 -43 252 -26 266 8 L274 42 Q263 49 230 49 H183 Q171 49 164 37 Q157 27 143 27 H-14 Q-28 27 -36 38 L-44 48 H-54 Q-58 48 -58 44 Z',
      V(0,-69,0,51,cherry,scarlet,'#ff4034',red,'#c5092c','#981234',plum),line(ink,4)),
    path('M-233 -44 H-76 V-48 H-229 Z M-56 -65 H26 L42 -56 L-56 -61 Z M53 -42 H162 Q220 -39 247 -14 Q213 -33 178 -31 L64 -35 Z',plum,{opacity:.52}),
    path('M58 -40 H165 Q216 -39 241 -18 Q212 -32 171 -33 L67 -35 Z M-230 -47 H-76 V-44 H-230 Z','#ff9470'),
    pen('M71 -39 H143 M153 -39 H170 M180 -38 Q211 -35 223 -29 M-218 -46 H-145',ivory,1.5),
    // Deep enamel roof and the two projecting sun brows.
    path('M-238 -49 Q-233 -63 -204 -63 H-100 Q-81 -63 -69 -49 Z M-66 -65 Q-61 -79 -36 -79 H11 Q39 -79 58 -52 L31 -62 Q24 -65 10 -65 Z',
      V(0,-79,0,-49,steel,blue,steel,ink),line()),
    pen('M-205 -60 H-102 M-41 -76 H15 Q29 -76 40 -69','#93afbd',2),
    pen('M-235 -49 H-72 M-63 -65 H12 Q27 -65 49 -57',brass,3),
    // Panel joints, saddle bands and the cab door.
    pen('M-52 17 V-53 Q-52 -63 -44 -63 H-19 Q-12 -63 -12 -56 V18 M51 -34 L58 -29 M169 -39 Q182 -25 182 9 M193 -37 Q205 -26 208 7 M-81 -45 V31',plum,2),
    pen('M171 -39 Q183 -24 184 9 M195 -36 Q207 -24 210 7',brass,2),
    pen('M-46 -11 V10 M-26 -11 H-20',ink,5),pen('M-46 -11 V10 M-26 -11 H-20',honey,2.5),
    ...glass(),
    // Sweeping double waistline and ventilator slots.
    path('M-230 0 H-76 V11 H-230 Z M-56 12 Q19 17 125 17 C170 17 201 7 246 -14 L252 -6 C218 11 167 24 118 24 H-56 Z',ivory),
    pen('M-230 15 H-77 M-56 26 H-23 M164 26 Q211 19 259 -6',brass,2.5),
    path('M-223 29 H-76 V44 H-221 Z M178 35 Q221 27 269 3 L273 41 Q219 38 189 43 Z',plum),
    pen('M-218 42 H-76 M-56 44 H-45 Q-31 23 -15 23 H134 C172 23 165 43 188 44 H271',brass,3),
    pen('M186 -29 L191 -18 M193 -28 L198 -17 M200 -26 L205 -15 M207 -24 L211 -14',plum,3.5),
    pen('M185 -28 L189 -18 M192 -27 L196 -17 M199 -25 L203 -15 M206 -23 L209 -14','#ff9470',1),
    pen('M-128 34 H-93 M-117 38 H-93',bronze,1.5),
    pen('M-31 -1 H-19 M-31 3 H-19 M-31 7 H-19',plum,2),
    pen('M-82 -1 h.1 M-82 21 h.1 M-82 35 h.1 M-54 33 h.1 M-46 33 h.1 M-4 -11 h.1 M-4 4 h.1 M187 36 h.1 M199 34 h.1 M211 32 h.1 M223 29 h.1 M235 26 h.1',honey,3),
    // Slotted rail pilot.
    path('M222 44 L267 33 L280 65 H249 Z',steel,line()),
    pen('M237 43 L251 60 M244 41 L258 60 M251 39 L265 60 M258 37 L272 60',ink,4),
    path('M193 41 L268 26 Q275 25 276 31 L276 39 H193 Z M249 61 H280 V66 H249 Z',metal(26,14),line(ink,2.4)),
    pen('M200 40 H234 M262 29 L270 28',ivory,1.5)
  ];
}

// Speedbird badge: a flying letter, with the same seal that Pip delivers.
function badge(){
  const feathers='M-15 -7 C-41 -8 -59 -21 -86 -15 Q-82 -6 -66 -5 L-21 1 Z '+
    'M-19 3 L-66 -3 Q-62 5 -48 5 L-19 8 Z M-16 10 L-49 7 Q-42 15 -32 15 H-11 Z';
  return G([
    ...[-1,1].map(scaleX=>path(feathers,ivory,{...at(0,0,{scaleX}),...line(plum,1.6)})),
    C(0,0,21,brass,line(plum,2.5)),C(0,0,17,cherry,line(blue,2)),
    RR(-18,-10.5,36,23,3,ivory,line(plum,2)),
    pen('M-16 10 L-4 0 M16 10 L4 0',brass,2),pen('M-16 -8 L0 3 L16 -8',plum,2),
    C(0,3,4.8,red,line(cherry,1)),star(0,3,3.5),
    star(-13,-14,5,sun,pulse(.8,53))
  ],at(94,-6,{scale:.9}));
}

function wings(){
  return [
    // A laminated gull wing curls back over the very last window.
    path('M-130 24 C-209 -6 -201 -82 -278 -88 Q-269 -62 -238 -46 L-274 -57 Q-263 -30 -219 -18 L-260 -25 Q-237 10 -187 18 L-160 30 Z',
      V(-231,-78,-184,11,ivory,sun,'#ffd387',ivory,brass),line(ink,3.5)),
    path('M-272 -84 Q-227 -72 -195 -12 Q-232 -64 -264 -68 Z M-238 -46 Q-213 -31 -201 -18 Q-220 -35 -252 -47 Z M-219 -18 L-187 -4 L-242 -20 Z',brass),
    pen('M-240 -47 Q-218 -34 -201 -18 M-221 -18 L-188 -4',bronze,2),
    pen('M-268 -82 Q-239 -73 -228 -58 M-263 -50 L-241 -41 M-248 -20 L-230 -16',sun,2),
    path('M-267 -77 Q-241 -64 -221 -44 Q-251 -64 -262 -68 Z M-259 -41 Q-244 -38 -229 -28 Q-244 -34 -253 -35 Z',scarlet),
    // Tapered turbine fairing and a brass impeller boss.
    path('M-227 2 Q-222 -9 -201 -8 C-174 -7 -160 17 -87 22 C-125 25 -147 36 -186 39 L-224 35 Z',
      V(0,-7,0,40,'#ff9470',scarlet,red,cherry,plum),line()),
    path('M-220 2 C-191 -16 -170 20 -109 22 Q-148 26 -199 9 H-220 Z',ivory),
    pen('M-225 30 Q-202 37 -152 29',brass,2),
    C(-204,15,21,metal(-6,42),line()),C(-204,15,15,blue,line(ink,2)),
    pen('M0 0 V-12 M0 0 L11 6 M0 0 L-11 6',brass,5,{...at(-204,15),...anim('spin',1.3,1)}),
    C(-204,15,7,red,line(ink,2)),C(-206,13,2,ivory)
  ];
}

function lamp(){
  return [
    // Fluted cowl and the projecting, slightly turned Fresnel lens.
    path('M209 -14 Q227 -33 257 -31 L261 19 Q237 20 209 7 Z',cherry,line()),
    path('M202 -15 Q227 -17 244 -26 L244 14 Q224 7 202 6 Z',metal(-24,38),line(plum,2)),
    pen('M207 -10 H233 M207 -5 H228 M207 0 H232',plum,2.5),
    E(252,-6,20,27,blue,line()),E(258,-6,19,27,metal(-33,54),line()),
    E(262,-6,15,22,bronze,line(ink,2.5)),E(264,-6,13,20,honey),
    path('M264 -22 L413 -61 V49 L264 10 Z M264 -12 L441 -23 V11 L264 -1 Z',
      V(268,0,412,0,'#fff2c9ab','#ffce6455','#ff802400'),{opacity:.75}),
    flare(268,-6,82,amber(82),pulse(.66,8)),
    E(267,-6,11,18,sun),
    star(245,-28,5,honey,pulse(.89,57,.3)),
    path('M-21 0 L-3 -2 L0 -29 L3 -2 L91 0 L3 2 L0 28 L-3 2 Z',sun,{...at(269,-6),...pulse(1.1,18)})
  ];
}

export function train(){
  return fx([
    burner(-245,8,1,0),burner(-226,43,.78,.47),
    ...runningGear(), ...stack(), ...livery(), badge(), ...wings(), ...lamp()
  ]);
}

// A matching die is pressed into the wax on both versions of the envelope.
function seal(y){
  const wax='M-5 -21 C1 -21 2 -24 8 -21 C13 -17 19 -19 20 -11 C20 -7 25 -6 22 2 C20 6 23 12 17 15 C12 17 12 24 4 22 C-2 21 -4 26 -10 21 C-14 16 -20 19 -21 12 C-20 6 -25 4 -22 -3 C-19 -8 -23 -12 -17 -16 Q-11 -23 -5 -21 Z';
  return G([
    path(wax,'#81351b',{opacity:.38,...at(1,3)}),
    path(wax,V(-9,-23,7,22,'#ff9970',scarlet,red,cherry,plum),line('#7d2130',1.8)),
    pen('M-18 -12 Q-12 -20 -5 -19 M-20 -1 Q-21 2 -19 4 M0 -19 Q5 -22 10 -17 M17 -12 V-10','#ffbc87',1.9),
    pen('M-18 11 Q-16 15 -11 15 M-8 19 Q-4 22 0 19 M10 19 Q12 15 16 14 M17 11 L20 1',red,1.6),
    C(0,.6,17.4,scarlet,line(plum,1.2)),
    C(0,-.3,16.1,O(0,10,25,'#ff5144',red,cherry,plum),line('#ff9874',1.2)),
    pen('M-15 -3 Q-11 -18 3 -15 M14 4 Q11 15 -2 15','#801129',1.25),
    pen('M-9 -9 l.1 .1 M9 9 l.1 .1 M-9 9 l.1 .1 M9 -9 l.1 .1',honey,2.3),
    // Faceted star and its bevel, cut into the central, concave pool of wax.
    star(0,1,15,plum,line(plum,1.7)),
    star(0,-.6,15,V(0,-10,4,9,sun,honey,brass),line(honey,.9)),
    path('M0 -15 L0 0 L-5 -5 Z M0 0 L13 -1 L5 -5 Z M0 0 L-5 3 L0 13 Z',sun),
    path('M0 0 L6 3 L0 13 Z M0 0 L-12 -1 L-6 2 Z',bronze,{opacity:.6}),
    star(-12,-15,4.6,sun,pulse(.76,67,.09)),
    E(22,15,2,1.8,red,line('#7d2130',.8)),C(-19,-20,1.6,red)
  ],at(0,y));
}

const fold='M-78 -47 L-10 8 Q0 16 10 8 L78 -47';
const edges='M-74 -53 H74 Q79 -53 79 -47 V47 Q79 53 73 53 H-73 Q-79 53 -79 47 V-47 Q-79 -53 -74 -53 Z';
const flap='M-79 -47 Q-79 -53 -73 -53 H73 Q79 -53 79 -47 L10 9 Q0 18 -10 9 Z';
const paper='#ffdf9e', goldInk='#d89340', sepia='#915139';

function airmail(open){
  // Continuous diagonals all the way around the outside of the stationery.
  const dashes=Array.from({length:9},(_,i)=>`M${-62+i*15} -51 h8 l-4 7 h-8 Z`).join(' ');
  const side=Array.from({length:6},(_,i)=>`M-77 ${-35+i*15} l7 -4 v8 l-7 4 Z`).join(' ');
  const bars=side+' '+dashes;
  return [
    path(open?side:bars,V(0,-53,0,50,red,scarlet,cherry)),
    path(bars,V(0,-53,0,50,cherry,scarlet,red),at(0,0,{rotate:180})),
    pen('M-68 -36 V40 Q-68 42 -65 42 H65 Q68 42 68 40 V-36',goldInk,.9),
    pen('M-76 -28 V44 M76 -28 V44 M-71 51 H70',sun,.8,{opacity:.58}),
    pen('M-64 35 V39 H-57 M64 35 V39 H57 M-51 39 H-49 M49 39 H51',goldInk,1.1),
    star(-63,31,3,brass),star(63,31,3,brass)
  ];
}

function stationery(open){
  const seam='M-77 48 L-20 1 M77 48 L20 1';
  return [
    path(fold+' V47 Q78 52 72 52 H-72 Q-78 52 -78 47 Z',
      V(-77,0,77,0,'#fff4cf',paper,'#cb803f',paper,ivory),line(sepia,1.6)),
    path('M-78 -38 L-18 4 L-76 42 L-26 2 Z M78 -38 L18 4 L76 42 L26 2 Z',sepia,{opacity:.23}),
    path('M-78 48 L-20 1 L-10 8 Q0 16 10 8 L20 1 L78 48 Q77 52 73 52 H-73 Q-77 52 -78 48 Z',
      V(0,1,0,52,paper,sun,ivory,'#f8d79a')),
    pen(seam,sepia,1.55),pen('M-69 45 L-23 8 M69 45 L23 8',sun,1.8),
    path('M-75 48 H75 Q75 52 71 52 H-71 Q-75 52 -75 48 Z',sepia,{opacity:.2}),
    pen(fold,sepia,2.6),
    // Light caught between the two pieces of paper.
    pen(fold,'#ff8a00',10,{opacity:.48}),pen(fold,'#ffbd19',6,{opacity:.9}),
    pen(fold,sun,2.8),
    ...(open?[]:[
      path(flap,'#b66138',{...at(0,3.2),opacity:.48}),
      path(flap,V(0,-53,0,13,paper,sun,'#fff1bd','#ffdb86'),line(sepia,2)),
      pen('M-62 -42 H62 L8 2 Q0 9 -8 2 Z',goldInk,1.2),
      pen('M-51 -39 H51 M-9 -3 L0 3 L9 -3',brass,.9),
      path('M-18 -34 H-4 L-9 -31 Z M18 -34 H4 L9 -31 Z M0 -37 L3 -34 L0 -31 L-3 -34 Z',goldInk),
      pen('M-27 -34 H-24 M27 -34 H24',goldInk,1.6)
    ]),
    ...airmail(open),
    path(open?fold+' V47 Q78 53 72 53 H-72 Q-78 53 -78 47 Z':edges,'none',line(ink,2.8)),
    ...[-1,1].map(k=>G([
      C(0,0,29,amber(29),{...at(-46,-20,{rotate:39,scaleX:1.9,scaleY:.65}),...pulse(.52,15,k<0?.1:.6)}),
      pen('M-78 -46 L-17 5','#ffb326',4,{opacity:.5}),
      pen('M-75 -44 L-36 -11 M-32 -8 L-18 4',sun,1.7),
      star(-50,-23,5,sun,pulse(.68,70,k<0?.1:.6))
    ],at(0,0,{scaleX:k}))),
    seal(open?20:8)
  ];
}

// The raised flap sits BEHIND the magic. Keep the particles separate from the
// pocket so the lowest few can emerge from just under the die.
function starlight(){
  const sparks=[[-51,-69,9],[-26,-54,13],[-13,-120,5],[0,-87,19],[9,-34,8],[29,-65,10],[50,-92,12],[67,-60,4]];
  return [
    path('M-79 -48 Q-79 -53 -73 -56 L-10 -105 Q0 -112 10 -105 L73 -56 Q79 -53 79 -48 V48 H-79 Z',
      V(0,-109,0,-29,sun,paper,'#e99d49',sepia),line(ink,2.8)),
    path('M-76 -51 L-8 -101 Q0 -107 8 -101 L76 -51 Z',V(0,-105,0,-53,ivory,goldInk,sepia)),
    pen('M-74 -52 L-6 -101 Q0 -105 6 -101 L74 -52 M-78 -51 H78',goldInk,1.4),
    pen('M-73 -56 L-12 -102 M73 -56 L12 -102',ivory,1.6),
    path('M-77 -48 L0 -6 L77 -48 V42 H-77 Z',cherry,{opacity:.35}),
    flare(0,-33,91,O(0,0,91,sun,'#ffdb47','#ffb52c77','#ff802400'),pulse(.55,8)),
    path('M-17 8 L-98 -92 L-36 -50 L-60 -127 L-7 -48 L10 -157 L19 -66 L52 -123 L31 -48 L92 -96 L20 5 Z',
      V(0,-6,0,-128,'#fffa9c','#ffeb7580','#ffdf5a00'),turn(.26,5)),
    path('M-15 9 L-87 -125 L-9 -18 L-19 -125 L4 -41 L45 -148 L11 -30 L82 -86 L15 5 Z',
      V(0,5,0,-107,sun,'#fff99d8c','#ffdf5a00'),turn(.3,7,.4)),
    pen('M-11 -11 Q-58 -40 -51 -67 M18 -27 Q58 -53 51 -88 M-2 -33 Q-19 -53 -5 -81','#f88b17',1.2,{opacity:.75}),
    pen('M-12 -12 Q-56 -41 -49 -66 M17 -29 Q56 -53 49 -88 M0 -33 Q-17 -53 -3 -81',sun,1.7),
    ...sparks.map(([x,y,r],i)=>G([
      ...(r>8?[flare(0,0,2.3*r,amber(2.3*r),pulse(.7,26,i/9))]:[]),
      star(0,0,r+1,brass,line('#de661b',.75)),
      star(0,0,r*.77,sun),
      star(0,0,r*.48,honey)
    ],{...at(x,y,{rotate:(i%3-1)*12}),...bob(.45+i*.033,5+(i%3)*2,i/9)})),
    ...Array.from({length:13},(_,i)=>star((i%5-2)*18,-19-7*(i%4),i%3+2,i%2?sun:honey,anim('steam',.51+.04*(i%4),81,i/13))),
    pen('M-78 -64 h.1 M-67 -79 h.1 M-32 -115 h.1 M-21 -91 h.1 M27 -107 h.1 M35 -95 h.1 M76 -75 h.1 M63 -88 h.1',sun,2.6,gleam(.38,3)),
    flare(0,-6,55,O(0,0,55,sun,'#fff78dc7','#ffdf5a00'),pulse(.62,10))
  ];
}

export function letter(open=false){
  return fx([G([
    C(0,0,92,O(0,0,92,'#ffdb47','#ffb52c77','#ff802400'),{...at(0,-8,{scaleX:1.39}),...pulse(.43,6)}),
    ...(open?starlight():[]),
    ...stationery(open),
    ...[-1,1].map(k=>G([
      flare(-76,-43,22,amber(22),pulse(.74,18,k<0?.45:0)),
      star(-78,-45,8,sun,pulse(.67,66,k<0?.45:0)),
      star(-89,-34,3.7,honey,pulse(.78,74,k<0?0:.45)),
      star(-79,42,3.4,ivory,pulse(.7,52,k<0?.18:.75))
    ],at(0,0,{scaleX:k})))
  ],at(0,open?28:0))]);
}

// Pip is a round cancellation press. One hand can pick up a letter, the other
// is a sprung rubber handstamp. His single hover jet works like a little bell.
const mint='#75edd1', enamel='#2ab7a2', teal='#107775', darkTeal='#154355', glassBlue='#101933';

function jet(){
  return [
    flare(0,54,30,amber(30),pulse(1.2,13)),
    path('M-12 -3 Q-13 8 -4 22 L-4 15 L0 26 L5 13 L7 17 Q12 9 12 -3 Z',V(0,1,0,25,sun,'#ffcf41','#ff782400'),{...at(0,47),...pulse(2,14)}),
    path('M-8 0 Q0 36 8 0 Z',sun,{...at(0,48),...pulse(2.3,11,.4)}),
    E(0,61,17,3.8,'none',{...line(ivory,1.4),opacity:.7,...bob(1,2)}),
    E(0,67,8,1.6,'none',{...line(honey,1),opacity:.7,...bob(1,2,.7)}),
    star(-17,55,3,honey,pulse(.84,70)),star(12,66,2.5,ivory,pulse(.95,70,.44)),
    path('M-21 35 H21 L14 49 Q0 56 -14 49 Z',blue,line(ink,2.5)),
    E(0,49,14,3.6,honey,line(bronze,1.7)),E(0,49,10,2.4,sun),
    pen('M-16 45 Q0 51 16 45',brass,2.6)
  ];
}

function pincers(){
  return G([
    pen('M2 0 Q-6 18 -20 13',ink,12),pen('M2 0 Q-6 18 -20 13',steel,7),
    pen('M-4 2 L4 5 M-7 7 L0 11 M-11 10 L-6 16 M-15 11 L-14 18',ink,2),
    G([
      path('M-4 3 C-14 2 -15 -11 -7 -15 Q-3 -17 -3 -12 L-6 -6 L-1 -4 M2 -3 C3 -8 0 -10 3 -12 Q8 -13 10 -4 L8 2 L4 5 Z',
        V(0,-16,1,6,ivory,honey,brass,bronze),line(ink,2.4)),
      pen('M-10 -8 Q-10 -11 -7 -12 M6 -8 L7 -5',sun,1.6),
      C(0,3,9,mint,line(ink,2.5)),C(0,4,5,teal,line(darkTeal,1.5)),
      pen('M-1 2 L1 5',ivory,1.5)
    ],{...at(-20,10,{rotate:-26}),...turn(.59,18,.22)})
  ],{...at(-38,12),...turn(.46,12,.18)});
}

function handstamp(){
  return G([
    pen('M0 -1 Q12 0 18 10',ink,13),pen('M0 -1 Q12 0 18 10',steel,8),
    pen('M7 -5 L5 5 M13 -3 L9 7 M18 1 L13 10',ink,2.4),
    G([
      path('M-9 -11 H9 L6 7 L12 12 V16 H-12 V12 L-6 7 Z',V(-9,5,9,5,bronze,honey,ivory,brass,bronze),line(ink,2.3)),
      pen('M-6 7 H6 M-6 2 H6',bronze,1.9),
      RR(-13,15,26,7,2,cherry,line(ink,2.3)),
      RR(-14,11,28,6,2,teal,line(ink,2.3)),
      pen('M-11 13 H0',mint,1.4),pen('M-10 19 H9',scarlet,1.7),
      C(0,-7,10,mint,line(ink,2.4)),C(0,-7,6,teal,line(darkTeal,1.6)),
      star(0,-7,5,honey)
    ],{...at(17,14,{rotate:-11}),...bob(.83,3,.3)})
  ],{...at(38,12),...turn(.42,8,.69)});
}

function pipCase(){
  const slot='M-18 28 Q0 32 18 28 L17 35 Q0 39 -17 35 Z';
  return [
    ...[-1,1].flatMap(k=>[
      RR(k===1?38:-52,-12,14,25,6,metal(-12,25),line(ink,2.7)),
      pen(`M${k*49} -5 V5`,bronze,2.7)
    ]),
    E(0,1,46,44,O(-18,-24,73,'#c6ffed',mint,enamel,teal,darkTeal),line(ink,3.5)),
    path('M-44 -4 Q-40 26 -24 29 Q-15 39 15 37 Q36 33 44 -4 Q44 36 8 43 Q-34 47 -44 -4 Z',teal,{opacity:.77}),
    pen('M-43 -9 Q-41 -19 -34 -24 M-43 -2 V2 M29 29 Q25 33 20 34','#cdfff9',2.4),
    pen('M-39 12 L-39 19 M39 12 L39 19 M-28 24 L-31 31 M28 24 L31 31',darkTeal,1.7),
    pen('M-34 20 h.1 M34 20 h.1 M-24 31 h.1 M24 31 h.1',darkTeal,4),
    pen('M-34 19 h.1 M34 19 h.1 M-24 30 h.1 M24 30 h.1',honey,2.4),
    path(slot,blue,line(darkTeal,2)),
    pen('M-16 36 Q0 40 16 36',mint,1.4),
    G([
      path('M-12 0 Q0 2 12 0 L11 9 Q0 12 -11 9 Z',ivory,line(ink,1.6)),
      pen('M-9 1 L0 7 L9 1',brass,1.2),C(0,6,1.9,red)
    ],{...at(0,32),...bob(.75,1.2,.6)})
  ];
}

function pipFace(){
  const screen='M-37 -4 C-37 -22 -21 -24 0 -24 C21 -24 37 -22 37 -4 C37 16 25 23 0 23 C-25 23 -37 16 -37 -4 Z';
  const eyes=[-15,15];
  return [
    path(screen,darkTeal,line(darkTeal,8)),
    path(screen,metal(-24,47),line(brass,5.2)),
    path(screen,O(0,-4,38,glassBlue,glassBlue,blue,'#28546a'),line(ink,2.6)),
    path('M-34 -6 Q-32 -25 -1 -22 L-30 8 Q-33 5 -34 -6 Z M-19 13 L18 -21 L24 -20 L-13 14 Z','#62acd4',{opacity:.11}),
    pen('M-33 -9 Q-32 -16 -23 -17 M29 10 L31 7','#9df7ff',2,{opacity:.63}),
    ...eyes.map(x=>flare(x,-1,15,O(0,0,15,'#ffd4548f','#ffb32635','#ffdb4700'),pulse(.52,9))),
    // Offset the two eye layers so they're both dark for only 150 ms. Applying
    // the gate twice attenuates the blink's residual light to just 2% per layer.
    pen('M-20 2 Q-15 -5 -10 2 M10 2 Q15 -5 20 2',honey,3.1),
    ...[.15,.6].map(phase=>{
      const gate=anim('blink',.34,0,phase);
      return G(eyes.flatMap(x=>[
        RR(x-5.7,-10,11.4,18.6,6,V(0,-10,0,9,sun,'#ffef53','#ffc235'),{...line('#ffbc28',.7),...gate}),
        C(x-1.8,-5.6,2.3,'#ffffff',gate),C(x+1.8,5.1,1.2,ivory,gate)
      ]),gate);
    }),
    pen('M-5 8 Q0 15 5 8',honey,2.8),
    pen('M-27 6 l-1 2 M-23 7 l-1 2 M24 7 l-1 2 M28 6 l-1 2','#ff8782',2.6)
  ];
}

function cap(){
  return G([
    // A bouncing semaphore lamp peeks over the peak of his mail carrier's cap.
    G([
      pen('M0 0 Q-1 -18 14 -29',ink,4.7),pen('M0 0 Q-1 -18 14 -29',honey,1.9),
      C(14,-29,7,red,line(ink,2.6)),flare(14,-29,15,O(0,0,15,'#ffac3c9e','#ff802400'),pulse(1,28)),
      C(12,-31,2.4,sun),star(20,-33,3.6,honey,pulse(1,66))
    ],{...at(23,-2),...turn(.57,7)}),
    path('M-31 0 C-45 -13 -39 -22 -18 -27 C3 -33 42 -21 39 -11 Q38 -5 30 1 Z',
      V(0,-28,0,1,'#beffe9',mint,enamel,teal),line(ink,3)),
    path('M-35 -12 Q-16 -22 16 -16 L30 -12 Q36 -11 38 -15 Q38 -8 30 -2 L-31 -2 Z',teal,{opacity:.66}),
    pen('M-32 -16 Q-25 -24 -12 -24 M-8 -25 H-4',sun,2.4),
    pen('M13 -25 Q24 -21 26 -14 M-19 -23 Q-25 -20 -26 -15',teal,1.4),
    path('M-34 -8 Q-2 -21 34 -8 L32 1 Q0 -8 -32 2 Z',blue,line(ink,2.6)),
    pen('M-32 -8 Q0 -19 32 -8 M-30 -2 Q0 -12 30 -2',brass,1.6),
    path('M-33 1 Q-4 -10 33 1 Q20 14 -5 9 Q-29 8 -33 1 Z',V(0,-4,0,10,steel,blue,ink),line(ink,2.6)),
    pen('M-29 2 Q-5 13 25 5',brass,1.8),
    pen('M-29 -5 h.1 M29 -5 h.1',honey,4),
    path('M-24 -13 L0 -10 L24 -13 L21 -9 L13 -8 L18 -7 L14 -5 H-14 L-18 -7 L-13 -8 L-21 -9 Z',honey,line(ink,1.3)),
    C(0,-10,10,brass,line(ink,2)),
    RR(-9,-15,18,11,2,ivory,line(ink,1.7)),
    pen('M-8 -14 L0 -8 L8 -14',bronze,1.5),C(0,-8,2.3,red),
    star(-9,-16,3.3,sun,pulse(.85,52))
  ],{...at(-3,-29,{rotate:-7}),...turn(.48,1.8,.37)});
}

export function bot(){
  return fx([G([
    ...jet(),pincers(),handstamp(),...pipCase(),
    G(pipFace(),turn(.29,3.1)),cap()
  ],bob(.53,3.2))]);
}

// The origin is the hot end of the wake. Rotate the rising-particle animation
// onto the line of flight so even at a steady cruise the sparks race aft.
function slipstream(y,speed,phase){
  return G(Array.from({length:12},(_,i)=>{
    const motion=anim('steam',speed,196,(phase+i/12)%1);
    const x=(i%5-2)*5;
    return i%3===0
      ?star(x,0,i%2?4:2.5,ivory,motion)
      :pen(`M${x} 0 v-${3+i%4*2}`,i%2?honey:sun,1+.35*(i%3),motion);
  }),at(-4,y,{rotate:-90,scaleY:2.36}));
}

export function trail(){
  const cloud=[[-412,-8,56],[-374,14,42],[-327,-4,71],[-277,14,43],[-234,5,53],[-189,-12,48],[-126,9,44],[-75,-8,28]];
  const sparks=[[-476,-27,4],[-451,22,7],[-402,-9,10],[-351,34,5],[-315,-39,7],[-291,0,4],[-221,26,9],[-204,-15,5],[-132,-24,7],[-87,3,5],[-52,28,4]];
  return fx([
    // Warm, translucent billows with a curling, hand-drawn leading edge.
    ...cloud.map(([x,y,r],i)=>C(0,0,r,O(0,0,r,'#ffcd7075','#ec735445','#eb5c4700'),{
      ...at(x,y,{scaleX:1.3}),opacity:.4+i*.07,...bob(.28+i*.011,4+i%3,i/8)
    })),
    path('M-29 -19 C-85 -24 -128 -34 -176 -27 Q-197 -40 -219 -28 Q-249 -36 -259 -24 C-288 -53 -326 -44 -332 -28 C-357 -38 -370 -25 -377 -16 Q-428 -26 -458 8 Q-428 -3 -400 11 Q-385 32 -348 21 Q-314 55 -274 34 C-252 39 -224 32 -218 27 Q-167 34 -151 21 C-120 26 -78 17 -29 23 Q-5 3 -29 -19 Z',
      V(-463,0,0,0,'#ff9c5500','#ed865234','#ffb75c5e','#ffda7790'),bob(.34,3)),
    path('M-18 1 Q-94 17 -168 -10 Q-186 -29 -225 -15 C-262 -29 -288 -20 -304 -8 C-333 -13 -345 2 -347 8 Q-379 18 -406 11 Q-354 31 -319 17 Q-288 35 -251 22 Q-236 27 -201 18 Q-163 27 -128 17 L-16 19 Q-7 14 -18 1 Z',
      V(-407,0,0,0,'#ff9c5500','#ff9c5545','#ffbe527a'),bob(.4,4,.41)),
    path('M-391 3 C-340 -1 -334 49 -280 25 C-331 41 -339 -7 -391 3 Z M-396 -10 C-365 -10 -369 -32 -330 -21 Q-363 -36 -396 -10 Z M-317 -30 C-278 -56 -269 -6 -219 -19 C-271 -12 -281 -55 -317 -30 Z M-213 31 Q-132 42 -103 8 Q-141 36 -213 31 Z',
      '#ffad7772',bob(.29,4,.12)),
    // The two bright streams feather into a single gold ribbon downstream.
    path('M-11 -24 C-160 -19 -251 12 -482 -19 C-228 29 -110 0 -11 -5 C3 -5 3 -24 -11 -24 Z M-9 11 C-115 17 -203 -4 -414 26 C-210 3 -101 30 -9 27 C3 27 3 11 -9 11 Z',
      V(-483,0,0,0,'#ff9c5500','#ffaf4490','#ffb42b',sun),turn(.34,.85)),
    path('M-4 -14 Q-205 5 -465 -10 Q-252 13 -4 -9 Z M-4 15 Q-202 7 -318 20 Q-225 13 -4 20 Z M-15 -25 Q-208 -14 -313 -20 Q-182 -10 -15 -25 Z',
      V(-461,0,0,0,'#ff9c5500',honey,sun),turn(.51,.73,.45)),
    flare(-16,0,48,amber(48),{opacity:.7,...pulse(.83,8)}),
    ...sparks.flatMap(([x,y,r],i)=>[
      ...(r>5?[flare(x,y,r*3.3,amber(r*3.3),pulse(.57,20,i/12))]:[]),
      star(x,y,r,i%2?honey:sun,pulse(.62+i*.041,68,i/12))
    ]),
    ...[-1,1].map(k=>pen('M-468 1 h.1 M-441 31 h.1 M-386 30 h.1 M-387 11 h.1 M-354 4 h.1 M-308 27 h.1 M-293 32 h.1 M-282 14 h.1 M-229 0 h.1 M-168 30 h.1 M-103 17 h.1 M-65 12 h.1',
      k>0?honey:ivory,2,{...at(0,0,{scaleY:k}),...gleam(.48,18,k>0?.2:.65)})),
    slipstream(-16,.91,.13),slipstream(-2,1.22,.32),slipstream(18,.81,.53)
  ]);
}
