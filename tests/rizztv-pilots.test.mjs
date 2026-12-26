import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {episode} from '../lib/network.mjs';
import {ORIGINALS} from '../public/rizztv/catalog.mjs';

const PILOTS=['night-rate','good-bones','hench','maple-court','high-water',
  'dry-gulch','waiting-room','puddle-post','under-the-hedge','casa-marigold','teapot-alibi','after-the-bell','hard-sweep','teasel-hall','lesser-prophecy','partial-powers','low-tide','lamp-light','one-bag','detention-fm','seed-ship'];
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const manifest=JSON.parse(read('content/rizztv/movies/manifest.json'));

for(const slug of PILOTS){
  test(`${slug}: the pilot is valid, five minutes, readable and matches what the theater plays`,async()=>{
    const show=episode((await import(`../lib/shows/${slug}/ep1.mjs`)).default());
    assert.equal(show.id,`${slug}-101`);
    assert.equal(show.editorial.mode,'fiction');
    assert.ok(Math.abs(show.lines.reduce((s,l)=>s+l.duration,0)-300)<.05);
    for(const l of show.lines)if(!l.silent)assert.ok(l.text.length/l.duration<=19,`${slug}: "${l.text}"`);
    // Rebuild with scripts/build-show-chapters.mjs if this fails.
    assert.deepEqual(JSON.parse(read(`content/rizztv/movies/${slug}/chapters/ep01.json`)),JSON.parse(JSON.stringify(show)));
  });
  test(`${slug}: listed in the originals row with artwork and a bible`,()=>{
    const entry=manifest.movies.find(m=>m.id===slug);
    assert.ok(entry);
    assert.ok(ORIGINALS.includes(slug));
    assert.equal(entry.chapters.length,1);
    for(const path of [entry.cover,entry.backdrop,entry.chapters[0].data])assert.ok(existsSync(new URL('../content/rizztv/'+path,import.meta.url)),path);
    assert.ok(existsSync(new URL(`../lib/shows/${slug}/BIBLE.md`,import.meta.url)));
  });
}
