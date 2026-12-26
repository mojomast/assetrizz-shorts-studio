import {defineFilm} from '../cine.mjs';
import {banner,card,comb,host,visitor,yard} from './hive-minded-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './hive-minded-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const theme={
  bpm:108,chords:'D Bm G A D G Em A',
  drums:{wood:'....x.......x...',shaker:'x.x.x.x.x.x.x.x.'},drumGain:.24,
  parts:[
    {voice:'bass',mode:'fifth',pattern:'x.......x.......',octave:2,length:6,gain:.34},
    {voice:'marimba',mode:'arp',pattern:'x..x..x...x.x...',octave:4,gain:.28,pan:.24},
    {voice:'uke',pattern:'..x...x...x...x.',octave:3,gain:.2,pan:-.22}
  ]
};
const signature={voice:'bell',notes:'F#5:4 A5:4 D6:6 B5:2 A5:4 F#5:4 E5:8 D5:12',gain:.22};

export default defineFilm({
  id:'hive-minded',
  title:'Hive Minded with Augie Penrose',
  tagline:'Look closely. Count honestly. Leave them enough.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{augie:{name:'Augie Penrose'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:664,size:29,fill:'#fff6dc',accent:'#ffd36b',bg:'#3b2d24f4'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=[0,1,2,0,2,1,0][beat];
      const {place,topic,board}=lessons[i],line=lines[1+i*linesPerLesson+beat],talking=t<line.to;
      yard(k,place,elapsed,shot);
      host(k,{talking,elapsed,shot,place});
      banner(k,topic,place);
      card(k,board,talking?line.cardRow:null,elapsed,i);
      return;
    }
    if(t<8){
      yard(k,'apiary',t,0);
      host(k,{talking:t>=1&&t<7.5,elapsed:t,shot:0,place:'inspect'});
      banner(k,'IS YOUR COLONY REALLY OK?','apiary');
      k.fade(0,.45,{color:'#3b2d24'});
    }else if(t<lessonStart){
      yard(k,'apiary',t,2);
      k.rr(61,62,640,370,24,'#3b2d24f2',{stroke:'#f2ae30',width:4});
      comb(k,96,94,15,9);
      k.text('A BEEKEEPER’S FIELD SCHOOL',381,129,{size:21,fill:'#ffd36b',tracking:3});
      k.text('HIVE MINDED',381,235,{size:88,font:'Anton',weight:400,fill:'#fff6dc'});
      k.text('WITH AUGIE PENROSE',381,297,{size:31,fill:'#f2ae30',tracking:2});
      k.line([[141,328],[141+480*k.p(8,lessonStart,'linear'),328]],'#f2ae30',4);
      k.text('FICTION · SYNTHETIC',381,378,{size:22,fill:'#fff6dc',tracking:3});
    }else if(t<588){
      yard(k,'truck',t,0);
      k.rr(61,62,640,394,24,'#3b2d24f2',{stroke:'#f2ae30',width:4});
      k.text('BEFORE YOU CLOSE THE LID',381,125,{size:26,fill:'#ffd36b',tracking:2});
      ['Look for brood and food','Count mites, then count again','Make room before swarm season','Harvest dry, leave enough'].forEach((row,i)=>
        k.text(row,381,192+i*55,{size:30,font:'Bitter',fill:'#fff6dc',alpha:k.p(lessonEnd+i*.7,lessonEnd+.5+i*.7)}));
      k.text('Treat by the label and your local law',381,418,{size:22,fill:'#f2ae30'});
    }else{
      yard(k,'apiary',t,0);
      k.rr(61,62,560,370,24,'#3b2d24f2',{stroke:'#f2ae30',width:4});
      comb(k,96,94,13,9);
      k.text('HIVE MINDED',101,158,{align:'left',size:68,font:'Anton',weight:400,fill:'#fff6dc'});
      k.text('WITH AUGIE PENROSE',103,203,{align:'left',size:24,fill:'#f2ae30',tracking:3});
      k.line([[103,230],[567,230]],'#f2ae30',2);
      k.text('An illustrated RizzTV bee-yard special',103,277,{align:'left',size:23,fill:'#fff6dc'});
      k.text('Original music • Captioned dialogue',103,321,{align:'left',size:23,fill:'#fff6dc'});
      k.text('FICTION · SYNTHETIC',103,385,{align:'left',size:21,tracking:3,fill:'#ffd36b'});
      k.fade(598.8,600,{out:true,color:'#3b2d24'});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.1,{fadeOut:1.7});
    s.music({...theme,melody:[signature]},{from:0,to:lessonStart,gain:.42});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=7?'G A F#m Bm G A D D':i%2?'Bm G D A Bm G Em A':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.24,fadeIn:.1,fadeOut:.22});
      s.q('paper_rustle',from,{gain:.12,pan:.24});
      // Far-off knocks while the unmentioned visitor is attached to something.
      for(let t=from;t<from+lessonSeconds;t+=2)if(visitor(place,t).pressed)
        s.q('carton_thump',t,{gain:.045,pan:.55,rate:place==='truck'?.8:1.25});
    });
    s.music({...theme,melody:[signature]},{from:lessonEnd,to:596,gain:.39});
    s.music({...theme,chords:'D',drums:{},parts:[{voice:'marimba',pattern:'x...............',length:14,gain:.4}]},
      {from:596,to:seconds,gain:.34,fadeOut:1});
  }
});
