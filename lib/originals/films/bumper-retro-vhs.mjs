// RizzTV station ident: a worn tape fights its tracking until the logo snaps sharp.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';

const PLAY=.7,LOCK=4.4,STRIPES=['#ff3f6c','#ff7a3d','#ffc23d','#3ad1c9','#4a6cff'];

// How far the picture is from tracking: 1 is hopeless, 0 is locked.
export const wobble=t=>t>=LOCK?0:clamp((LOCK-t)/(LOCK-PLAY))**.8;

function logo(k){
  k.bg(k.lin(0,0,0,720,'#150a33','#3b1157','#12061f'));
  for(let i=-10;i<=10;i++)k.line([[640+i*40,520],[640+i*230,760]],'#c04cff',2,{alpha:.45});
  for(let i=0;i<7;i++){const q=((i+k.t*.7)%7)/7,y=520+q*q*230;k.rect(0,y,1280,2,'#c04cff',{alpha:q*.7})}
  k.circle(640,290,235,k.lin(0,60,0,520,'#ffd23f','#ff3f6c'));
  for(let i=0;i<6;i++)k.rect(390,330+i*31,500,4+i*2.6,'#2a0e4a');
  STRIPES.forEach((c,i)=>{const u=ease.expoOut(clamp((k.t-LOCK-i*.07)/.6)),y=418+i*19;k.rect(k.t<LOCK?0:640-640*u,y,k.t<LOCK?1280:1280*u,13,c)});
  const word={size:250,font:'Archivo Black',weight:400,italic:true,max:1000,quiet:true};
  for(let d=14;d>0;d-=2)k.text('RizzTV',628+d,405+d,{...word,fill:'#2a0e4a'});
  k.text('RizzTV',628,405,{...word,fill:k.lin(0,-190,0,10,[0,'#ffffff'],[.48,'#8fe8ff'],[.52,'#3b2b9a'],[.75,'#ff5fae'],[1,'#ffe08a']),stroke:'#ffffff',width:5});
}
// The logo cut into bands that slide sideways, with a fat tracking bar rolling through.
function tape(k,amount){
  if(!amount)return logo(k);
  const h=20,bar=(k.t*310)%900-90;
  for(let i=0,y=0;y<720;i++,y+=h){
    const near=Math.max(0,1-Math.abs(y-bar)/80),step=Math.floor(k.t*14);
    const dx=amount*(Math.sin(y*.021+k.t*11)*70+(rnd(i,step)-.5)*60+near*190*Math.sin(k.t*23+i));
    k.layer({clip:[0,y,1280,h+1]},()=>{k.rect(0,y,1280,h+1,'#12061f');k.layer({x:dx},logo)});
  }
  for(let i=0;i<260;i++){const s=Math.floor(k.t*20),y=bar+(rnd(i,s)-.5)*80;k.rect(rnd(i,s+1)*1280,y,8+rnd(i,s+2)*50,2.5,'#ffffff',{alpha:amount*(.3+rnd(i,3)*.6)})}
}
function osd(k){
  const o={size:44,font:'Courier 10 Pitch',fill:'#eafff0',align:'left',stroke:'#000',width:5};
  if(k.t<LOCK+.9){
    k.poly([[96,86],[96,122],[126,104]],'#eafff0',{stroke:'#000',width:4});k.text('PLAY',142,118,o);
    const u=ease.inOut(clamp((k.t-1.6)/(LOCK-1.6)));
    k.text(k.t<LOCK?'TRACKING':'LOCKED',640,600,{...o,size:36,align:'center'});
    for(let i=0;i<24;i++)k.rect(352+i*24,618,16,28,i<=u*23?'#7dff9a':'#ffffff30');
  }
}

export default defineFilm({
  id:'bumper-retro-vhs',title:'RIZZTV: TRACKING',tagline:'Adjusted for your viewing pleasure.',seconds:8,format:'bumper',
  lines:[{from:5.3,to:8,who:null,text:'Picture perfect. Stay right there.'}],
  draw(k){
    if(k.t<PLAY){
      k.bg('#1426c8');k.text('NO SIGNAL',640,380,{size:64,font:'Courier 10 Pitch',fill:'#eafff0',quiet:true});
    }else{
      const amount=wobble(k.t),zoom=1+.06*ease.inOut(clamp((k.t-LOCK)/3.6))+(k.t>=LOCK?.08*(1-ease.expoOut(clamp((k.t-LOCK)/.5))):0);
      k.cam({zoom},()=>tape(k,amount));
      if(amount>.03)k.aberration(4+amount*16);
      for(const [i,[x,y]] of [[250,190],[1035,150],[1010,370],[235,350]].entries()){
        const u=clamp((k.t-LOCK-.15-i*.22)/.7);
        if(u>0&&u<1)k.star(x,y,44*Math.sin(u*Math.PI),'#ffffff',{points:4,inner:.18,rot:u*90});
      }
      k.ring(640,330,LOCK,{color:'#ffffff',r:700,dur:.7,width:18});
    }
    osd(k);
    k.scanlines(.14);k.vignette(.5);k.grain(.1+wobble(k.t)*.22);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
    k.captionStyle={y:672,size:36,bg:'#12061fd8'};
  },
  sound(s){
    s.q('clipboard_clack',.1,{gain:.6,rate:.6});s.bed('station_offair_hum',0,PLAY,.25);
    s.q('station_channel_switch',PLAY,{gain:.5});
    s.bed('hold_music',PLAY,1.4,.05);
    // warbling tape: the same little phrase, slightly out of tune until it locks
    s.music({bpm:96,chords:'Dm Bb Gm A',drums:{kick:'x.......x.......',snare:'....-.......-...'},parts:[{voice:'organ',pattern:'x.......x.......',length:7,gain:.3},{voice:'bass',mode:'arp',octave:2,pattern:'x...x...x...x...',length:3}]},{from:PLAY,to:LOCK-.2,gain:.34,fadeIn:.5,fadeOut:.1});
    for(const [i,at] of [1.3,2.05,2.8,3.45].entries())s.q('radio_squelch',at,{gain:.3-i*.05,rate:.8+i*.12,pan:i%2?.4:-.4});
    s.q('reverse_swell',3.4,{gain:.4});
    s.q('impact_boom',LOCK,{gain:.35});s.q('commercial_sparkle',LOCK+.15,{gain:.5});
    s.music({bpm:120,chords:'D G A D',drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.',gain:.5},{voice:'pad',pattern:'x...............',length:15,gain:.35}]},{from:LOCK,to:6.4,gain:.42});
    s.music({bpm:120,chords:'D',melody:[{voice:'saw',notes:'A4:2 D5:2 F#5:3 E5:1 A5:12',gain:.3},{voice:'bell',notes:'A5:2 D6:2 F#6:3 E6:1 A6:12',gain:.3}],parts:[{voice:'pad',pattern:'x...............',length:18,gain:.45}]},{from:5.5,to:8,gain:.55,fadeOut:.4});
  }
});
