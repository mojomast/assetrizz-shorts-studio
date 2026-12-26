import { drawSet, drawCast, drawContactShadows, drawEnvironmentOverlay } from "./tv-art.mjs";
import { drawRigSeat,ensureCast } from './tv-rigs.mjs';
import { drawBackdrop } from './tv-sets.mjs';
import { applyCamera } from './tv-camera.mjs';
import { drawCues } from './tv-cues.mjs';
import { drawStage, stageAt, stageCamera } from './tv-stage.mjs';
import { ensureEpisodeAssetImages } from './assetrizz-images.mjs';
import { disclosure } from '../../lib/editorial.mjs';
import { resolveArtDirection, resolveEnvironment, frameTheme, relativeLuminance, pickTextColor, mixHex, toHex } from './tv-art.mjs';
import { sanitizeSpeakerChyron } from '../../lib/speaker-chyron.mjs';

const ink = "#080f20";
const white = "#fff";
const sans = "Arial, sans-serif";
const genres = {
  news: { label: "NEWS", hold: 1.8, push: .025 },
  talk: { label: "TALK", hold: 1.5, push: .07 },
  comedy: { label: "COMEDY", hold: 1.1, push: .09 },
  game: { label: "GAME SHOW", hold: .9, push: .13 },
  documentary: { label: "DOCUMENTARY", hold: 2.6, push: .085 },
};

function genreLabel(episode) {
  const tagged = episode?.studio?.genreTag;
  if (typeof tagged === 'string' && tagged.trim()) return tagged.trim().toUpperCase();
  const text = `${episode?.kind || ''} ${episode?.title || ''} ${episode?.studio?.brief || ''}`;
  if (/\bthriller\b/i.test(text)) return 'THRILLER';
  if (/\b(mystery|detective|whodunit|clue)\b/i.test(text)) return 'MYSTERY';
  return genres[episode.kind].label;
}

const duration = line => Math.max(.001, Number(line.duration) || 0);
const ease = p => p * p * (3 - 2 * p);

// Small bounded caches for frame-constant overlay resources. None of these
// change drawing order or pixels; they only avoid rebuilding identical values.
const shadeByContext = new WeakMap();
function mastheadShade(ctx) {
  let shade = shadeByContext.get(ctx);
  if (!shade) {
    shade = ctx.createLinearGradient(0, 0, 0, 182);
    shade.addColorStop(0, "#030816ed");
    shade.addColorStop(.53, "#03081694");
    shade.addColorStop(1, "#03081600");
    shadeByContext.set(ctx, shade);
  }
  return shade;
}
const measured = new Map(), contrasts = new Map(), layouts = new Map();
function measure(ctx, text) {
  const key = ctx.font + "\n" + text;
  let width = measured.get(key);
  if (width === undefined) {
    width = ctx.measureText(text).width;
    if (measured.size >= 64) measured.delete(measured.keys().next().value);
    measured.set(key, width);
  }
  return width;
}

export function shotPlan(episode) {
  const { lines, kind } = episode;
  if(episode.stage)return lines.map(line=>line.shot??'auto');
  const { hold } = genres[kind];
  let previous = "wide", held = 0, away = 0;
  return lines.map((line, i) => {
    let shot = line.shot;
    if((!shot||shot==='auto')&&episode.rigs?.some(r=>r?.fullBody))shot='wide';
    if (!shot || shot === "auto") {
      const side = line.speaker ? "right" : "left";
      // Keep a listener's reaction through a short interjection. Re-establish
      // both participants on a handoff after a sustained run of singles.
      if (held < hold || duration(line) < hold * .6) shot = previous;
      else if (away >= 10 && side !== previous) shot = "wide";
      else if (kind === "comedy" && i === lines.length - 1 && i > 2) shot = "wide";
      else shot = side;
    }
    held = (shot === previous ? held : 0) + duration(line);
    away = shot === "wide" ? 0 : away + duration(line);
    previous = shot;
    return shot;
  });
}

function cue(episode, time) {
  const { lines } = episode;
  const shots = episode.stage ? null : shotPlan(episode);
  let start = 0, cut = 0;
  for (let i = 0; i < lines.length; i++) {
    if (shots && shots[i] !== shots[i - 1]) cut = start;
    const end = start + duration(lines[i]);
    if (time < end || i === lines.length - 1) {
      const t = Math.min(time, end);
      return { t, line: lines[i], shot: shots?.[i]??lines[i].shot, elapsed: t - cut, progress: (t - start) / duration(lines[i]) };
    }
    start = end;
  }
  return { t: time, shot: "wide", elapsed: time };
}

