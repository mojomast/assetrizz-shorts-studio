import {defineFilm} from '../cine.mjs';
import {banner,farm,host,notebook,printCard} from './field-notes-mara-reed-soil-ph-lime-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './field-notes-mara-reed-soil-ph-lime-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const theme={
  bpm:120,chords:'D G D Bm G Em A D',
  drums:{shaker:'..x...x...x...x.',wood:'......x.......x.'},drumGain:.31,
  parts:[
    {voice:'bass',mode:'fifth',pattern:'x.......x.......',octave:2,length:6,gain:.36},
    {voice:'uke',pattern:'..x...x..x....x.',octave:3,gain:.23,pan:-.24},
    {voice:'pluck',mode:'arp',pattern:'x....x....x...x.',octave:4,gain:.31,pan:.22}
  ]
};
const signature={voice:'whistle',notes:'F#4:4 A4:4 B4:4 D5:4 A4:6 G4:2 E4:4 F#4:4 D4:12',gain:.29};

export default defineFilm({
  id:'field-notes-mara-reed-soil-ph-lime',
  title:'Field Notes with Mara Reed: Soil pH & Liming',
  tagline:'Same pH doesn’t always mean the same lime rate.',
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
      const {place,topic,board,diagram}=lessons[i];
      const line=lines[1+i*linesPerLesson+beat],talking=t>=line.from&&t<line.to;
      farm(k,place,i,elapsed,shot);
      host(k,{talking,elapsed,shot,place});
      banner(k,topic,place);
      notebook(k,board,talking?line.notebookRow:null,elapsed,diagram);
      return;
    }
    if(t<8){
      farm(k,'spreader',0,t,0);
      host(k,{talking:t>=lines[0].from&&t<lines[0].to,elapsed:t,shot:0,place:'spreader'});
      banner(k,'SAME pH, SAME LIME RATE?','spreader');
      k.fade(0,.45,{color:'#182e2b'});
    }else if(t<lessonStart){
      farm(k,'spreader',0,t,2);
      printCard(k,{eyebrow:'A GROWER’S NOTEBOOK',title:'Field Notes',sub:'WITH MARA REED  /  SOIL pH & LIMING',
        footer:'FICTION · SYNTHETIC  /  PRACTICAL AGRONOMY',progress:k.p(8,lessonStart,'linear')});
    }else if(t<588){
      farm(k,'tank',9,t-lessonEnd+lessonSeconds,2);
      printCard(k,{eyebrow:'TAKE IT TO THE FIELD',title:'Test. Match. Retest.',sub:'Match the lime rate to the soil test and the product tag.',
        footer:'CHECK RATES AND TIMING WITH YOUR LOCAL EXTENSION OFFICE',progress:k.p(lessonEnd,588,'linear')});
    }else{
      farm(k,'tank',9,t-lessonEnd+lessonSeconds,0);
      k.rr(50,175,610,347,17,'#182e2bf2',{stroke:'#efbd62',width:3});
      k.text('FIELD NOTES',82,238,{align:'left',size:55,font:'Bitter',fill:'#fbefd3'});
      k.text('WITH MARA REED',84,279,{align:'left',size:23,tracking:3,fill:'#efbd62'});
      k.line([[83,308],[603,308]],'#c49d5f',2);
      k.text('An illustrated RizzTV farm special',84,359,{align:'left',size:24,fill:'#fbefd3'});
      k.text('Original music • Captioned dialogue',84,407,{align:'left',size:22,fill:'#fbefd3'});
      k.text('FICTION · SYNTHETIC',84,470,{align:'left',size:20,tracking:3,fill:'#b5ce8e'});
      k.fade(598,600,{out:true,color:'#182e2b'});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.12,{fadeOut:1.7});
    s.music({...theme,melody:[signature]},{from:0,to:lessonStart,gain:.42});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=8?'G D Em D G A D D':i%2?'Bm G D A Bm Em A D':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.25,fadeIn:.1,fadeOut:.22});
      s.q('paper_rustle',from,{gain:.12,pan:.24,rate:place==='bench'?.92:1.1});
    });
    s.music({...theme,chords:'D G D A Bm G A D',melody:[signature]},{from:lessonEnd,to:598,gain:.39});
    s.music({...theme,chords:'D',drums:{},parts:[{voice:'uke',pattern:'x...............',length:12,gain:.35}]},
      {from:598,to:seconds,gain:.29,fadeOut:.8});
  }
});
