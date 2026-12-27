// Build an editable network import. No renderer or voice model is required.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {episode} from '../lib/network.mjs';
import {makeEpisode} from '../lib/shows/night-mail/ep1.mjs';
import {routes} from '../lib/shows/night-mail/script.mjs';

const dest=resolve(process.argv[2]??'data/night-mail');
mkdirSync(dest,{recursive:true});
const parent=episode(makeEpisode());
const options=routes.map(route=>episode(makeEpisode(route,false)));
for(const t of [parent,...options]){
  writeFileSync(join(dest,`${t.id}.json`),JSON.stringify(t));
  console.log(t.id,t.stage.scenes.length,'sets',t.lines.length,'shots',t.soundCues.length,'sound cues');
}
writeFileSync(join(dest,'operations.json'),JSON.stringify({operations:[...options,parent].map(t=>({type:'episode.save',episode:t}))}));
