// Custom vector art for ANTIQUE TUPPERWARE: dignified Sunday-afternoon antiques appraisal props.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

const INK='#24130a';
const O={stroke:INK,width:3.5};
const BRASS='#d4a84b';
const BRASS_HI='#f6dc8d';
const BRASS_DK='#8c651e';
const BAIZE='#1e4a38';
const BAIZE_DK='#123024';
const MAHOG='#3c2214';
const CREAM='#f6eedc';

/** Warm mahogany museum appraisal gallery with velvet baize wainscot, gilded frames, and sconces. */
export function museumHall(k,{curtains=true,sconces=true}={}){
  k.rect(-200,-120,1680,960,k.lin(0,0,0,720,'#2a160c',MAHOG,'#1f1109'));
  // Subtle damask wallpaper stripe band on upper wall
  for(let x=-120;x<1420;x+=64)k.rect(x,-100,24,540,'#4c2b19',{alpha:.28});
  // Gilded chair rail & velvet baize lower wainscot
  k.rect(-200,420,1680,14,k.lin(0,420,0,434,BRASS_HI,BRASS,BRASS_DK));
  k.rect(-200,434,1680,200,k.lin(0,434,0,634,BAIZE,BAIZE_DK));
  for(let x=-120;x<1420;x+=220){
    k.rr(x,452,188,120,6,null,{stroke:BRASS,width:2.5,alpha:.45});
  }
  // Polished mahogany museum floor
  k.rect(-200,600,1680,240,k.lin(0,600,0,760,'#4a2a18','#26140b'));
  k.rect(-200,596,1680,8,BRASS_DK);
  // Hanging gilded oval portraits on back wall
  for(const [fx,fy,rx,ry] of [[240,210,72,92],[640,185,96,118],[1040,210,72,92]]){
    k.ellipse(fx,fy,rx+14,ry+14,k.lin(fx-rx,fy-ry,fx+rx,fy+ry,BRASS_HI,BRASS,BRASS_DK),O);
    k.ellipse(fx,fy,rx,ry,'#231a14',{stroke:BRASS_DK,width:3});
    // Faint still-life silhouette inside frame
    k.ellipse(fx,fy+24,rx*.42,ry*.28,'#4f3624',{alpha:.55});
    k.circle(fx,fy-14,rx*.26,'#6a4a30',{alpha:.45});
  }
  if(sconces){
    for(const sx of [430,850]){
      k.circle(sx,210,130,k.rad(sx,210,130,'#ffe4a848','#ffe4a800'));
      k.rr(sx-8,215,16,38,4,BRASS,O);
      k.poly([[sx-22,216],[sx+22,216],[sx+14,174],[sx-14,174]],CREAM,{stroke:BRASS_DK,width:2.5});
      k.circle(sx,196,16,k.rad(sx,196,16,'#fff6d6','#ffd27a00'));
    }
  }
  if(curtains){
    for(const side of [-1,1]){
      const cx=side<0?0:1280;
      k.poly([[cx,-100],[cx-side*170,-100],[cx-side*135,760],[cx,760]],k.lin(cx,0,cx-side*170,0,'#122e22',BAIZE,'#0c2017'));
      k.line([[cx-side*135,-100],[cx-side*115,760]],BRASS,5);
    }
  }
}

