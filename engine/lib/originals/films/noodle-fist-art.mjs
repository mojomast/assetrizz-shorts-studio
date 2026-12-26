const INK = '#170e2a', GOLD = '#ffd64e', LIGHT = '#fff5cd', TAU = 2 * Math.PI;
const edge = (width = 5, stroke = INK) => ({stroke, width});
const path = (k, paint, fill, outline) => {
  const c = k.ctx;
  c.beginPath();
  paint(c);
  k.ink(fill, outline);
};

// Lay down tapered radial streaks or a field of parallel action lines.
export function speedLines(k, {mode = 'radial', x = 640, y = 360, clear = 160,
  color = '#fff5cd', bg, alpha = .42, count = 46, angle = -13} = {}) {
  if (bg) k.bg(bg);
  if (mode === 'parallel') {
    k.layer({x, y, rot: angle}, () => {
      for (let i = 0; i < count; i++) {
        const yy = -640 + i * 1280 / count, w = 100 + k.rnd(i, 2) * 620;
        const xx = ((k.rnd(i, 9) * 2200 - k.t * 420) % 2200 + 2200) % 2200 - 1100;
        k.poly([[xx, yy], [xx + w, yy - 1], [xx + w, yy + 2 + k.rnd(i) * 9]], color,
          {alpha: alpha * (.25 + k.rnd(i, 5) * .75)});
      }
    });
    return;
  }
  for (let i = 0; i < count; i++) {
    const a = TAU * (i + k.rnd(i, 4) * .75) / count, d = .001 + k.rnd(i, 1) * .012;
    const r = clear + k.rnd(i, 3) * 300 + 18 * Math.sin(k.t * 11 + i);
    const p = (q, s) => [x + Math.cos(q) * s, y + Math.sin(q) * s];
    k.poly([p(a, r), p(a - d, 1500), p(a + d, 1500)], color,
      {alpha: alpha * (.25 + k.rnd(i, 7) * .75)});
  }
}

// Hold a single two-tone impact drawing for two or three whole 24 fps frames.
export function impactFrame(k, {at = 0, frames = 3, x = 640, y = 345, ink = INK,
  paper = LIGHT, draw} = {}) {
  const frame = Math.floor(k.t * 24 + 1e-7), start = Math.round(at * 24);
  if (frame < start || frame >= start + (frames === 2 ? 2 : 3)) return false;
  k.bg(ink);
  k.poly(Array.from({length: 42}, (_, i) => {
    const a = i / 42 * TAU, r = i % 2 ? 175 + k.rnd(i, 50) * 175 : 420 + k.rnd(i, 14) * 390;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  }), paper);
  draw?.(k, ink, paper);
  return true;
}

// Overlay inked eyes with hard iris shadows, pupils, catchlights and optional tears.
export function animeEyes(k, x, y, scale = 1, {iris = '#12cce3', dark = '#2453a0',
  gaze = 0, mood = 'wide', single = false, tears = false} = {}) {
  k.layer({x, y, scale}, () => {
    for (const side of single ? [0] : [-1, 1]) {
      k.layer({x: side * 43, rot: side * (mood === 'stern' ? 12 : -5)}, () => {
        const h = mood === 'stern' ? 22 : 30;
        const outline = c => {
          c.moveTo(-36, 0);
          c.bezierCurveTo(-23, -h - 11, 22, -h - 12, 36, -2);
          c.bezierCurveTo(25, h * .75, -21, h + 4, -36, 0);
          c.closePath();
        };
        path(k, outline, '#fffdfa', edge(5));
        k.layer({clip: outline}, () => {
          k.poly([[-38,-30],[38,-29],[38,-8],[-35,1]], '#cfbbeb');
          k.ellipse(gaze * 9, -2, 20, 28, iris, edge(3));
          k.layer({clip: c => c.ellipse(gaze * 9, -2, 19, 27, 0, 0, TAU)}, () => {
            k.poly([[-40,-40],[40,-40],[40,-5],[10,3],[-40,-10]], dark);
            k.ellipse(gaze * 9, -3, 9, 18, INK);
            k.ellipse(gaze * 9 - 8, -13, 7.5, 9, '#fff');
            k.circle(gaze * 9 + 10, 8, 4, '#fff');
            k.line([[gaze * 9-8,16],[gaze * 9+4,18]], '#fff6bc', 2.4);
          });
        });
        path(k, c => {
          c.moveTo(-40, -8);
          c.quadraticCurveTo(-10, -h * 1.7, 30, -13);
          c.lineTo(39, -22);
          c.lineTo(37, -2);
          c.quadraticCurveTo(12, -h * 1.42, -36, 1);
          c.closePath();
        }, INK);
        if (tears) {
          k.ellipse(side * 19, 13, 14, 6, '#aeecff', edge(2));
          path(k, c => {
            c.moveTo(side * 19 + 4, 16);
            c.quadraticCurveTo(side * 19 + 18, 33, side * 19 + 2, 48);
            c.quadraticCurveTo(side * 19 - 6, 45, side * 19 + 4, 16);
          }, '#54ddff', edge(2.5));
          k.circle(side * 19 + 5, 34, 3, '#fff');
        }
      });
    }
  });
}

