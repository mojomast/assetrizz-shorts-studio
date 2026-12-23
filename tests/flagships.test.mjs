import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {
  flagships, flagshipStation, interactive, resolveInteractive, FLAGSHIP_IDS, FLAGSHIP_ORDER
} from '../lib/flagships.mjs';
import {episode} from '../lib/network.mjs';
import {position} from '../lib/stage.mjs';
import {normalizeMotion} from '../lib/motions.mjs';
import {starterItems} from '../lib/starter.mjs';
import {createLibrary} from '../server/library.mjs';

import {ensureRealRigsRoot} from './helpers/real-rigs.mjs';
const root = await ensureRealRigsRoot({images: true});
const hasRealRigs = !!root && existsSync(join(root, 'selection.json'));
const ids = hasRealRigs ? JSON.parse(readFileSync(join(root, 'selection.json'), 'utf8')) : ['base-1', 'base-2', 'base-3', 'base-4', 'base-5', 'base-6'];
const eps = flagships(ids);
const byId = id => eps.find(e => e.id === id);
const durationOf = ep => ep.lines.reduce((sum, line) => sum + line.duration, 0);
const norm = text => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const sceneOf = (ep, line) => ep.stage.scenes.find(s => s.id === line.sceneId);
const timeline = ep => {
  let t = 0;
  return ep.lines.map(line => {
    const start = t;
    t += line.duration;
    return {line, start, end: t};
  });
};
const windowLines = (ep, from, to) => timeline(ep).filter(x => x.start >= from - 1e-6 && x.end <= to + 1e-6).map(x => x.line);
const visibleAt = (scene, at) => new Set([...scene.placements, ...scene.props].filter(p => position(p, at)).map(p => p.actorId ?? p.id));

function assertStageTargets(ep, label) {
  for (const {line, start, end} of timeline(ep)) {
    const scene = sceneOf(ep, line);
    assert.ok(scene, `${label}: unknown scene ${line.sceneId}`);
    if (!line.silent) assert.equal(ep.stage.actors[line.speaker].id, line.actorId, `${label}: speaker mismatch`);
    const targets = [...Object.keys(line.performances ?? {}), ...(line.focus ?? [])];
    if (!line.silent) targets.push(line.actorId);
    for (const at of [start, end - 0.01]) {
      const visible = visibleAt(scene, at);
      for (const id of targets) assert.ok(visible.has(id), `${label} @${at.toFixed(2)}s: ${id} not on stage for "${line.text.slice(0, 40)}"`);
    }
    assert.equal(line.audio, undefined, `${label}: flagship episodes must stay silent`);
  }
}

test('flagships(ids) returns the nine validated Lantern Bay documents in stable order', () => {
  assert.deepEqual(eps.map(e => e.id), [...FLAGSHIP_ORDER]);
  for (const ep of eps) {
    assert.deepEqual(episode(JSON.parse(JSON.stringify(ep))), ep, `${ep.id} is not a fixed point of episode()`);
    assert.equal(ep.editorial.mode, 'fiction');
    assert.equal(ep.stage.actors.length, 8);
    assert.equal(ep.stage.actors.filter(a => !a.hidden).length, 8);
    assertStageTargets(ep, ep.id);
    for (const cue of ep.cues) {
      assert.ok(cue.start >= 0 && cue.start + cue.duration <= durationOf(ep) + 1e-6, `${ep.id}: cue "${cue.title}" outside episode`);
    }
    const straps = ep.cues.filter(c => c.type !== 'scoreboard').sort((a, b) => a.start - b.start);
    for (let i = 1; i < straps.length; i++) {
      assert.ok(straps[i].start >= straps[i - 1].start + straps[i - 1].duration - 1e-6, `${ep.id}: overlapping graphics cues "${straps[i - 1].title}" and "${straps[i].title}"`);
    }
    for (const marker of ep.markers) assert.ok(marker.time >= 0 && marker.time <= durationOf(ep) + 1e-6);
  }
  assert.throws(() => flagships(ids.slice(1)), /six distinct/);
  assert.throws(() => flagships([...ids.slice(0, 5), ids[0]]), /six distinct/);
});

