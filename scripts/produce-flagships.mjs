// Reproducible offline production of the five Lantern Bay flagships, plus optional
// installation on a new local station (channel 82, Gilded Spoon TV).
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {parseArgs} from 'node:util';
import {flagships, flagshipStation, interactive, FLAGSHIP_ORDER, applyFlagshipWave2, WAVE2_PROFILE} from '../lib/flagships.mjs';
import {episode} from '../lib/network.mjs';
import {harvest} from '../lib/harvest.mjs';
import {storyboard, renderMp4, subtitles, frame} from '../server/render.mjs';

const {values} = parseArgs({options: {
  render: {type: 'boolean'}, install: {type: 'string'},
  out: {type: 'string', default: 'data/flagships'}, fps: {type: 'string', default: '24'},
  profile: {type: 'string', default: 'legacy'}
}});
const dir = resolve(values.out);
const root = process.env.ASSETRIZZ_ROOT ??= resolve('data/real-rigs');
const selection = JSON.parse(readFileSync(join(root, 'selection.json')));
const profile = values.profile;
if (!['legacy', WAVE2_PROFILE].includes(profile)) throw new Error(`Unknown profile "${profile}" (expected legacy or ${WAVE2_PROFILE})`);
let episodes, cameraReports = null;
if (profile === WAVE2_PROFILE) {
  const results = flagships(selection).map(ep => applyFlagshipWave2(ep));
  episodes = results.map(result => result.episode).map(ep => episode(JSON.parse(JSON.stringify(ep))));
  cameraReports = results.map(result => result.camera);
} else {
  episodes = flagships(selection).map(ep => episode(JSON.parse(JSON.stringify(ep))));
}
if (JSON.stringify(episodes.map(ep => ep.id)) !== JSON.stringify([...FLAGSHIP_ORDER])) {
  throw new Error('Flagship episode order drifted from FLAGSHIP_ORDER');
}
const station = flagshipStation();
mkdirSync(dir, {recursive: true});
copyFileSync(join(root, 'LICENSE'), join(dir, 'AssetRizz-LICENSE.txt'));

// Everything needed to install offline: nine episode saves and one new station.
const operations = [...episodes.map(ep => ({type: 'episode.save', episode: ep})), {type: 'station.save', station}];
writeFileSync(join(dir, 'operations.json'), JSON.stringify(operations, null, 2));
writeFileSync(join(dir, 'interactive-manifest.json'), JSON.stringify(interactive, null, 2));
const pack = harvest(episodes);
writeFileSync(join(dir, 'library-drafts.json'), JSON.stringify(pack, null, 2));

const round = n => Math.round(n * 1000) / 1000;
const summary = {
  station,
  profile,
  generatedAt: new Date().toISOString(),
  episodes: episodes.map((ep, index) => {
    const duration = round(ep.lines.reduce((sum, line) => sum + line.duration, 0));
    const spoken = ep.lines.filter(line => !line.silent);
    const chars = spoken.reduce((sum, line) => sum + line.text.length, 0);
    const maxCps = spoken.reduce((max, line) => Math.max(max, line.text.length / line.duration), 0);
    const camera = cameraReports?.[index];
    return {
      id: ep.id, title: ep.title, kind: ep.kind, duration, lines: ep.lines.length, spokenLines: spoken.length,
      dialogueCharacters: chars, maxCharactersPerSecond: round(maxCps), scenes: ep.stage.scenes.length,
      locations: [...new Set(ep.stage.scenes.map(scene => scene.location))], cues: ep.cues.length,
      markers: ep.markers.length, resources: (ep.resources ?? []).map(pin => `${pin.id}@${pin.version}`),
      ...(ep.artDirection ? {artDirection: ep.artDirection} : {}),
      ...(camera ? {camera: {
        format: camera.format, cuts: camera.cuts, plannedLines: camera.plannedLines,
        overriddenLines: camera.overriddenLines, issues: camera.issues.length,
        coverage: camera.coverage, composition: camera.composition, templates: camera.templates
      }} : {})
    };
  }),
  interactive: {
    manifest: 'interactive-manifest.json', entryEpisodeId: interactive.entryEpisodeId,
    decisions: interactive.decisions.map(d => ({id: d.id, key: d.key, winWindow: d.winWindow, resolveAt: d.resolveAt, defaultOption: d.defaultOption, branchEpisodeIds: d.branchEpisodeIds})),
    examples: interactive.examples.map(x => ({id: x.id, winners: x.winners, segments: x.playback.segments, duration: x.playback.duration}))
  },
  library: {drafts: pack.counts}
};
writeFileSync(join(dir, 'flagships.json'), JSON.stringify(summary, null, 2));
console.log('Review pack:', pack.counts);

if (values.install) {
  const url = new URL('/api/tv', values.install);
  if (url.hostname !== '127.0.0.1' || url.protocol !== 'http:') throw Error('Use the local Studio or agent port');
  const headers = {'Content-Type': 'application/json'};
  if (process.env.TV_AGENT_TOKEN) headers.authorization = 'Bearer ' + process.env.TV_AGENT_TOKEN;
  const current = await (await fetch(url, {headers})).json();
  const flagshipIds = new Set(episodes.map(ep => ep.id));
  if (current.episodes.some(ep => flagshipIds.has(ep.id)) ||
      current.stations.some(s => s.id === station.id || s.number === station.number ||
        s.playlist?.some(id => flagshipIds.has(id)))) {
    throw Error('Refusing to overwrite existing flagship shows or station 82');
  }
  for (const preview of [true, false]) {
    const res = await fetch(url, {method: 'POST', headers, body: JSON.stringify({revision: current.revision, operations, preview})});
    if (!res.ok) throw Error(await res.text());
  }
}

for (const show of episodes) {
  const path = join(dir, show.id);
  const duration = show.lines.reduce((sum, line) => sum + line.duration, 0);
  console.log(show.id, 'lines', show.lines.length, 'duration', round(duration));
  writeFileSync(path + '.srt', subtitles(show));
  writeFileSync(path + '.png', await storyboard(show, station));
  writeFileSync(path + '-frame.png', await frame(show, station, duration * 0.4));
  if (values.render) {
    await renderMp4(show, station, path + '.mp4', undefined, {fps: Number(values.fps)}, undefined,
      manifest => writeFileSync(path + '.manifest.json', JSON.stringify(manifest, null, 2)));
  }
}
