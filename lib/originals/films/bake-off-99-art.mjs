import {place} from '../../assets/index.mjs';

export const INK='#100c28', PAPER='#fff4e3', LIME='#ddff37', PINK='#ff4ba4', BLUE='#62eeff';
export const display={font:'DejaVu Sans',weight:900,italic:true};
export const mono={font:'DejaVu Sans Mono'};

// Bevelled cable-broadcast strap with a colour-coded tab.
export function strap(k,x,y,w,tag,headline,color=LIME){
  k.layer({x,y},()=>{
    k.poly([[8,6],[w+9,6],[w-5,81],[-6,81]],'#100c28a8');
    k.poly([[12,0],[w,0],[w-14,74],[0,74]],k.lin(0,0,0,74,'#42346f','#191333',INK),{stroke:'#8278aa',width:2});
    k.poly([[12,0],[w-2,0],[w-7,28],[7,28]],color);
    k.text(tag,24,21,{...mono,size:18,align:'left',fill:INK,small:true,max:w-48});
    k.text(headline,23,61,{...display,size:32,align:'left',fill:PAPER,max:w-47});
  });
}

// Painted trestle counter with a cheerful strip of checked fabric.
export function counter(k,x,y,w,color){
  k.layer({x,y},()=>{
    k.poly([[-w/2+22,8],[w/2-22,8],[w/2,28],[-w/2,28]],'#f6ce97',{stroke:'#5c3442',width:3});
    k.rect(-w/2,28,w,240,k.lin(0,28,0,250,'#fff2d2','#d69c71'));
    k.rect(-w/2,28,w,48,color);
    for(let i=0;i<Math.floor(w/24);i++)k.rect(-w/2+i*24,28+(i%2)*24,24,24,'#fff6dc',{alpha:.55});
    k.rect(-w/2,75,w,3,'#5c3442',{alpha:.5});
  });
}

// A three-dimensional sponge layer that can roll edge-on during a replay.
export function sponge(k,x,y,w,{roll=0,glaze=true}={}){
  k.layer({x,y,rot:roll*180/Math.PI,sy:Math.max(.17,Math.abs(Math.cos(roll)))},()=>{
    k.rr(-w/2,-19,w,37,14,k.lin(0,-19,0,20,'#fbb15d','#bc652d'),{stroke:'#6c342c',width:3});
    for(let i=0;i<30;i++)k.ellipse((k.rnd(i,8)-.5)*(w-20),-6+k.rnd(i,9)*20,2.5,1.25,'#7d412d',{alpha:.42});
    k.ellipse(0,-17,w/2,16,glaze?'#fff2d0':'#ffce7b',{stroke:'#8b4840',width:2});
    if(glaze)k.line([[-w*.38,-2],[w*.38,-2]],'#ee6990',4);
  });
}

// Heat tray: animate the same lift at live speed and in the slow-motion feed.
export function flight(k,x,y,color,u,{scale=1}={}){
  const widths=[210,162,106];
  k.layer({x,y,scale},()=>{
    place(k,'prop.dinner-plate',0,46,{scale:.61});
    for(const [i,w] of widths.entries()){
      const a=k.clamp((u-i*.085)/.78),lift=Math.sin(a*Math.PI);
      const roll=a*2*Math.PI,dx=(i-1)*100*lift;
      const yy=-i*39-lift*(130+i*46);
      if(lift>.15)k.line([[dx-45,yy+32],[dx-26,yy+28]],color,5,{alpha:.7*lift});
      sponge(k,dx,yy,w,{roll});
    }
    if(u>=.95){
      k.circle(0,-105,11,'#bd214e',{stroke:'#71153b',width:2});
      k.line([[1,-112],[6,-125],[13,-129]],'#3a743a',4);
    }
  });
}

// Glass and controls fitted over the library rotisserie's casing.
export function bakeOven(k,x,y,who,rise){
  k.layer({x,y},()=>{
    place(k,'prop.rotisserie-oven',0,0);
    k.rr(-114,-361,228,50,8,'#3d273c',{stroke:'#2f1930',width:4});
    k.text(who.lane,-35,-329,{...mono,size:21,fill:who.color});
    for(const cx of [54,86]){
      k.circle(cx,-336,11,'#eed0a1',{stroke:'#191428',width:3});
      k.line([[cx,-344],[cx,-337]],'#2f1930',3);
    }
    k.rr(-113,-301,226,281,9,'#302037',{stroke:'#4e2a32',width:4});
    k.rr(-98,-251,196,197,7,k.rad(0,-151,155,'#bc6435','#51253c','#2f172d'));
    for(let i=0;i<4;i++)k.line([[-93,-77+8*i],[93,-77+8*i]],'#cc9c71',2,{alpha:.5});
    k.layer({x:0,y:-80,scale:.68,sy:rise},()=>sponge(k,0,0,210,{glaze:false}));
    k.poly([[-98,-251],[-48,-251],[51,-54],[20,-54]],'#fff0d1',{alpha:.15});
    k.rr(-83,-275,166,14,6,'#dbad98',{stroke:'#40233e',width:3});
    k.circle(0,-37,6,'#ff8641');
  });
}

