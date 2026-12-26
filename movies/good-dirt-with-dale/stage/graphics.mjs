// Good Dirt with Dale: PBS-style lower thirds, chemistry / NPK explainer cards, title cards.
const SERIF = 'Georgia', SANS = 'Inter';
const CREAM = '#f7f1e1', INK = '#23301f', GREEN = '#2f6b3a', GOLD = '#d9a441';

function panel(k, x, y, w, h, alpha=1) {
  k.layer({alpha},()=>{
    k.rr(x+6,y+8,w,h,14,'#00000055');
    k.rr(x,y,w,h,14,CREAM,{stroke:'#cdbf9c',width:3});
    k.rect(x,y+14,10,h-28,GREEN);
  });
}
function subLabel(s){ return s; }

// card: {type, title, ...}
export function card(k, c, u, alpha) {
  const slide = (1-u)*60;
  k.layer({x:slide, alpha},()=>{
    if (c.type === 'formula') {
      const w = 470, h = 250, x = 760, y = 110;
      panel(k, x, y, w, h);
      k.text(c.kicker ?? 'CHEMISTRY', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.name, x+34, y+80, {size:30, font:SERIF, weight:700, fill:INK, align:'left'});
      formula(k, c.formula, x + w/2 + 8, y+150, 64);
      if (c.note) k.text(c.note, x + w/2 + 8, y+215, {size:22, font:SANS, weight:600, fill:'#5a4a2a'});
    } else if (c.type === 'npk') {
      const w = 470, h = 300, x = 760, y = 100;
      panel(k, x, y, w, h);
      k.text(c.kicker ?? 'FERTILIZER GRADE', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.name, x+34, y+80, {size:30, font:SERIF, weight:700, fill:INK, align:'left'});
      const vals = c.grade, labels = c.labels ?? ['N','P₂O₅','K₂O'];
      const n = vals.length, bw = 84, gap = 18, total = n*bw + (n-1)*gap, x0 = x + w/2 + 8 - total/2;
      vals.forEach((v,i)=>{
        const bx = x0 + i*(bw+gap);
        k.rr(bx, y+104, bw, 100, 10, i===0 ? GREEN : i===3 ? '#b8862b' : '#8a7a55');
        k.text(String(v), bx+bw/2, y+172, {size:50, font:SANS, weight:800, fill:'#fff'});
        k.text(labels[i] ?? '', bx+bw/2, y+232, {size:22, font:SANS, weight:700, fill:INK});
      });
      if (c.note) k.text(c.note, x + w/2 + 8, y+274, {size:21, font:SANS, weight:600, fill:'#5a4a2a'});
    } else if (c.type === 'list') {
      const rows = c.items.length, w = 490, h = 100 + rows*52, x = 745, y = 100;
      panel(k, x, y, w, h);
      k.text(c.kicker ?? 'FIELD NOTES', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.title, x+34, y+80, {size:30, font:SERIF, weight:700, fill:INK, align:'left', max:w-60});
      rows && c.items.forEach((it,i)=>{
        const ry = y + 124 + i*52;
        const appear = Math.max(0, Math.min(1, (k.t - c.from - 0.4 - i*0.45)/0.3));
        k.layer({alpha:appear, x:(1-appear)*20},()=>{
          k.circle(x+50, ry-8, 15, GOLD);
          k.text(c.bullets === false ? '•' : String(i+1), x+50, ry, {size:18, font:SANS, weight:800, fill:'#fff'});
          k.text(it, x+78, ry, {size:24, font:SANS, weight:600, fill:INK, align:'left', max:w-110});
        });
      });
    } else if (c.type === 'math') {
      const rows = c.lines.length, w = 500, h = 100 + rows*54, x = 740, y = 100;
      panel(k, x, y, w, h);
      k.text(c.kicker ?? 'NPK MATH', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.title, x+34, y+80, {size:30, font:SERIF, weight:700, fill:INK, align:'left', max:w-60});
      c.lines.forEach((ln,i)=>{
        const ry = y + 128 + i*54;
        const appear = Math.max(0, Math.min(1, (k.t - c.from - 0.3 - i*0.6)/0.3));
        k.layer({alpha:appear},()=>k.text(ln, x+40, ry, {size:28, font:'DejaVu Sans Mono', weight:700, fill: i===rows-1 ? GREEN : INK, align:'left', max:w-70}));
      });
    } else if (c.type === 'rotation') {
      const w = 520, h = 470, x = 720, y = 70;
      panel(k, x, y, w, h);
      k.text('FOUR-YEAR ROTATION', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      const cx = x + w/2 + 6, cy = y + 260, R = 140;
      const cols = ['#e0b323','#7aa843','#d8b85a','#b5651d'];
      c.items.forEach((it,i)=>{
        const a = -Math.PI/2 + i*Math.PI/2;
        const px = cx + Math.cos(a)*R, py = cy + Math.sin(a)*R;
        const appear = Math.max(0, Math.min(1, (k.t - c.from - 0.3 - i*0.5)/0.3));
        k.layer({alpha:appear},()=>{
          k.circle(px, py, 62, cols[i], {stroke:'#fff', width:4});
          k.text('YEAR '+(i+1), px, py-18, {size:16, font:SANS, weight:800, fill:'#fff'});
          const rows = k.wrap(it, 110, {size:19, font:SANS, weight:700});
          rows.forEach((r,j)=>k.text(r, px, py+8+j*22, {size:19, font:SANS, weight:700, fill:'#fff'}));
        });
      });
      // circular arrows
      for (let i=0;i<4;i++){
        const a = -Math.PI/2 + i*Math.PI/2 + Math.PI/4;
        const px = cx + Math.cos(a)*R, py = cy + Math.sin(a)*R;
        k.layer({x:px,y:py,rot:(a*180/Math.PI)+90},()=>k.poly([[-12,-8],[12,0],[-12,8]],GREEN));
      }
      k.circle(cx, cy, 50, '#efe6cf');
      k.text('↻', cx, cy+16, {size:52, font:SANS, weight:700, fill:GREEN});
    } else if (c.type === 'soiltest') {
      const w = 500, h = 380, x = 740, y = 90;
      panel(k, x, y, w, h);
      k.text('SOIL TEST REPORT', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.title ?? 'Field 4 · Sample A', x+34, y+80, {size:28, font:SERIF, weight:700, fill:INK, align:'left'});
      c.rows.forEach((r,i)=>{
        const ry = y + 126 + i*48;
        const appear = Math.max(0, Math.min(1, (k.t - c.from - 0.3 - i*0.4)/0.3));
        k.layer({alpha:appear},()=>{
          if (i%2===0) k.rect(x+26, ry-30, w-50, 44, '#ece3cb');
          k.text(r[0], x+40, ry, {size:24, font:SANS, weight:600, fill:INK, align:'left'});
          k.text(r[1], x+w-36, ry, {size:24, font:SANS, weight:800, fill:GREEN, align:'right'});
        });
      });
    } else if (c.type === 'cycle') {
      const w = 520, h = 330, x = 720, y = 100;
      panel(k, x, y, w, h);
      k.text(c.kicker ?? 'SOIL PROCESS', x+34, y+40, {size:20, font:SANS, weight:800, fill:GREEN, align:'left', tracking:3});
      k.text(c.title, x+34, y+80, {size:28, font:SERIF, weight:700, fill:INK, align:'left', max:w-60});
      const n = c.steps.length;
      c.steps.forEach((st,i)=>{
        const bw = (w-70)/n - 14, bx = x + 36 + i*((w-70)/n), by = y + 120;
        const appear = Math.max(0, Math.min(1, (k.t - c.from - 0.3 - i*0.5)/0.3));
        k.layer({alpha:appear},()=>{
          k.rr(bx, by, bw, 120, 10, st.color ?? '#e8dfc6', {stroke:'#cdbf9c', width:2});
          const rows = k.wrap(st.label, bw-12, {size:20, font:SANS, weight:700});
          rows.forEach((r,j)=>k.text(r, bx+bw/2, by+40+j*24, {size:20, font:SANS, weight:700, fill:INK}));
          if (st.sub) k.text(st.sub, bx+bw/2, by+104, {size:16, font:SANS, weight:600, fill:'#5a4a2a', max:bw-8});
        });
        if (i < n-1) k.layer({alpha:appear},()=>k.poly([[bx+bw+2, by+50],[bx+bw+13, by+60],[bx+bw+2, by+70]], GREEN));
      });
      if (c.note) k.text(c.note, x + w/2 + 6, y + h - 30, {size:21, font:SANS, weight:600, fill:'#5a4a2a', max:w-60});
    }
  });
}

// Draw a chemical formula with subscripts: tokens like "NH" "4" subscript marked with _
// formula is array of [text, isSub]
export function formula(k, tokens, cx, cy, size=64) {
  const parts = tokens.map(([t,sub])=>({t, sub, size: sub ? size*0.6 : size, w: k.measure(t,{size: sub ? size*0.6 : size, font:SANS, weight:800})}));
  const total = parts.reduce((a,p)=>a+p.w,0) + parts.length*1;
  let x = cx - total/2;
  for (const p of parts) {
    k.text(p.t, x, cy + (p.sub ? size*0.28 : 0), {size:p.size, font:SANS, weight:800, fill: p.sub ? '#3d5a34' : INK, align:'left'});
    x += p.w + 1;
  }
}

export function lowerThird(k, name, role, u, alpha) {
  const x = 70 - (1-u)*500;
  k.layer({x, alpha},()=>{
    k.rect(0, 470, 8, 92, GOLD);
    k.rect(8, 470, 470, 56, '#1f3d27ee');
    k.rect(8, 526, 380, 36, '#f3ead3ee');
    k.text(name, 30, 510, {size:36, font:SERIF, weight:700, fill:'#fff', align:'left'});
    k.text(role, 30, 552, {size:22, font:SANS, weight:700, fill:GREEN, align:'left', tracking:1});
  });
}

export function bug(k) {
  k.layer({alpha:.85},()=>{
    k.rr(1090, 26, 164, 30, 6, '#00000088');
    k.text('FICTION · SYNTHETIC', 1172, 47, {size:15, font:SANS, weight:700, fill:'#ffffff', tracking:1});
    k.text('GOOD DIRT', 40, 50, {size:22, font:SERIF, weight:700, fill:'#ffffffcc', align:'left', shadow:[1,1,4,'#00000088']});
  });
}

export function subtitles(k, line) {
  if (!line) return;
  const size = 32, style = {size, font:SANS, weight:700};
  const rows = k.wrap(line.text, 1080, style);
  const lh = 40, h = rows.length*lh + 16;
  const y0 = 700 - h;
  let maxw = 0; rows.forEach(r=>maxw = Math.max(maxw, k.measure(r, style)));
  k.rr(640-maxw/2-22, y0, maxw+44, h, 8, '#000000a0');
  rows.forEach((r,i)=>k.text(r, 640, y0 + 38 + i*lh, {size, font:SANS, weight:700, fill:'#ffffff', stroke:'#000000', width:3}));
}

export function titleCard(k, ep, title, sub, from, to) {
  if (k.t < from || k.t > to) return;
  const a = Math.min(1, (k.t-from)/0.6) * Math.min(1, (to-k.t)/0.6);
  k.layer({alpha:a},()=>{
    k.rect(0,0,1280,720,'#00000066');
    const y = 250;
    k.rect(340, y, 600, 4, GOLD);
    k.text('GOOD DIRT', 640, y+78, {size:92, font:SERIF, weight:700, fill:'#fff8e6', shadow:[3,3,10,'#000000aa'], tracking:6});
    k.text('with Dale', 640, y+126, {size:38, font:SERIF, italic:true, weight:400, fill:'#f1d99a'});
    k.rect(340, y+150, 600, 4, GOLD);
    k.text('EPISODE '+ep+'  ·  '+title.toUpperCase(), 640, y+200, {size:28, font:SANS, weight:700, fill:'#ffffff', tracking:2, max:1000});
    k.text(sub, 640, y+240, {size:22, font:SANS, weight:500, fill:'#e8e0cc'});
  });
}

export function endCard(k, from, to, nextText) {
  if (k.t < from) return;
  const a = Math.min(1, (k.t-from)/1.0);
  k.layer({alpha:a},()=>{
    k.rect(0,0,1280,720,'#12241acc');
    k.rect(390, 210, 500, 3, GOLD);
    k.text('GOOD DIRT', 640, 300, {size:84, font:SERIF, weight:700, fill:'#fff8e6', tracking:6});
    k.text('with Dale', 640, 346, {size:34, font:SERIF, italic:true, weight:400, fill:'#f1d99a'});
    k.rect(390, 370, 500, 3, GOLD);
    k.text('Practical Soil Chemistry', 640, 410, {size:24, font:SANS, weight:600, fill:'#e8e0cc', tracking:2});
    k.text('Good Dirt is made possible by viewers like you.', 640, 480, {size:24, font:SERIF, italic:true, weight:400, fill:'#ffffff'});
    if (nextText) k.text(nextText, 640, 530, {size:22, font:SANS, weight:600, fill:'#d9c89a'});
    k.text('FICTION · SYNTHETIC  ·  A RizzTV production', 640, 660, {size:18, font:SANS, weight:600, fill:'#ffffff99', tracking:1});
  });
}
