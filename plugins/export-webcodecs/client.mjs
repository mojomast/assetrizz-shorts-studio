import { renderFrame, preloadProject } from "/core/render.mjs";
import { projectDuration } from "/lib/schema.mjs";

async function encodeWithMediabunny(project, catalog, options, progress) {
  const mb = await import("./vendor/mediabunny.min.mjs");
  const fps = options.fps || project.stage.fps || 30;
  const scale = options.scale || 1;
  const w = Math.round(project.stage.width * scale);
  const h = Math.round(project.stage.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  const preferMp4 = options.format !== "webm";
  const codecs = preferMp4 ? ["avc", "vp9", "vp8", "av1"] : ["vp9", "vp8", "av1", "avc"];
  const codec = await mb.getFirstEncodableVideoCodec(codecs, { width: w, height: h, quality: mb.QUALITY_HIGH });
  if (!codec) throw new Error("No encodable video codec");
  const format = codec === "avc" ? new mb.Mp4OutputFormat({ fastStart: "in-memory" }) : new mb.WebMOutputFormat();
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format, target });
  const source = new mb.CanvasSource(canvas, { codec, quality: mb.QUALITY_HIGH, keyFrameInterval: 2 });
  output.addVideoTrack(source);
  await output.start();
  await preloadProject(project, catalog);
  const total = projectDuration(project);
  const frames = Math.max(1, Math.round(total * fps));
  for (let i = 0; i < frames; i++) {
    if (options.signal?.aborted) { await output.cancel(); throw new Error("cancelled"); }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    await renderFrame(ctx, project, i / fps, catalog);
    await source.add(i / fps, 1 / fps);
    progress?.(i / frames);
  }
  await output.finalize();
  const mime = codec === "avc" ? "video/mp4" : "video/webm";
  return { blob: new Blob([target.buffer], { type: mime }), ext: codec === "avc" ? "mp4" : "webm", frames, fps };
}

async function encodeWithMediaRecorder(project, catalog, options, progress) {
  const fps = options.fps || project.stage.fps || 30;
  const canvas = document.createElement("canvas");
  canvas.width = project.stage.width;
  canvas.height = project.stage.height;
  const ctx = canvas.getContext("2d");
  await preloadProject(project, catalog);
  const stream = canvas.captureStream(fps);
  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
  const rec = new MediaRecorder(stream, { mimeType: mime });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((resolve) => { rec.onstop = resolve; });
  rec.start();
  const total = projectDuration(project);
  const frames = Math.max(1, Math.round(total * fps));
  for (let i = 0; i < frames; i++) {
    await renderFrame(ctx, project, i / fps, catalog);
    progress?.(i / frames);
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }
  rec.stop();
  await done;
  return { blob: new Blob(chunks, { type: "video/webm" }), ext: "webm", frames, fps, fallback: true };
}

export default function registerPlugin(api) {
  api.registerExporter({
    id: "webcodecs-video",
    label: "Video (MP4/WebM)",
    ext: "mp4",
    mime: "video/mp4",
    available() { return typeof VideoEncoder !== "undefined" || typeof MediaRecorder !== "undefined"; },
    async export(project, options = {}, progress) {
      const catalog = options.catalog;
      try {
        if (typeof VideoEncoder !== "undefined") return await encodeWithMediabunny(project, catalog, options, progress);
      } catch (e) {
        console.warn("WebCodecs export failed, falling back to MediaRecorder", e);
      }
      return encodeWithMediaRecorder(project, catalog, options, progress);
    },
  });
}