/** Velvet-draped museum appraisal table with gold fringe and optional brass display pedestal; (x,y) is floor centre. */
export function appraisalTable(k,x,y,{scale=1,width=780,pedestal=true,cloth=BAIZE}={}){
  k.layer({x,y,scale},()=>{
    const hw=width/2;
    // Floor shadow
    k.ellipse(0,6,hw+28,18,'#0c060366');
    // Mahogany legs peeking underneath
    for(const d of [-1,1])k.rr(d*(hw-48)-14,-56,28,56,4,MAHOG,O);
    // Velvet tablecloth body
    k.rr(-hw,-216,width,182,[12,12,6,6],k.lin(0,-216,0,-34,cloth,BAIZE_DK),O);
    // Subtle vertical cloth folds
    for(let fx=-hw+56;fx<hw-40;fx+=74){
      k.rect(fx,-196,16,154,'#0a1d15',{alpha:.28});
      k.rect(fx+18,-196,8,154,'#3c8266',{alpha:.16});
    }
    // Table top bevelled lip
    k.rr(-hw-14,-236,width+28,28,8,k.lin(0,-236,0,-208,'#2e6b52',cloth),O);
    // Gold bullion fringe along the lower hem
    k.rect(-hw,-52,width,10,BRASS);
    for(let fx=-hw+8;fx<hw-8;fx+=14){
      k.line([[fx,-42],[fx,-28]],BRASS_HI,3);
    }
    // Front museum emblem plaque on tablecloth
    k.rr(-132,-164,264,56,8,MAHOG,{stroke:BRASS,width:3.5});
    k.text('HERITAGE APPRAISAL',0,-128,{size:20,font:'Lora',weight:700,fill:BRASS_HI,tracking:1.5,small:true,quiet:true});
    if(pedestal){
      // Brass display pedestal centred on table top (top surface at y = -268)
      k.ellipse(0,-234,116,18,BRASS_DK,O);
      k.rr(-92,-266,184,32,6,k.lin(-92,0,92,0,BRASS_DK,BRASS_HI,BRASS,BRASS_DK),O);
      k.ellipse(0,-266,102,16,k.lin(-102,0,102,0,BRASS,BRASS_HI,BRASS_DK),O);
      k.ellipse(0,-268,86,11,'#5e1a1a',{stroke:BRASS_DK,width:2});
    }
  });
}

