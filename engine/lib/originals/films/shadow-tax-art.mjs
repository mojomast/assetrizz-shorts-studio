const INK='#000',GOLD='#e4ac61',RUBY='#ae2029b8',JADE='#237959b8',INDIGO='#363071bf';
const SILL=607;
const SERIF='DejaVu Serif';

function path(k,draw,fill=INK,stroke,width=2){
  const c=k.ctx;c.beginPath();draw(c);k.ink(fill,{stroke,width});
}

function petal(c,x,y,r,a){
  const dx=Math.cos(a),dy=Math.sin(a),px=-dy*r*.29,py=dx*r*.29;
  const ax=x+dx*r*.23,ay=y+dy*r*.23,bx=x+dx*r,by=y+dy*r;
  c.moveTo(ax,ay);c.quadraticCurveTo(x+dx*r*.63+px,y+dy*r*.63+py,bx,by);
  c.quadraticCurveTo(x+dx*r*.63-px,y+dy*r*.63-py,ax,ay);c.closePath();
}

function rosette(c,x,y,r,n=6){
  c.moveTo(x+r*.12,y);c.arc(x,y,r*.12,0,Math.PI*2);
  for(let i=0;i<n;i++)petal(c,x,y,r,i*Math.PI*2/n);
}

function punched(k,outline,holes){
  const c=k.ctx;c.beginPath();outline(c);c.closePath();holes(c);c.fillStyle=INK;c.fill('evenodd');
}

function jewel(k,x,y,r,tint){
  path(k,c=>petal(c,x-r,y,r*2,0),tint,'#ffb86185',1.2);
}

function rod(k,x,y,toX,toY,width=3){
  k.line([[x,y],[toX,toY]],'#311b12',width+1);
  k.line([[x-1,y],[toX-1,toY]],'#784429',1);
}

function pin(k,x,y,r=5){
  k.circle(x,y,r,INK,{stroke:'#af6c31',width:1.6});k.circle(x,y,r*.32,'#f1bd73');
}

/** Light the woven screen with the low, slowly shifting glow of an oil lamp. */
export function linen(k){
  const x=640+18*k.wave(.23),y=370+13*k.wave(.37,.2);
  k.bg(k.rad(x,y,735,'#ffdf9c',[.53,'#e9a464'],[.82,'#98512e'],'#381d18'));
  k.rect(0,0,1280,720,'#54200c',{alpha:.06+.031*k.wave(.71)+.018*k.wave(.43,.28)});
  path(k,c=>{for(let i=0;i<1280;i+=4){const off=(i*7%11)*.13;c.moveTo(i,0);c.lineTo(i+off,720)}},null,'#672b2026',.9);
  path(k,c=>{for(let i=0;i<720;i+=3){c.moveTo(0,i);c.lineTo(1280,i+(i%7)*.2)}},null,'#fff0be38',.8);
  k.rect(0,0,1280,720,k.lin(0,425,0,670,'#54200c00','#431b12a3'));
}

function tendril(k,x,y,s,flip=1){
  k.layer({x,y,scale:s,sx:flip},()=>{
    path(k,c=>{
      c.moveTo(0,38);c.bezierCurveTo(20,-22,91,-28,80,9);
      c.bezierCurveTo(74,30,43,26,51,8);c.bezierCurveTo(54,-1,68,0,65,10);
      c.moveTo(16,22);c.bezierCurveTo(18,48,66,54,85,29);
      c.moveTo(26,8);c.bezierCurveTo(33,-27,69,-36,99,-12);
    },null,'#ba743c',2.5);
    path(k,c=>{for(let i=0;i<5;i++)petal(c,5+i*17,25-i*5,14,-.85);rosette(c,93,-10,9)},'#bd8044');
  });
}