// Paint a sweat drop, anger vein, blush, sparkle or three-stroke shock glyph.
export function emote(k, x, y, type, scale = 1) {
  k.layer({x, y, scale}, () => {
    if (type === 'sweat') {
      path(k, c => {
        c.moveTo(0,-28); c.bezierCurveTo(6,-10,24,1,17,17);
        c.bezierCurveTo(10,35,-18,25,-17,10); c.quadraticCurveTo(-15,-5,0,-28);
      }, '#57dfff', edge(4));
      k.ellipse(-6, 8, 4, 9, '#f3ffff');
    } else if (type === 'vein') {
      for (let i = 0; i < 4; i++) k.layer({rot: i * 90}, () => {
        path(k, c => {c.moveTo(4,-23); c.quadraticCurveTo(2,-3,22,-6);}, null, edge(10));
        path(k, c => {c.moveTo(4,-23); c.quadraticCurveTo(2,-3,22,-6);}, null, edge(5, '#ff487a'));
      });
    } else if (type === 'blush') {
      k.ellipse(0, 0, 27, 10, '#ff758d');
      for (let i = -2; i <= 2; i++) k.line([[i*9-3,6],[i*9+3,-7]], '#8b315c', 2);
    } else if (type === 'sparkle') {
      k.star(0, 0, 25, LIGHT, {points:4, inner:.22, ...edge(3)});
      k.star(20, -17, 10, GOLD, {points:4, inner:.25, ...edge(2)});
    } else if (type === 'shock') {
      for (let i = -1; i <= 1; i++) k.layer({rot: i * 26}, () =>
        k.poly([[-4,-10],[4,-10],[9,-34],[-8,-31]], GOLD, edge(3)));
    }
  });
}

// Raise a glowing corona of stepped, hard-edged flame tongues.
export function aura(k, x, y, r, color = '#40e8ff', {alpha = 1, phase = k.t} = {}) {
  const points = (s, n) => Array.from({length: 54}, (_, i) => {
    const a = i * TAU / 54, q = r * s * (i % 3 ? .78 : 1.03 + .14 * Math.sin(phase*6+i)) *
      (1 + .07 * Math.sin(i * 8.2 + n));
    return [x + q * Math.cos(a), y + q * Math.sin(a) * 1.24];
  });
  k.layer({alpha}, () => {
    k.circle(x, y, r * 1.65, k.rad(x, y, r * 1.65, color, color+'00'), {alpha:.37});
    k.poly(points(1.18, 2), '#332b77', edge(7));
    k.poly(points(1.1, 2), color);
    k.poly(points(.91, 2), LIGHT);
    k.poly(points(.83, 2), '#422c86');
  });
}