function camera(ctx, kind, shot, elapsed) {
  const { push, hold } = genres[kind];
  const wide = shot === "wide";
  const side = wide ? 0 : shot === "left" ? -1 : 1;
  const move = ease(Math.min(1, elapsed / (hold * 3)));
  const zoom = wide ? 1 + move * push * .65 : 2.04 + move * push;
  // Matched eyelines with a little extra space toward the other speaker.
  ctx.translate(640 + side * (22 - 8 * move), wide ? 295 : 310);
  ctx.scale(zoom, zoom);
  ctx.translate(-640 - side * 220, -295);
}

function box(ctx, fill, x, y, width, height) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
}

function contrast(hex) {
  let result = contrasts.get(hex);
  if (result) return result;
  const rgb = hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1);
  const [r, g, b] = rgb.match(/../g).map(channel => {
    const v = parseInt(channel, 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  });
  result = .2126 * r + .7152 * g + .0722 * b > .179 ? "#000" : white;
  if (contrasts.size >= 32) contrasts.delete(contrasts.keys().next().value);
  contrasts.set(hex, result);
  return result;
}

function label(ctx, text, x, y, width, color = white) {
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}

// Opt-in for cinematic episodes (studio.masthead: "compact"): the picture stays
// clear, but the synthetic-media disclosure always remains on screen.
function compactMasthead(ctx, episode) {
  const text = disclosure(episode);
  ctx.save();
  ctx.font = `bold 15px ${sans}`;
  ctx.textAlign = "left";
  const width = Math.ceil(measure(ctx, text)) + 20;
  box(ctx, "#060d1db0", 28, 24, width, 24);
  label(ctx, text, 38, 37, width - 16, "#ffffffd9");
  ctx.restore();
}

function masthead(ctx, episode, station, t, accent, onAccent) {
  if (episode.studio?.masthead === "compact") return compactMasthead(ctx, episode);
  box(ctx, mastheadShade(ctx), 0, 0, 1280, 182);

  const genre = genreLabel(episode) + '   /   ' + disclosure(episode);
  ctx.font = `bold 19px ${sans}`;
  const width = Math.ceil(measure(ctx, genre)) + 32;
  box(ctx, accent, 64, 37, width, 30);
  label(ctx, genre, 80, 53, width - 28, onAccent);
  box(ctx, accent, 64 + width + 6, 37, 5 + 42 * ease(Math.min(1, t / .65)), 30);
  const family = episode.kind === "documentary" ? "Georgia, serif" : sans;
  ctx.font = `bold 36px ${family}`;
  ctx.shadowColor = "#000b";
  ctx.shadowBlur = 5;
  label(ctx, episode.title, 64, 95, 615);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";

  // A fixed-width channel slug with an oblique, two-tone identifying mark.
  ctx.save();
  ctx.translate(1040, 38);
  ctx.transform(1, 0, -.16, 1, 0, 0);
  box(ctx, ink, 0, 0, 176, 47);
  box(ctx, accent, 0, 0, 105, 47);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.font = `italic 900 31px ${sans}`;
  label(ctx, station.logo, 1088, 63, 85, onAccent);
  ctx.font = `italic bold 26px ${sans}`;
  label(ctx, String(station.number).padStart(2, "0"), 1175, 63, 54);
  ctx.textAlign = "right";
  ctx.font = `bold 20px ${sans}`;
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 4;
  label(ctx, station.name, 1209, 105, 260);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.textAlign = "left";
}

const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;

function wrap(ctx, text, width) {
  const rows = [];
  let row = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (ctx.measureText(next).width <= width) {
      row = next;
      continue;
    }
    if (row) rows.push(row);
    row = word;
    if (ctx.measureText(word).width <= width) continue;
    row = "";
    for (const part of segmenter ? segmenter.segment(word) : word) {
      const ch = part.segment ?? part;
      if (row && ctx.measureText(row + ch).width > width) {
        rows.push(row);
        row = "";
      }
      row += ch;
    }
  }
  if (row) rows.push(row);
  return rows;
}

