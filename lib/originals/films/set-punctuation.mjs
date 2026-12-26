// Kinetic typography: the characters are the characters.
import {anthology,prog} from '../anthology.mjs';
import {mix,rnd} from '../cine.mjs';
const A='Anton',L='Lora';
const glyph=(k,ch,x,y,size,fill,{rot=0,sx=1,sy=1,font=L,eyes=false}={})=>k.layer({x,y,rot,sx,sy},()=>{k.text(ch,0,0,{size,font,fill,small:true,weight:700});if(eyes){for(const d of [-.075,.075]){k.circle(d*size,-size*.5,size*.05,'#fff');k.circle(d*size+size*.012,-size*.49,size*.025,'#111')}}});
const big=(k,u,a,b,text,y,o={})=>{if(u<a||u>b)return;const q=prog(u,a,a+.35,'back');k.text(text,640,y,{size:64,font:A,weight:400,max:1100,scale:q,...o})};

const comma={title:'The Comma Takes a Holiday',
  lines:[[3.2,7,'After centuries of service, the comma left.'],[8,12.5,'Sentences began to run into each other.'],[14,18,'Families were confused at dinner.'],[19.5,24,'She sent one postcard. No punctuation.'],[25,29.3,'She came back tanned and slightly curvier.']],
  draw(k,u){const beach=u>19&&u<25;k.bg(beach?'#7fd3d8':'#f3ede1');if(beach){k.rect(0,470,1280,250,'#f2d9a0');k.circle(1050,150,70,'#ffdc5c')}
    big(k,u,8,13.8,'LETS EAT GRANDMA',260,{fill:'#c8372d'});big(k,u,14,18.8,'I LOVE COOKING MY DOG AND NAPS',260,{fill:'#c8372d'});
    big(k,u,19.6,24.8,'weather good having time wish',260,{fill:'#13505b',font:L,weight:400});
    if(u>25)big(k,u,25.3,30,'LET’S EAT, GRANDMA',260,{fill:'#1c6b45'});
    const x=u<8?mix(640,1500,prog(u,4.5,7.8,'in')):beach?mix(300,520,prog(u,19,25)):u>24.9?mix(-200,640,prog(u,24.9,26.5,'out')):-500;
    const bob=Math.abs(Math.sin(u*6))*(u<8||u>24.9&&u<26.5?26:4);glyph(k,',',x,520-bob,u>25?420:340,u>25?'#b86a3c':'#1b2229',{eyes:false,rot:beach?-62:0});
    k.circle(x-8,420-bob-(beach?-30:0),9,'#111');k.circle(x+22,420-bob-(beach?-30:0),9,'#111');if(u>4.5&&u<8){k.rr(x-140,500-bob,80,66,10,'#9c5b2e');k.arc(x-100,500-bob,20,-90,90,{stroke:'#9c5b2e',width:8})}},
  sound(s,t){s.music({bpm:108,swing:.3,chords:'Cmaj7 A7 Dm7 G7',drums:{shaker:'x.x.x.x.',snap:'....x.......x...'},parts:[{voice:'bass',pattern:'x...x...x...x...',mode:'arp',octave:2,gain:.45},{voice:'piano',pattern:'..x...x.',octave:4,gain:.3}]},{from:t,to:t+19,fadeOut:.3});
    s.bed('water_slosh',t+19,t+25,.2);s.music({bpm:96,chords:'F G C C',parts:[{voice:'uke',pattern:'x.xx.xx.',octave:4,gain:.5}]},{from:t+19,to:t+30,fadeOut:.8});[8,14,25.3].forEach(a=>s.q('commercial_pop',t+a,{gain:.4}))}};

const bang={title:'Exclamation Management',
  lines:[[3.2,7,'This is Gary. Gary only knows one volume.'],[8.5,12.5,'His counsellor is a full stop.'],[14,18,'“Breathe in,” she says. “End calmly.”'],[19.5,23.5,'He holds it for almost four seconds.'],[25,29.3,'Some people are simply like this.']],
  draw(k,u){const loud=u<8||u>23.6;k.bg(loud?'#ff4a2e':'#cfe3d8');const sh=loud?Math.sin(u*47)*9:0;
    const gx=u<8?640:430,calm=prog(u,14,18,'inOut')*(1-prog(u,23.3,23.6));glyph(k,'!',gx+sh,500,380-calm*90,loud?'#fff':'#c8372d',{font:A,rot:loud?Math.sin(u*9)*8:0,sy:1+Math.sin(u*(loud?14:2))*.04});
    k.circle(gx-18+sh,270+calm*70,10,'#111');k.circle(gx+18+sh,270+calm*70,10,'#111');
    if(u>8&&u<23.6){k.circle(860,420,74,'#2b4a5e');k.circle(836,404,9,'#fff');k.circle(884,404,9,'#fff');k.arc(860,420,28,130,230,{stroke:'#fff',width:6});k.rr(792,496,136,14,7,'#7a5a43')}
    if(u>3&&u<8)big(k,u,3.2,8,'MORNING!!! COFFEE!!! YES!!!',140,{fill:'#fff'});
    if(u>19.5&&u<23.5){k.bar?.(440,150,400,30,prog(u,19.5,23.4,'linear'),{fill:'#2b4a5e'});k.text(String(Math.floor(u-19.5))+' s',640,130,{size:44,font:A,weight:400,fill:'#2b4a5e',small:true})}
    if(u>23.6)big(k,u,23.7,30,'ANYWAY!!!!',180,{fill:'#fff',size:120});if(u>25)for(let i=0;i<22;i++)glyph(k,'!',rnd(i)*1280,((u-25)*(160+rnd(i,1)*260)+rnd(i,2)*500)%760,60+rnd(i,3)*50,'#ffd23f',{font:A,rot:rnd(i,4)*60-30})},
  sound(s,t){s.music({bpm:168,chords:'E F E F',drums:{kick:'x.x.x.x.',snare:'..x...x.'},parts:[{voice:'brass',pattern:'x..x..x.',octave:4,gain:.35}]},{from:t,to:t+8,gain:.4});
    s.music({bpm:62,chords:'Fmaj7 Cmaj7',parts:[{voice:'pad',pattern:'x...............',length:16,octave:4,gain:.6},{voice:'bell',pattern:'x.......',mode:'arp',octave:5,gain:.25}]},{from:t+8,to:t+23.6});
    s.music({bpm:176,chords:'A D E A',drums:{kick:'x.x.x.x.',snare:'..x...x.',crash:'x...............................'},parts:[{voice:'brass',pattern:'x.x.x.x.',octave:4,gain:.35}]},{from:t+23.6,to:t+30,gain:.45,fadeOut:.5});s.q('gameshow_buzzer',t+23.5,{gain:.3})}};

