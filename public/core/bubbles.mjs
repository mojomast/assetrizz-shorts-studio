import { stripMarkup } from "/lib/visemes.mjs";

export function parseSpans(text) {
  const src = String(text || "");
  const spans = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\{(shake|wave|big)\}([\s\S]*?)\{\/\3\}|\{color=([^}]+)\}([\s\S]*?)\{\/color\}/g;
  let last = 0, m;
  while ((m = re.exec(src))) {
    if (m.index > last) spans.push({ text: src.slice(last, m.index) });
    if (m[1]) spans.push({ text: m[1], bold: true });
    else if (m[2]) spans.push({ text: m[2], italic: true });
    else if (m[3] === "shake") spans.push({ text: m[4], shake: true });
    else if (m[3] === "wave") spans.push({ text: m[4], wave: true });
    else if (m[3] === "big") spans.push({ text: m[4], big: true });
    else if (m[5]) spans.push({ text: m[6], color: m[5] });
    last = m.index + m[0].length;
  }
  if (last < src.length) spans.push({ text: src.slice(last) });
  return spans.length ? spans : [{ text: src }];
}

export function revealText(text, progress, mode) {
  const plain = stripMarkup(text);
  if (!mode || mode === "instant" || progress >= 1) return text;
  const n = Math.max(0, Math.floor(plain.length * Math.max(0, Math.min(1, progress))));
  return plain.slice(0, n);
}

function wrapLines(ctx, text, maxWidth) {
  const words = stripMarkup(text).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (ctx.measureText(trial).width > maxWidth && cur) { lines.push(cur); cur = w; }
    else cur = trial;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export function layoutBubble(ctx, dialogue, anchor, others, stage) {
  const maxW = Math.min(stage.width * 0.42, 520);
  ctx.font = "28px Georgia, serif";
  const lines = wrapLines(ctx, dialogue.text, maxW - 36);
  const lineH = 34;
  const w = Math.min(maxW, Math.max(140, ...lines.map((l) => ctx.measureText(l).width + 40)));
  const h = lines.length * lineH + 28;
  const margin = 24;
  const candidates = [
    { x: anchor.x - w / 2, y: anchor.y - h - 28 },
    { x: anchor.x - w - 20, y: anchor.y - h - 10 },
    { x: anchor.x + 20, y: anchor.y - h - 10 },
    { x: anchor.x - w / 2, y: anchor.y + 16 },
  ];
  const score = (box) => {
    let s = 0;
    if (box.x < margin) s += (margin - box.x) * 4;
    if (box.y < margin) s += (margin - box.y) * 4;
    if (box.x + w > stage.width - margin) s += (box.x + w - (stage.width - margin)) * 4;
    if (box.y + h > stage.height - margin) s += (box.y + h - (stage.height - margin)) * 4;
    for (const o of others) {
      const ix = Math.max(0, Math.min(box.x + w, o.x + o.w) - Math.max(box.x, o.x));
      const iy = Math.max(0, Math.min(box.y + h, o.y + o.h) - Math.max(box.y, o.y));
      s += ix * iy * 0.02;
    }
    return s;
  };
  let best = candidates[0], bestS = Infinity;
  for (const c of candidates) {
    const box = { x: c.x, y: c.y, w, h };
    const sc = score(box);
    if (sc < bestS) { bestS = sc; best = box; }
  }
  best.x = Math.max(margin, Math.min(stage.width - margin - w, best.x));
  best.y = Math.max(margin, Math.min(stage.height - margin - h, best.y));
  best.x += Number(dialogue.offsetX) || 0;
  best.y += Number(dialogue.offsetY) || 0;
  return { ...best, lines, lineH, anchor };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawBubble(ctx, style, layout, dialogue, time) {
  const kind = style || dialogue.bubble || "speech";
  const { x, y, w, h, anchor } = layout;
  ctx.save();
  ctx.lineJoin = "round";
  if (kind === "thought") {
    ctx.fillStyle = "#f7f1e4";
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(anchor.x, anchor.y - 18, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(anchor.x + 10, anchor.y - 6, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === "shout") {
    ctx.fillStyle = "#fff4c4";
    ctx.strokeStyle = "#8a1c12";
    ctx.lineWidth = 4;
    ctx.beginPath();
    const cx = x + w / 2, cy = y + h / 2, spikes = 14;
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? Math.max(w, h) * 0.62 : Math.max(w, h) * 0.46;
      const px = cx + Math.cos(ang) * rad * (w / Math.max(w, h));
      const py = cy + Math.sin(ang) * rad * (h / Math.max(w, h));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === "whisper") {
    ctx.fillStyle = "rgba(247,241,228,0.82)";
    ctx.strokeStyle = "#5c5348";
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === "narration" || kind === "caption") {
    ctx.fillStyle = "rgba(12,10,8,0.78)";
    ctx.strokeStyle = "#e8d7a8";
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 6); ctx.fill(); ctx.stroke();
  } else if (kind === "jrpg") {
    ctx.fillStyle = "rgba(10,16,32,0.92)";
    ctx.strokeStyle = "#d7c48a";
    ctx.lineWidth = 4;
    roundRect(ctx, 36, layout.stageH - 210, layout.stageW - 72, 170, 10); ctx.fill(); ctx.stroke();
  } else if (kind === "neon") {
    ctx.fillStyle = "#12081c";
    ctx.strokeStyle = "#ff4fd8";
    ctx.shadowColor = "#ff4fd8";
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = "#1b1712";
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 18); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(anchor.x - 10, Math.min(y + h, anchor.y - 8));
    ctx.lineTo(anchor.x, anchor.y);
    ctx.lineTo(anchor.x + 12, Math.min(y + h, anchor.y - 8));
    ctx.closePath();
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.stroke();
  }

  const progress = dialogue.duration ? Math.min(1, dialogue.local / Math.max(0.2, dialogue.duration * 0.7)) : 1;
  const mode = (dialogue.fx || []).includes("typewriter") ? "typewriter" : "instant";
  const shown = revealText(dialogue.text, progress, mode);
  const spans = parseSpans(shown);
  ctx.textBaseline = "top";
  let tx = kind === "jrpg" ? 60 : x + 18;
  let ty = kind === "jrpg" ? layout.stageH - 186 : y + 14;
  const maxX = kind === "jrpg" ? layout.stageW - 60 : x + w - 16;
  ctx.font = kind === "whisper" ? "italic 24px Georgia, serif" : "28px Georgia, serif";
  ctx.fillStyle = kind === "narration" || kind === "caption" || kind === "jrpg" || kind === "neon" ? "#f4efe4" : "#1b1712";
  for (const span of spans) {
    const words = span.text.split(/(\s+)/);
    for (const word of words) {
      ctx.font = `${span.italic || kind === "whisper" ? "italic " : ""}${span.bold ? "700 " : ""}${span.big ? 36 : 28}px Georgia, serif`;
      const ww = ctx.measureText(word).width;
      if (tx + ww > maxX && word.trim()) { tx = kind === "jrpg" ? 60 : x + 18; ty += layout.lineH; }
      let oy = 0, ox = 0;
      if (span.wave) oy = Math.sin(time * 8 + tx * 0.05) * 4;
      if (span.shake) { ox = Math.sin(time * 40 + tx) * 1.6; oy = Math.cos(time * 36 + ty) * 1.4; }
      ctx.fillStyle = span.color || ctx.fillStyle;
      ctx.fillText(word, tx + ox, ty + oy);
      tx += ww;
    }
  }
  ctx.restore();
}