// The village hall's embroidered first prize.
export function teaTowel(k,x,y){
  k.layer({x,y,rot:-7},()=>{
    k.ellipse(0,22,85,13,'#572e3c66');
    k.poly([[-75,-9],[51,-9],[75,17],[-61,22]],'#d2b5ad',{stroke:'#704657',width:3});
    k.poly([[-76,-23],[46,-25],[70,6],[-61,12]],'#fff2dc',{stroke:'#704657',width:3});
    for(const dx of [0,8])k.line([[-66+dx,-23],[-51+dx,11]],'#bc466b',3);
    k.text('B',11,6,{font:'DejaVu Serif',italic:true,size:29,fill:'#bc466b',small:true});
    for(let i=0;i<15;i++)k.line([[-59+i*8,20],[-57+i*8,25]],'#f4d4bd',2);
  });
}

// Top-down mixing insert with a batter ribbon and a gloved grip.
export function mixBowl(k,x,y,scale,angle,color,fold){
  k.layer({x,y,scale},()=>{
    k.ellipse(9,15,197,175,'#52273965');
    k.circle(0,0,178,'#a06992',{stroke:'#522941',width:5});
    k.circle(0,0,165,k.lin(-120,-120,150,150,'#ffeff2','#9e749f'),{stroke:'#fff3ef',width:7});
    k.circle(0,0,142,'#f4c57e',{stroke:'#b07452',width:4});
    for(let i=0;i<22;i++){
      const a=k.rnd(i,3)*Math.PI*2,r=125*Math.sqrt(k.rnd(i,4));
      k.circle(Math.cos(a)*r,Math.sin(a)*r,2+k.rnd(i,9)*3,'#ffe5b1',{alpha:.85});
    }
    k.layer({rot:angle},()=>{
      k.arc(0,0,110,8,295,{stroke:'#e2a365',width:10});
      k.arc(0,0,94,28,308,{stroke:'#ffe1a2',width:9});
      k.arc(0,0,72,32,265,{stroke:'#e8a260',width:5});
      k.layer({x:76,y:-24,rot:30},()=>{
        if(fold)k.rr(-36,-32,66,55,12,'#f3819d',{stroke:'#743456',width:4});
        else for(const ry of [9,16,24])k.ellipse(-13,0,41,ry,null,{stroke:'#84749a',width:4});
        k.rr(17,-7,131,14,6,'#a086aa',{stroke:'#583e60',width:3});
        k.rr(112,-22,105,45,17,color,{stroke:INK,width:3});
        k.rr(91,-21,53,41,14,'#fff0db',{stroke:'#a56758',width:2});
        for(let i=0;i<3;i++)k.line([[98, -11+i*9],[118,-11+i*9]],'#d89c87',2);
      });
    });
  });
}

// Digital bake timer. The last frame holds the exact judge's clock.
export function timer(k,x,y,scale,clock,tag,color,done){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,96,220,19,'#100c2880');
    k.rr(-190,-106,380,204,30,k.lin(0,-106,0,98,'#ffe5c3','#d2a694','#944e70'),{stroke:'#2f1742',width:6});
    k.rr(-174,-91,348,134,14,'#22192e',{stroke:'#fff0d0',width:4});
    k.rr(-158,-77,316,103,8,k.lin(0,-77,0,26,'#071b25','#233c39'));
    k.text('88:88.88',0,1,{...mono,size:62,fill:'#334837',quiet:true});
    k.text(clock,0,1,{...mono,size:62,fill:done?color:'#d5f9a4'});
    k.circle(-141,68,9,done?color:'#804265',{stroke:'#2f1742',width:3});
    k.text(tag,-113,76,{...mono,size:25,align:'left',fill:INK,max:249});
    for(const x of [118,147])k.rr(x,59,19,16,4,'#422344');
  });
}
