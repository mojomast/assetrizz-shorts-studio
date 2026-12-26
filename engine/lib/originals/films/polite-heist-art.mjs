import {place} from '../../assets/index.mjs';

const PAPER='#f2e1bd', INK='#172b2d', GOLD='#ffc477';
const PAPER_TYPE={font:'Liberation Sans',fill:INK,align:'left'};

// The Ember of Vellum, centred on its girdle, with a moving specular highlight.
export function ember(k,x,y,scale=1,{rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    const outline=[[-56,-21],[-36,-43],[36,-43],[56,-21],[0,47]];
    k.poly(outline,k.lin(0,-45,0,47,'#ffe2a2','#f59751','#9b282f'),{stroke:'#57272a',width:4});
    k.poly([[-56,-21],[-23,-19],[0,47]],'#d85638');
    k.poly([[56,-21],[23,-19],[0,47]],'#fa9e54');
    k.poly([[-36,-43],[-23,-19],[23,-19],[36,-43]],'#ffcb79');
    k.poly([[-23,-19],[23,-19],[0,47]],'#ffbc65');
    k.line([[-56,-21],[-23,-19],[23,-19],[56,-21]],'#fff0c1',2);
    k.line([[-36,-43],[-23,-19],[0,47],[23,-19],[36,-43]],'#fff0c1',1.5);
    k.layer({clip:c=>{outline.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath()}},()=>{
      const s=-140+(k.t*.6%1)*280;
      k.poly([[s,-54],[s+25,-54],[s-19,53],[s-44,53]],'#fff8d2',{alpha:.52});
    });
  });
}

// Hinged brass gallery door, drawn in the opening of the corridor set.
export function galleryDoor(k,open){
  k.rr(618,112,374,520,6,'#35494a',{stroke:'#c0a985',width:6});
  k.layer({clip:[636,130,338,490,0]},()=>{
    place(k,'set.marble-column-hall',805,661,{scale:.67});
    k.rect(636,130,338,490,'#122829',{alpha:.2});
  });
  const edge=974-open*313, rise=open*39;
  const door=[[636,130],[edge,130+rise],[edge,620-rise],[636,620]];
  k.poly(door,k.lin(636,0,974,0,'#254248','#84a6a2','#3b6667'),{stroke:'#162e30',width:6});
  const handle=edge-22*(1-open*.65);
  k.line([[handle,340],[handle,450]],'#eac288',Math.max(3,12-open*10));
}

// Museum stationery on a clipboard; the score and reply are written in shot.
export function feedback(k,x,y,scale,{rot=0,selected=false,write=0,reply=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-248,-236,496,472,16,'#233433',{stroke:'#ad8b55',width:4,shadow:[15,20,28,'#0009']});
    k.rr(-226,-217,452,435,3,PAPER);
    k.rr(-66,-244,132,37,7,k.lin(-66,0,66,0,'#7b8a87','#c4cbc1','#677670'),{stroke:'#4c615e',width:2});
    k.text('VISITOR FEEDBACK',-191,-143,{...PAPER_TYPE,size:39,max:382,weight:900});
    k.line([[-192,-122],[190,-122]],'#a67c54',2);
    k.text('How was your visit?',-191,-78,{...PAPER_TYPE,size:27});
    for(let i=0;i<5;i++){
      const bx=-155+i*78;
      k.rr(bx-23,-49,46,46,4,i===4&&selected?'#255a54':null,{stroke:'#255a54',width:2});
      k.text(i+1,bx,-16,{size:25,fill:i===4&&selected?PAPER:INK});
    }
    k.text('Any suggestions?',-191,48,{...PAPER_TYPE,size:24});
    k.line([[-192,103],[190,103]],'#b39e7b',2);k.line([[-192,151],[190,151]],'#b39e7b',2);
    const note='Lasers a little bright.';
    if(write>0)k.text(note.slice(0,Math.ceil(note.length*write)),-188,96,{...PAPER_TYPE,font:'Liberation Serif',size:29,italic:true,quiet:write<1});
    if(reply>0){
      const answer='Noted. Thank you!';
      k.text(answer.slice(0,Math.ceil(answer.length*reply)),-157,143,{...PAPER_TYPE,fill:'#8b4327',font:'Liberation Serif',size:28,italic:true,quiet:reply<1});
    }
    k.text('VELLUM MUSEUM',-191,191,{...PAPER_TYPE,size:19,tracking:3});
  });
}

// Folded thank-you card with a small jewel seal.
export function thankYou(k,x,y,scale=1){
  k.layer({x,y,scale,rot:-7},()=>{
    k.rr(-160,-100,320,192,4,'#b89159',{shadow:[8,13,22,'#0009']});
    k.rr(-157,-108,314,192,4,PAPER);
    k.rr(-146,-97,292,170,3,null,{stroke:'#a67c54',width:2});
    k.text('Thank you',0,-19,{font:'Liberation Serif',size:50,weight:600,italic:true,fill:INK});
    k.text('for letting us look.',0,22,{font:'Liberation Serif',size:25,fill:INK});
    k.poly([[-12,43],[0,33],[12,43],[0,58]],GOLD,{stroke:'#a67c54',width:1.5});
  });
}