/** Stained 1983 burnt-orange plastic leftover container with optional lid, patina, and bottom mold-stamp view. */
export function tupperwareTub(k,x,y,{scale=1,lid=false,lidGap=0,lidColor='#f4e9d3',snapFlash=0,stain=true,bottomView=false,rot=0,mysteryInside=false}={}){
  k.layer({x,y,scale,rot},()=>{
    if(bottomView){
      // Overhead bottom view showing authentic 1983 mold stamp
      k.circle(0,0,152,k.rad(-25,-25,165,'#e36f38','#b8431b','#8c2d10'),O);
      k.circle(0,0,132,null,{stroke:'#f4a273',width:3,alpha:.55});
      k.circle(0,0,106,'#c44c22',{stroke:'#7a250c',width:3});
      // Injection-molding sprue nub in centre
      k.circle(0,0,12,'#8f2b16',{stroke:'#f08b5c',width:2});
      // Embossed bottom stamp text
      k.text('POLY-CHEF  PAT. 1983',0,-52,{size:19,font:'Bitter',weight:700,fill:'#f5b78e',alpha:.82,small:true,quiet:true});
      k.text('LOT #47 · DISHWASHER UNSAFE',0,62,{size:16,font:'Bitter',weight:700,fill:'#f5b78e',alpha:.78,small:true,quiet:true});
      if(stain){
        k.ellipse(26,-16,64,40,'#8c230e',{alpha:.32});
      }
      return;
    }

    // Contact shadow
    k.ellipse(0,6,94,16,'#12080455');
    // Translucent burnt-orange body (tapered cylinder)
    k.poly([[-82,-112],[82,-112],[68,-6],[-68,-6]],k.lin(-82,0,82,0,'#b8431b','#e0662f','#c94d1e','#963112'),O);
    k.ellipse(0,-6,68,14,'#a83a16',{stroke:INK,width:3});

    // Optional faint green mystery shape inside (for post-credits stinger)
    if(mysteryInside){
      k.ellipse(0,-54,50,30,'#3b7824',{alpha:.72});
      k.circle(-20,-62,16,'#6cb83b',{alpha:.68});
      k.circle(20,-48,15,'#295918',{alpha:.72});
      // Two tiny suspicious eyes peeking from the mystery leftovers
      k.circle(-10,-58,4.5,'#f6eedc',{alpha:.85});
      k.circle(10,-58,4.5,'#f6eedc',{alpha:.85});
      k.circle(-10,-58,2,'#140b06',{alpha:.9});
      k.circle(10,-58,2,'#140b06',{alpha:.9});
    }

    // Famous 1983 tomato-sauce patina ring inside the plastic
    if(stain){
      k.poly([[-76,-78],[76,-78],[70,-38],[-70,-38]],'#992612',{alpha:.42});
      k.ellipse(0,-78,76,13,'#b32e14',{alpha:.5});
      k.ellipse(-26,-56,22,12,'#7d1c0c',{alpha:.38});
      k.ellipse(28,-46,18,10,'#7d1c0c',{alpha:.34});
    }

    // Ribbed vintage grip grooves & glossy specular highlight
    for(const rx of [-54,-28,0,28,54]){
      k.line([[rx,-102],[rx*.86,-18]],'#7a240e',{width:2.5,alpha:.35});
    }
    k.poly([[-66,-106],[-46,-106],[-38,-18],[-54,-18]],'#ffd8bd',{alpha:.35});

    // Rolled lip rim at top of tub
    k.ellipse(0,-112,88,18,k.lin(-88,0,88,0,'#c94d1e','#f08b5c','#b8431b'),O);
    k.ellipse(0,-112,76,12,'#8c2b12',{stroke:'#5e1a0a',width:2});

    // Optional snapping translucent lid
    if(lid){
      const ly=-118-lidGap;
      k.layer({y:ly},()=>{
        // Lid skirt
        k.rr(-94,-10,188,22,10,lidColor,{stroke:INK,width:3.5,alpha:.92});
        // Domed seal top & concentric burp-seal ring
        k.ellipse(0,-8,92,19,k.lin(-92,0,92,0,'#dfd0b4',lidColor,'#fff7e6','#cbb898'),O);
        k.ellipse(0,-9,72,13,null,{stroke:'#b8a27e',width:2.5});
        k.ellipse(0,-10,48,8,'#ffffff',{alpha:.4});
        // Pull tab on right side
        k.rr(82,-12,26,14,6,lidColor,O);
      });
      if(snapFlash>0.01){
        k.ellipse(0,-116,104+snapFlash*36,24+snapFlash*10,null,{stroke:BRASS_HI,width:6*snapFlash,alpha:snapFlash});
        k.ellipse(0,-116,128+snapFlash*54,32+snapFlash*14,null,{stroke:'#ffffff',width:3*snapFlash,alpha:snapFlash*.8});
      }
    }
  });
}

/** Ornate brass jeweller's loupe with folded handle and glass glint; (x,y) is lens centre. */
export function jewellerLoupe(k,x,y,{scale=1,rot=0,glint=0}={}){
  k.layer({x,y,scale,rot},()=>{
    // Teardrop brass protective swing-case handle
    k.poly([[42,-28],[144,-54],[158,-30],[146,16],[44,28]],k.lin(42,-40,158,20,BRASS_HI,BRASS,BRASS_DK),O);
    k.circle(134,-20,10,MAHOG,{stroke:BRASS_DK,width:2.5});
    // Outer knurled brass barrel
    k.circle(0,0,76,k.lin(-76,-76,76,76,BRASS_HI,BRASS,BRASS_DK),O);
    k.circle(0,0,62,'#5e4214',{stroke:INK,width:2.5});
    // Translucent magnifying glass lens
    k.circle(0,0,56,k.rad(-18,-18,66,'#ffffff88','#d9f0f744','#8ec4d422'),{stroke:BRASS_HI,width:3});
    // Curved lens glare
    k.arc(0,0,44,-55,15,{stroke:'#ffffffcc',width:6});
    if(glint>0){
      const gx=mix(-34,34,glint),gy=mix(-24,24,glint);
      k.star(gx,gy,18,'#ffffff',{points:4,inner:.22,alpha:Math.sin(glint*Math.PI)});
    }
  });
}