test('cast reuses the six pinned rig bases for eight characters with valid distinct wardrobe', () => {
  const expectedBases = [ids[0], ids[1], ids[2], ids[3], ids[4], ids[5], ids[0], ids[1]];
  for (const ep of eps) {
    assert.deepEqual(ep.cast, ['Marnie Bell', 'Milo Calloway', 'Verity Vane', 'Nana Saffron', 'Gideon Gull', 'Lachlan Crumb', 'Priya Nair', 'Theo Park']);
    assert.deepEqual(ep.rigs.map(rig => rig.base), expectedBases);
    const [marnie, milo, , nana, , , priya, theo] = ep.rigs;
    assert.deepEqual(priya.clothing, {outfit: 'outfit_canvas_overalls_average'});
    assert.notDeepEqual(priya, marnie);
    assert.deepEqual(milo.clothing, {outfit: 'outfit_exp_apron_work_outfit_athletic'});
    assert.equal(theo.clothing, undefined);
    assert.notDeepEqual(theo, milo);
    assert.deepEqual(nana.accessories, {neck_acc: 'beaded_wooden_necklace_neck_acc'});
  }
  if (hasRealRigs) {
    const catalog = JSON.parse(readFileSync(join(root, 'data/catalog.json'), 'utf8'));
    const clothing = new Map(catalog.clothing.map(c => [c.id, c]));
    const accessories = new Map(catalog.accessories.map(a => [a.id, a]));
    for (const ep of eps) for (const rig of ep.rigs) {
      assert.ok(ids.includes(rig.base), `rig base ${rig.base} must come from selection.json`);
      for (const item of Object.values(rig.clothing ?? {})) {
        assert.ok(clothing.has(item), `unsupported clothing ${item}`);
        assert.ok(existsSync(join(root, clothing.get(item).path)), `missing clothing file ${item}`);
      }
      for (const item of Object.values(rig.accessories ?? {})) {
        assert.ok(accessories.has(item), `unsupported accessory ${item}`);
        assert.ok(existsSync(join(root, accessories.get(item).path)), `missing accessory file ${item}`);
      }
    }
  }
});

test('reading speed and duplicate-line audit across every flagship episode', () => {
  const longForm = eps.slice(0, 4);
  const seenAcrossStories = new Map();
  for (const ep of eps) {
    const seen = new Map();
    let chars = 0, spoken = 0;
    for (const {line, start} of timeline(ep)) {
      if (line.silent) continue;
      spoken++;
      chars += line.text.length;
      const cps = line.text.length / line.duration;
      assert.ok(cps <= 14.2, `${ep.id} @${start.toFixed(1)}s: ${cps.toFixed(1)} chars/sec "${line.text}"`);
      assert.ok(line.text.length <= 96, `${ep.id}: caption is too long to fit two lines: "${line.text}"`);
      const key = norm(line.text);
      assert.ok(!seen.has(key), `${ep.id}: duplicate line at ${start.toFixed(1)}s and ${seen.get(key)}: "${line.text}"`);
      seen.set(key, start.toFixed(1));
    }
    const duration = durationOf(ep);
    if (duration >= 120) assert.ok(spoken >= 28 && chars >= 1200, `${ep.id} should carry real dialogue`);
    else assert.ok(spoken >= 2 && chars >= 60, `${ep.id} should carry dialogue`);
    if (ep.id === FLAGSHIP_IDS.sitcom) assert.ok(chars >= 3000, 'the sitcom should carry a full-length script');
    assert.ok(!seenAcrossStories.has(ep.id));
    for (const key of seen.keys()) {
      // Branch variants deliberately share aligned acts; only compare independent stories here.
      if (longForm.includes(ep)) {
        const other = seenAcrossStories.get(key);
        assert.ok(!other || other === ep.id, `line reused across productions (${other} / ${ep.id}): ${key}`);
      }
    }
    if (longForm.includes(ep)) for (const key of seen.keys()) if (!seenAcrossStories.has(key)) seenAcrossStories.set(key, ep.id);
  }
});

