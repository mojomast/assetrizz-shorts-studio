import {defineFilm} from '../cine.mjs';
import {banner,card,credits,host,logbook,palette,pond} from './still-waters-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './still-waters-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const titleAt=8,creditsAt=588;
const {deep,paper,gold}=palette;
const theme={
  bpm:103,swing:.08,chords:'Dm7 Bb F C Dm7 Gm Bb A',
  parts:[
    {voice:'piano',mode:'chord',pattern:'x.....x.........',octave:3,length:7,gain:.29,pan:-.22},
    {voice:'marimba',mode:'arp',pattern:'x..x...x..x.....',octave:4,length:3,gain:.3,pan:.25},
    {voice:'pad',mode:'chord',pattern:'x...............',octave:3,length:15,gain:.23}
  ]
};
const signal={voice:'bell',notes:'F5:4 A5:3 G5:5 D5:8 A4:4 D5:12',gain:.27,pan:.12};

export default defineFilm({
  id:'still-waters',
  title:'Still Waters with Owen Halvorsen',
  tagline:'What you can’t see from shore.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{owen:{name:'Owen Halvorsen'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:681,size:25,fill:paper,accent:gold,bg:'#102d39f4'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=[0,1,2,0,2,1,0][beat];
      const {place,topic,board}=lessons[i];
      const line=lines[1+i*linesPerLesson+beat],talking=t<line.to;
      pond(k,place,i,elapsed,shot);
      host(k,{talking,elapsed,shot,place,lesson:i});
      banner(k,topic,place);
      logbook(k,board,talking?line.notebookRow:null,elapsed,i);
      return;
    }
    if(t<titleAt){
      const {from,to}=lines[0];
      pond(k,'dock',0,t,0);
      host(k,{talking:t>=from&&t<to,elapsed:t,shot:0,place:'dock'});
      banner(k,'WHAT THE SURFACE HIDES','dock');
      k.fade(0,.48,{color:deep});
    }else if(t<lessonStart){
      pond(k,'dock',0,t,2);
      card(k,{eyebrow:'THE BACKYARD POND SPECIAL',title:'Still Waters',sub:'WITH OWEN HALVORSEN',
        footer:'FICTION · SYNTHETIC / PRACTICAL POND CHEMISTRY',progress:k.p(titleAt,lessonStart,'linear')});
    }else if(t<creditsAt){
      pond(k,'windmill',9,t-lessonEnd+lessonSeconds,2);
      card(k,{eyebrow:'THE SHORELINE CHECK',title:'Time. Depth. Weather.',sub:'The best reading is the one you can compare.',
        footer:'ASK YOUR LOCAL EXTENSION OFFICE FOR POND-SPECIFIC GUIDANCE',progress:k.p(lessonEnd,creditsAt,'linear')});
    }else{
      pond(k,'windmill',9,t-lessonEnd+lessonSeconds,0);
      credits(k);
      k.fade(598,600,{out:true,color:deep});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.085,{fadeOut:2});
    s.bed('water_slosh',0,seconds,.065,{fadeOut:2.2});
    s.music({...theme,melody:[signal]},{from:0,to:lessonStart,gain:.49,fadeOut:.26});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=8?'Gm Bb Dm Am Gm Bb A Dm':i%2?'F C Gm Dm Bb F A Dm':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.34,fadeIn:.22,fadeOut:.38});
      s.q('paper_rustle',from,{gain:.095,pan:.29,rate:.96+i*.013});
      if(place==='pumphouse'||place==='paddleboat')s.q('water_splash',from+2.4,{gain:.062,pan:.48,rate:.83});
      if(place==='bench')s.q('pouring_water',from+1.5,{gain:.075,pan:-.31,rate:1.08});
    });
    s.music({...theme,chords:'Bb F Gm Dm Bb A Dm Dm',melody:[signal]},
      {from:lessonEnd,to:598,gain:.46,fadeIn:.25,fadeOut:.5});
    s.music({...theme,chords:'Dm',parts:[],melody:[{voice:'piano',notes:'D3+A3+F4:14',gain:.4}]},
      {from:598,to:seconds,gain:.37,fadeOut:.45});
  }
});
