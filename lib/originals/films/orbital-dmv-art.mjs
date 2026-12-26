// Original art for Orbital DMV. Pure drawing on the film kit: no clocks, randomness or imports.
const INK='#17202e';

// One paper queue ticket, centred on x,y.
export function ticket(k,x,y,{num='',scale=1,rot=0,alpha=1,fill='#ffe9a8'}={}){
  k.layer({x,y,scale,rot,alpha},()=>{
    k.rr(-62,-34,124,68,8,fill,{stroke:INK,width:4});
    for(const s of [-62,62])k.circle(s,0,9,INK);
    k.text('TICKET',0,-12,{size:14,weight:800,fill:'#8a5a2a',small:true,quiet:true});
    k.text(num,0,20,{size:30,font:'Courier 10 Pitch',fill:INK,small:true,quiet:true,max:104});
  });
}

// The DMV ticket dispenser; origin at its base. out: 0..1 ticket feeding, jam: 0..1 wobble and fault lamp.
export function dispenser(k,x,y,{scale=1,out=0,num='',jam=0,rot=0}={}){
  const wob=Math.sin(k.t*38)*jam*5;
  k.layer({x:x+wob,y,scale,rot:rot+wob*.4},()=>{
    k.ellipse(0,0,110,18,'#00000055');
    k.rect(-16,-170,32,170,'#56657d',{stroke:INK,width:5});
    k.rr(-70,-18,140,22,8,'#3d495e',{stroke:INK,width:5});
    k.rr(-100,-400,200,250,[90,90,24,24],'#e8603c',{stroke:INK,width:7});
    k.rr(-70,-370,140,84,14,'#101a26',{stroke:INK,width:4});
    for(const s of [-30,30]){
      if(jam>.5){k.line([[s-13,-342],[s+13,-316]],'#ff6a55',6);k.line([[s+13,-342],[s-13,-316]],'#ff6a55',6)}
      else{k.circle(s,-330,13,'#7fffd4');k.circle(s+Math.sin(k.t*1.7)*4,-330,5,INK)}
    }
    k.text('TAKE ONE',0,-254,{size:25,font:'Anton',weight:400,fill:'#fff4d0',quiet:true,small:true});
    k.rr(-72,-232,144,26,12,INK);
    if(out>0)k.layer({clip:[-90,-219,180,200]},()=>ticket(k,0,-253+out*70,{num,scale:1.05}));
    k.circle(72,-180,13,jam>0&&Math.floor(k.t*2)%2?'#ff4a3a':'#5dff9a',{stroke:INK,width:4});
  });
}

// Tickets pouring outward and settling into a drift. start is the burst time.
export function ticketStorm(k,{start=0,x=640,y=360,count=140,floor=700,scale=1}={}){
  const u=k.t-start;if(u<0)return;
  for(let i=0;i<count;i++){
    const age=u-k.rnd(i,1)*2.4;if(age<0)continue;
    const vx=(k.rnd(i,2)-.5)*900,vy=-220-k.rnd(i,3)*640,rest=floor-k.rnd(i,4)*150;
    let px=x+vx*age*.9,py=y+vy*age+420*age*age,spin=k.rnd(i,5)*360+age*260*(k.rnd(i,6)-.5);
    px=((px%1400)+1400)%1400-60;
    if(py>rest&&vy+840*age>0){py=rest;spin=(k.rnd(i,5)-.5)*50}
    ticket(k,px,py,{scale:scale*(.55+k.rnd(i,7)*.5),rot:spin,num:String(5+i),fill:i%5?'#ffe9a8':'#bfe8ff'});
  }
}

// An eye chart in an alien alphabet; origin at the centre.
export function glyphChart(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-190,-230,380,460,18,'#f6f1df',{stroke:INK,width:7});
    [1,2,3,4,5].forEach((n,r)=>{
      const s=52-r*8,w=s*1.5;
      for(let i=0;i<n;i++){
        const gx=(i-(n-1)/2)*w,gy=-165+r*82,kind=Math.floor(k.rnd(r*7+i,9)*4);
        if(kind===0){k.circle(gx,gy,s*.45,null,{stroke:INK,width:s*.14});k.circle(gx,gy,s*.12,INK)}
        else if(kind===1)k.poly([[gx,gy-s*.5],[gx+s*.45,gy+s*.4],[gx-s*.45,gy+s*.4]],null,{stroke:INK,width:s*.14});
        else if(kind===2){k.line([[gx-s*.4,gy-s*.4],[gx+s*.4,gy],[gx-s*.4,gy+s*.4]],INK,s*.16);k.circle(gx+s*.3,gy-s*.38,s*.11,INK)}
        else{k.arc(gx,gy,s*.42,40,320,{stroke:INK,width:s*.15});k.line([[gx,gy-s*.5],[gx,gy+s*.5]],INK,s*.1)}
      }
    });
  });
}

// Fill of a hover-licence card (900x480, origin top-left); photo(k) draws into the 250x300 photo box.
export function licenceCard(k,photo){
  k.rr(0,0,900,480,30,'#bfeee4',{stroke:INK,width:9});
  k.rr(0,0,900,92,[30,30,0,0],'#2d4f8f');
  k.text('HOVER LICENCE',450,66,{size:52,font:'Anton',weight:400,fill:'#fff4d0',tracking:6});
  k.rr(40,130,250,300,16,'#e58a5a',{stroke:INK,width:6});
  k.layer({clip:[40,130,250,300,16]},()=>k.layer({x:40,y:130},()=>photo(k)));
  const row=(label,value,y,fill=INK)=>{
    k.text(label,330,y,{size:22,weight:800,fill:'#2d4f8f',align:'left',quiet:true});
    k.text(value,330,y+44,{size:40,font:'Courier 10 Pitch',fill,align:'left'});
  };
  row('HOLDER','MATTHEW (EARTH)',145);
  row('VEHICLE CLASS','HOVER, SMALL, DENTED',245);
  row('EXPIRES','TODAY',345,'#c62f2f');
}