test('production A: full sitcom package with staged company, commercial, interaction and reusable assets', () => {
  const a = byId(FLAGSHIP_IDS.sitcom);
  const duration = durationOf(a);
  assert.equal(a.kind, 'comedy');
  assert.ok(duration >= 330 && duration <= 390, `sitcom duration ${duration}`);
  const locations = new Set(a.stage.scenes.map(s => s.location));
  for (const loc of ['banquet', 'kitchen', 'street', 'park']) assert.ok(locations.has(loc), `missing location ${loc}`);
  assert.ok(a.stage.scenes.length >= 8);
  // At least eight named characters appear on stage, and lines direct several at once.
  assert.equal(new Set(a.stage.actors.map(x => x.id)).size, 8);
  const multi = a.lines.filter(l => Object.keys(l.performances ?? {}).length >= 2);
  assert.ok(multi.length >= 30, 'multiple simultaneous performances');
  assert.ok(a.lines.some(l => Object.keys(l.performances ?? {}).length >= 5), 'ensemble reaction beat');
  for (const who of ['marnie', 'milo', 'verity', 'nana', 'gull', 'crumb', 'priya', 'theo']) {
    assert.ok(a.lines.some(l => !l.silent && l.actorId === who), `${who} should speak in the sitcom`);
    assert.ok(a.stage.scenes.some(sc => sc.placements.some(p => p.actorId === who)), `${who} should be staged`);
  }
  // Entrances/exits use placement windows and paths; walking and sitting are staged.
  const placements = a.stage.scenes.flatMap(s => s.placements);
  assert.ok(placements.some(p => p.start > 0 && p.path?.length), 'timed entrances');
  assert.ok(placements.some(p => p.end !== undefined && p.path?.length), 'timed exits');
  assert.ok(placements.some(p => p.path?.some((k, i, list) => i && Math.abs(k.x - list[i - 1].x) > 250)), 'walking travel');
  // Object manipulation: props move with actors (tray, clipboard, choreographed cup) or along paths (carton, cake, pot).
  const allProps = a.stage.scenes.flatMap(s => s.props);
  const ownedKinds = new Set(allProps.filter(p => p.ownerId).map(p => p.kind));
  for (const kind of ['tray', 'clipboard', 'cup']) assert.ok(ownedKinds.has(kind), `owned ${kind}`);
  assert.ok(allProps.some(p => p.kind === 'carton' && p.path?.length >= 2), 'carton travels on a path');
  assert.ok(allProps.filter(p => p.kind === 'carton' && p.path?.length >= 2).length >= 2, 'carton is loaded and launched');
  assert.ok(allProps.some(p => p.kind === 'cake'));
  assert.ok(allProps.some(p => p.kind === 'pot'));
  // Newly introduced reusable prop and animation clips defined in the episode.
  assert.ok(a.stage.scenes.some(s => s.props.some(p => p.id === 'marguerite' && p.kind === 'dishwasher' && p.label === 'MARGUERITE')));
  for (const clipId of ['suds-shake', 'carton-catch']) {
    const clip = a.motions.find(m => m.id === clipId);
    assert.deepEqual(normalizeMotion(clip), clip);
    assert.ok(a.lines.some(l => Object.values(l.performances ?? {}).includes(clipId)), `${clipId} should be performed`);
  }
  // Coordinated multi-character interaction: handshake and hug pairs plus an offline choreographed cup pass.
  const perf = l => l.performances ?? {};
  assert.ok(a.lines.some(l => perf(l).marnie === 'handshake-offer' && perf(l).crumb === 'handshake-shake'));
  assert.ok(a.lines.some(l => perf(l).nana === 'hug-open' && perf(l).priya === 'hug-pat'));
  const pass = a.lines.find(l => l.text.startsWith('Nana, your chowder'));
  assert.ok(pass && Object.values(perf(pass)).some(clip => clip.startsWith('dance-')), 'choreographed pass-cup clips');
  const street = a.stage.scenes.find(s => s.id === 'street');
  const cups = street.props.filter(p => p.kind === 'cup');
  assert.ok(cups.some(p => p.ownerId === 'milo' && p.end !== undefined), 'cup leaves Milo');
  assert.ok(cups.some(p => p.ownerId === 'nana' && p.start !== undefined), 'cup arrives with Nana');
  // Camera coverage: singles, groups, wides and prop inserts with explicit focus and zoom.
  assert.ok(a.lines.some(l => l.focus?.length === 1 && l.zoom >= 1.5));
  assert.ok(a.lines.some(l => (l.focus?.length ?? 0) >= 2));
  assert.ok(a.lines.some(l => l.focus?.some(id => /marguerite|cake|milk/.test(id)) && l.zoom >= 1.3));
  assert.ok(a.lines.filter(l => l.shot === 'wide').length >= 12);
  // Graphics: opening title, fictional commercial, audience decision prompt, credits and ident.
  const cueTypes = t => a.cues.filter(c => c.type === t);
  assert.ok(cueTypes('bumper').some(c => c.title === 'THE DISHWASHER INCIDENT' && /fictional/i.test(c.detail)));
  assert.ok(cueTypes('bumper').some(c => /GILDED SPOON CATERING/.test(c.title) && /commercial/i.test(c.detail)));
  assert.ok(cueTypes('location').some(c => c.title === 'PIER 9'));
  assert.ok(cueTypes('explainer').some(c => /WHAT SHOULD AIR NEXT/.test(c.title) && /vote/i.test(c.detail)));
  assert.ok(cueTypes('credits').length >= 2);
  assert.ok(a.markers.some(m => /Commercial/.test(m.label)) && a.markers.some(m => /Tag/.test(m.label)));
  // Persistent consequence: the new rule and provisional licence are stated in the tag.
  assert.ok(a.lines.some(l => /Provisional license granted/.test(l.text)));
  assert.ok(a.lines.some(l => /Nobody starts Marguerite before cake/.test(l.text)));
});

