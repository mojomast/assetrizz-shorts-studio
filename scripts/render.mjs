import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { frame, renderMp4, storyboard, subtitles } from '../server/render.mjs';

const args = process.argv.slice(2);
const usage = `Usage: npm run render -- input.json output.mp4 [captions.srt] [storyboard.png]
  --preset 720p|1080p|vertical|square --fps 12|24|25|30 --start seconds --end seconds
  --frame seconds (PNG still instead of storyboard) --manifest path.json (one MP4)
  --sfx 0|1 --music 0|1 --no-audio (AssetRizz SFX/music; voice stays off)`;
if (args.includes('--help')) console.log(usage);
else {
  try {
    const { positionals, values } = parseArgs({ args, allowPositionals: true,
      options: Object.fromEntries(['preset','fps','start','end','frame','manifest','sfx','music','no-audio'].map(key => [key, { type: 'string' }])) });
    const [input, ...outputs] = positionals;
    if (!outputs.length || outputs.some(path => !/\.(mp4|srt|png)$/i.test(path))) throw new Error(usage);
    if (values.frame !== undefined && !outputs.some(path => /\.png$/i.test(path))) throw new Error(usage);
    if (values.manifest !== undefined && (!/\.json$/i.test(values.manifest) || resolve(input) === resolve(values.manifest) ||
        outputs.filter(path => /\.mp4$/i.test(path)).length !== 1)) throw new Error(usage);
    const { episode, station, options: defaults } = JSON.parse(readFileSync(input, 'utf8'));
    const options = { ...defaults, audioDefaults: values['no-audio'] === undefined, voiceEnabled: false };
    if (values.preset !== undefined) options.preset = values.preset;
    for (const key of ['fps', 'start', 'end']) if (values[key] !== undefined) options[key] = Number(values[key]);
    if (values.sfx !== undefined) options.sfxEnabled = values.sfx !== '0' && values.sfx !== 'false';
    if (values.music !== undefined) options.musicEnabled = values.music !== '0' && values.music !== 'false';
    if (values['no-audio'] !== undefined) { options.sfxEnabled = false; options.musicEnabled = false; options.audioDefaults = false; }
    for (const path of outputs) {
      const target = resolve(path);
      mkdirSync(dirname(target), { recursive: true });
      if (/\.mp4$/i.test(path)) {
        let last = -1;
        await renderMp4(episode, station, target, undefined, options, progress => {
          const percent = Math.floor(progress * 100);
          if (percent !== last) console.error(`${percent}%`);
          last = percent;
        }, manifest => {
          console.error(`SHA-256: ${manifest.sha256}`);
          if (values.manifest) {
            mkdirSync(dirname(values.manifest), { recursive: true });
            writeFileSync(values.manifest, JSON.stringify(manifest, null, 2) + '\n');
          }
        });
      } else if (/\.srt$/i.test(path)) writeFileSync(target, subtitles(episode, options));
      else if (values.frame !== undefined) writeFileSync(target, await frame(episode, station, Number(values.frame), options));
      else writeFileSync(target, await storyboard(episode, station, options));
      console.log(target);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
