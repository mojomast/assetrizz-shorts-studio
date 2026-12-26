import {defineFilm} from '../cine.mjs';
import {host,printCard} from './field-notes-mara-reed-art.mjs';
import {banner,farm,notebook} from './field-notes-mara-reed-phosphorus-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './field-notes-mara-reed-phosphorus-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const theme={
  bpm:116,chords:'Dadd9 G D Bm G D A D',
  drums:{shaker:'..x...x...x...x.',wood:'............x...'},drumGain:.35,
  parts:[
    {voice:'bass',mode:'fifth',pattern:'x.......x.......',octave:2,length:6,gain:.36},
    {voice:'uke',pattern:'..x...x...x...x.',octave:3,gain:.23,pan:-.24},
    {voice:'pluck',mode:'arp',pattern:'x.....x...x.....',octave:4,gain:.32,pan:.22}
  ]
};
const signature={voice:'whistle',notes:'F#4:4 A4:4 D5:6 B4:2 A4:4 F#4:4 E4:8 D4:12',gain:.28};

export default defineFilm({
  id:'field-notes-mara-reed-phosphorus',
  title:'Field Notes with Mara Reed: Phosphorus',
  tagline:'Good phosphorus stays near the roots, not in the creek.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{mara:{name:'Mara Reed'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:664,size:29,fill:'#fff4d9',accent:'#efbd62',bg:'#182e2bf4'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=[0,1,2,0,1,2,0][beat];
      const lesson=lessons[i];
      const line=lines[1+i*linesPerLesson+beat],talking=t<line.to;
      farm(k,lesson.place,i,elapsed,shot);
      host(k,{talking,elapsed,shot,place:lesson.place==='lab'?'bench':lesson.place});
      banner(k,lesson.topic,lesson.place);
      notebook(k,lesson.board,talking?line.notebookRow:null,elapsed,i);
      return;
    }
    if(t<8){
      farm(k,'planter',0,t,0);
      host(k,{talking:t>=1&&t<7.5,elapsed:t,shot:0,place:'planter'});
      banner(k,'WHY DOES PHOSPHORUS LOCK UP?','planter');
      k.fade(0,.45,{color:'#182e2b'});
    }else if(t<lessonStart){
      farm(k,'planter',0,t,2);
      printCard(k,{eyebrow:'A GROWER’S NOTEBOOK',title:'Field Notes',sub:'WITH MARA REED  /  THE PHOSPHORUS EPISODE',
        footer:'FICTION · SYNTHETIC  /  PRACTICAL AGRONOMY',progress:k.p(8,lessonStart,'linear')});
    }else if(t<588){
      farm(k,'buffer',9,t-lessonEnd+lessonSeconds,2);
      printCard(k,{eyebrow:'TAKE IT TO THE FIELD',title:'Test. Band. Protect.',sub:'Put phosphorus where roots can reach it and creeks cannot.',
        footer:'CHECK RATES AND EXTRACTANTS WITH YOUR LOCAL EXTENSION OFFICE',progress:k.p(lessonEnd,588,'linear')});
    }else{
      farm(k,'buffer',9,t-lessonEnd+lessonSeconds,0);
      k.rr(50,175,610,347,17,'#182e2bf2',{stroke:'#efbd62',width:3});
      k.text('FIELD NOTES',82,238,{align:'left',size:55,font:'Bitter',fill:'#fbefd3'});
      k.text('WITH MARA REED  /  PHOSPHORUS',84,279,{align:'left',size:21,tracking:2,fill:'#efbd62'});
      k.line([[83,308],[603,308]],'#c49d5f',2);
      k.text('An illustrated RizzTV farm special',84,359,{align:'left',size:24,fill:'#fbefd3'});
      k.text('Original music • Captioned dialogue',84,407,{align:'left',size:22,fill:'#fbefd3'});
      k.text('FICTION · SYNTHETIC',84,470,{align:'left',size:20,tracking:3,fill:'#b5ce8e'});
      k.fade(598,600,{out:true,color:'#182e2b'});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.12,{fadeOut:1.7});
    s.music({...theme,melody:[signature]},{from:0,to:lessonStart,gain:.41});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=8?'G D Em7 D G A D D':i%2?'Bm G D A Bm G A D':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.25,fadeIn:.1,fadeOut:.22});
      s.q('paper_rustle',from,{gain:.12,pan:.24,rate:place==='lab'?.92:1.1});
    });
    s.music({...theme,chords:'D G D A D G A D',melody:[signature]},{from:lessonEnd,to:598,gain:.38});
    s.music({...theme,chords:'D',parts:[{voice:'uke',pattern:'x...............',length:12,gain:.35}]},
      {from:598,to:seconds,gain:.29,fadeOut:.8});
  }
});