// Float deterministic sakura petals or hot embers across the frame.
export function petals(k, {count = 26, ember = false, alpha = .85, speed = 1, seed = 0} = {}) {
  for (let i = 0; i < count; i++) {
    const n = i + seed * 101, s = .32 + k.rnd(n, 3) * .66;
    const y = (k.rnd(n, 4) * 830 + k.t * speed * (ember ? -66 : 52) * s) % 830;
    const x = (k.rnd(n) * 1440 + k.t * speed * 43 + Math.sin(k.t * .9 + i) * 48) % 1440;
    k.layer({x: (x + 1440) % 1440 - 80, y:(y + 830) % 830 - 55, scale:s,
      rot:k.t * 32 + i * 79, alpha}, () => {
      if (ember) k.poly([[0,-12],[6,-2],[0,11],[-4,3]], i % 3 ? GOLD : '#fc587f');
      else {
        path(k, c => {
          c.moveTo(-13,5); c.quadraticCurveTo(-7,-9,7,-10); c.lineTo(6,-5);
          c.lineTo(13,-8); c.quadraticCurveTo(17,8,-13,5);
        }, '#ff9dc6', edge(1.7, '#672747'));
        k.line([[-10,4],[6,3],[10,0]], '#e65198', 1.7);
      }
    });
  }
}

// Set slanted display type with a thick ink keyline and a hard colored drop shadow.
export function animeTitle(k, text, x, y, {size = 96, fill = GOLD, shadow = '#ed327b',
  max = 1130, outline = Math.max(4, size * .1), tracking = 1, align = 'center',
  rot = 0, alpha = 1, quiet = false} = {}) {
  const style = {size, max, tracking, align, font:'DejaVu Sans', weight:900, italic:true, alpha};
  k.layer({x,y,rot}, () => {
    k.text(text, 4, size * .09, {...style, fill:shadow, stroke:INK, width:outline+3, quiet:true});
    k.text(text, 0, 0, {...style, fill, stroke:INK, width:outline, quiet});
  });
}

// Sweep a timed gold highlight over an outlined English karaoke lyric.
export function karaokeBar(k, text, from, to, {x = 640, y = 653, size = 35} = {}) {
  if (!k.on(from, to)) return;
  const style = {size, font:'DejaVu Sans', weight:900, stroke:INK, width:7};
  const w = k.measure(text, style), u = k.p(from, to, 'linear');
  k.rr(x-w/2-27,y-size-10,w+54,size+27,9,'#190e31',edge(3,'#9b60ca'));
  k.rect(x-w/2,y+10,w*u,3,GOLD);
  k.text(text,x,y,{...style,fill:'#fff'});
  k.layer({clip:[x-w/2-4,y-size-8,(w+8)*u,size+17]}, () =>
    k.text(text,x,y,{...style,fill:GOLD,quiet:true}));
}