function lowerThird(ctx, name, cue, accent, onAccent) {
  const { line, progress, t } = cue;
  const width = 1104;
  let rows;
  for (const size of [37, 33, 29]) {
    ctx.font = `bold ${size}px ${sans}`;
    const key = `${size}|${width}|${line.text}`;
    rows = layouts.get(key);
    if (!rows) {
      rows = wrap(ctx, line.text, width);
      if (layouts.size >= 64) layouts.delete(layouts.keys().next().value);
      layouts.set(key, rows);
    }
    if (rows.length <= 2) break;
  }
  // Page dense dialogue instead of clipping or reducing it to fine print.
  const pages = Math.ceil(rows.length / 2);
  const page = Math.min(pages - 1, Math.floor(progress * pages));
  const visible = rows.slice(page * 2, page * 2 + 2);
  box(ctx, "#060d1def", 64, 584, 1152, 100);
  visible.forEach((row, i) => label(ctx, row, 88, visible.length === 1 ? 636 : 615 + i * 42, width));

  ctx.font = `bold 24px ${sans}`;
  const plate = Math.min(420, Math.ceil(measure(ctx, name)) + 76);
  box(ctx, accent, 64, 546, plate, 38);
  for (let i = 0; i < 5; i++) {
    const h = 5 + (8 + 7 * Math.sin(t * 16 + i * 2)) * Math.sin((i + 1) * Math.PI / 6);
    box(ctx, onAccent, 81 + i * 6, 565 - h / 2, 4, h);
  }
  label(ctx, name, 125, 566, plate - 74, onAccent);
  box(ctx, "#ffffff60", 64 + plate, 581, 1152 - plate, 3);
  box(ctx, accent, 64 + plate, 581, (1152 - plate) * progress, 3);
}

// ---------------------------------------------------------------------------
// Art-direction path. Legacy rendering stays byte-for-byte above; a look is
// only used when explicitly selected on the frame options, episode or station.
const scratchByCtx = new WeakMap();
function scratchFor(ctx) {
  let canvas = scratchByCtx.get(ctx);
  if (canvas) return canvas;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 720;
  } else {
    const Ctor = ctx.canvas?.constructor;
    canvas = typeof Ctor === 'function' ? new Ctor(1280, 720) : new OffscreenCanvas(1280, 720);
  }
  scratchByCtx.set(ctx, canvas);
  return canvas;
}

function rgba(hex, alpha) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.replace(/./g, '$&$&') : value;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

function roundedPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

const styledMeasured = new Map(), styledLayouts = new Map();
function styledMeasure(ctx, font, text) {
  const key = font + '\n' + text;
  let width = styledMeasured.get(key);
  if (width === undefined) {
    const previous = ctx.font;
    ctx.font = font;
    width = ctx.measureText(text).width;
    ctx.font = previous;
    if (styledMeasured.size >= 96) styledMeasured.delete(styledMeasured.keys().next().value);
    styledMeasured.set(key, width);
  }
  return width;
}

function mastheadPalette(theme, look) {
  let bg = theme.panel;
  if (relativeLuminance(bg) > 0.35) {
    const candidates = [look.graphics.panelAlt, look.graphics.stroke, '#0b1020'].filter(Boolean).map(toHex);
    bg = candidates.find(c => relativeLuminance(c) < 0.25) ?? '#0b1020';
  }
  return {
    bg,
    text: pickTextColor(bg, '#ffffff', 4.5),
    alt: pickTextColor(bg, theme.textAlt, 4.5),
    chip: theme.accent,
    onChip: pickTextColor(theme.accent, theme.legacy ? '#091427' : (look.graphics.text ?? '#ffffff'), 4.5),
  };
}