/** Hang the show inside a carved, gilded proscenium with knotted silk tassels. */
export function frame(k){
  const carved=k.lin(0,0,0,170,'#100805','#422016','#180c09');
  k.rect(0,0,1280,50,carved);
  k.rect(0,SILL,1280,113,k.lin(0,SILL,0,720,'#2a140e','#110908'));
  for(const flip of [1,-1])k.layer({x:flip===1?0:1280,sx:flip},()=>{
    path(k,c=>{c.moveTo(0,0);c.lineTo(308,0);c.lineTo(308,43);c.quadraticCurveTo(183,41,148,91);c.quadraticCurveTo(128,113,84,112);c.quadraticCurveTo(65,116,51,161);c.lineTo(51,596);c.lineTo(79,612);c.lineTo(0,618);c.closePath()},carved,'#955326',3);
    k.line([[15,50],[15,601]],'#713c26',3);k.line([[38,103],[38,598]],'#b67b46',2);
    tendril(k,43,42,1.24);tendril(k,162,37,1.05);
    for(let i=0;i<8;i++)k.layer({x:26,y:147+57*i,rot:90,scale:.34},()=>tendril(k,0,0,1));
    const sway=3*k.wave(.34,flip===1?.12:.58);
    k.line([[99,100],[99+sway,147]],'#a26335',2);
    k.layer({x:99+sway,y:147,rot:sway*1.6},()=>{
      k.circle(0,0,6,'#e2aa56');
      k.poly([[0,2],[-12,27],[-9,40],[9,40],[12,27]],'#591d18',{stroke:'#ad6035',width:1.4});
      for(let i=-9;i<=9;i+=3)k.line([[0,4],[i,28],[i,41]],'#c27b46',1);
    });
  });
  k.line([[53,SILL],[1227,SILL]],'#bd8044',2);
  k.line([[22,619],[1258,619]],'#734026',2);
  k.line([[21,696],[1259,696]],'#59301f',2);
  tendril(k,68,653,.85);tendril(k,1212,653,.85,-1);
}

/** Draw the deadline moon and its clock hands in cut leather. */
export function moon(k,x,y,r,minute,second){
  k.circle(x,y,r*1.7,k.rad(x,y,r*1.7,'#fff0bb9f','#fff0bb00'));
  k.circle(x,y,r,'#583124',{stroke:'#a56639',width:3});
  k.circle(x,y,r*.88,'#ffdd94',{stroke:'#2e160f',width:2});
  for(let i=0;i<12;i++){
    const a=(i-3)*Math.PI/6,d=r*.75;
    k.circle(x+Math.cos(a)*d,y+Math.sin(a)*d,i%3?1.5:3,'#6c4128');
  }
  const hand=(a,len,width,fill)=>k.line([[x,y],[x+Math.sin(a)*r*len,y-Math.cos(a)*r*len]],fill,width);
  hand(-.47,.45,4,'#20100d');hand(minute*Math.PI/30,.64,3,'#20100d');hand(second*Math.PI/30,.73,1.3,'#a53329');
  k.circle(x,y,3,'#a53329');
}

/** Set small ornamental stage lettering or a legible ceremonial title. */
export function lettering(k,text,x,y,style={}){
  k.text(text,x,y,{font:SERIF,fill:'#432318',weight:700,...style});
}

/** Lift the perforated gunungan screen divider behind a title or end card. */
export function gunungan(k,x,y,scale){
  k.layer({x,y,scale},()=>{
    rod(k,0,-90,0,145,4);
    punched(k,c=>{
      c.moveTo(0,-261);c.bezierCurveTo(-27,-186,-58,-164,-105,-104);
      c.bezierCurveTo(-167,-42,-176,16,-204,42);c.quadraticCurveTo(0,112,204,42);
      c.bezierCurveTo(176,16,167,-42,105,-104);c.bezierCurveTo(58,-164,27,-186,0,-261);
    },c=>{
      rosette(c,0,-169,23);rosette(c,0,-92,36);rosette(c,0,6,51);
      for(const dir of [-1,1])for(let i=0;i<6;i++){
        const x=dir*(23+i*27),y=-144+i*35;
        rosette(c,x,y,11+i*2);petal(c,x*.89,y+41,16,dir===1?-.75:Math.PI+.75);
      }
    });
    k.poly([[-165,44],[0,67],[165,44],[0,79]],RUBY);
    jewel(k,0,-207,13,JADE);
  });
}

