// A tiny step sequencer for commercial jingles. Everything is synthesised here:
// no samples, no voices, no existing tunes. Returns stereo float buffers.
export const RATE=48000;
const TAU=Math.PI*2,NOTES={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
export function midi(name){const m=/^([A-G][#b]?)(-?\d)$/.exec(name);if(!m||!(m[1] in NOTES))throw Error(`Bad note "${name}" (use C4, F#3, Bb5)`);return 12*(+m[2]+1)+NOTES[m[1]]}
const hz=n=>440*2**((n-69)/12);
const QUALITY={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],sus4:[0,5,7],sus2:[0,2,7],dim:[0,3,6],aug:[0,4,8],6:[0,4,7,9],m6:[0,3,7,9],add9:[0,4,7,14],5:[0,7,12]};
export function chord(name){const m=/^([A-G][#b]?)(.*)$/.exec(name);if(!m||!QUALITY[m[2]])throw Error(`Bad chord "${name}" (qualities: ${Object.keys(QUALITY).join(' ')})`);return {root:NOTES[m[1]],tones:QUALITY[m[2]]}}

// Each voice: (time since note on, frequency, note length, state) => sample.
const saw=(p)=>2*(p-Math.floor(p+.5)),sqr=(p,w=.5)=>(p-Math.floor(p))<w?1:-1,tri=p=>4*Math.abs((p+.75)%1-.5)-1;
const adsr=(t,len,a,d,s,r)=>t<a?t/a:t<len?s+(1-s)*Math.exp(-(t-a)/d):(s+(1-s)*Math.exp(-(len-a)/d))*Math.max(0,1-(t-len)/r);
export const VOICES={
  piano:{tail:.5,f:(t,f)=>{let v=0;for(let h=1;h<7;h++)v+=Math.sin(TAU*f*h*(1+h*h*.00025)*t)*Math.exp(-t*(2.2+h*1.3))/h**1.25;return v*.55*Math.min(1,t*400)}},
  pluck:{tail:.25,f:(t,f)=>(Math.sin(TAU*f*t)+.5*Math.sin(TAU*2*f*t)*Math.exp(-t*9)+.35*Math.sin(TAU*3*f*t)*Math.exp(-t*16))*Math.exp(-t*6)*.6*Math.min(1,t*600)},
  uke:{tail:.3,f:(t,f)=>{let v=0;for(let h=1;h<8;h++)v+=Math.sin(TAU*f*h*t)*Math.exp(-t*(4+h*2.6))/h*(h%3?1:.3);return v*.5*Math.min(1,t*500)}},
  marimba:{tail:.3,f:(t,f)=>(Math.sin(TAU*f*t)*Math.exp(-t*7)+.4*Math.sin(TAU*f*3.93*t)*Math.exp(-t*26))*.7*Math.min(1,t*900)},
  bell:{tail:1.4,f:(t,f)=>(Math.sin(TAU*f*t+1.6*Math.sin(TAU*f*2.76*t)*Math.exp(-t*4)))*Math.exp(-t*2.4)*.5*Math.min(1,t*800)},
  whistle:{tail:.08,f:(t,f,l)=>Math.sin(TAU*f*t+.12*Math.sin(TAU*5.6*t)*Math.min(1,t*3)*f/200)*adsr(t,l,.04,1,.85,.08)*.5},
  organ:{tail:.06,f:(t,f,l)=>(Math.sin(TAU*f*t)+.6*Math.sin(TAU*2*f*t)+.35*Math.sin(TAU*3*f*t)+.2*Math.sin(TAU*4*f*t))*adsr(t,l,.012,1,.9,.06)*.32},
  strings:{tail:.35,f:(t,f,l)=>{let v=0;for(const d of [-.004,0,.0045])for(let h=1;h<7;h++)v+=Math.sin(TAU*f*(1+d)*h*t+h)/h**1.35;return v*.14*adsr(t,l,.16,2,.85,.35)}},
  pad:{tail:.6,f:(t,f,l)=>{let v=0;for(const d of [-.005,0,.006])for(let h=1;h<4;h++)v+=Math.sin(TAU*f*(1+d)*h*t+d*900)/h**1.8;return v*.17*adsr(t,l,.35,3,.9,.6)}},
  choir:{tail:.5,f:(t,f,l)=>{let v=0;const vib=.004*Math.sin(TAU*5*t);for(let h=1;h<12;h++){const fr=f*h,form=Math.exp(-(((fr-750)/260)**2))+.7*Math.exp(-(((fr-1150)/220)**2))+.12;v+=Math.sin(TAU*fr*t+vib*h*6+h)*form/h**.5}return v*.2*adsr(t,l,.18,3,.9,.5)}},
  brass:{tail:.1,f:(t,f,l)=>{let v=0;const open=Math.min(1,t*14);for(let h=1;h<9;h++)v+=Math.sin(TAU*f*h*t)*open**(h*.5)/h**1.05;return v*.3*adsr(t,l,.025,.5,.7,.1)}},
  saw:{tail:.12,f:(t,f,l)=>(saw(f*t)+saw(f*1.006*t+.3)+saw(f*.994*t+.6))*.17*adsr(t,l,.008,.4,.65,.12)},
  chip:{tail:.04,f:(t,f,l)=>sqr(f*t,.25)*adsr(t,l,.003,.25,.5,.04)*.24},
  bass:{tail:.08,f:(t,f,l)=>(Math.sin(TAU*f*t)+.45*Math.sin(TAU*2*f*t)*Math.exp(-t*5)+.2*tri(f*t))*adsr(t,l,.006,.5,.7,.08)*.7},
  acid:{tail:.05,f:(t,f,l)=>{let v=0;const c=1+10*Math.exp(-t*12);for(let h=1;h<12;h++)v+=Math.sin(TAU*f*h*t)/h/(1+(h/c)**4);return v*.6*adsr(t,l,.004,.4,.6,.05)}},
  sub:{tail:.15,f:(t,f,l)=>Math.sin(TAU*f*t)*adsr(t,l,.01,2,.95,.15)*.85}
};
const noise=(()=>{let s=1234567;const b=new Float32Array(RATE);for(let i=0;i<b.length;i++){s=(s*1103515245+12345)&0x7fffffff;b[i]=s/0x3fffffff-1}return b})();
const N=t=>noise[Math.floor(t*RATE)%RATE],hiss=t=>N(t)-N(t+1/RATE);
export const DRUMS={
  kick:[.4,t=>Math.sin(TAU*(46*t+5.2*(1-Math.exp(-t*34))))*Math.exp(-t*9)*1.05],
  boom:[1.2,t=>Math.sin(TAU*(34*t+4*(1-Math.exp(-t*18))))*Math.exp(-t*3.2)*1.1],
  snare:[.25,t=>(N(t)*.6*Math.exp(-t*20)+Math.sin(TAU*190*t)*.45*Math.exp(-t*26))],
  clap:[.25,t=>hiss(t)*.6*(Math.exp(-t*24)+.8*Math.exp(-Math.abs(t-.012)*300)+.7*Math.exp(-Math.abs(t-.024)*300))],
  hat:[.06,t=>hiss(t)*.35*Math.exp(-t*85)],
  open:[.3,t=>hiss(t)*.3*Math.exp(-t*13)],
  shaker:[.09,t=>hiss(t)*.3*Math.min(1,t*50)*Math.exp(-t*42)],
  snap:[.12,t=>(hiss(t)*.5+Math.sin(TAU*1700*t)*.3)*Math.exp(-t*50)],
  tom:[.4,t=>Math.sin(TAU*(92*t+2.4*(1-Math.exp(-t*20))))*Math.exp(-t*8)*.8],
  wood:[.08,t=>Math.sin(TAU*860*t)*Math.exp(-t*60)*.6],
  cow:[.25,t=>(sqr(562*t)+sqr(845*t))*.16*Math.exp(-t*13)],
  tamb:[.12,t=>hiss(t)*.3*(Math.exp(-t*40)+.3*Math.sin(TAU*7200*t)*Math.exp(-t*20))],
  crash:[1.8,t=>hiss(t)*.34*Math.exp(-t*2.4)]
};
function play(L,R,at,seconds,fn,gain,pan){
  const i0=Math.round(at*RATE),n=Math.round(seconds*RATE),l=gain*Math.min(1,1-pan),r=gain*Math.min(1,1+pan);
  for(let i=0;i<n;i++){const j=i0+i;if(j<0)continue;if(j>=L.length)break;const v=fn(i/RATE);L[j]+=v*l;R[j]+=v*r}
}
/* sequence({seconds,bpm,swing,chords,beatsPerChord,drums,parts,melody,hits})
   chords:    'C Am F G' (cycled)
   drums:     {kick:'x...x...',hat:'x.x.'}   16th-note steps, cycled; X accent, x normal, - ghost
   parts:     [{voice:'uke',pattern:'x.xx.xx.',octave:4,mode:'chord'|'arp'|'root'|'fifth',gain:.5,pan:0,length:1}]  length in 16ths
   melody:    [{voice:'whistle',notes:'C5:2 E5:2 -:4 G5:8',gain:.5,at:0,loop:false}]                     lengths in 16ths, '-' rests, 'C5+E5+G5:8' stacks
   from/to on any drum set, part or melody limits it to those seconds (relative to the start of the tune). */
export function sequence({seconds,bpm=120,swing=0,chords='C',beatsPerChord=4,drums={},parts=[],melody=[],drumGain=1,drumFrom=0,drumTo=Infinity}){
  const L=new Float32Array(Math.ceil(seconds*RATE)),R=new Float32Array(L.length),step=60/bpm/4,steps=Math.ceil(seconds/step),prog=chords.trim().split(/\s+/).map(chord);
  const time=i=>i*step+(i%2?swing*step:0),vel=c=>({X:1.25,x:1,'-':.4})[c]??0;
  for(const [name,pattern] of Object.entries(drums)){
    const d=DRUMS[name];if(!d)throw Error(`Unknown drum "${name}" (${Object.keys(DRUMS).join(' ')})`);
    const p=pattern.replace(/[\s|]/g,'');
    for(let i=0;i<steps;i++){const v=vel(p[i%p.length]),t=time(i);if(v&&t>=drumFrom-1e-6&&t<drumTo)play(L,R,t,d[0],d[1],v*.6*drumGain,name==='hat'||name==='shaker'?.2:0)}
  }
  const note=(voice,n,at,len,gain,pan)=>{const v=VOICES[voice];if(!v)throw Error(`Unknown voice "${voice}" (${Object.keys(VOICES).join(' ')})`);const f=hz(n);play(L,R,at,len+v.tail,t=>v.f(t,f,len)*(t>len+v.tail-.01?(len+v.tail-t)/.01:1),gain,pan)};
  for(const {voice,pattern='x...',octave=4,mode='chord',gain=.4,pan=0,length=1,from=0,to=Infinity} of parts){
    const p=pattern.replace(/[\s|]/g,'');let k=0;
    for(let i=0;i<steps;i++){
      const t=time(i),v=vel(p[i%p.length]);if(!v||t<from-1e-6||t>=to)continue;
      const c=prog[Math.floor(i/(beatsPerChord*4))%prog.length],base=12*(octave+1)+c.root,tones=mode==='root'?[0]:mode==='fifth'?[k%2?7:0]:mode==='arp'?[c.tones[k%c.tones.length]+12*(Math.floor(k/c.tones.length)%2)]:c.tones;
      tones.forEach((n,j)=>note(voice,base+n,t+(mode==='chord'&&voice==='uke'?j*.012:0),length*step*.95,gain*v/Math.sqrt(tones.length),pan+(mode==='chord'?(j-1)*.12:0)));k++;
    }
  }
  for(const {voice,notes,gain=.5,pan=0,at=0,loop=false,to=Infinity} of melody){
    const list=notes.trim().split(/[\s|]+/).map(s=>{const [n,l='4']=s.split(':');if(!(+l>0))throw Error(`Bad note length in "${s}"`);return [n,+l]});
    let i=0;do{for(const [n,l] of list){const t=at+time(i);if(n!=='-'&&t<Math.min(to,seconds))for(const one of n.split('+'))note(voice,midi(one),t,l*step*.92,gain,pan);i+=l}}while(loop&&at+time(i)<Math.min(to,seconds));
  }
  let peak=0;for(let i=0;i<L.length;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
  const g=peak?.7/peak:1;for(let i=0;i<L.length;i++){L[i]*=g;R[i]*=g}
  return {left:L,right:R};
}