function styledMasthead(ctx, episode, station, t, theme, look) {
  if (episode.studio?.masthead === "compact") return compactMasthead(ctx, episode);
  const palette = mastheadPalette(theme, look);
  const shade = ctx.createLinearGradient(0, 0, 0, 182);
  shade.addColorStop(0, rgba(palette.bg, 0.97));
  shade.addColorStop(0.55, rgba(palette.bg, 0.8));
  shade.addColorStop(1, rgba(palette.bg, 0));
  box(ctx, shade, 0, 0, 1280, 182);
  const weightLabel = theme.weightLabel === '900' ? '900' : 'bold';
  const weightHeading = theme.weightHeading === '900' ? '900' : 'bold';
  const chipFont = `${weightLabel} 19px ${theme.label}`;
  const genre = (look.typography.upper ? (genreLabel(episode) + '   /   ' + disclosure(episode)).toUpperCase() : genreLabel(episode) + '   /   ' + disclosure(episode));
  const width = Math.ceil(styledMeasure(ctx, chipFont, genre)) + 32;
  roundedPath(ctx, 64, 37, width, 30, Math.min(6, theme.radius));
  ctx.fillStyle = palette.chip; ctx.fill();
  ctx.font = chipFont;
  label(ctx, genre, 80, 53, width - 28, palette.onChip);
  box(ctx, palette.chip, 64 + width + 6, 37, 5 + 42 * ease(Math.min(1, t / .65)), 30);
  const title = look.typography.upper ? episode.title.toUpperCase() : episode.title;
  ctx.font = `${weightHeading} 36px ${theme.heading}`;
  ctx.shadowColor = "#000b";
  ctx.shadowBlur = 5;
  label(ctx, title, 64, 95, 615, palette.text);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";

  ctx.save();
  ctx.translate(1040, 38);
  ctx.transform(1, 0, -.16, 1, 0, 0);
  box(ctx, palette.bg, 0, 0, 176, 47);
  box(ctx, palette.chip, 0, 0, 105, 47);
  if (theme.borderWidth > 0) box(ctx, palette.chip, 105, 0, 3, 47);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.font = `italic 900 31px ${theme.label}`;
  label(ctx, station.logo, 1088, 63, 85, palette.onChip);
  ctx.font = `italic ${weightLabel} 26px ${theme.label}`;
  label(ctx, String(station.number).padStart(2, "0"), 1175, 63, 54, palette.text);
  ctx.textAlign = "right";
  ctx.font = `${weightLabel} 20px ${theme.label}`;
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 4;
  label(ctx, station.name, 1209, 105, 260, palette.text);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.textAlign = "left";
}

function styledLowerThird(ctx, name, cue, theme, look) {
  const { line, progress, t } = cue;
  const width = 1104;
  const family = theme.fonts.heading;
  const weight = theme.weightHeading === '900' ? '900' : 'bold';
  let rows, chosen = 37;
  for (const size of [37, 33, 29]) {
    chosen = size;
    const font = `${weight} ${size}px ${family}`;
    const key = `${look.id}|${font}|${width}|${line.text}`;
    rows = styledLayouts.get(key);
    if (!rows) {
      ctx.font = font;
      rows = wrap(ctx, line.text, width);
      if (styledLayouts.size >= 64) styledLayouts.delete(styledLayouts.keys().next().value);
      styledLayouts.set(key, rows);
    }
    if (rows.length <= 2) break;
  }
  const pages = Math.ceil(rows.length / 2);
  const page = Math.min(pages - 1, Math.floor(progress * pages));
  const visible = rows.slice(page * 2, page * 2 + 2);
  const radius = Math.min(12, theme.radius);
  // Soft shadow, panel, optional stroke.
  roundedPath(ctx, 67, 588, 1152, 100, radius);
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
  roundedPath(ctx, 64, 584, 1152, 100, radius);
  ctx.fillStyle = theme.panel; ctx.fill();
  if (theme.borderWidth > 0) {
    roundedPath(ctx, 64 + 1, 584 + 1, 1150, 98, Math.max(0, radius - 1));
    ctx.strokeStyle = theme.stroke; ctx.lineWidth = Math.min(2, theme.borderWidth); ctx.stroke();
  }
  ctx.font = `${weight} ${chosen}px ${family}`;
  visible.forEach((row, i) => label(ctx, row, 88, visible.length === 1 ? 636 : 615 + i * 42, width, theme.text));

  const labelWeight = theme.weightLabel === '900' ? '900' : 'bold';
  const nameFont = `${labelWeight} 24px ${theme.label}`;
  const plate = Math.min(440, Math.ceil(styledMeasure(ctx, nameFont, name)) + 76);
  roundedPath(ctx, 64, 548, plate, 38, Math.min(8, radius));
  ctx.fillStyle = theme.accent; ctx.fill();
  for (let i = 0; i < 5; i++) {
    const h = 5 + (8 + 7 * Math.sin(t * 16 + i * 2)) * Math.sin((i + 1) * Math.PI / 6);
    box(ctx, theme.onAccent, 81 + i * 6, 567 - h / 2, 4, h);
  }
  ctx.font = nameFont;
  label(ctx, name, 125, 568, plate - 74, theme.onAccent);
  box(ctx, theme.panelAlt, 64 + plate, 583, 1152 - plate, 3);
  box(ctx, theme.accent, 64 + plate, 583, (1152 - plate) * progress, 3);
}