function head(k,sage,nod,talk){
  k.layer({x:0,y:-116,rot:nod},()=>{
    if(sage){
      punched(k,c=>{
        c.moveTo(-35,-19);c.lineTo(-17,-93);c.quadraticCurveTo(11,-68,24,-30);
        c.lineTo(44,-24);c.quadraticCurveTo(34,-13,17,-14);c.lineTo(-39,-8);c.lineTo(-50,-16);
      },c=>{rosette(c,-9,-45,15);for(let i=-32;i<34;i+=9)petal(c,i,-20,5,-1.5)});
      path(k,c=>{c.moveTo(-26,-17);c.quadraticCurveTo(-43,14,-25,29);c.lineTo(-24,49);
        c.quadraticCurveTo(-2,48,15,63);c.quadraticCurveTo(10,39,29,23);
        c.lineTo(21,12);c.lineTo(38,6);c.lineTo(24,-1);c.lineTo(17,-18);c.closePath()});
      k.circle(19,-2,9,'#edb66299',{stroke:'#ffd386',width:2});k.circle(21,-2,2,INK);
      k.line([[10,-4],[-9,-7]],GOLD,2);jewel(k,-23,25,7,JADE);
    }else{
      path(k,c=>{c.moveTo(-29,20);c.quadraticCurveTo(-39,0,-29,-17);
        c.lineTo(-44,-21);c.lineTo(-29,-28);c.lineTo(-38,-43);c.lineTo(-15,-36);
        c.lineTo(-7,-54);c.lineTo(4,-38);c.quadraticCurveTo(33,-48,24,-25);
        c.quadraticCurveTo(31,-15,28,-8);c.lineTo(45,1);c.lineTo(28,7);
        c.quadraticCurveTo(32,23,16,28);c.lineTo(13,42);c.lineTo(-17,42);c.lineTo(-19,26);c.closePath()});
      path(k,c=>petal(c,13,-13,14,.1),'#ffc879');k.circle(24,-12,2.2,INK);
      k.line([[13,-21],[24,-20]],'#e3a353',1.6);
    }
    k.line([[16,14],[24,16+talk]],'#b2794b',1.3);
  });
}

function endpoint([x,y],angle,length){
  const a=angle*Math.PI/180;return [x+Math.sin(a)*length,y+Math.cos(a)*length];
}

function link(k,a,b,width,tint){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  k.layer({x:a[0],y:a[1],rot:Math.atan2(-dx,dy)*180/Math.PI},()=>{
    k.ellipse(0,len/2,width,len*.63,INK);
    path(k,c=>{petal(c,0,len*.2,len*.56,Math.PI/2);petal(c,0,len*.83,len*.22,-Math.PI/2)},tint,'#e5a35b78',1);
  });
}

function arm(shoulder,upper,lower,factor=1){
  const elbow=endpoint(shoulder,upper,60*factor);
  return [shoulder,elbow,endpoint(elbow,lower,59*factor)];
}

function limb(k,[a,b,c],tint,width){
  link(k,a,b,width,tint);link(k,b,c,width*.75,tint);pin(k,...b,width*.53);
}

function abacus(k,x,y){
  k.layer({x,y,rot:11},()=>{
    k.rr(-6,-31,54,62,5,INK,{stroke:'#d7a05c',width:2});
    k.rect(0,-25,42,50,'#237959a6');
    for(let i=0;i<4;i++){
      const y=-18+i*12;k.line([[0,y],[43,y]],GOLD,1.2);
      for(let j=0;j<3;j++)k.ellipse(7+j*9+(i%2)*11,y,3.5,5,'#21140d',{stroke:GOLD,width:1});
    }
  });
}

function pen(k,x,y){
  k.layer({x,y,rot:32},()=>{
    k.poly([[0,15],[-7,5],[-7,-65],[0,-77],[7,-65],[7,5]],INK,{stroke:'#af6b37',width:2});
    k.rect(-3,-64,6,58,RUBY);k.poly([[-5,-66],[0,-83],[5,-66]],'#ffe4a4');
  });
}

