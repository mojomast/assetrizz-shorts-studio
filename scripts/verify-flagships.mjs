// Verify every rendered flagship MP4 against its manifest, episode and decoded pixels.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join, resolve} from 'node:path';
const dir=resolve(process.argv[2]||'data/flagships');
const operations=JSON.parse(readFileSync(join(dir,'operations.json'),'utf8'));
const episodes=operations.filter(op=>op.type==='episode.save').map(op=>op.episode);
async function sha256(file){const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex');}
const report={verifiedAt:new Date().toISOString(),dir,files:[]};
for(const ep of episodes){
  const mp4=join(dir,`${ep.id}.mp4`), manifestFile=join(dir,`${ep.id}.manifest.json`), srt=join(dir,`${ep.id}.srt`);
  assert.ok(existsSync(mp4),`missing ${mp4}`);assert.ok(existsSync(manifestFile),`missing ${manifestFile}`);
  const manifest=JSON.parse(readFileSync(manifestFile,'utf8'));
  const stats=statSync(mp4);assert.equal(stats.size,manifest.size,ep.id+' size');
  assert.equal(await sha256(mp4),manifest.sha256,ep.id+' sha256');
  assert.equal(manifest.episodeId,ep.id);assert.equal(manifest.width,1280);assert.equal(manifest.height,720);
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,avg_frame_rate:format=duration','-of','json',mp4],{encoding:'utf8'});
  assert.equal(probe.status,0,probe.stderr);
  const info=JSON.parse(probe.stdout), video=info.streams.find(s=>s.codec_name==='h264');
  assert.ok(video,ep.id+' h264');assert.equal(video.width,1280);assert.equal(video.height,720);
  assert.equal(Number(video.nb_frames),manifest.frames,ep.id+' frame count');
  assert.equal(video.avg_frame_rate,`${manifest.fps}/1`);
  const duration=ep.lines.reduce((sum,l)=>sum+l.duration,0);
  const plannedFrames=Math.ceil(duration*manifest.fps-1e-9);
  assert.equal(manifest.frames,plannedFrames,ep.id+' planned frame count');
  assert.equal(Number(video.nb_frames),plannedFrames,ep.id+' decoded frame count');
  assert.ok(Math.abs(plannedFrames/manifest.fps-manifest.duration)<1e-9,ep.id+' planned duration');
  // Decode a representative mid-program frame and confirm non-blank picture + real dimensions.
  const at=Math.max(0,Math.min(duration-.1,duration*.42));
  const frame=spawnSync('ffmpeg',['-v','error','-ss',String(at),'-i',mp4,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:'buffer',maxBuffer:16*1024*1024});
  assert.equal(frame.status,0,String(frame.stderr));assert.equal(frame.stdout.length,1280*720*3,ep.id+' decoded frame bytes');
  let sum=0,sum2=0,n=0;for(let i=0;i<frame.stdout.length;i+=97*3){const v=frame.stdout[i];sum+=v;sum2+=v*v;n++;}
  const mean=sum/n,std=Math.sqrt(Math.max(0,sum2/n-mean*mean));assert.ok(std>8,`${ep.id} decoded frame is not blank (std ${std.toFixed(2)})`);
  const srtText=existsSync(srt)?readFileSync(srt,'utf8'):'';
  const spoken=ep.lines.filter(l=>!l.silent).length;
  if(spoken>0){assert.ok(srtText.trim().length>0,ep.id+' subtitles');assert.match(srtText,/-->/,ep.id+' SRT cue');}
  const entry={episodeId:ep.id,title:ep.title,kind:ep.kind,durationSeconds:Number(duration.toFixed(3)),
    plannedFrames:manifest.frames,fps:manifest.fps,width:manifest.width,height:manifest.height,
    sizeBytes:manifest.size,sha256:manifest.sha256,decodedFrameAtSeconds:at,decodedLumaMean:Number(mean.toFixed(1)),
    decodedLumaStd:Number(std.toFixed(1)),subtitleBytes:Buffer.byteLength(srtText),spokenLines:spoken,totalLines:ep.lines.length};
  report.files.push(entry);console.log(`verified ${ep.id} ${manifest.frames} frames ${manifest.width}x${manifest.height}@${manifest.fps} fps ${(manifest.size/1048576).toFixed(1)}MB lumaStd=${std.toFixed(1)}`);
}
mkdirSync('cache',{recursive:true});writeFileSync('cache/flagship-media-verify.json',JSON.stringify(report,null,2));
console.log(`All ${report.files.length} flagship MP4s verified.`);