test('production B: documentary retrieves published starter items and honours every pin truthfully', () => {
  const b = byId(FLAGSHIP_IDS.documentary);
  const a = byId(FLAGSHIP_IDS.sitcom);
  const duration = durationOf(b);
  assert.equal(b.kind, 'documentary');
  assert.ok(duration >= 150 && duration <= 210, `documentary duration ${duration}`);
  assert.ok(b.stage.scenes.length >= 6);
  for (const loc of ['kitchen', 'library', 'banquet', 'street']) assert.ok(b.stage.scenes.some(s => s.location === loc));
  assert.ok(b.stage.scenes.some(s => (s.lighting === 'night')));
  assert.ok(b.stage.scenes.every(s => ['kitchen', 'banquet', 'library', 'street'].includes(s.location)), 'distinct set list');
  const cueTypes = new Set(b.cues.map(c => c.type));
  for (const type of ['bumper', 'location', 'lower-third', 'chart', 'explainer', 'credits']) assert.ok(cueTypes.has(type), `documentary cue ${type}`);
  assert.equal(b.cues.filter(c => c.type === 'lower-third' && /RECONSTRUCTION/.test(c.title)).length, 2);
  // Interviews use seated clips with folded legs; reconstruction and explainer beats are staged.
  assert.ok(b.motions.some(m => m.id === 'seated-explain') && b.lines.some(l => Object.values(l.performances ?? {}).includes('sit-down')));
  // Actual library retrieval: quiet-listen and speaker-close were applied through applyItem and pinned.
  const quiet = b.motions.find(m => m.id === 'quiet-listen');
  assert.deepEqual(quiet, starterItems.find(i => i.id === 'quiet-listen').data);
  assert.ok(b.lines.some(l => Object.values(l.performances ?? {}).includes('quiet-listen')));
  assert.ok(b.lines.some(l => l.shot === 'auto' && l.zoom === 2.25 && Array.isArray(l.focus) && l.focus.length === 0), 'speaker-close applied');
  const pins = b.resources.map(p => p.id);
  for (const id of ['quiet-listen', 'speaker-close', 'gilded-kitchen', 'gilded-banquet', 'reading-room', 'inspection-clipboard', 'dishwasher', 'milk-carton', 'wedding-cake']) {
    assert.ok(pins.includes(id), `documentary should pin ${id}`);
  }
  // Cross-production reuse: B pins published starter items also used by A.
  const aPins = new Set(a.resources.map(p => p.id));
  const shared = pins.filter(id => aPins.has(id));
  for (const id of ['dishwasher', 'milk-carton', 'wedding-cake', 'inspection-clipboard', 'pickup-counter', 'flower-bouquet', 'balloon-bundle']) {
    assert.ok(shared.includes(id), `B and A should share the ${id} pin`);
  }
  // Every production's pins are truthful about how the starter item is used.
  const starterById = new Map(starterItems.map(item => [item.id, item]));
  for (const ep of eps) {
    for (const pin of ep.resources ?? []) {
      const item = starterById.get(pin.id);
      assert.ok(item && item.version === pin.version && item.status === 'published', `${ep.id}: unknown pin ${pin.id}@${pin.version}`);
      const data = item.data;
      if (item.type === 'motion') {
        const clip = ep.motions.find(m => m.id === pin.id || m.id.startsWith(pin.id + '-'));
        assert.ok(clip, `${ep.id}: pinned motion ${pin.id} not in motions`);
        assert.deepEqual(clip, normalizeMotion({...data, id: clip.id}), `${ep.id}: pinned motion ${pin.id} was altered`);
        assert.ok(ep.lines.some(l => Object.values(l.performances ?? {}).includes(clip.id)), `${ep.id}: pinned motion ${pin.id} is never performed`);
      } else if (item.type === 'prop') {
        const prop = ep.stage.scenes.flatMap(s => s.props).find(p => p.kind === data.kind && (data.label === undefined || p.label === data.label) && (data.color === undefined || p.color === data.color));
        assert.ok(prop, `${ep.id}: pinned prop ${pin.id} (${data.kind}) not staged`);
      } else if (item.type === 'character') {
        const actor = ep.stage.actors.find(x => x.id === pin.id);
        assert.ok(actor && actor.name === data.name && JSON.stringify(actor.rig) === JSON.stringify(data.rig), `${ep.id}: pinned character ${pin.id} mismatch`);
      } else if (item.type === 'scene') {
        assert.ok(ep.stage.scenes.some(s => s.name === data.name && s.location === data.location), `${ep.id}: pinned scene ${pin.id} not staged`);
      } else if (item.type === 'camera') {
        assert.ok(ep.lines.some(l => l.shot === data.shot && l.zoom === data.zoom && JSON.stringify(l.focus ?? []) === JSON.stringify(data.focus ?? [])), `${ep.id}: pinned camera ${pin.id} not used`);
      } else if (item.type === 'graphics') {
        assert.ok(data.cues.every(cue => ep.cues.some(c => c.type === cue.type && c.title === cue.title && c.detail === cue.detail)), `${ep.id}: pinned graphics ${pin.id} not cued`);
      } else assert.fail(`unexpected pin type ${item.type}`);
    }
  }
});