/** Perform a two-rod, articulated Matthew or Kyle silhouette, with optional handheld prop. */
export function puppet(k,who,x,y,{scale=1,face=1,action='idle',lift=0,prop,talking=false}={}){
  const sage=who==='m',sway=k.wave(.63,sage?.3:0);
  const poses={idle:[15,37,-22,17],carry:[24,79,13,68],inspect:[40,125,15,85],strike:[114,124,-35,35],reach:[89,102,-30,14],worry:[50,139,33,136],bow:[26,58,-12,41]};
  const [ua,la,ub,lb]=poses[action],tint=sage?JADE:INDIGO,motion=action==='reach'?2:7;
  const a=arm([20,-87],ua+sway*motion,la+sway*motion),b=arm([-26,-84],ub-sway*8,lb-sway*7,.89);
  const knees=[[[18,34],endpoint([18,34],18+lift*.35+sway*4,48)],[[-18,33],endpoint([-18,33],-13-lift*.9-sway*4,47)]];
  const legs=knees.map(([hip,knee],i)=>[hip,knee,endpoint(knee,i?20+lift*.9:-11-lift*.4,45)]);
  k.layer({x,y:y+sway*2-lift,scale,sx:face},()=>{
    const floor=(SILL+5-(y+sway*2-lift))/scale;
    rod(k,-17,8,-63,floor,4);rod(k,...b[2],b[2][0]-63,floor,2);
    rod(k,...a[2],a[2][0]+46,floor,3);
    for(const leg of [...legs].reverse()){
      limb(k,leg,tint,13);
      const [fx,fy]=leg[2];
      path(k,c=>{c.moveTo(fx-9,fy-6);c.lineTo(fx+5,fy-7);c.quadraticCurveTo(fx+12,fy+6,fx+26,fy+4);c.quadraticCurveTo(fx+26,fy+12,fx-10,fy+11);c.closePath()});
    }
    limb(k,b,tint,10);
    const hem=sage?-74:-91+sway*9-lift*.27;
    punched(k,c=>{
      c.moveTo(-27,-98);c.quadraticCurveTo(3,-112,28,-93);c.quadraticCurveTo(42,-60,37,-28);
      c.quadraticCurveTo(42,11,56,46);c.quadraticCurveTo(4,69,-58,45);
      c.quadraticCurveTo(-42,22,-36,-10);c.quadraticCurveTo(-54,24,hem,30);
      c.quadraticCurveTo(-61,-3,-62,-32);c.quadraticCurveTo(-50,-74,-27,-98);
    },c=>{
      rosette(c,-3,-62,16);rosette(c,-6,12,22);rosette(c,-43,-31,12);
      for(let i=-45;i<=40;i+=12){petal(c,i,42,13,-1.57);petal(c,i+2,-5,9,-1.05)}
    });
    path(k,c=>{c.moveTo(-32,-81);c.quadraticCurveTo(0,-67,29,-79);c.lineTo(30,-88);c.quadraticCurveTo(0,-76,-32,-89);c.closePath()},tint);
    k.poly([[-35,-16],[37,-23],[39,-12],[-38,-5]],sage?'#c06d2da8':RUBY);
    head(k,sage,action==='bow'?25:sway*5+(action==='worry'?-12:0),talking?2+2*k.wave(4.4):0);
    limb(k,a,tint,13);pin(k,...a[0],6);pin(k,...a[2],6);
    if(prop==='abacus')abacus(k,...a[2]);
    if(prop==='pen')pen(k,...a[2]);
    if(prop==='box')shoebox(k,a[2][0]+12,a[2][1]+8,.53,0);
  });
}

/** Set the Shoebox of Infinite Paper on the stage or in Kyle's hand. */
export function shoebox(k,x,y,scale,open){
  k.layer({x,y,scale},()=>{
    k.poly([[-102,-31],[78,-31],[98,-57],[-80,-57]],'#140c09',{stroke:'#a6693a',width:2});
    k.poly([[78,-31],[98,-57],[94,37],[69,53]],'#27100b',{stroke:'#9c542f',width:2});
    k.poly([[-102,-31],[78,-31],[69,53],[-91,53]],INK,{stroke:'#a6693a',width:2});
    k.rect(-85,-20,147,56,'#8d332b75',{stroke:'#99552f',width:1.5});
    path(k,c=>{rosette(c,-10,8,20);for(let i=-68;i<=55;i+=15)petal(c,i,32,13,-1.57)},'#dd9d55');
    k.layer({x:-100,y:-34,rot:-open*51},()=>{
      k.poly([[-6,-9],[181,-9],[201,-25],[13,-25]],'#401d18',{stroke:'#b47a49',width:2});
      k.rect(-6,-9,187,13,INK,{stroke:'#b47a49',width:2});
      k.line([[6,-4],[173,-4]],'#b45843',2);
    });
  });
}