// Draw a gourmet, instant or golden ramen bowl, with an optional curl of steam.
export function ramenBowl(k, x, y, scale = 1, {kind = 'gourmet', steam = true, phase = k.t} = {}) {
  const palettes = {
    gourmet:['#e93565','#962750','#964116'],
    instant:['#1dc9bd','#156b8d','#c47125'],
    golden:['#ffcf46','#c15c2b','#e88721']
  };
  const [base, shadow, broth] = palettes[kind] ?? palettes.gourmet;
  k.layer({x,y,scale}, () => {
    const body = c => {
      c.moveTo(-118,-2); c.bezierCurveTo(-99,70,-66,90,0,91);
      c.bezierCurveTo(70,90,101,62,118,-2); c.closePath();
    };
    path(k, body, base, edge(7));
    k.layer({clip:body}, () => {
      path(k,c => {c.moveTo(-126,36); c.quadraticCurveTo(35,91,130,16);
        c.lineTo(128,100);c.lineTo(-120,100);c.closePath();},shadow);
      k.line([[-78,46],[-55,55],[-25,61]], LIGHT, 4);
      k.star(50,48,18,LIGHT,{points:4,inner:.28,...edge(2.5)});
    });
    k.ellipse(0,-4,119,39,LIGHT,edge(7));
    k.ellipse(0,-4,108,29,broth,edge(3));
    for (let i = 0; i < 6; i++) {
      path(k,c => {c.moveTo(-70 + i*8,-11+i*4); c.bezierCurveTo(-46+i*7,-34+i*6, -35+i*6,25-i*3,-3+i*11,-4+i*3);
        c.quadraticCurveTo(29+i*5,-19+i*3,64+i*3,-7+i*2);},null,edge(8,'#733622'));
      path(k,c => {c.moveTo(-70 + i*8,-11+i*4); c.bezierCurveTo(-46+i*7,-34+i*6,-35+i*6,25-i*3,-3+i*11,-4+i*3);
        c.quadraticCurveTo(29+i*5,-19+i*3,64+i*3,-7+i*2);},null,edge(4,'#ffe169'));
    }
    for (let i=0;i<9;i++) k.layer({x:-81+k.rnd(i,36)*166,y:-18+k.rnd(i,56)*33,rot:i*59}, () =>
      k.ellipse(0,0,4.5,2.3,'#9def75',edge(1.5,'#286044')));
    if (kind === 'gourmet') {
      k.layer({x:56,y:-13,rot:19}, () => {
        k.ellipse(0,0,30,18,'#ffebe0',edge(3));
        k.ellipse(2,1,13,10,'#ffa223',edge(2,'#c15f27'));
        k.ellipse(-2,-2,5,3,'#ffe573');
      });
      k.poly([[-80,-5],[-87,-47],[-54,-45],[-55,-8]],'#24534d',edge(3));
      k.line([[-76,-40],[-65,-36],[-69,-19]],'#669061',3);
    }
    if (steam) for(let i=0;i<3;i++){
      const dx=(i-1)*43, w = Math.sin(phase*2.4+i) * 13;
      path(k,c => {c.moveTo(dx,-44);
        c.bezierCurveTo(dx+29,-69,dx-34+w,-87,dx-4+w,-120-i*9);
        c.bezierCurveTo(dx-8+w,-89,dx+49,-71,dx,-44);},'#fff9de',{alpha:.41+i*.1});
    }
  });
}

// Curl a dragon of flat orange and yellow flame up from the wok.
export function flameDragon(k, x, y, scale = 1, {facing = 1, phase = k.t} = {}) {
  k.layer({x,y,scale,sx:facing}, () => {
    const c = k.ctx, wag = Math.sin(phase*3)*16;
    const spine = () => {
      c.moveTo(-59,7); c.bezierCurveTo(164,-11,166,-94,24,-125);
      c.bezierCurveTo(-155,-163,-173,-237,-84,-279);
      c.bezierCurveTo(-26,-309,83,-269,107,-303+wag);
    };
    c.beginPath();spine();k.ink(null,edge(58));
    c.beginPath();spine();k.ink(null,edge(47,'#eb3259'));
    c.beginPath();spine();k.ink(null,edge(32,'#ff842b'));
    c.beginPath();spine();k.ink(null,edge(13,'#ffdf52'));
    for(let i=0;i<10;i++){
      const xx = -94 + i*21, yy = -36 - Math.sin(i*2.3)*26 - i*4.4;
      path(k,p=>{p.moveTo(xx-9,yy+66);p.quadraticCurveTo(xx-34,yy+32,xx+8,yy-16);
        p.quadraticCurveTo(xx+2,yy+25,xx+38,yy+37);p.closePath();},i%2?'#ffae34':'#f34d48',edge(3));
    }
    k.layer({x:106,y:-303+wag},()=>{
      k.poly([[-59,14],[-69,-10],[-110,-65],[-51,-32],[-58,-83],[-28,-55],[-2,-96],[10,-52],
        [39,-39],[54,-14],[102,-9],[107,13],[65,28],[88,40],[48,53],[8,45],[-17,53],[-62,42]],'#ff9233',edge(6));
      k.poly([[-59,22],[-24,-20],[25,-27],[42,-1],[96,2],[61,18],[22,16],[-2,42],[-45,31]],'#ffdf53');
      k.poly([[26,22],[98,15],[65,33],[88,40],[33,42],[14,34]],'#883042',edge(3));
      k.poly([[48,24],[59,22],[56,35],[63,33],[71,19],[83,17],[73,36],[30,37]],LIGHT);
      k.poly([[-24,-20],[24,-9],[15,4],[-5,5]],LIGHT,edge(4));
      k.ellipse(7,-5,4,7,INK);
      k.circle(88,0,4,INK);
      k.line([[56,3],[121,-46],[151,-49]],'#fff27a',4);
    });
    k.ellipse(0,14,123,22,'#5a4671',edge(6));
    path(k,c=>{c.moveTo(-119,14);c.quadraticCurveTo(-79,97,0,98);
      c.quadraticCurveTo(76,98,119,14);c.quadraticCurveTo(0,52,-119,14);},'#302640',edge(6));
    k.line([[96,43],[158,15],[186,15]],INK,17);
    k.line([[112,39],[156,19],[181,19]],'#a68aa4',5);
  });
}