test('every pin resolves to a published 1.0.0 resource in a real seeded SQLite library', t => {
  const dir = mkdtempSync(join(tmpdir(), 'flagship-library-'));
  const library = createLibrary(dir);
  t.after(() => { library.close(); rmSync(dir, {recursive: true, force: true}); });
  const pins = [...new Set(eps.flatMap(ep => (ep.resources ?? []).map(p => `${p.id}@${p.version}`)))];
  assert.ok(pins.length >= 35);
  for (const pin of pins) {
    const [id, version] = pin.split('@');
    const found = library(new URLSearchParams({id, version}));
    assert.equal(found.total, 1, `pin ${pin} does not resolve`);
    assert.equal(found.items[0].status, 'published');
    assert.equal(found.items[0].version, '1.0.0');
  }
  // B genuinely looks up published starter content: its quiet-listen clip matches the library row.
  const [quiet] = library(new URLSearchParams({id: 'quiet-listen', version: '1.0.0'})).items;
  const b = byId(FLAGSHIP_IDS.documentary);
  assert.deepEqual(b.motions.find(m => m.id === 'quiet-listen'), quiet.data);
  const [kitchen] = library(new URLSearchParams({id: 'gilded-kitchen', version: '1.0.0'})).items;
  assert.ok(b.stage.scenes.some(s => `${s.name}|${s.location}|${s.lighting}` !== '') && kitchen.data.location === 'kitchen');
});

test('production C: multi-guest talk show with host, three seated guests, audience and live poll', () => {
  const c = byId(FLAGSHIP_IDS.talk);
  const duration = durationOf(c);
  assert.equal(c.kind, 'talk');
  assert.ok(duration >= 150 && duration <= 210, `talk duration ${duration}`);
  assert.ok(c.stage.scenes.length >= 4);
  const open = c.stage.scenes.find(s => s.id === 'open');
  assert.ok(open.placements.length === 8, 'all eight characters on the talk-show floor');
  // Opening sits three guests on guest chairs behind the host desk.
  assert.ok(c.stage.scenes.some(s => s.placements.some(p => p.actorId === 'verity' && p.path?.length && p.y === 600)), 'sit-down path');
  assert.ok(c.lines.some(l => l.performances?.verity === 'sit-down' && l.performances?.theo === 'sit-down' && l.performances?.nana === 'sit-down'));
  const guests = new Set(c.lines.filter(l => !l.silent && ['verity', 'theo', 'nana'].includes(l.actorId)).map(l => l.actorId));
  assert.deepEqual([...guests].sort(), ['nana', 'theo', 'verity']);
  for (const who of ['marnie', 'milo', 'gull', 'crumb', 'priya']) assert.ok(c.lines.some(l => l.actorId === who), `talk show should feature ${who}`);
  // Seated clips keep folded legs; every talk/games line restates seated performers.
  for (const clip of ['seated-rest', 'seated-explain', 'seated-laugh', 'seated-wave']) {
    const motion = c.motions.find(m => m.id === clip);
    assert.deepEqual(normalizeMotion(motion), motion);
    for (const key of motion.keys) assert.deepEqual(key.right_ankle, [87, -170]);
  }
  const seatedScenes = new Set(['guests', 'poll']);
  for (const {line} of timeline(c)) {
    if (!seatedScenes.has(line.sceneId)) continue;
    for (const who of ['verity', 'theo', 'nana']) {
      const clip = line.performances?.[who];
      assert.ok(clip && clip.startsWith('seated-'), `${who} must stay seated on line "${line.text.slice(0, 30)}"`);
    }
  }
  // Guest introductions, recurring segment, live poll and station bumper.
  for (const [title, detail] of [['VERITY VANE', 'Signal News'], ['THEO PARK', 'Dishwasher technician'], ['NANA SAFFRON', 'Bubble enthusiast']]) {
    assert.ok(c.cues.some(q => q.type === 'lower-third' && q.title === title && q.detail.includes(detail)));
  }
  assert.ok(c.cues.some(q => q.type === 'explainer' && q.title === 'THE TASTING SPOON' && /recurring/i.test(q.detail)));
  const poll = c.cues.find(q => q.type === 'countdown' && q.title === 'LIVE POLL: MARGUERITE');
  assert.ok(poll && poll.duration >= 10 && /vote/i.test(poll.detail));
  const chart = c.cues.find(q => q.type === 'chart' && q.title === 'LIVE POLL RESULT');
  assert.ok(chart && chart.percent === 68 && chart.start >= poll.start + poll.duration - 1e-6);
  assert.ok(c.cues.some(q => q.type === 'bumper' && q.title === 'AFTER HOURS'));
  assert.ok(c.cues.some(q => q.type === 'credits' && q.title === 'AFTER HOURS'));
  assert.ok(c.markers.some(m => /Tasting Spoon/.test(m.label)));
});