function drawStyledFrame(ctx, episode, station, t, look, options) {
  const current = cue(episode, Math.max(0, t));
  const speaker = current.line?.speaker ?? 0;
  const theme = frameTheme(look, station);
  const scene = episode.stage ? (episode.stage.scenes.find(s => s.id === current.line?.sceneId) ?? episode.stage.scenes[0]) : null;
  const env = resolveEnvironment(look, { location: scene?.location, lighting: scene?.lighting ?? 'day' });
  ctx.save();
  ctx.setTransform(ctx.canvas.width / 1280, 0, 0, ctx.canvas.height / 720, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  const world = scratchFor(ctx);
  const w = world.getContext('2d');
  w.setTransform(1, 0, 0, 1, 0, 0);
  w.globalAlpha = 1; w.globalCompositeOperation = 'source-over';
  if ('filter' in w) w.filter = 'none';
  box(w, ink, 0, 0, 1280, 720);
  let name;
  if (episode.stage) {
    const items = stageAt(episode, current.line, current.t).items;
    const view = stageCamera(items, current.line, current.progress);
    w.save();
    const actor = drawStage(w, episode, current);
    w.restore();
    name = sanitizeSpeakerChyron(actor?.name, actor?.role);
    drawContactShadows(w, items, view, look.grounding);
  } else {
    w.save();
    if (current.line?.camera) applyCamera(w, current.line, current.progress);
    else camera(w, episode.kind, current.shot, current.elapsed);
    if (episode.set) drawBackdrop(w, episode.set, current.t);
    else drawSet(w, episode.kind, current.t);
    drawCast(w, episode.kind, speaker, current.t, episode.cast, current.line, current.progress,
      seat => drawRigSeat(w, episode, seat, current.line, current.progress, current.t));
    w.restore();
    name = episode.cast[speaker] ?? 'Narration';
  }
  drawEnvironmentOverlay(w, look, env, current.t);
  ctx.save();
  if ('filter' in ctx) ctx.filter = env.filter;
  ctx.drawImage(world, 0, 0, 1280, 720);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  styledMasthead(ctx, episode, station, current.t, theme, look);
  // Captions go on last: a full screen graphic may cover everything else.
  if (episode.cues?.length) drawCues(ctx, episode, station, current.t, { artDirection: look.id });
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (options?.captions !== false && current.line && !current.line.silent && name != null) styledLowerThird(ctx, name, current, theme, look);
  ctx.restore();
}

export function drawFrame(ctx, episode, station, t, options) {
  ensureCast(ctx,episode,()=>drawFrame(ctx,episode,station,t,options));
  ensureEpisodeAssetImages(episode,()=>drawFrame(ctx,episode,station,t,options));
  const look = resolveArtDirection(options?.artDirection, episode?.artDirection, station?.artDirection);
  if (look) return drawStyledFrame(ctx, episode, station, t, look, options);
  const current = cue(episode, Math.max(0, t));
  const speaker = current.line?.speaker ?? 0;
  const accent = /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(station.accent) ? station.accent : "#56efdb";
  const onAccent = contrast(accent);
  ctx.save();
  ctx.setTransform(ctx.canvas.width / 1280, 0, 0, ctx.canvas.height / 720, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  box(ctx, ink, 0, 0, 1280, 720);
  ctx.save();
  let name;
  if(episode.stage){
    const actor=drawStage(ctx,episode,current);
    name=sanitizeSpeakerChyron(actor?.name, actor?.role);
  }else{
    if(current.line?.camera) applyCamera(ctx,current.line,current.progress);
    else camera(ctx, episode.kind, current.shot, current.elapsed);
    if(episode.set) drawBackdrop(ctx,episode.set,current.t);
    else drawSet(ctx, episode.kind, current.t);
    drawCast(ctx, episode.kind, speaker, current.t, episode.cast, current.line, current.progress,
      seat=>drawRigSeat(ctx,episode,seat,current.line,current.progress,current.t));
    name=episode.cast[speaker]??'Narration';
  }
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  masthead(ctx, episode, station, current.t, accent, onAccent);
  if (episode.cues?.length) drawCues(ctx,episode,station,current.t);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (options?.captions !== false && current.line&&!current.line.silent&&name!=null) lowerThird(ctx, name, current, accent, onAccent);
  ctx.restore();
}