/** Overflowing wooden kitchen drawer crammed with 47 mismatched plastic lids; (x,y) is bottom centre. */
export function lidDrawer(k,x,y,{scale=1,tilt=0,overflow=1}={}){
  k.layer({x,y,scale,rot:tilt},()=>{
    const colors=['#4b86b4','#e8c547','#d95d39','#63a375','#f2e6cf','#8e6c88','#e07a5f','#5c80bc'];
    // Back of wooden drawer
    k.rr(-190,-155,380,145,8,'#784b26',O);
    // Chaotic pile of mismatched lids erupting out the top
    const n=Math.round(18*overflow);
    for(let i=0;i<n;i++){
      const lx=(rnd(i,1)-.5)*310,ly=-135-rnd(i,2)*95*overflow,lr=(rnd(i,3)-.5)*95;
      const col=colors[i%colors.length];
      k.layer({x:lx,y:ly,rot:lr},()=>{
        if(i%3===0)k.rr(-44,-14,88,28,8,col,O);
        else if(i%3===1)k.ellipse(0,0,42,16,col,O);
        else k.rr(-28,-10,56,20,5,col,O);
      });
    }
    // Front wooden face of drawer
    k.rr(-202,-112,404,112,8,k.lin(0,-112,0,0,'#b57b45','#855226'),O);
    k.rr(-184,-96,368,80,4,null,{stroke:'#5e3716',width:3});
    // Brass cup pull handle
    k.rr(-46,-68,92,26,[6,6,18,18],k.lin(0,-68,0,-42,BRASS_HI,BRASS_DK),O);
    // Handwritten kitchen tape label
    k.rr(-74,-34,148,22,3,'#f5ebd1',{stroke:'#8c7a5b',width:2});
    k.text('THE LID DRAWER (47)',0,-18,{size:14,font:'Bitter',weight:700,fill:INK,small:true,quiet:true});
  });
}

/** Individual mismatched plastic lid (square, tiny, warped, or hero translucent) for the fitting montage. */
export function mismatchedLid(k,x,y,{scale=1,shape='square',color='#4b86b4',rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(shape==='square'){
      k.rr(-96,-28,192,56,12,color,O);
      k.rr(-80,-18,160,36,8,null,{stroke:'#ffffff77',width:3});
    }else if(shape==='tiny'){
      k.ellipse(0,0,44,14,color,O);
      k.ellipse(0,-2,32,9,null,{stroke:'#ffffff88',width:2.5});
    }else if(shape==='warped'){
      k.poly([[-92,8],[-42,-26],[46,-18],[96,12],[48,24],[-48,18]],color,O);
      k.line([[-68,0],[-12,-14],[64,4]],'#ffffff77',3);
    }else{
      // Hero translucent round lid #47
      k.ellipse(0,0,96,22,color,O);
      k.ellipse(0,-2,74,14,null,{stroke:'#b8a27e',width:2.5});
      k.rr(84,-6,26,12,5,color,O);
    }
  });
}

/** Gilded brass and mahogany museum valuation plaque displaying an appraisal figure; (x,y) is centre. */
export function valuationPlaque(k,x,y,amount,{scale=1,subtitle='ESTIMATED VALUE',reveal=1,shimmer=0}={}){
  k.layer({x,y,scale:scale*clamp(reveal,0.01,1.2)},()=>{
    const w=470,h=178;
    // Outer mahogany backing
    k.rr(-w/2-12,-h/2-12,w+24,h+24,16,MAHOG,O);
    // Bevelled brass plate
    k.rr(-w/2,-h/2,w,h,10,k.lin(-w/2,-h/2,w/2,h/2,BRASS_HI,BRASS,'#e7c36a',BRASS_DK),O);
    k.rr(-w/2+14,-h/2+14,w-28,h-28,6,'#1f120a',{stroke:BRASS_HI,width:2.5});
    // Corner brass rivets
    for(const dx of [-w/2+28,w/2-28])for(const dy of [-h/2+28,h/2-28]){
      k.circle(dx,dy,6,BRASS_HI,{stroke:INK,width:2});
    }
    // Animated light sweep
    if(shimmer>0){
      const sx=mix(-w/2-40,w/2+40,shimmer%1);
      k.layer({clip:[-w/2+14,-h/2+14,w-28,h-28,6]},()=>{
        k.poly([[sx,-h],[sx+58,-h],[sx+18,h],[sx-40,h]],'#fff6d6',{alpha:.22});
      });
    }
    k.text(subtitle,0,-40,{size:22,font:'Lora',weight:700,fill:BRASS_HI,tracking:3});
    k.text(amount,0,34,{size:68,font:'Bitter',weight:900,fill:CREAM,max:w-64});
  });
}