test('production D: fictional local news bulletin with anchor, remotes, map/explainer and promos', () => {
  const d = byId(FLAGSHIP_IDS.news);
  const duration = durationOf(d);
  assert.equal(d.kind, 'news');
  assert.equal(d.editorial.mode, 'fiction');
  assert.ok(duration >= 120 && duration <= 180, `news duration ${duration}`);
  const speakers = new Set(d.lines.filter(l => !l.silent).map(l => l.actorId));
  for (const who of ['verity', 'milo', 'priya', 'theo', 'marnie', 'crumb', 'nana', 'gull']) assert.ok(speakers.has(who), `news should feature ${who}`);
  const cues = d.cues;
  assert.ok(cues.some(c => c.type === 'bumper' && c.title === 'SIGNAL NEWS' && /fictional/i.test(c.detail)), 'fictional label ident');
  const ticker = cues.find(c => c.type === 'ticker');
  assert.ok(ticker && /fictional bulletin/i.test(ticker.title) && /Gilded Spoon/.test(ticker.detail));
  assert.ok(cues.filter(c => c.type === 'lower-third').length >= 3);
  assert.ok(cues.filter(c => c.type === 'location').length >= 2, 'remote locations');
  assert.ok(cues.some(c => c.type === 'explainer' && c.title === 'STORY SO FAR'), 'explanatory map/context graphic');
  assert.ok(cues.some(c => c.type === 'chart' && c.percent === 94));
  assert.ok(cues.some(c => c.type === 'weather' && c.celsius === 17));
  const promos = cues.filter(c => c.type === 'coming-up' || (c.type === 'explainer' && c.title === 'AFTER HOURS'));
  assert.ok(promos.some(c => /BEHIND THE KITCHEN DOOR/.test(c.title)) && promos.some(c => /AFTER HOURS/.test(c.title)), 'upcoming programming promos');
  assert.ok(cues.some(c => c.type === 'credits' && c.title === 'SIGNAL NEWS AT SEVEN'));
  assert.ok(cues.some(c => c.type === 'bumper' && c.title === 'GILDED SPOON TV'));
  // Covers established universe events from the other productions.
  assert.ok(d.lines.some(l => /Gilded Spoon/.test(l.text) && /license/.test(l.text)));
  assert.ok(d.lines.some(l => /warning label/.test(l.text)) && d.lines.some(l => /Field Notes/.test(l.text)));
  assert.equal(d.stage.scenes.filter(s => s.id === 'desk' || s.id === 'wrap').length, 2);
  assert.ok(d.lines.filter(l => l.shot === 'wide').length >= 6, 'alternates anchor wides with singles');
});