/** Cut a little zigzag thermal receipt with etched rules and an optional visible price. */
export function receipt(k,x,y,scale,rot,{price,ember=false}={}){
  k.layer({x,y,scale,rot},()=>{
    k.poly([[-20,-34],[-11,-30],[-4,-34],[4,-30],[12,-34],[20,-30],[20,34],[12,30],[4,34],[-4,30],[-12,34],[-20,30]],
      k.lin(0,-35,0,35,ember?'#fff0b9':'#f9d99f',ember?'#ce3b25':'#b86f37'),{stroke:ember?'#b83523':'#412216',width:1.7});
    for(const [i,w] of [25,15,26,11].entries())k.line([[-13,-20+i*8],[-13+w,-20+i*8]],'#6d3c2f',1.5);
    if(price)lettering(k,price,0,24,{size:10,small:true,quiet:true});
  });
}

function scales(k,x,y,r,tint,angle){
  k.layer({x,y,rot:angle},()=>{
    k.poly([[-r*.68,-r*.38],[-r*.49,-r*1.45],[-r*.05,-r*.92],[r*.19,-r*1.45],[r*.59,-r*.45]],INK);
    k.poly([[-r*.45,-r*.68],[-r*.45,-r*1.26],[-r*.18,-r*.75],[r*.17,-r*1.23],[r*.41,-r*.53]],RUBY);
    punched(k,c=>{c.moveTo(r,0);c.ellipse(0,0,r,r*.7,0,0,Math.PI*2)},c=>{
      rosette(c,0,0,r*.39);petal(c,-r*.69,0,r*.24,0);petal(c,r*.68,0,r*.24,Math.PI);
      for(let i=-1;i<=1;i++)petal(c,i*r*.28,r*.47,r*.18,-1.57);
    });
    jewel(k,0,-r*.49,r*.22,tint);
    pin(k,r*.79,0,r*.11);
  });
}

function dragonHead(k,x,y,show,fire){
  k.layer({x,y,rot:5*k.wave(.48)},()=>{
    path(k,c=>{
      c.moveTo(-73,-6);c.lineTo(-129,-27);c.quadraticCurveTo(-172,-48,-127,-68);
      c.quadraticCurveTo(-138,-49,-115,-51);c.lineTo(-49,-42);c.lineTo(-28,-65);
      c.quadraticCurveTo(-43,-120,-8,-133);c.quadraticCurveTo(-16,-105,10,-92);
      c.lineTo(27,-66);c.quadraticCurveTo(64,-96,57,-120);c.quadraticCurveTo(93,-103,68,-63);
      c.lineTo(77,-39);c.lineTo(119,-67);c.lineTo(104,-19);c.lineTo(123,-27);c.lineTo(102,18);
      c.lineTo(125,16);c.lineTo(75,57);c.quadraticCurveTo(32,55,-11,27);c.lineTo(-75,20);c.closePath()
    });
    k.poly([[-20,-66],[-17,-108],[-5,-86],[4,-66]],RUBY);
    k.poly([[41,-60],[66,-101],[61,-67]],JADE);
    path(k,c=>{c.moveTo(-49,-25);c.quadraticCurveTo(-11,-55,28,-21);c.quadraticCurveTo(-14,3,-49,-25)},'#cc3523c9','#ffb34e',2);
    k.ellipse(-10,-25,4,13,INK);k.circle(-107,-41,4,'#e89c50');
    for(let i=0;i<3;i++)path(k,c=>rosette(c,43+i*14,8+i*8,9),'#d29857');
    path(k,c=>{c.moveTo(-94,-20);c.bezierCurveTo(-145,2,-205,-33,-175,-81);c.moveTo(-81,-12);c.bezierCurveTo(-151,32,-203,13,-213,-10)},null,INK,3);
    for(let i=0;i<6;i++)k.poly([[-119+i*16,-2],[-108+i*16,-1],[-111+i*16,14+i%2*5]],'#f0ba6c',{stroke:INK,width:1});
    k.layer({x:29,y:23,rot:-9-21*fire+5*k.wave(.55)},()=>{
      path(k,c=>{c.moveTo(39,-4);c.quadraticCurveTo(18,55,-70,36);c.lineTo(-131,15);c.lineTo(-147,-1);
        c.quadraticCurveTo(-103,2,-68,15);c.quadraticCurveTo(-11,18,13,-5);c.closePath()});
      for(let i=0;i<6;i++)k.poly([[-123+i*17,5],[-113+i*17,9],[-116+i*17,-6]],'#ffc97d',{stroke:INK,width:1});
      k.line([[-96,20],[-49,30],[8,18]],RUBY,4);
    });
    pin(k,29,23,7);
    if(show){
      k.ellipse(-135,20,54,31,k.rad(-135,20,54,'#ffe09e99','#ff5e2000'));
      for(let i=0;i<16;i++){
        const u=(k.t*.68+i*.117)%1;
        receipt(k,-126-u*(255+12*(i%6)),12+u*((i%7-2)*44)+14*k.wave(.75,i*.21),(.22+u*.3)*fire,147*u+i*21,{ember:true});
      }
    }
  });
}

