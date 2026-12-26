import {defineFilm} from '../cine.mjs';
import {bakery,banner,host,notebook,printCard} from './rise-and-grind-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './rise-and-grind-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson, seconds=600;
const shots=[0,1,2,0,1,2,0];
const tools=['jar','jar','jar','scraper','scraper','thermometer','jar','scraper','thermometer','scraper'];
const theme={
  bpm:120,chords:'Dadd9 Bm7 G D Em7 A G D',drumGain:.32,
  drums:{kick:'x.......x.......',shaker:'..x...x...x...x.',wood:'......x.......x.'},
  parts:[
    {voice:'bass',mode:'fifth',pattern:'x.......x...x...',octave:2,length:4,gain:.3},
    {voice:'uke',pattern:'..x...x...x.x...',octave:3,gain:.24,pan:-.23},
    {voice:'marimba',mode:'arp',pattern:'x.....x...x.....',octave:4,gain:.3,pan:.25}
  ]
};
const melody={voice:'marimba',notes:'F#4:2 A4:2 D5:6 C#5:2 A4:4 F#4:4 E4:4 D4:8',gain:.33};

export default defineFilm({
  id:'rise-and-grind',
  title:'Rise & Grind with Tomas Vega',
  tagline:'Read the dough, not the clock.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{tomas:{name:'Tomas Vega'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:669,size:28,fill:'#fff2d7',accent:'#f2b870',bg:'#182c33f5'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=shots[beat];
      const {place,topic,board}=lessons[i], line=lines[1+i*linesPerLesson+beat],talking=t<line.to;
      bakery(k,place,elapsed,shot);
      host(k,{talking,elapsed,shot,prop:tools[i]});
      banner(k,topic,place);
      notebook(k,board,talking?line.notebookRow:null,elapsed,i);
    }else if(t<8){
      bakery(k,'oven',t,0);
      host(k,{talking:t>=lines[0].from&&t<lines[0].to,elapsed:t,shot:0,prop:'jar'});
      banner(k,'READ THE DOUGH, NOT THE CLOCK','oven');
      k.fade(0,.45,{color:'#182c33'});
    }else if(t<lessonStart){
      bakery(k,'oven',t,2);
      printCard(k,{eyebrow:'THE SOURDOUGH SPECIAL',title:'Rise & Grind',sub:'WITH TOMAS VEGA',
        footer:'FICTION · SYNTHETIC  /  A BAKER’S FIELD GUIDE',progress:k.p(8,lessonStart,'linear')});
    }else if(t<588){
      bakery(k,'courtyard',t-lessonEnd+lessonSeconds,2);
      printCard(k,{eyebrow:'TAKE IT TO THE BENCH',title:'Weigh. Watch. Cool.',
        sub:'Let the dough tell you when it’s ready.',footer:'LOG THE FORMULA, TEMPERATURE AND RISE',
        progress:k.p(lessonEnd,588,'linear')});
    }else{
      bakery(k,'courtyard',t-lessonEnd+lessonSeconds,0);
      k.rr(49,151,601,374,19,'#182c33f8',{stroke:'#f2b870',width:3});
      k.text('Rise & Grind',82,235,{size:58,font:'Bitter',fill:'#fff0cf',align:'left'});
      k.text('WITH TOMAS VEGA',85,276,{size:23,tracking:2.7,fill:'#f2b870',align:'left'});
      k.line([[85,303],[611,303]],'#a78368',2);
      k.text('An illustrated RizzTV bakery special',85,355,{size:24,fill:'#fff0cf',align:'left'});
      k.text('Original score · Captioned dialogue',85,404,{size:23,fill:'#fff0cf',align:'left'});
      k.text('FICTION · SYNTHETIC',85,470,{size:20,tracking:2.8,fill:'#c9d7c3',align:'left'});
      k.fade(598,600,{out:true,color:'#182c33'});
    }
  },
  sound(s){
    s.bed('amb_kitchen_room',0,seconds,.13,{fadeOut:1.5});
    s.q('glass_clink',1,{gain:.09,pan:-.18,rate:1.14});
    s.music({...theme,melody:[melody]},{from:0,to:lessonStart,gain:.45});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=8?'G D Em7 A G A D D':i%2?'Bm7 G D A Em7 G A D':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.27,fadeIn:.12,fadeOut:.2});
      const cue=place==='oven'?'oven_timer_beep':place==='mixer'?'cup_set_down':'paper_rustle';
      s.q(cue,from,{gain:.1,pan:.21,rate:place==='oven'?.95:1.08});
    });
    s.music({...theme,chords:'G D Em7 D G A D D',melody:[melody]},{from:lessonEnd,to:598,gain:.4});
    s.music({bpm:120,chords:'Dadd9',parts:[{voice:'uke',pattern:'x...............',length:12,gain:.46}],
      melody:[{voice:'marimba',notes:'A4:2 F#4:2 D4:12',gain:.4}]},{from:598,to:seconds,gain:.3,fadeOut:.65});
  }
});