test('production E: interactive manifest is aligned with cues, markers, branches and playable paths', () => {
  const m = interactive;
  assert.equal(m.version, 1);
  assert.equal(m.entryEpisodeId, FLAGSHIP_IDS.interactive);
  assert.equal(m.totalDuration, 180);
  assert.equal(m.defaultBranch, 'hold');
  assert.ok(m.decisions.length >= 3, 'at least three prepared audience choices');
  const key = m.decisions.find(d => d.key);
  assert.ok(key && key.id === 'topper' && key.options.length >= 3, 'key decision offers at least three options');
  assert.ok(key.branches.length >= 2, 'at least two distinct branch variants');
  // Every decision carries times, labels, branches, win window and cue/marker metadata.
  for (const d of m.decisions) {
    assert.ok(Number.isFinite(d.start) && d.end > d.start && d.resolveAt >= d.end, `${d.id} timing`);
    assert.deepEqual(d.winWindow, {start: d.start, end: d.end});
    assert.equal(d.cue.start, d.start);
    assert.equal(d.cue.duration, d.end - d.start);
    assert.equal(d.cue.type, 'countdown');
    assert.equal(d.markerAt, d.start);
    assert.ok(d.options.length >= 2);
    assert.ok(d.options.some(o => o.id === d.defaultOption && o.default === true));
    for (const o of d.options) {
      assert.ok(o.label.length > 0 && byId(o.episodeId), `${d.id}: option ${o.id} branch episode missing`);
      const target = m.episodes[o.episodeId];
      if (o.effect === 'replace') assert.equal(target.offset, d.resolveAt - o.resumeAt, `${o.id} alignment`);
    }
    assert.deepEqual(d.branchEpisodeIds, d.branches.map(b => b.episodeId));
  }
  // Entry episode carries the cue and marker for each decision at the advertised times.
  const entry = byId(FLAGSHIP_IDS.interactive);
  for (const d of m.decisions) {
    const cue = entry.cues.find(c => c.type === 'countdown' && c.title === d.cue.title);
    assert.ok(cue, `entry cue ${d.cue.title}`);
    assert.equal(cue.start, d.start);
    assert.equal(cue.duration, d.end - d.start);
    assert.equal(cue.detail, d.cue.detail);
    assert.ok(entry.markers.some(x => x.label === d.marker && x.time === d.start), `entry marker ${d.marker}`);
  }
  // Branch episodes repeat shared-prefix decision cues and markers; the standalone ending keeps local times.
  for (const id of [FLAGSHIP_IDS.interactiveOpen, FLAGSHIP_IDS.interactiveNana]) {
    const ep = byId(id);
    const d1 = ep.cues.find(c => c.title === m.decisions[0].cue.title);
    const d2 = ep.cues.find(c => c.title === m.decisions[1].cue.title);
    assert.equal(d1.start, 48); assert.equal(d2.start, 108);
    assert.ok(ep.markers.some(x => x.label === m.decisions[0].marker && x.time === 48));
  }
  const gideon = byId(FLAGSHIP_IDS.interactiveEndingGideon);
  const localD3 = gideon.cues.find(c => c.type === 'countdown');
  assert.equal(localD3.start, 22);
  assert.equal(localD3.duration, 10);
  assert.ok(gideon.markers.some(x => x.label === m.decisions[2].marker && x.time === 22));
  assert.equal(m.episodes[FLAGSHIP_IDS.interactiveEndingGideon].offset, 120);
  assert.equal(m.episodes[FLAGSHIP_IDS.interactiveStingerNana].offset, 160);
  // Playback resolver: default path is one continuous episode; every option combination totals 3:00.
  const def = resolveInteractive(m, {});
  assert.deepEqual(def.segments, [{episodeId: FLAGSHIP_IDS.interactive, from: 0, to: 180, entryFrom: 0, entryTo: 180}]);
  assert.equal(def.duration, 180);
  const combos = [];
  for (const d1 of m.decisions[0].options) for (const d2 of m.decisions[1].options) for (const d3 of m.decisions[2].options) {
    const winners = {topper: d1.id, toast: d2.id, 'last-slice': d3.id};
    const result = resolveInteractive(m, winners);
    assert.equal(result.duration, 180, JSON.stringify(winners));
    combos.push({winners, result});
    let entryTime = 0;
    for (const seg of result.segments) {
      const ep = byId(seg.episodeId);
      const meta = m.episodes[seg.episodeId];
      assert.ok(seg.to <= meta.duration + 1e-6 && seg.from >= 0 && seg.to > seg.from);
      assert.ok(Math.abs(seg.entryFrom - entryTime) < 1e-6, 'segments are contiguous on the entry timeline');
      entryTime = seg.entryTo;
      assert.ok(ep, seg.episodeId);
    }
    assert.equal(entryTime, 180);
  }
  assert.equal(combos.length, 12);
  assert.ok(m.examples.every(ex => ex.playback.duration === 180 && JSON.stringify(ex.playback) === JSON.stringify(resolveInteractive(m, ex.winners))));
  assert.throws(() => resolveInteractive(m, {topper: 'not-an-option'}), /Unknown option/);
});