/** Operate the Receipt Dragon's scalloped spine, hinged jaw, rods and thermal-paper breath. */
export function dragon(k,x,y,{scale=1,alpha=1,fire=0}={}){
  k.layer({x,y,scale,alpha},()=>{
    const segments=Array.from({length:9},(_,i)=>[i*49,14-125*Math.sin(i*.36)+23*k.wave(.41,i*.10),57-i*3.7]);
    const floor=(SILL+3-y)/scale;
    for(const i of [0,3,6,8]){
      const [a,b]=segments[i];rod(k,a,b,a+45,floor,3);
    }
    for(let i=segments.length-1;i>=0;i--)scales(k,...segments[i],i%2?RUBY:JADE,-25+i*7);
    dragonHead(k,0,segments[0][1],fire>.03,fire);
  });
}

/** Press the jade seal; its green light shines through the leather face. */
export function submit(k,x,y,scale,pressed){
  k.layer({x,y,scale},()=>{
    const green=k.rad(0,0,180,'#96efacac','#72c58700');
    k.circle(0,0,180,green);
    k.poly([[-25,28],[24,28],[55,155],[-51,155]],INK,{stroke:'#986438',width:2});
    k.ellipse(0,157,90,14,INK,{stroke:'#986438',width:2});
    k.rr(-110,-24,220,62,15,INK,{stroke:'#ad773d',width:3});
    const top=pressed?-11:-24;
    k.rr(-102,top,204,48,12,k.lin(0,top,0,top+48,'#a7de96','#307250'),{stroke:'#edcb78',width:3});
    lettering(k,'SUBMIT',0,top+34,{size:25,tracking:4,fill:'#081d13',small:true,quiet:true});
  });
}

/** Unroll a gilded filing scroll with the refund stamped on its linen face. */
export function filingScroll(k,x,y,open){
  const w=310*open;
  k.layer({x,y},()=>{
    k.rect(-w,-84,w*2,168,k.lin(0,-84,0,84,'#b76d35','#ffe4a9','#ce965b'),{stroke:'#442618',width:3});
    for(const side of [-1,1]){
      const r=w*side;k.rr(r-10,-96,20,192,10,'#713119',{stroke:'#dba95d',width:2});k.circle(r,-98,10,'#a76932');k.circle(r,98,10,'#a76932');
    }
    if(open>.77){
      lettering(k,'FILING ACCEPTED',0,-22,{size:22,tracking:5,fill:'#356043'});
      lettering(k,'$12.00',0,49,{size:67,fill:'#3f271c'});
      for(const side of [-1,1])path(k,c=>rosette(c,side*203,0,21),'#905534');
    }
  });
}