// Draw a crescent knife trail timed to the leading edge of the blade.
export function chefKnifeSlash(k, x, y, scale = 1, progress = 1) {
  if (progress <= 0) return;
  k.layer({x,y,scale,rot:-19,alpha:Math.min(1,progress*6)}, () => {
    const end = -2.9 + k.clamp(progress)*3.8;
    path(k,c=>{
      c.arc(0,27,220,-2.9,end);
      c.arc(14,22,189,end,-2.9,true);c.closePath();
    },'#fdfbde',edge(5,'#7551a1'));
    if (end > -2.7) path(k,c=>c.arc(0,27,228,-2.9,end-.15),null,edge(4,'#75eaff'));
    k.layer({x:Math.cos(end)*220,y:27+Math.sin(end)*220,rot:(end+Math.PI/2)*180/Math.PI},()=>{
      k.poly([[-84,-8],[-25,-24],[67,-25],[86,-12],[69,10],[-34,10]],'#dbf7ff',edge(5));
      k.poly([[-78,-7],[-38,-4],[77,-11],[67,5],[-33,5]],'#7794d4');
      k.rr(55,-13,63,22,5,'#57395b',edge(4));
    });
  });
}

// Dress a tournament cooking station with an inked counter and insignia.
export function cookingStation(k, x, y, scale = 1, {color = '#ec427d', mark = '01', short = false} = {}) {
  k.layer({x,y,scale},()=>{
    const h = short ? 89 : 146;
    k.poly([[-205,0],[205,0],[175,h],[-177,h]],'#34234d',edge(7));
    k.poly([[-171,24],[171,24],[150,h-13],[-148,h-13]],color,edge(4));
    k.poly([[-170,25],[171,25],[161,58],[-163,39]],'#272247',{alpha:.55});
    k.poly([[-216,3],[-182,-30],[188,-30],[216,3],[209,20],[-211,20]],'#b4bde7',edge(6));
    k.poly([[-215,4],[216,4],[209,19],[-210,19]],'#625483');
    k.line([[-172,-20],[159,-20]],'#eee6ff',4);
    animeTitle(k,mark,0,h*.76,{size:short?33:50,fill:LIGHT,outline:6});
    for(const xx of [-160,160]) k.circle(xx,16,4,GOLD,edge(2));
  });
}

// Set the master's tiled judging dais under a carved bowl crest.
export function judgePodium(k, x, y, scale = 1) {
  k.layer({x,y,scale},()=>{
    k.poly([[-167,0],[167,0],[146,146],[-145,146]],'#291e51',edge(7));
    k.poly([[-132,25],[133,25],[114,124],[-112,124]],'#584099',edge(4));
    k.poly([[-131,25],[132,25],[117,71],[-112,44]],'#392865');
    k.rr(-191,-13,382,32,8,'#ffe184',edge(6));
    k.line([[-169,-3],[171,-3]],'#fff8cd',5);
    k.circle(0,76,41,'#291c46',edge(4,GOLD));
    k.arc(0,72,22,89,271,edge(6,GOLD));
    k.line([[-28,72],[28,72]],GOLD,5);
    k.line([[-13,64],[-9,54],[-13,45],[1,37]],LIGHT,3);
    k.line([[7,63],[13,53],[9,44],[22,36]],LIGHT,3);
  });
}

