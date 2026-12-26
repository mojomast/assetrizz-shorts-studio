import {defineFilm} from '../cine.mjs';
import {banner,credits,host,notebook,orchard,printCard} from './grafted-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './grafted-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const shots=[0,1,2,0,2,1,0];
const theme={
  bpm:120,chords:'D Bm G D Em7 G A D',
  drums:{wood:'...x........x...',shaker:'......x...x...x.'},drumGain:.26,
  parts:[
    {voice:'bass',mode:'root',pattern:'x.........x.....',octave:2,length:5,gain:.32},
    {voice:'pluck',mode:'arp',pattern:'x..x..x...x..x..',octave:4,length:3,gain:.29,pan:-.22},
    {voice:'uke',pattern:'....x.......x...',octave:3,gain:.21,pan:.29}
  ]
};
const motif={voice:'marimba',notes:'A4:3 F#4:3 D4:2 E4:4 F#4:4 B4:3 A4:3 F#4:2 E4:4 D4:12',gain:.32};

export default defineFilm({
  id:'grafted',
  title:'Grafted with Silas Vance',
  tagline:'Line up the green ring, keep the knife sharp, and let the tree heal.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{silas:{name:'Silas Vance'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:669,size:28,fill:'#faf0dc',accent:'#e3a84f',bg:'#292820f2'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=shots[beat],lesson=lessons[i];
      const line=lines[1+i*linesPerLesson+beat],talking=t>=line.from&&t<line.to;
      orchard(k,lesson.place,i,elapsed,shot);
      host(k,{talking,elapsed,shot,place:lesson.place});
      banner(k,lesson.topic,lesson.place);
      notebook(k,lesson.board,talking?line.notebookRow:null,elapsed,i);
    }else if(t<8){
      orchard(k,'orchard',0,t,0);
      host(k,{talking:t>=lines[0].from&&t<lines[0].to,elapsed:t,shot:0,place:'orchard'});
      banner(k,'HOW DO TWO STICKS BECOME ONE?','orchard');
      k.fade(0,.45,{color:'#292820'});
    }else if(t<lessonStart){
      orchard(k,'orchard',0,t,2);
      printCard(k,{eyebrow:'AN ORCHARD FIELD GUIDE',title:'Grafted',sub:'WITH SILAS VANCE  /  MAKING THE CUT',
        footer:'FICTION · SYNTHETIC  /  PRACTICAL ORCHARD WORK',progress:k.p(8,lessonStart,'linear')});
    }else if(t<588){
      orchard(k,'tractor',9,t-lessonStart-9*lessonSeconds,2);
      printCard(k,{eyebrow:'BACK TO THE ROW',title:'Cut. Fit. Follow up.',sub:'Check the living seam again when the buds open.',
        footer:'ASK YOUR LOCAL EXTENSION OFFICE ABOUT STOCKS AND TIMING',progress:k.p(lessonEnd,588,'linear'),closing:true});
    }else{
      orchard(k,'tractor',9,t-lessonStart-9*lessonSeconds+8,0);
      credits(k);
      k.fade(598,seconds,{out:true,color:'#292820'});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.12,{fadeOut:1.7});
    s.music({...theme,melody:[motif]},{from:0,to:lessonStart,gain:.4});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i===8?'Bm G D A Bm G Asus4 A':i%2?'G D A Bm Em7 G A D':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.25,fadeIn:.1,fadeOut:.24});
      s.q('paper_rustle',from,{gain:.11,pan:.22,rate:place==='bench'?1.16:.94});
    });
    s.music({...theme,chords:'G D Bm A Em7 G A D',melody:[motif]},{from:lessonEnd,to:598,gain:.38});
    s.music({bpm:120,chords:'D',parts:[{voice:'pluck',pattern:'x...............',length:15,gain:.42}]},
      {from:598,to:seconds,gain:.29,fadeOut:.8});
  }
});
