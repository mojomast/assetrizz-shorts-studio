// Synthetic large-inventory benchmark for the SQLite creative library.
// Usage: node scripts/bench-library.mjs [itemCount] [--keep]
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLibrary} from '../server/library.mjs';

const count = Math.max(100, Math.min(25000, Number(process.argv[2]) || 5000));
const keep = process.argv.includes('--keep');
const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'library-bench-'));
const library = createLibrary(dir);
const round = n => Number(n.toFixed(2));
const nouns = ['lamp','counter','cakestand','podium','clipboard','chalkboard','bookshelf','trolley','awning','kettle','stool','banner'];
const rooms = ['kitchen','banquet','classroom','library','cafe','studio','street','park','apartment','restaurant'];
const adjectives = ['brass','copper','painted','folded','vintage','modern','weathered','polished','pocket','festival'];

function measure(label, query, runs = 12) {
  const params = new URLSearchParams(query);
  const samples = [];
  let rows = 0, total = 0;
  for (let i = 0; i < runs; i++) {
    const before = performance.now();
    const result = library(new URLSearchParams(params));
    const ms = performance.now() - before;
    rows = result.items.length;
    total = result.total;
    if (i >= 2) samples.push(ms);
  }
  samples.sort((a, b) => a - b);
  return {label, query, total, rows, meanMs: round(samples.reduce((a, b) => a + b, 0) / samples.length), p95Ms: round(samples[Math.ceil(samples.length * .95) - 1])};
}

try {
  const before = library(new URLSearchParams('limit=1'));
  const seedTotal = before.total;
  const started = performance.now();
  const perBatch = 500;
  let index = 0, revision = before.revision;
  while (index < count) {
    const items = [];
    for (let n = 0; n < perBatch && index < count; n++, index++) {
      const a = adjectives[index % adjectives.length], b = nouns[(index * 7) % nouns.length];
      const room = rooms[(index * 3) % rooms.length];
      const rare = index % 317 === 0 ? ' zebracorn' : '';
      items.push({id:`bench-${index}`,version:'1.0.0',type:'other',name:`${a} ${b} ${index}`,status:'published',
        description:`Synthetic ${a} ${b} for a ${room} set.${rare} Batch ${Math.floor(index / perBatch)}.`,
        tags:['bench',room,b,a,index % 5 === 0 ? 'featured' : 'catalogue'],
        data:{summary:`${a} ${b}`,room,index,palette:['#e35643','#ffd166','#3a7d8c']},
        provenance:{source:'Synthetic benchmark'},license:{name:'MIT'}});
    }
    const result = library(new URLSearchParams(),{action:'import',revision,items},['edit']);
    revision = result.revision;
  }
  const insertMs = performance.now() - started;
  const all = library(new URLSearchParams('limit=1'));
  assert.equal(all.total, seedTotal + count);
  const queries = [
    ['browse first page (24)','limit=24&offset=0'],
    ['browse middle (24)','limit=24&offset=2500'],
    ['browse last page (24)',`limit=24&offset=${Math.max(0,all.total - 24)}`],
    ['filter type=prop','type=prop&limit=24'],
    ['search common word',"q=lantern&limit=24"],
    ['search two common words',"q=brass+lamp&limit=24"],
    ['search selective',"q=zebracorn&limit=24"],
    ['search tag+type',"q=featured+bench&type=other&limit=24"],
    ['all statuses selective',"status=all&q=zebracorn&limit=24"]
  ];
  const report = {
    machine: {node: process.version, platform: process.platform, arch: process.arch},
    seedItems: seedTotal, syntheticItems: count, total: all.total,
    insertMs: round(insertMs), itemsPerSecond: round(count / (insertMs / 1000)),
    searches: queries.map(([label, query]) => measure(label, query))
  };
  mkdirSync('cache',{recursive:true});
  writeFileSync('cache/library-bench.json', JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
} finally {
  library.close();
  if (!keep) rmSync(dir,{recursive:true,force:true});
  else console.log('Kept benchmark data at', dir);
}