// Expand a broth-sized singularity into galaxies and golden noodle-born stars.
export function cosmicBirth(k, progress) {
  const u = k.clamp(progress), x = 640, y = 349;
  const ignition = k.clamp(u*6), spread = k.clamp((u-.06)*1.7);
  const spin = u*2.55, reach = 12 + spread*620;
  const core = 9 + 52*Math.sin(Math.PI*k.clamp(ignition*.81)) + spread*15;
  const shock = k.clamp((u-.065)*5);
  if (shock>0 && shock<1) {
    k.layer({x,y,rot:-18,sy:.62},()=>{
      k.ellipse(0,0,1+shock*755,1+shock*755,null,{...edge(12-7*shock,'#ff8d55'),alpha:(1-shock)*.8});
      k.ellipse(0,0,1+shock*650,1+shock*650,null,{...edge(6,LIGHT),alpha:(1-shock)*.75});
    });
  }
  k.circle(x,y,core*3.7,k.rad(x,y,core*3.7,'#fff6abca','#ff9c4f22','#ffba5500'));
  k.star(x,y,core*2.7,LIGHT,{points:8,inner:.18,rot:spin*22,...edge(3,'#fda247')});
  k.circle(x,y,core*.71,'#fffaf0',edge(4,'#ffac46'));
  for(let arm=0;arm<6;arm++){
    const points = Array.from({length:53},(_,i)=>{
      const g=i/52, a=spin+arm*TAU/6+g*5.2, r=g*reach;
      return [x+Math.cos(a)*r,y+Math.sin(a)*r*.57+Math.sin(g*43+spin*2+arm)*g*19];
    });
    k.line(points,arm%2?'#ae4bc9':'#465be1',Math.max(2,spread*27),{alpha:.33});
    k.line(points,'#ff8c40',Math.max(1,spread*8),{alpha:.75});
    k.line(points,LIGHT,Math.max(1,spread*2.8),{alpha:.86});
    for(let i=6;i<52;i+=6){
      const [px,py]=points[i], r=k.rnd(i,arm), lit=k.clamp((u-.14-i*.006-arm*.013)*6);
      k.star(px,py,(2+r*17*spread)*lit,i%4?GOLD:'#d4fdff',{points:4,inner:.26,rot:12});
      if (lit>.2 && lit<.83) {
        const wave=(lit-.2)/.63;
        k.circle(px,py,4+wave*29,null,{...edge(2,LIGHT),alpha:(1-wave)*.67});
      }
    }
  }
  for(let i=0;i<43;i++){
    const a=k.rnd(i,77)*TAU+spin*.24, d=k.rnd(i,39)*reach*1.5;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.66;
    const r=k.rnd(i,7)*3.6 + 1;
    k.circle(px,py,r,i%4?'#ffdd7b':'#fc81d6',{alpha:spread*.88});
    if(i%11===0 && spread>.15){
      k.ellipse(px,py,r*5,r*1.9,'#bb62fb2e',edge(1.4,'#c3a1ff'));
      k.circle(px,py,r*1.5,'#fff4b2');
    }
  }
  const galaxies = [[345,158,88,-27,0],[911,558,102,-23,1],[943,163,58,24,2],[311,552,51,-32,3]];
  for (const [px,py,s,tilt,i] of galaxies) {
    const lit=k.clamp((u-.41-i*.068)*4.6);
    if(!lit) continue;
    k.layer({x:px,y:py,scale:lit,alpha:lit,rot:tilt},()=>{
      const halo=i%2?'#bd6fff':'#7dcfff';
      k.ellipse(0,0,s*1.4,s*.65,halo,{alpha:.14});
      for(let n=0;n<3;n++){
        const curve=Array.from({length:29},(_,j)=>{
          const v=j/28,a=v*4.7+n*TAU/3+spin,r=s*v;
          return [Math.cos(a)*r,Math.sin(a)*r*.51];
        });
        k.line(curve,halo,5,{alpha:.9});
        k.line(curve,LIGHT,1.6,{alpha:.87});
      }
      k.star(0,0,s*.24,LIGHT,{points:4,inner:.21,rot:tilt});
    });
  }
}
