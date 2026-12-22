import { renderFrame, preloadProject } from "/core/render.mjs";
import { projectDuration } from "/lib/schema.mjs";

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function registerPlugin(api) {
  api.registerExporter({
    id: "project-json",
    label: "Project JSON",
    ext: "json",
    mime: "application/json",
    available: () => true,
    async export(project) {
      const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
      return { blob, ext: "json" };
    },
  });

  api.registerExporter({
    id: "html-player",
    label: "Standalone HTML player",
    ext: "html",
    mime: "text/html",
    available: () => true,
    async export(project, options = {}) {
      const catalog = options.catalog;
      await preloadProject(project, catalog);
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(960, project.stage.width);
      canvas.height = Math.round(canvas.width * project.stage.height / project.stage.width);
      const ctx = canvas.getContext("2d");
      const fps = 8;
      const total = projectDuration(project);
      const frames = [];
      const scale = canvas.width / project.stage.width;
      for (let t = 0; t < total; t += 1 / fps) {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        await renderFrame(ctx, project, t, catalog);
        frames.push(canvas.toDataURL("image/webp", 0.72));
        options.progress?.(t / total);
      }
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(project.title)}</title>
<style>html,body{margin:0;background:#0b0b12;color:#eee;font:14px system-ui}canvas{display:block;margin:0 auto;max-width:100vw;max-height:90vh} .bar{padding:10px;text-align:center}</style></head>
<body><canvas id="c" width="${canvas.width}" height="${canvas.height}"></canvas>
<div class="bar"><button id="p">Pause</button> ${escapeHtml(project.title)}</div>
<script>
const frames=${JSON.stringify(frames)};
const c=document.getElementById("c"); const ctx=c.getContext("2d");
let i=0, playing=true;
document.getElementById("p").onclick=()=>{playing=!playing};
function tick(){ if(playing){ const img=new Image(); img.onload=()=>ctx.drawImage(img,0,0); img.src=frames[i]; i=(i+1)%frames.length; } setTimeout(tick, ${Math.round(1000 / fps)}); }
tick();
</script></body></html>`;
      return { blob: new Blob([html], { type: "text/html" }), ext: "html" };
    },
  });

  api.registerExporter({
    id: "storyboard",
    label: "Storyboard PNG",
    ext: "png",
    mime: "image/png",
    available: () => true,
    async export(project, options = {}) {
      const catalog = options.catalog;
      await preloadProject(project, catalog);
      const beats = [];
      let t = 0;
      for (const scene of project.scenes) {
        for (const beat of scene.beats) {
          beats.push({ t: t + Math.min(beat.duration * 0.6, beat.duration - 0.05), label: scene.name + " · " + beat.id });
          t += beat.duration;
        }
      }
      const cols = Math.min(3, beats.length || 1);
      const rows = Math.ceil((beats.length || 1) / cols);
      const tw = 480, th = Math.round(tw * project.stage.height / project.stage.width);
      const sheet = document.createElement("canvas");
      sheet.width = cols * tw;
      sheet.height = rows * (th + 36);
      const sctx = sheet.getContext("2d");
      sctx.fillStyle = "#111";
      sctx.fillRect(0, 0, sheet.width, sheet.height);
      const frame = document.createElement("canvas");
      frame.width = project.stage.width;
      frame.height = project.stage.height;
      const fctx = frame.getContext("2d");
      for (let i = 0; i < beats.length; i++) {
        await renderFrame(fctx, project, beats[i].t, catalog);
        const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + 36);
        sctx.drawImage(frame, x, y, tw, th);
        sctx.fillStyle = "#f0b429";
        sctx.font = "16px sans-serif";
        sctx.fillText(beats[i].label, x + 8, y + th + 22);
        options.progress?.((i + 1) / beats.length);
      }
      const blob = await new Promise((resolve) => sheet.toBlob(resolve, "image/png"));
      return { blob, ext: "png" };
    },
  });
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export { download };