const semi={title:'Semicolon Seeks Someone',
  lines:[[3.2,7,'Semicolon. Sophisticated; rarely used.'],[8.5,12.5,'First date: a question mark. Too many.'],[14,18,'Second: an ellipsis. Never finished...'],[19.5,23.5,'Third: an ampersand. Came with a friend.'],[25,29.3,'Now happy with an apostrophe; very clingy.']],
  draw(k,u){const nights=[['#241a38',0],['#3a2447',8.3],['#1f3347',13.8],['#40202f',19.3],['#f5d6c2',24.7]];const bg=nights.filter(n=>u>=n[1]).at(-1)[0];k.bg(bg);const light=u>=24.7;
    k.rect(0,500,1280,220,light?'#e2b59d':'#160f24');if(!light){k.circle(640,430,16,'#ffd27a');k.circle(640,430,70,'#ffd27a22');k.rr(630,444,20,60,6,'#c9b08a')}
    const ink=light?'#5a1f3a':'#f7e9ff';glyph(k,';',400,470,330,ink,{rot:Math.sin(u*1.4)*3});k.circle(392,250,9,ink);k.circle(428,250,9,ink);
    const date=(a,b,ch,extra)=>{if(u<a||u>b)return;const x=mix(1400,880,prog(u,a,a+.8,'back'));glyph(k,ch,x,470,300,'#ffb86b',{rot:extra??0});const ey=ch==='…'?410:240;k.circle(x-18,ey,9,'#ffb86b');k.circle(x+18,ey,9,'#ffb86b')};
    date(8.3,13.8,'?',Math.sin(u*5)*9);date(13.8,19.3,'…');date(19.3,24.7,'&');if(u>19.3&&u<24.7)glyph(k,'&',1100,470,180,'#8fd0ff');
    if(u>8.3&&u<13.8)for(let i=0;i<7;i++)if(u>9+i*.4)glyph(k,'?',720+rnd(i)*440,110+rnd(i,1)*160,50+rnd(i,2)*40,'#ffb86b');
    if(u>25){const x=mix(1300,540,prog(u,25,26.5,'out'));glyph(k,'’',x,420,300,'#c8372d',{rot:-12});for(let i=0;i<6;i++){const v=(u*.3+i/6)%1;glyph(k,'♥',470+Math.sin(i*4+u)*60,300-v*220,44,'#d43d6b')}}},
  sound(s,t){s.music({bpm:88,swing:.25,chords:'Dm7 G7 Cmaj7 A7',drums:{shaker:'x..xx..x'},parts:[{voice:'bass',pattern:'x.....x.x.......',mode:'arp',octave:2,gain:.45},{voice:'piano',pattern:'x.........x.....',octave:4,gain:.4}],melody:[{voice:'brass',notes:'A4:12 C5:4 B4:12 -:4 E5:8 D5:8 C#5:16',gain:.2,loop:true}]},{from:t,to:t+24.7,fadeOut:.4});
    s.music({bpm:100,chords:'C Am F G',parts:[{voice:'marimba',pattern:'x.x.x.x.',mode:'arp',octave:5,gain:.4}]},{from:t+24.7,to:t+30,fadeOut:1});[8.3,13.8,19.3].forEach(a=>s.q('door_knock',t+a,{gain:.3}))}};

export default anthology({id:'set-punctuation',title:'PUNCTUATION LIVES',tagline:'The little marks have been through a lot.',segments:[comma,bang,semi],
  captionStyle:{fill:'#ffffff',bg:'#111111ee',accent:'#ffd23f',size:30},
  card(k,title,i,u){const a=prog(u,2.3,2.8,'in');k.layer({x:-a*1300},()=>{k.bg(['#1b2229','#c8372d','#2b1f45'][i]);glyph(k,[',','!',';'][i],1040,520,620,'#ffffff22',{font:L});k.kinetic(title,640,370,{start:k.t-u+.1,size:86,font:A,weight:400,style:'slam',maxWidth:900,stagger:.14})})}});
