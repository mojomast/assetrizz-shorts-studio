const navy='#14243a', ice='#a3efff', ivory='#fff1ce', gold='#dfb575', red='#ac3044';
const rule={stroke:navy,width:3};

// The removal crew fitted standard engines to a standard garden shed.
export function lunarShed(c,x,y,scale,{thrusters=false,flame=0,rot=0}={}){
  c.layer({x,y,scale,rot},()=>{
    if(thrusters)for(const side of [-1,1]){
      const dx=side*79;
      if(flame>0){
        const length=flame*(160+15*Math.sin(c.t*39+side));
        c.ellipse(dx,17+length*.29,46,12+length*.63,c.rad(dx,28,59,'#7cddff9c','#7868e342','#7868e300'));
        c.poly([[dx-14,6],[dx+14,6],[dx+5,32+length*.58],[dx,31+length],[dx-5,32+length*.58]],
          c.lin(dx,7,dx,31+length,'#fff4cf','#60dafe','#7155dc00'));
        c.poly([[dx-6,8],[dx+6,8],[dx,17+length*.48]],'#fffbdf');
      }
      c.rr(dx-22,-20,44,27,4,'#2b4160',rule);
      c.poly([[dx-10,0],[dx+10,0],[dx+16,16],[dx-16,16]],'#99bfd0',rule);
    }
    c.rr(-125,-13,257,15,4,'#2a3a50',rule);
    c.poly([[106,-130],[145,-145],[145,-23],[106,-5]],'#336771',rule);
    c.rect(-112,-133,218,126,c.lin(0,-133,0,0,'#83a8a0','#476b75'),rule);
    for(let i=1;i<8;i++)c.line([[-112,-133+i*15],[106,-133+i*15]],'#214a5c',1.8);
    c.poly([[-133,-136],[-11,-215],[35,-222],[158,-152],[145,-136],[106,-128],[-9,-192],[-121,-125]],'#456079',rule);
    c.poly([[-133,-136],[-11,-215],[107,-144],[105,-126],[-11,-194],[-121,-122]],'#d2baa3',rule);
    c.poly([[10,-204],[35,-222],[158,-152],[107,-144]],'#837984',rule);
    c.ellipse(53,-190,28,8,'#152838',rule);
    c.layer({clip:[26,-219,54,29,0]},()=>c.circle(53,-190,23,c.rad(43,-205,40,'#d8fffc','#6acbdd','#30537b'),rule));
    c.arc(52,-191,16,285,345,{stroke:'#e7ffff',width:3});
    c.rr(-51,-115,92,107,3,'#e3c299',rule);
    for(let i=0;i<4;i++)c.line([[-49+i*23,-109],[-49+i*23,-9]],'#b68866',1.5);
    c.rect(-35,-94,60,25,navy);
    c.text('SHED',-5,-76,{size:16,fill:ivory,tracking:2,small:true});
    c.circle(27,-54,5,'#5c4154',rule);
    c.rect(56,-87,34,31,'#142b45',rule);
    c.line([[59,-60],[85,-83]],'#7ed9e7',2);
    c.line([[111,-85],[143,-98]],'#77a29e',2);
  });
}

// A moulded garden ornament with a little vacuum-rated helmet.
export function lawnFlamingo(c,x,y,scale,{facingEarth=true,bob=0}={}){
  c.layer({x,y,sx:facingEarth?scale:-scale,sy:scale},()=>{
    c.ellipse(-3,-1,25,5,'#19213c66');
    c.line([[-3,-1],[-5,-71]],'#fcac9a',3);
    c.line([[-1,-53],[-22,-30],[-7,-23]],'#c9818f',3);
    c.layer({y:-65,rot:bob*4},()=>{
      c.poly([[-63,-15],[-31,-28],[-14,5]],'#bd437b',{stroke:'#5a244d',width:2});
      c.ellipse(-17,-8,44,25,c.lin(0,-29,0,18,'#ffb2be','#f35d94','#b83176'),{stroke:'#5a244d',width:3});
      c.line([[-6,-19],[-28,-2],[-47,-5]],'#ff9cae',2);
      c.ctx.beginPath();c.ctx.moveTo(14,-13);c.ctx.bezierCurveTo(55,-19,11,-63,47,-70);
      c.ink(null,{stroke:'#652952',width:16});c.ink(null,{stroke:'#fe82ab',width:11});
      c.circle(49,-68,13,'#ff93b1',{stroke:'#652952',width:2});
      c.poly([[57,-73],[77,-69],[70,-59],[59,-63]],'#ffe3b1',{stroke:'#652952',width:2});
      c.poly([[71,-69],[77,-69],[70,-59],[65,-61]],navy);
      c.circle(52,-72,2.6,navy);
      c.circle(56,-69,25,'#a9f8ff18',{stroke:'#9eebee',width:1.5});
      c.arc(56,-69,21,280,347,{stroke:'#defcff',width:2});
    });
  });
}