/** Gilded serif antiques title lockup with spinning brass loupe emblem; (x,y) is centre. */
export function antiquesTitleLockup(k,x,y,{u=1,loupeSpin=0}={}){
  k.layer({x,y},()=>{
    const w=880,h=390;
    // Ornate double-ruled museum title cartouche
    k.rr(-w/2,-h/2,w,h,18,'#24130ae6',{stroke:BRASS,width:6,alpha:clamp(u*2)});
    k.rr(-w/2+16,-h/2+16,w-32,h-32,12,null,{stroke:BRASS_HI,width:2,alpha:clamp(u*2)*.8});
    // Spinning brass magnifying loupe crest at top
    k.layer({x:0,y:-152,scale:.68},()=>{
      k.circle(0,0,72,BAIZE,{stroke:BRASS_HI,width:4});
      jewellerLoupe(k,0,0,{scale:.62,rot:loupeSpin});
    });
    k.text('HERITAGE ROADSHOW: PLASTIC ARTS EDITION',0,-72,{size:20,font:'Lora',weight:700,fill:BRASS_HI,tracking:3.5,alpha:clamp((u-.15)*3)});
    // Horizontal filigree divider
    k.line([[-300,-52],[300,-52]],BRASS,2,{alpha:clamp((u-.2)*3)});
    // Main title
    k.text('ANTIQUE',0,22,{size:88,font:'Bitter',weight:900,fill:CREAM,stroke:INK,width:6,tracking:6,alpha:clamp((u-.1)*3)});
    k.text('TUPPERWARE',0,104,{size:84,font:'Bitter',weight:900,fill:BRASS_HI,stroke:INK,width:6,tracking:5,alpha:clamp((u-.22)*3)});
    k.line([[-240,126],[240,126]],BRASS,2,{alpha:clamp((u-.35)*3)});
    k.text('SUNDAY APPRAISAL SPECIAL',0,164,{size:25,font:'Lora',italic:true,weight:700,fill:CREAM,tracking:4,alpha:clamp((u-.38)*3)});
  });
}

/** Ornate museum lower-third appraisal chyron with cream serif card and optional live valuation badge. */
export function appraisalChyron(k,title,subtitle,{u=1,value='',valueColor=BRASS_HI,x=70,y=520}={}){
  if(u<=0.01)return;
  k.layer({x:x-(1-u)*420,y,alpha:clamp(u*1.2)},()=>{
    const w=value?670:500,h=84;
    k.rr(0,-h/2,w,h,8,CREAM,{stroke:MAHOG,width:4});
    k.rect(0,-h/2,12,h,BAIZE);
    k.rect(12,-h/2,4,h,BRASS);
    k.text(title,30,-6,{size:27,font:'Bitter',weight:900,fill:INK,align:'left',max:450});
    k.text(subtitle,30,24,{size:19,font:'Lora',italic:true,weight:700,fill:'#5a3520',align:'left',max:450});
    if(value){
      k.rr(w-178,-h/2+10,166,h-20,6,MAHOG,{stroke:BRASS,width:2.5});
      k.text(value,w-95,10,{size:32,font:'Bitter',weight:900,fill:valueColor,max:152});
    }
  });
}
