// Silent-comedy kit and library gags for ONE CRISP. Everything draws through the film kit k.

// A single golden potato crisp, centred on x,y; bite 0..1 takes a chunk out of the right side.
export function crisp(k,x,y,s=1,{rot=-12,bite=0,glint=false}={}){k.layer({x,y,scale:s,rot},()=>{const c=k.ctx;
  c.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,w=1+.05*Math.sin(a*5)+.03*Math.sin(a*9+1);let px=Math.cos(a)*62*w,py=Math.sin(a)*44*w+Math.cos(a*2)*5;if(bite&&px>62-55*bite)px=62-55*bite+Math.sin(a*14)*7;i?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();
  k.ink(k.rad(-14,-14,80,'#ffe9a0','#e8a93a'),{stroke:'#8a5a14',width:4});
  k.line([[-42,8],[-10,-4],[18,6]],'#c8861f',3,{alpha:.7});
  for(let i=0;i<12;i++){const px=(k.rnd(i,1)-.5)*84,py=(k.rnd(i,2)-.5)*52;if(px<50-50*bite)k.circle(px,py,2+k.rnd(i,3)*3,i%3?'#b9761c':'#fff6d8')}
  if(glint){const u=.6+.4*Math.sin(k.t*6);k.star(-24,-20,20*u,'#ffffff',{points:4,inner:.16})}
})}
// Two fingers and a thumb pinching something at x,y, with a sleeve going down and away.
export function pinch(k,x,y,s=1,{sleeve='#3b4a63',skin='#e6ac88'}={}){k.layer({x,y,scale:s},()=>{const o={stroke:'#5a3424',width:4};
  k.poly([[44,78],[104,46],[250,330],[140,370]],sleeve,{stroke:'#1c2230',width:5});
  k.ellipse(66,66,46,38,skin,o);
  k.line([[70,52],[26,14]],'#5a3424',34);k.line([[70,52],[26,14]],skin,27);
  k.line([[52,88],[6,50]],'#5a3424',36);k.line([[52,88],[6,50]],skin,29);
})}
// A brass ear trumpet whose narrow end sits at x,y and whose bell opens to the side dir (1 right, -1 left).
export function earTrumpet(k,x,y,s=1,{dir=1,rot=0}={}){k.layer({x,y,sx:dir*s,sy:s,rot:dir*rot},()=>{
  k.poly([[0,-5],[60,-14],[118,-52],[118,44],[60,8],[0,6]],k.lin(0,-50,0,45,'#ffe9a8','#b8862b','#6e4c14'),{stroke:'#3d2a08',width:4});
  k.ellipse(118,-4,15,48,'#3a2806',{stroke:'#f4d27a',width:6});
})}
// A wooden reading table seen straight on; top edge at y.
export function readingTable(k,y,{x=640,w=900}={}){
  k.rect(x-w/2+40,y+20,44,400,'#3e2414',{stroke:'#1e1008',width:4});k.rect(x+w/2-84,y+20,44,400,'#3e2414',{stroke:'#1e1008',width:4});
  k.rr(x-w/2,y,w,44,8,k.lin(0,y,0,y+44,'#9a6436','#5c3718'),{stroke:'#1e1008',width:4});
  k.rect(x-w/2+84,y+44,w-168,60,'#5c3718',{stroke:'#1e1008',width:3});
}
// A round glass space helmet around a head at x,y with radius r.
export function bubbleHelmet(k,x,y,r){
  k.circle(x,y,r,'#cfeaff30',{stroke:'#eef7ff',width:r*.09});
  k.arc(x,y,r*.76,290,350,{stroke:'#ffffffcc',width:r*.1});
  k.rr(x-r*.82,y+r*.82,r*1.64,r*.3,r*.12,'#aeb9c6',{stroke:'#4a5668',width:r*.05});
}
// A stick of celery held upright, base at x,y.
export function celery(k,x,y,s=1,{rot=0}={}){k.layer({x,y,scale:s,rot},()=>{const o={stroke:'#355418',width:5};
  k.poly([[-26,0],[26,0],[20,-230],[-20,-230]],'#b7d56a',o);for(const dx of [-10,4,16])k.line([[dx,-8],[dx*.7,-224]],'#8fb446',4);
  for(const [lx,ly,r] of [[-30,-252,30],[4,-282,38],[36,-248,28],[0,-240,26]])k.circle(lx,ly,r,'#5f9a2c',o);
})}
// Ornate silent-film intertitle card. rows: [[text,size,italic]], who: small speaker heading.
export function intertitle(k,rows,{who,start=0,paper='#ece3cc',bg='#0d0b09'}={}){
  k.bg(bg);const u=k.clamp((k.t-start)/.25);
  k.rect(196,44,888,632,null,{stroke:paper,width:3});k.rect(212,60,856,600,null,{stroke:paper,width:1.5});
  for(const [cx,cy,sx,sy] of [[212,60,1,1],[1068,60,-1,1],[212,660,1,-1],[1068,660,-1,-1]])k.layer({x:cx,y:cy,sx,sy},()=>{k.arc(0,0,64,90,180,{stroke:paper,width:3});k.arc(0,0,44,90,180,{stroke:paper,width:1.5});k.circle(20,20,6,paper);k.line([[64,14],[150,14]],paper,1.5);k.line([[14,64],[14,150]],paper,1.5)});
  const flourish=y=>{k.line([[470,y],[600,y]],paper,2);k.line([[680,y],[810,y]],paper,2);k.star(640,y,14,paper,{points:4,inner:.3})};
  const heights=rows.map(r=>(r[1]??52)*1.3),total=heights.reduce((a,b)=>a+b,0);let y=360-total/2;
  if(who){k.text(who,640,y-48,{size:30,font:'Cardo',weight:700,fill:paper,tracking:8,alpha:u});flourish(y-24)}else flourish(y-40);
  rows.forEach(([text,size=52,italic=false],i)=>{k.text(text,640,y+heights[i]*.78,{size,font:'GFS Baskerville',weight:400,italic,fill:paper,max:800,alpha:u});y+=heights[i]});
  flourish(y+40);
}
// Iris mask: black everywhere outside a circle of radius r at x,y, with a soft rim.
export function iris(k,x,y,r,color='#000'){const c=k.ctx;c.save();c.beginPath();c.rect(-100,-100,1480,920);c.arc(x,y,Math.max(0,r),0,Math.PI*2,true);c.fillStyle=color;c.fill();c.restore();if(r>4)k.circle(x,y,r,null,{stroke:'#000000aa',width:14})}
// A hardback book, centred, for flying about.
export function book(k,x,y,s,rot,colour){k.layer({x,y,scale:s,rot},()=>{k.rr(-46,-32,92,64,5,colour,{stroke:'#1b0f08',width:4});k.rect(-40,18,82,10,'#f3ead2');k.rect(-30,-32,8,50,'#e0b85a')})}