// Postal traffic trapped in the mailbox's tiny gravity well.
export function orbitingLetters(c,x,y,t){
  for(const [rx,ry,tilt] of [[157,44,-18],[120,56,22]]){
    c.layer({x,y,rot:tilt},()=>{
      c.ellipse(0,0,rx,ry,null,{stroke:'#90f2ff88',width:1.4,dash:[8,8]});
      for(let i=0;i<3;i++){
        const a=t*(tilt<0?2:2.7)+i*Math.PI*2/3;
        const s=.68+.27*(1+Math.sin(a));
        c.layer({x:rx*Math.cos(a),y:ry*Math.sin(a),scale:s,rot:Math.sin(a)*35},()=>{
          c.rr(-17,-10,34,20,2,ivory,{stroke:navy,width:1.6});
          c.line([[-16,-8],[0,3],[16,-8]],'#a75671',1.2);
          c.rect(8,-7,5,5,'#b45771');
        });
      }
    });
  }
}

// The same cream stock and red seal appear on each citation.
export function hoaNotice(c,x,y,w,h,{code,title,detail,fine,stampProgress=1}){
  c.layer({x,y,sx:w/560,sy:h/334},()=>{
    c.rr(8,10,560,334,11,'#060b1b80');
    c.rr(0,0,560,334,9,'#f7e8c8',{stroke:gold,width:4});
    c.rr(14,14,532,306,5,null,{stroke:'#9c8565',width:1.4});
    c.circle(55,49,23,navy);
    c.arc(55,49,15,45,328,{stroke:gold,width:2});
    c.star(55,49,9,ivory,{points:4});
    c.text('TRANQUILITY ESTATES HOA',91,47,{size:22,fill:navy,align:'left',tracking:1.8,small:true});
    c.text('NOTICE OF VIOLATION',91,71,{size:18,fill:red,align:'left',tracking:2.7,small:true});
    c.line([[28,91],[530,91]],'#a99171',1.5);
    c.text(code,34,126,{size:22,fill:red,align:'left',tracking:2,small:true});
    c.text(title,33,175,{size:44,font:'Anton',weight:400,fill:navy,max:493,align:'left'});
    c.text(detail,34,214,{size:24,weight:500,fill:navy,max:492,align:'left',small:true});
    c.line([[34,248],[523,248]],'#a99171',1.5);
    c.text(fine,35,288,{size:22,fill:navy,align:'left',small:true});
    if(stampProgress>0)c.layer({x:446,y:267,rot:-11,scale:1+.45*(1-stampProgress),alpha:stampProgress},()=>{
      c.rr(-71,-23,142,46,3,null,{stroke:red,width:4});
      c.text('CITED',0,10,{size:28,fill:red,tracking:3,small:true});
    });
  });
}

// A projected survey grid measures the crater against the legal datum.
export function craterMeasure(c,x,y,w,h,{depthCm,limitCm}){
  c.layer({x,y},()=>{
    for(let j=0;j<5;j++)c.ellipse(0,0,w*(.1+j*.095),h*(.1+j*.095),null,{stroke:'#81ecff8a',width:1.5});
    for(let j=-3;j<=3;j++)c.line([[j*w*.075,-h*.33],[j*w*.13,h*.33]],'#81ecff69',1.4);
    c.line([[-w*.46,-h*.17],[w*.46,-h*.17]],ice,2,{dash:[7,5]});
    c.line([[0,-h*.17],[0,h*.28],[w*.23,h*.28],[w*.58,h*.31]],ice,2.5);
    c.circle(0,h*.28,5,'#e1fcff');
    c.rr(w*.58,h*.1,w*.56,78,6,'#11243cef',{stroke:ice,width:1.5});
    c.text(`${depthCm} cm`,w*.86,h*.1+38,{size:32,fill:ivory});
    c.text(`LIMIT  ${limitCm} cm`,w*.86,h*.1+64,{size:17,fill:ice,tracking:1,small:true});
  });
}

// One illuminated dot for each board member's vote.
export function boardVoteOverlay(c,x,y,ayes,nays){
  c.layer({x,y},()=>{
    c.rr(-308,-1,616,112,12,'#091e36f5',{stroke:'#6ab6cb',width:2});
    c.text('MOTION 402-B: ORBITAL REMEDIATION',0,30,{size:21,fill:ice,tracking:1.35});
    [-247,-225,-203].forEach((dx,i)=>c.circle(dx,72,6,i<ayes?'#aef5db':i<ayes+nays?'#ff6484':'#3c5977'));
    c.text(`${ayes} AYE  /  ${nays} NAY`,0,88,{size:36,fill:ivory,tracking:3});
    c.line([[186,72],[266,72]],'#6ab6cb',2);
  });
}

// A brass ordinance gavel with a face milled like a lunar lander foot.
export function lunarGavel(c,x,y,scale,swing){
  c.layer({x,y,scale},()=>{
    c.rr(-94,1,188,33,12,'#463746',rule);
    c.ellipse(0,1,94,19,'#8b6462',rule);
    c.ellipse(0,0,68,10,'#bd916f',{stroke:'#f4ca87',width:2});
    c.layer({x:155,y:-29,rot:52*(1-swing)},()=>{
      c.rr(-160,-6,180,12,5,c.lin(0,-6,0,6,'#fff2bf','#b6744a'),rule);
      c.rr(-184,-31,54,55,9,c.lin(0,-31,0,23,'#ffdd99','#8c4c49'),rule);
      c.rr(-190,16,66,11,5,gold,rule);
      c.rr(-190,-35,66,11,5,gold,rule);
      c.line([[-175,-17],[-175,9]],'#ffedb9',2);
    });
  });
}