test('production E: winning branches change the story and losing branches stay separable', () => {
  const entry = byId(FLAGSHIP_IDS.interactive);
  const open = byId(FLAGSHIP_IDS.interactiveOpen);
  const nana = byId(FLAGSHIP_IDS.interactiveNana);
  const gideon = byId(FLAGSHIP_IDS.interactiveEndingGideon);
  const nanaSlice = byId(FLAGSHIP_IDS.interactiveStingerNana);
  for (const ep of [entry, open, nana]) assert.equal(durationOf(ep), 180);
  assert.equal(durationOf(gideon), 60);
  assert.equal(durationOf(nanaSlice), 20);
  // Shared Act 1 is identical, then each branch tells its own story from 1:00 to 1:48.
  const act1 = ep => JSON.stringify(windowLines(ep, 0, 60));
  assert.equal(act1(entry), act1(open));
  assert.equal(act1(entry), act1(nana));
  const region = (ep, from, to) => windowLines(ep, from, to).filter(l => !l.silent).map(l => norm(l.text));
  const holdText = region(entry, 60, 108), openText = region(open, 60, 108), nanaText = region(nana, 60, 108);
  assert.ok(holdText.length >= 10 && openText.length >= 10 && nanaText.length >= 10);
  for (const [a, b, name] of [[holdText, openText, 'hold/open'], [holdText, nanaText, 'hold/nana'], [openText, nanaText, 'open/nana']]) {
    assert.equal(a.filter(x => b.includes(x)).length, 0, `${name} branch lines must not leak into each other`);
  }
  assert.equal(entry.stage.scenes.find(s => s.id === 'act2').location, 'banquet');
  assert.equal(open.stage.scenes.find(s => s.id === 'act2').location, 'kitchen');
  assert.notEqual(JSON.stringify(open.stage.scenes.find(s => s.id === 'act2')), JSON.stringify(entry.stage.scenes.find(s => s.id === 'act2')));
  // The aligned bridge (toast vote), Priya ending and Crumb stinger match across entry and branches.
  const slice = (ep, from, to) => JSON.stringify(windowLines(ep, from, to));
  for (const ep of [open, nana]) {
    assert.equal(slice(ep, 108, 120), slice(entry, 108, 120));
    assert.equal(slice(ep, 120, 160), slice(entry, 120, 160));
    assert.equal(slice(ep, 160, 180), slice(entry, 160, 180));
  }
  // Ending-gideon replaces only 2:00–2:40 and rejoins the last-slice vote and Crumb stinger.
  const priyaToast = region(entry, 120, 142), gideonToast = region(gideon, 0, 22);
  assert.ok(priyaToast.length >= 4 && gideonToast.length >= 4);
  assert.equal(priyaToast.filter(x => gideonToast.includes(x)).length, 0);
  assert.equal(slice(gideon, 22, 40), slice(entry, 142, 160));
  assert.equal(slice(gideon, 40, 60), slice(entry, 160, 180));
  assert.notEqual(gideon.title, entry.title);
  assert.notEqual(slice(gideon, 0, 22), slice(entry, 120, 142));
  assert.ok(gideon.cues.some(c => c.type === 'countdown' && c.start === 22), 'Gideon ending carries the aligned vote cue at local 0:22');
  // Nana's stinger is separate from Crumb's stinger and never appears in the default path.
  const crumbSlice = region(entry, 160, 180), nanaSliceText = region(nanaSlice, 0, 180);
  assert.ok(crumbSlice.length >= 2 && nanaSliceText.length >= 2);
  assert.equal(crumbSlice.filter(x => nanaSliceText.includes(x)).length, 0);
  assert.ok(nanaSlice.cues.some(c => c.type === 'credits'));
  assert.ok(entry.cues.some(c => c.type === 'credits' && !nanaSlice.cues.some(x => x.detail === c.detail)));
  // Chosen branches appear in resolved playback exactly when selected.
  const chosen = resolveInteractive(interactive, {topper: 'open', toast: 'gideon', 'last-slice': 'nana'});
  assert.deepEqual(chosen.segments.map(s => [s.episodeId, s.from, s.to]), [
    [FLAGSHIP_IDS.interactive, 0, 60], [FLAGSHIP_IDS.interactiveOpen, 60, 120],
    [FLAGSHIP_IDS.interactiveEndingGideon, 0, 40], [FLAGSHIP_IDS.interactiveStingerNana, 0, 20]
  ]);
  const nanaPath = resolveInteractive(interactive, {topper: 'nana'});
  assert.ok(nanaPath.segments.some(s => s.episodeId === FLAGSHIP_IDS.interactiveNana && s.from === 60 && s.to === 180));
  assert.ok(!nanaPath.segments.some(s => [FLAGSHIP_IDS.interactiveOpen, FLAGSHIP_IDS.interactiveEndingGideon, FLAGSHIP_IDS.interactiveStingerNana].includes(s.episodeId)));
});

test('station 82 is a new Gilded Spoon TV station with the five flagship entries', () => {
  const station = flagshipStation(1700000000000);
  assert.equal(station.id, 'gilded-spoon-tv');
  assert.equal(station.number, '82');
  assert.equal(station.name, 'Gilded Spoon TV');
  assert.match(station.accent, /^#[0-9a-f]{6}$/i);
  assert.deepEqual(station.playlist, [FLAGSHIP_IDS.sitcom, FLAGSHIP_IDS.documentary, FLAGSHIP_IDS.talk, FLAGSHIP_IDS.news, FLAGSHIP_IDS.interactive]);
  assert.ok(!station.playlist.some(id => id.startsWith('dizzy-')));
});

test('real-rig export preflight: every flagship episode renders a still, and a storyboard contact sheet', {skip: !hasRealRigs}, async t => {
  let canvas;
  try { canvas = await import('@napi-rs/canvas'); } catch { return t.skip('optional canvas unavailable'); }
  const {frame, storyboard} = await import('../server/render.mjs');
  const station = flagshipStation(1700000000000);
  const board = await storyboard(byId(FLAGSHIP_IDS.interactiveStingerNana), station);
  assert.ok(board.length > 10000, 'storyboard contact sheet PNG too small');
  for (const ep of eps) {
    const duration = durationOf(ep);
    const png = await frame(ep, station, duration * 0.4);
    assert.ok(png.length > 20000, `${ep.id} frame PNG too small`);
    const image = await canvas.loadImage(png);
    assert.equal(image.width, 1280);
    assert.equal(image.height, 720);
    // A real rendered frame must not collapse to a flat colour.
    const ctx = canvas.createCanvas(320, 180).getContext('2d');
    ctx.drawImage(image, 0, 0, 320, 180);
    const {data} = ctx.getImageData(0, 0, 320, 180);
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4 * 97) colors.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`);
    assert.ok(colors.size > 25, `${ep.id} frame looks blank`);
  }
});
