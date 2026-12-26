import {defineFilm} from '../cine.mjs';
import {banner,checklist,host,neighborhood,titleBoard} from './pipe-dreams-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,lines,linesPerLesson} from './pipe-dreams-script.mjs';

const lessonSeconds=beatSeconds*linesPerLesson;
const seconds=600;
const shotOrder=[0,1,2,0,2,1,0];
const theme={
  bpm:120,chords:'D6 Bm7 G A D6 G Em7 A',
  drums:{wood:'....x.......x...',shaker:'..x...x...x...x.'},drumGain:.27,
  parts:[
    {voice:'bass',mode:'fifth',pattern:'x.....x.x.......',octave:2,length:5,gain:.35},
    {voice:'marimba',mode:'arp',pattern:'..x...x...x..x..',octave:4,length:3,gain:.28,pan:.23},
    {voice:'piano',pattern:'x.......x.......',octave:3,length:7,gain:.21,pan:-.20}
  ]
};
const motif={voice:'bell',notes:'A4:2 E5:2 F#5:4 D5:2 B4:2 A4:4 F#4:4 A4:4 D5:8',gain:.24};

export default defineFilm({
  id:'pipe-dreams',
  title:'Pipe Dreams with Dale Kovacs',
  tagline:'Find the valve before you need the valve.',
  seconds,
  format:'special',
  editorial:{mode:'fiction'},
  cast:{dale:{name:'Dale Kovacs'}},
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:665,size:29,fill:'#fff0d7',accent:'#f4c466',bg:'#172e43f5'};
    if(t>=lessonStart&&t<lessonEnd){
      const i=Math.floor((t-lessonStart)/lessonSeconds),elapsed=t-lessonStart-i*lessonSeconds;
      const beat=Math.floor(elapsed/beatSeconds),shot=shotOrder[beat];
      const {place,topic,board}=lessons[i];
      const line=lines[1+i*linesPerLesson+beat],talking=t>=line.from&&t<line.to;
      neighborhood(k,place,i,elapsed,shot);
      host(k,{talking,elapsed,shot,place});
      banner(k,topic,place);
      checklist(k,board,talking?line.notebookRow:null,i);
      return;
    }
    if(t<8){
      neighborhood(k,'yard',0,t,0);
      host(k,{talking:t>=lines[0].from&&t<lines[0].to,elapsed:t,shot:0,place:'yard'});
      banner(k,'THE TWO-IN-THE-MORNING DRIP','yard');
      k.fade(0,.45,{color:'#172e43'});
    }else if(t<lessonStart){
      neighborhood(k,'yard',0,t,2);
      titleBoard(k,{eyebrow:'A HOME PLUMBING SPECIAL',title:'Pipe Dreams',sub:'WITH DALE KOVACS  /  THE HOUSE CALL',
        footer:'FICTION · SYNTHETIC',progress:k.p(8,lessonStart,'linear')});
    }else if(t<588){
      neighborhood(k,'van',9,t-lessonEnd+lessonSeconds,2);
      titleBoard(k,{eyebrow:'BEFORE THE NEXT DRIP',title:'Know the main.',sub:'Tag it today. Your 2 a.m. self will thank you.',
        footer:'FOLLOW LOCAL CODE AND THE MANUAL',progress:k.p(lessonEnd,588,'linear')});
    }else{
      neighborhood(k,'van',9,t-lessonEnd+lessonSeconds,0);
      k.rr(48,165,607,357,15,'#172e43',{stroke:'#f4c466',width:4});
      k.text('PIPE DREAMS',81,240,{align:'left',size:58,font:'Bitter',fill:'#fff0d7'});
      k.text('WITH DALE KOVACS',84,283,{align:'left',size:22,tracking:3,fill:'#f4c466'});
      k.line([[84,313],[616,313]],'#7396a8',2);
      k.text('An illustrated RizzTV home special',84,361,{align:'left',size:25,fill:'#fff0d7'});
      k.text('Original score · Captioned dialogue',84,410,{align:'left',size:22,fill:'#fff0d7'});
      k.text('FICTION · SYNTHETIC',84,476,{align:'left',size:20,tracking:3,fill:'#b3d1df'});
      k.fade(598,600,{out:true,color:'#172e43'});
    }
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.09,{fadeOut:1.7});
    s.music({...theme,melody:[motif]},{from:0,to:lessonStart,gain:.43});
    s.q('impact_metal_clang',8,{gain:.12,rate:1.4});
    lessons.forEach(({place},i)=>{
      const from=lessonStart+i*lessonSeconds;
      const chords=i>=8?'G D Em7 A G A D D6':i%2?'Bm7 G D A Bm7 Em7 G A':theme.chords;
      s.music({...theme,chords},{from,to:from+lessonSeconds,gain:.28,fadeIn:.08,fadeOut:.24});
      s.q('paper_rustle',from,{gain:.14,pan:.25,rate:place==='garage'?1.12:.93});
      s.q('light_switch',from+beatSeconds*3,{gain:.10,pan:.14,rate:.87});
    });
    s.music({...theme,chords:'D6 G D A Bm7 G A D',melody:[motif]},{from:lessonEnd,to:598,gain:.39});
    s.music({...theme,chords:'D6',parts:[{voice:'piano',pattern:'x...............',length:13,gain:.38}]},
      {from:598,to:seconds,gain:.33,fadeOut:.85});
  }
});
