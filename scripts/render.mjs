import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { renderMp4, storyboard, subtitles } from '../server/render.mjs';

const args = process.argv.slice(2);
const usage = 'Usage: npm run render -- input.json output.mp4 [captions.srt] [storyboard.png] (one or more outputs; input: {episode, station})';
if (args.includes('--help')) console.log(usage);
else {
  try {
    const [input, ...outputs] = args;
    if (!outputs.length || outputs.some(path => !/\.(mp4|srt|png)$/i.test(path))) throw new Error(usage);
    const { episode, station } = JSON.parse(readFileSync(input, 'utf8'));
    for (const path of outputs) {
      const target = resolve(path);
      mkdirSync(dirname(target), { recursive: true });
      if (/\.mp4$/i.test(path)) await renderMp4(episode, station, target);
      else writeFileSync(target, /\.srt$/i.test(path) ? subtitles(episode) : await storyboard(episode, station));
      console.log(target);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
