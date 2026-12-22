// Apply additive library packs to a data directory through the real library API.
// Starter items are seeded/upgraded when createLibrary() opens the database;
// the 38 declarative creative records are published via the `import` action.
//
//   node scripts/expand-library.mjs <data-dir> [--pack creative|starter|all] [--preview] [--json]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createLibrary } from '../server/library.mjs';
import { starterItems } from '../lib/starter.mjs';
import { creativeRecords } from '../lib/creative-pack.mjs';

export const PACKS = Object.freeze({
  starter: starterItems,
  creative: creativeRecords,
  all: [...starterItems, ...creativeRecords]
});
const TYPES = ['motion', 'prop', 'camera', 'character', 'scene', 'graphics', 'other'];

function readAll(library, query) {
  return library(new URLSearchParams(query));
}
function typeCounts(library) {
  const counts = {};
  for (const type of TYPES) counts[type] = readAll(library, `status=published&type=${type}&limit=1`).total;
  const other = readAll(library, 'status=published&type=other&limit=500').items;
  const otherKinds = {};
  for (const item of other) {
    const kind = item.data?.kind ?? 'plain';
    otherKinds[kind] = (otherKinds[kind] ?? 0) + 1;
  }
  return { counts, otherKinds };
}

export function applyLibraryPack(dir, { pack = 'creative', preview = false, silent = false } = {}) {
  if (!Object.hasOwn(PACKS, pack)) throw new Error(`Unknown pack: ${pack} (choose creative, starter or all)`);
  const items = PACKS[pack];
  const target = resolve(dir);
  mkdirSync(target, { recursive: true });
  const library = createLibrary(target);
  try {
    // createLibrary() may already have run the additive starter upgrade.
    const seed = readAll(library, 'status=all&limit=1');
    const before = { revision: seed.revision, total: seed.total };
    const present = [];
    const missing = [];
    for (const item of items) {
      const found = readAll(library, `status=all&id=${encodeURIComponent(item.id)}&version=${encodeURIComponent(item.version)}&limit=2`).items[0];
      if (found) present.push(item.id); else missing.push(item.id);
    }
    let imported = 0, revision = before.revision, status = 'already-installed';
    if (missing.length || preview) {
      // The import transaction validates the whole pack atomically. Exact existing
      // versions are skipped; conflicting versions roll the entire pack back.
      const result = library(new URLSearchParams(), {
        action: 'import', revision: before.revision, items, ...(preview ? { preview: true } : {})
      }, ['edit']);
      if (preview) { status = 'preview'; revision = before.revision; imported = missing.length; }
      else { status = 'applied'; imported = missing.length; revision = result.revision; }
    }
    const after = { revision, total: readAll(library, 'status=all&limit=1').total };
    const { counts, otherKinds } = typeCounts(library);
    const report = {
      dir: target, pack, itemCount: items.length, preview,
      status, applied: status === 'applied', imported, existing: present.length, missing: missing.length,
      missingIds: missing, before, after, counts, otherKinds
    };
    if (!silent) {
      const action = report.applied ? `published ${imported} new record(s)` : status === 'preview' ? `previewed (${missing.length} new, ${present.length} already present)` : 'already installed, no changes';
      console.log(`${pack} pack → ${target}: ${action}; revision ${before.revision}→${after.revision}; total ${before.total}→${after.total}`);
      console.log(`  published by type: ${TYPES.map(t => `${t} ${counts[t]}`).join(', ')}`);
      if (Object.keys(otherKinds).length) console.log(`  other kinds: ${Object.entries(otherKinds).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      if (missing.length) console.log(`  ${preview ? 'would add' : 'added'}: ${missing.join(', ')}`);
    }
    return report;
  } finally { library.close(); }
}

function parseArgs(argv) {
  const args = { dir: null, pack: 'creative', preview: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--pack') args.pack = argv[++i];
    else if (arg === '--preview') args.preview = true;
    else if (arg === '--json') args.json = true;
    else if (!arg.startsWith('--') && !args.dir) args.dir = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!args.dir) throw new Error('Usage: node scripts/expand-library.mjs <data-dir> [--pack creative|starter|all] [--preview] [--json]');
  return args;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const report = args.json ? applyLibraryPack(args.dir, { pack: args.pack, preview: args.preview, silent: true })
      : applyLibraryPack(args.dir, { pack: args.pack, preview: args.preview });
    if (args.json) console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
